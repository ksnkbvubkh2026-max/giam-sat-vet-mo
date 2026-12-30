// Đọc bệnh án in từ EMR ngay trên thiết bị. Không gọi mạng, không gọi AI.
const AB = ['Biofazolin','Oramycin','Fordamet','Curam','Biocemet','Klamentin','Amoxiclav','Zinnat','Zinacef','Rocephin','Tienam','Invanz','Sulperazon','Ofloxacin','Cephalexin','Cefdinir','Cefpodoxim','Cefadroxil','Tobramycin','Teicoplanin','Colistin','Cefotaxim','Clindamycin','Ceftriaxon','Cefazolin','Cefuroxim','Metronidazol','Levofloxacin','Ciprofloxacin','Moxifloxacin','Amoxicillin','Augmentin','Ampicillin','Unasyn','Vancomycin','Gentamicin','Amikacin','Meropenem','Imipenem','Ertapenem','Cefoperazon','Ceftazidim','Cefixim','Cefepim','Piperacillin','Tazocin','Linezolid','Doxycyclin','Azithromycin','Clarithromycin','Erythromycin','Roxithromycin','Spiramycin','Oxacillin','Penicillin','Sultamicillin','Cefoxitin','Doripenem','Tigecyclin','Fosfomycin','Polymyxin','Aztreonam','Ciprobay','Tavanic','Avelox','Tarivid','Norfloxacin','Flagyl','Dalacin','Zithromax','Klacid','Bactrim','Trimethoprim','Sulfamethoxazol','Bidiclav','Medoclav','Ofmantine','Tobrex','Meronem'];
// Đuôi tên hoạt chất. Không dùng đuôi -mycin vì trùng thuốc hoá trị (Bleomycin, Mitomycin).
const AB_STEM = "cef\\p{L}{3,}|\\p{L}+cillin|\\p{L}+floxacin|\\p{L}+penem";
const NOT_AB = /cammic|medsamic|tranexamic|atisolu|prednisolon|medrol|dexa|paracetamol|ultradol|tramadol|ketorolac|algesin|nefopam|morphin|fentanyl|ibuprofen|diclofenac|coxib|prazol|nexium|ondansetron|vincomid|metoclopramid|vitamin|calci|natri|sodium|kali|magne|nước cất|glucos|glucolyte|ringer|furosemid|heparin|enoxaparin|lidocain|bupivacain|propofol|fresofol|midazolam|zodalan|diazepam|atropin|neostigmin|suopinchon|rocuronium|sevofluran|oxy dược|insulin|albumin|povidon|captohasan|amlodipin|losartan|levothyrox|chymotrypsin|alphachoay|cồn|oxy già/i;
const L0 = '(?<!\\p{L})', L1 = '(?!\\p{L})';
// Có phủ định đứng trước cụm từ trong cùng câu ("không sưng, nề")
const negated = before => { const s = before.replace(/(không|chưa|ko)\s+(có|còn|thấy|chảy|ra|ghi nhận)/gi, 'không'); const neg = Math.max(...['không', 'chưa', 'ko ', 'hết ', 'theo dõi', 'nguy cơ', 'phòng ', 'tránh ', 'kiểm soát'].map(w => s.toLowerCase().lastIndexOf(w))); const yes = Math.max(...['có ', 'nhưng', 'hơi ', 'chảy', 'vết mổ ', 'còn '].map(w => s.toLowerCase().lastIndexOf(w))); return neg >= 0 && neg >= yes; };
const hit = (text, re) => { for (const m of text.matchAll(re)) { const st = Math.max(text.lastIndexOf('\n', m.index), text.lastIndexOf('.', m.index), text.lastIndexOf(';', m.index)) + 1; if (!negated(text.slice(st, m.index))) return one(text.slice(st, m.index + m[0].length)); } return ''; };
const R = s => new RegExp(L0 + '(?:' + s + ')' + L1, 'giu');
const CDC = {
  organ: R('viêm phúc mạc|viêm trung thất|mủ màng phổi|áp[ -]?xe (?:tồn lưu|ổ bụng|trong ổ bụng|gan|dưới hoành|hố chậu|trung thất)|dẫn lưu ra[^.\\n]{0,20}mủ'),
  abscess: R('áp[ -]?xe'), pus: R('(?<!đàm )(?<!đờm )mủ'), dehis: R('toác|hở vết mổ|hở mép|vết mổ hở|tách mép|bung chỉ|bung vết mổ'),
  dx: R('nhiễm (?:khuẩn|trùng) vết mổ|NKVM'), culture: R('cấy[^.\\n]{0,40}dương tính'), opened: R('mở (?:lại )?vết mổ|mở rộng vết mổ|để hở da'),
  infl: R('sưng|phù nề|nề đỏ|nề|tấy đỏ|ửng đỏ|đỏ da|quầng đỏ|vết mổ đỏ|nóng đỏ') };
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
  // Ngày mổ có cả y lệnh trước và sau mổ: phần sau mổ bắt đầu từ lần ghi nhận bệnh sau mổ
  const sx = F.surgeryDate.v, back = entries.findIndex(e => e.date === sx && /vết mổ|mổ về|HSSM|hậu phẫu/i.test(e.text));
  const post = sx ? entries.filter((e, i) => e.date > sx || (e.date === sx && back >= 0 && i >= back)) : [];
  const before = sx ? entries.filter(e => e.date <= sx && !post.includes(e)) : [];
  const abRe = R([...antibiotics].sort((x, y) => y.length - x.length).map(esc).join('|') + '|' + AB_STEM);
  const canon = s => antibiotics.find(x => x.toLowerCase() === s.toLowerCase()) || s[0].toUpperCase() + s.slice(1).toLowerCase();
  // Chỉ nhận tên thuốc có kèm liều (…x 1 Lọ), bỏ tên nhắc trong lời văn
  const orders = t => { const ms = [...t.matchAll(abRe)]; return ms.map((m, i) => ({ name: canon(m[0]), tail: t.slice(m.index, Math.min(m.index + 130, ms[i + 1]?.index ?? 1e9)) })).filter(o => /\bx\s*0?\d/i.test(o.tail.slice(0, 90))); };
  const PRE = /trước\s+(khi\s+)?(mổ|phẫu|rạch)/i;

  const hasDrain = /(đặt|để)[^.\n]{0,25}dẫn lưu/i.test(o);
  const pulled = post.find(e => /rút[^.\n]{0,12}(dẫn lưu|DL)/i.test(e.text));
  const ran = post.filter(e => /dẫn lưu\s+(còn\s+)?ra/i.test(e.text)), d0 = ran[0] || (hasDrain ? { date: sx, page: op.n } : pulled && { date: sx, page: op.n }), lastRan = ran.at(-1)?.date || sx;
  // Bắt đầu: tờ điều trị đầu tiên ghi dẫn lưu ra dịch. Kết thúc: rút dẫn lưu hoặc ghi "không còn ra dịch/máu" sau lần cuối còn ra dịch
  const dry = post.find(e => e.date >= lastRan && e.date > sx && /(vết mổ|dẫn lưu|\bDL\b)[^.\n]{0,30}(không|hết)\s+(còn\s+)?(ra\s+)?(thêm\s+)?[^.\n]{0,8}(dịch|máu)/i.test(e.text));
  const d1 = d0 && [pulled, dry].filter(Boolean).sort((x, y) => x.date.localeCompare(y.date))[0]; // không bao giờ lấy ngày ra viện thay thế
  F.drainStart = { v: d0?.date || '', page: d0?.page || null, low: !ran.length && (hasDrain || !!pulled) };
  // Hậu phẫu: từ lần ghi nhận đầu tiên sau mổ đến tờ điều trị cho ra viện
  const out = post.map(e => ({ e, m: /(?:cho|chờ|chọ)\s+(?:(?:bệnh nhân|người bệnh|BN)\s+)?(?:ra|xuất) viện([^\n]{0,40})/i.exec(e.text) })).filter(x => x.m).at(-1);
  const p0 = post[0], outDate = out && (iso(out.m[1]) || out.e.date);
  F.postOpStart = { v: p0?.date || sx, page: p0?.page || null, low: !p0 };
  F.postOpEnd = { v: outDate || F.dischargeDate.v, page: out ? out.e.page : F.dischargeDate.page, low: !out };
  F.drainEnd = { v: d1?.date || '', page: d1?.page || null, low: !!d0 && !d1 };

  // Dự phòng: y lệnh dùng trước mổ/rạch da. Trước mổ: kháng sinh điều trị khác trước ngày mổ.
  const proph = new Map(), preOp = new Map();
  before.forEach(e => orders(e.text).forEach(o => { if (PRE.test(o.tail) || (e.date === sx && !preOp.has(o.name))) proph.set(o.name, e.page); else if (e.date < sx) preOp.set(o.name, preOp.get(o.name) || e.page); }));
  if (!proph.size) pages.some((t, i) => { const m = /Kháng sinh dự phòng:\s*([^\n]+)/i.exec(t), n = m && m[1].match(abRe); if (n) proph.set(canon(n[0]), i + 1); return !!n; });
  set('prophylaxis', [...proph.keys()].join(', '), [...proph.values()][0]);
  F.preOp = { v: [...preOp.keys()].join(', '), page: [...preOp.values()][0] || null, low: false };

  const courses = {};
  post.forEach(e => new Set(orders(e.text).filter(o => !PRE.test(o.tail)).map(o => o.name)).forEach(n => (courses[n] ||= new Set()).add(e.date)));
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
    [...e.text.matchAll(SIGN)].filter(m => { const i = m[0].search(new RegExp(m[1], 'i')); return !negated(m[0].slice(0, i)); }).map(m => one(m[0])).forEach(s => { if (!day.signs.includes(s)) { day.signs.push(s); flags.push({ date: e.date, text: s, page: e.page }); } });
  });
  const days = Object.values(byDay).map(x => ({ ...x, wound: x.wound.join('; '), ...(vit[x.date] || {}) })).sort((x, y) => x.date.localeCompare(y.date));
  const drugs = new Set();
  post.forEach(e => { for (const m of e.text.matchAll(/^\s*(?:\(\d+\)\.?\s*)?([A-ZĐ][^\n]{2,45}?)\s*\n\s*[\d.,;%/ a-zA-Zµ]+ x \d/gm)) drugs.add(one(m[1])); });
  const otherDrugs = [...drugs].filter(x => !x.match(abRe) && !NOT_AB.test(x));

  // Gợi ý kết luận theo tiêu chuẩn CDC/NHSN (30 ngày sau mổ). Người dùng xác nhận khi lưu.
  const span = e => Math.round((Date.parse(e.date) - Date.parse(sx)) / 864e5), ev = {};
  post.forEach(e => { for (const k in CDC) { if (ev[k]) continue; const s = hit(e.text, CDC[k]); if (s) ev[k] = { s, date: e.date, page: e.page, late: span(e) > 30 }; } });
  const fever = x => Object.entries(vit).some(([d, v]) => v.temp > 38 && Math.abs(Date.parse(d) - Date.parse(x.date)) <= 864e5);
  const dmy = d => d.split('-').reverse().join('/'), cite = x => `"${x.s}" (${dmy(x.date)})`;
  const ok = 'Không nhiễm khuẩn'; let cdc;
  const deep = ev.abscess || (ev.dehis && (ev.pus || ev.culture || fever(ev.dehis)) && ev.dehis), shallow = ev.pus || ev.culture || ev.dx || (ev.opened && ev.infl && ev.opened);
  const main = ev.organ || deep || shallow;
  if (!post.length) cdc = { result: '', why: '', page: null, low: true };
  else if (main?.late) cdc = { result: '', why: `Dấu hiệu xuất hiện sau 30 ngày: ${cite(main)}`, page: main.page, low: true };
  else if (main) cdc = { result: ev.organ ? 'NKVM cơ quan/khoang' : deep ? 'NKVM sâu' : 'NKVM nông', why: cite(main), page: main.page, low: true };
  else if (ev.dehis) cdc = { result: '', why: `Cần xem lại: ${cite(ev.dehis)}`, page: ev.dehis.page, low: true };
  else if (ev.infl) cdc = { result: ok, why: `Có ${cite(ev.infl)}, chưa đủ tiêu chuẩn CDC`, page: ev.infl.page, low: true };
  else if (post.some(e => /vết mổ/i.test(e.text))) cdc = { result: ok, why: 'Không ghi nhận mủ, toác vết mổ, áp xe hoặc cấy dương tính', page: null, low: false };
  else cdc = { result: '', why: 'Tờ điều trị không ghi tình trạng vết mổ', page: null, low: true };

  // Loại vết mổ: ưu tiên loại ghi trong phiếu phẫu thuật, sau đó theo quy ước "vết mổ khô, không đỏ" là Sạch
  const wm = /loại vết (?:mổ|thương)[^:\n]*:\s*([^\n]+)/i.exec(o)?.[1].toLowerCase() || '';
  const named = /sạch\s*[-–]?\s*nhiễm/.test(wm) ? 'Sạch - nhiễm (II)' : /bẩn/.test(wm) ? 'Bẩn (IV)' : /nhiễm/.test(wm) ? 'Nhiễm (III)' : /sạch/.test(wm) ? 'Sạch (I)' : '';
  const clean = post.find(e => /vết mổ[^.;\n]{0,25}(khô|không\s+(sưng\s+)?đỏ)/i.test(e.text) && !/vết mổ[^.;\n]{0,15}(không|chưa)\s+khô/i.test(e.text));
  // Mổ vào đường tiêu hoá, hô hấp, tiết niệu, sinh dục thường không phải loại I
  const tract = /thực quản|dạ dày|ruột|tràng|hậu môn|túi mật|đường mật|tụy|phổi|phế quản|thanh quản|họng|hầu|miệng|lưỡi|amidan|xoang|tử cung|âm đạo|bàng quang|niệu|thận|tiền liệt/i.test(F.procedure.v);
  let wound = { v: '', why: '', page: null, low: true };
  if (named) wound = { v: named, why: 'Ghi trong phiếu phẫu thuật', page: op.n, low: false };
  else if (clean && !main && !ev.dehis) wound = { v: 'Sạch (I)', why: `Ghi nhận ${/không\s+(sưng\s+)?đỏ/i.test(clean.text) ? 'vết mổ không đỏ' : 'vết mổ khô'} (${dmy(clean.date)})${tract ? '. Phẫu thuật vào đường tự nhiên, cần xem lại' : ''}`, page: clean.page, low: tract };
  F.woundClass = wound;
  const temps = Object.values(vit).map(v => v.temp).filter(Boolean);
  return { fields: F, cdc, days, postAntibiotics, flags, otherDrugs, treatmentDays: new Set(entries.map(e => e.date)).size, maxTemp: temps.length ? Math.max(...temps) : null, wbc: [], pageCount: pages.length, scanPages: pages.map((t, i) => t.trim().length < 20 ? i + 1 : 0).filter(Boolean) };
}
