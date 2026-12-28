// Đọc bệnh án in từ EMR ngay trên thiết bị. Không gọi mạng, không gọi AI.
const AB = ['Biofazolin','Oramycin','Fordamet','Curam','Biocemet','Klamentin','Amoxiclav','Zinnat','Zinacef','Rocephin','Tienam','Invanz','Sulperazon','Ofloxacin','Cephalexin','Cefdinir','Cefpodoxim','Cefadroxil','Tobramycin','Teicoplanin','Colistin','Cefotaxim','Clindamycin','Ceftriaxon','Cefazolin','Cefuroxim','Metronidazol','Levofloxacin','Ciprofloxacin','Moxifloxacin','Amoxicillin','Augmentin','Ampicillin','Unasyn','Vancomycin','Gentamicin','Amikacin','Meropenem','Imipenem','Ertapenem','Cefoperazon','Ceftazidim','Cefixim','Cefepim','Piperacillin','Tazocin','Linezolid','Doxycyclin','Azithromycin','Clarithromycin'];
export const defaultAntibiotics = AB;
const p2 = n => String(+n).padStart(2, '0');
const iso = s => { const m = /(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})/.exec(s || ''); return m ? `${m[3]}-${p2(m[2])}-${p2(m[1])}` : ''; };
const one = s => (s || '').replace(/\s+/g, ' ').replace(/^[\s.]+|[\s.]+$/g, '');
const grab = (re, t) => { const m = re.exec(t || ''); return m ? one(m[1]) : ''; };
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function linesFromItems(items) {
  let out = '', last = null;
  for (const it of items) {
    if (it.str === undefined) continue;
    const y = it.transform[5], x = it.transform[4], h = Math.abs(it.transform[3]) || it.height || 8;
    if (last && !out.endsWith('\n')) {
      if (Math.abs(y - last.y) > h * 0.5) out += '\n';
      else if (it.str && !out.endsWith(' ') && !it.str.startsWith(' ') && x - last.end > h * 0.12) out += ' ';
    }
    out += it.str;
    if (it.str) last = { y, end: x + it.width };
    if (it.hasEOL && !out.endsWith('\n')) out += '\n';
  }
  return out.normalize('NFC');
}

export async function readPdf(pdfjs, data, onProgress = () => {}) {
  const task = pdfjs.getDocument({ data, isEvalSupported: false, disableFontFace: true, useSystemFonts: false });
  const doc = await task.promise, pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    pages.push(linesFromItems((await page.getTextContent()).items));
    page.cleanup();
    onProgress(i, doc.numPages);
  }
  return { doc, pages, task };
}

export function parseRecord(pages, antibiotics = AB) {
  const find = re => { const i = pages.findIndex(t => re.test(t)); return i < 0 ? { t: '', n: null } : { t: pages[i], n: i + 1 }; };
  const F = {}, set = (k, v, page, low = false) => { F[k] = { v: v || '', page: v ? page : null, low: low || !v }; };
  const adm = find(/I\.\s*HÀNH CHÍNH/i), a = adm.t;
  set('code', grab(/Mã YT:\s*(\d{8})/, a), adm.n);
  set('name', grab(/Họ và tên \(In hoa\):\s*([\s\S]+?)\s*2\.\s*Sinh/i, a), adm.n);
  set('birthYear', iso(grab(/Sinh ngày:\s*([\d/ ]+\d{4})/i, a)).slice(0, 4), adm.n);
  set('gender', /Nữ\s*X/.test(a) ? 'Nữ' : /Nam\s*X/.test(a) ? 'Nam' : '', adm.n);
  set('department', grab(/(Khoa [^\n]+)/, a), adm.n);
  set('admissionDate', iso(grab(/12\.\s*Vào viện:[\s\S]*?(\d{1,2}\/\d{1,2}\/\d{4})/, a)), adm.n);
  const d = /18\.\s*Ra viện:[\s\S]{0,60}?ngày\s*(\d+)\s*tháng\s*(\d+)\s*năm\s*(\d{4})/.exec(a);
  set('dischargeDate', d ? `${d[3]}-${p2(d[2])}-${p2(d[1])}` : '', adm.n);
  set('diagnosis', grab(/Bệnh chính \(tổn thương\):\s*([\s\S]+?[A-Z]\d\d(?:\.\d)?)(?=\s|$)/, a), adm.n);

  const op = find(/PHIẾU PHẪU THUẬT/), o = op.t;
  set('surgeryDate', iso(grab(/thủ thuật lúc:[\s\S]*?(\d{1,2}\/\d{1,2}\/\d{4})/i, o)), op.n);
  set('procedure', grab(/Phương pháp phẫu thuật\/ ?thủ thuật:\s*([\s\S]+?)\n\s*-/i, o), op.n);
  set('anesthesia', grab(/Phương pháp vô cảm:\s*([\s\S]+?)\n\s*-/i, o), op.n);
  set('surgeon', grab(/Bác sĩ phẫu thuật\/ ?thủ thuật:\s*([^\n]+)/i, o), op.n);
  const an = find(/PHIẾU GÂY MÊ/);
  set('asa', grab(/ASA:[^\n]*?X\s*([1-6])/, an.t), an.n);

  let on = false; const chunks = [];
  pages.forEach((t, i) => {
    if (/TỜ ĐIỀU TRỊ/.test(t)) on = true; else if (/MS:\s*\S+|CỘNG HÒA|PHIẾU/.test(t)) on = false;
    if (on) chunks.push({ t, n: i + 1 });
  });
  const entries = []; let cur = null;
  for (const c of chunks) {
    const parts = c.t.split(/^\s*(\d\d\/\d\d\/\d{4}) \d\d:\d\d/m);
    if (cur && parts[0] && !/TỜ ĐIỀU TRỊ/.test(parts[0])) cur.text += '\n' + parts[0];
    for (let i = 1; i < parts.length - 1; i += 2) entries.push(cur = { date: iso(parts[i]), text: parts[i + 1], page: c.n });
  }
  const sx = F.surgeryDate.v, post = sx ? entries.filter(e => e.date >= sx) : [];
  const abRe = new RegExp(antibiotics.map(esc).join('|'), 'gi');
  const canon = s => antibiotics.find(x => x.toLowerCase() === s.toLowerCase()) || s;

  const hasDrain = /(đặt|để)[^.\n]{0,25}dẫn lưu/i.test(o);
  const pulled = post.find(e => /rút[^.\n]{0,12}(dẫn lưu|DL)/i.test(e.text));
  const drained = post.some(e => /dẫn lưu ra/i.test(e.text));
  F.drainStart = { v: hasDrain ? sx : '', page: hasDrain ? op.n : null, low: !hasDrain && drained };
  F.drainEnd = { v: pulled ? pulled.date : '', page: pulled ? pulled.page : null, low: hasDrain && !pulled };

  const pre = entries.filter(e => e.date <= sx && /trước\s+(mổ|phẫu)/i.test(e.text)).reverse();
  let proph = '', prophPage = null;
  for (const e of pre) { const m = e.text.match(abRe); if (m) { proph = canon(m[0]); prophPage = e.page; break; } }
  set('prophylaxis', proph, prophPage);

  const courses = {};
  post.filter(e => e.date > sx).forEach(e => new Set((e.text.match(abRe) || []).map(canon)).forEach(n => (courses[n] ||= new Set()).add(e.date)));
  const postAntibiotics = Object.entries(courses).map(([name, s]) => { const v = [...s].sort(); return { name, from: v[0], to: v.at(-1), days: v.length }; }).sort((x, y) => x.from.localeCompare(y.from));

  const vit = {};
  pages.forEach(t => {
    if (!/PHIẾU THEO DÕI VÀ CHĂM SÓC/.test(t)) return;
    const row = re => ((re.exec(t) || [])[1] || '').trim().split(/\s+/).filter(Boolean);
    const ds = (/Ngày:\s*((?:\d\d\/\d\d\/\d{4}\s*)+)/.exec(t) || [, ''])[1].match(/\d\d\/\d\d\/\d{4}/g) || [];
    const tp = row(/Nhiệt độ[^\n]*\)\s*([\d., ]+)/), pu = row(/Mạch(?:\s*\(lần\/phút\))?[ ]+([\d ]+)/);
    ds.forEach((x, i) => { const k = iso(x), v = vit[k] ||= {}; const n = parseFloat((tp[i] || '').replace(',', '.')), q = +pu[i];
      if (n >= 34 && n <= 43) v.temp = Math.max(v.temp || 0, n); if (q) v.pulse = Math.max(v.pulse || 0, q); });
  });

  const SIGN = /[^\n.,;]*(phù nề|nề đỏ|sưng|chảy mủ|có mủ|\bmủ\b|toác|áp xe|hở vết)[^\n.,;]*/gi;
  const flags = [], byDay = {};
  post.forEach(e => {
    const day = byDay[e.date] ||= { date: e.date, page: e.page, wound: [], drain: '', signs: [] };
    (e.text.match(/vết mổ[^\n.;]*/gi) || []).forEach(w => { w = one(w); if (!day.wound.includes(w)) day.wound.push(w); });
    const ml = /dẫn lưu[^\n.]*?(\d+)\s*ml/i.exec(e.text); if (ml) day.drain = ml[1];
    (e.text.match(SIGN) || []).map(one).filter(s => !/^(không|ko|k)\b|không (sưng|phù|nề|mủ|có mủ)/i.test(s)).forEach(s => { if (!day.signs.includes(s)) { day.signs.push(s); flags.push({ date: e.date, text: s, page: e.page }); } });
  });
  const days = Object.values(byDay).map(x => ({ ...x, wound: x.wound.join('; '), ...(vit[x.date] || {}) })).sort((x, y) => x.date.localeCompare(y.date));
  const drugs = new Set();
  entries.filter(e => e.date > sx).forEach(e => { for (const m of e.text.matchAll(/^\s*(?:\(\d+\)\.?\s*)?([A-ZĐ][^\n]{2,45}?)\s*\n\s*[\d.,;%/ a-zA-Zµ]+ x \d/gm)) drugs.add(one(m[1])); });
  const otherDrugs = [...drugs].filter(x => !x.match(abRe));
  const temps = Object.values(vit).map(v => v.temp).filter(Boolean);
  return { fields: F, days, postAntibiotics, flags, otherDrugs, treatmentDays: new Set(entries.map(e => e.date)).size, maxTemp: temps.length ? Math.max(...temps) : null, wbc: [], pageCount: pages.length, scanPages: pages.map((t, i) => t.trim().length < 20 ? i + 1 : 0).filter(Boolean) };
}
