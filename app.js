import * as pdfjs from './vendor/pdf.min.mjs';
import { readPdf, parseRecord, defaultAntibiotics } from './reader.js';
import { PHIEN_BAN } from './quy-tac.js';
pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;

const $ = s => document.querySelector(s), view = $('#view');
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vn = d => d ? d.split('-').reverse().join('/') : '';
const diff = (a, b) => a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 864e5) : null;
const RESULTS = ['Chưa đánh giá', 'Không nhiễm khuẩn', 'NKVM nông', 'NKVM sâu', 'NKVM cơ quan/khoang'];
const CLASSES = ['', 'Sạch (I)', 'Sạch - nhiễm (II)', 'Nhiễm (III)', 'Bẩn (IV)'];

// ---- Lưu trên thiết bị
const open = new Promise((ok, no) => { const r = indexedDB.open('vetmo', 1); r.onupgradeneeded = () => { r.result.createObjectStore('cases', { keyPath: 'id' }); r.result.createObjectStore('meta'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (st, mode, fn) => { const db = await open; return new Promise((ok, no) => { const t = db.transaction(st, mode), q = fn(t.objectStore(st)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); };
const all = () => tx('cases', 'readonly', s => s.getAll());
const live = async () => (await all()).filter(c => !c.deleted).sort((a, b) => (b.surgeryDate || '').localeCompare(a.surgeryDate || ''));
const put = c => tx('cases', 'readwrite', s => s.put({ ...c, updatedAt: new Date().toISOString() }));
const meta = k => tx('meta', 'readonly', s => s.get(k)), setMeta = (k, v) => tx('meta', 'readwrite', s => s.put(v, k));

let tab = 'list', pdf = null, queue = [], dirty = false, abList = defaultAntibiotics, run = 0;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3200); };
const ask = (title, text, btns) => new Promise(ok => { const d = $('#dlg'); d.innerHTML = `<h2>${h(title)}</h2><p>${h(text)}</p><div class="row">${btns.map((b, i) => `<button value="${i}" class="${b[2] || ''}">${h(b[0])}</button>`).join('')}</div>`; let v = null; d.onclick = e => { const b = e.target.closest('button'); if (b) { v = btns[+b.value][1]; d.close(); } }; d.onclose = () => ok(v); d.showModal(); });

async function go(t) {
  if (dirty && !await ask('Bỏ ca đang nhập?', 'Nội dung chưa lưu sẽ mất.', [['Tiếp tục nhập', false, 'primary'], ['Bỏ', true, 'danger']])) return;
  dirty = false; queue = []; run++; closePdf(); tab = t; render();
}
function closePdf() { pdf?.task.destroy(); pdf = null; }
async function render() {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  scrollTo(0, 0);
  if (tab === 'list') return list(); if (tab === 'stats') return stats(); return backup();
}

// ---- Danh sách
async function list() {
  const cs = await live(), last = await meta('lastBackup'), changed = cs.filter(c => !last || c.updatedAt > last).length;
  view.innerHTML = `${changed ? `<div class="card"><b>${changed} ca chưa sao lưu</b><div class="row"><button id="bk" class="primary">Sao lưu</button></div></div>` : ''}
  ${cs.length ? '<div class="f"><input id="q" type="search" placeholder="Tìm tên, mã bệnh nhân" aria-label="Tìm"></div>' : '<div class="card"><h2>Chưa có ca bệnh</h2><p class="sub">Tải PDF bệnh án xuất từ EMR để bắt đầu.</p><button id="first" class="primary">Tải PDF</button></div>'}<div id="items"></div>`;
  const draw = q => { const k = q.trim().toLowerCase(); $('#items').innerHTML = cs.filter(c => !k || (c.name + ' ' + c.code).toLowerCase().includes(k)).map(c => `<button class="item" data-id="${h(c.id)}"><b>${h(c.name || 'Chưa có tên')}</b><span class="sub">${h(c.code)} · Mổ ${vn(c.surgeryDate) || 'chưa rõ'}</span><br><span class="sub">${h(c.procedure)}</span><br>${resTag(c)}${c.flags?.length ? '<span class="tag w">Có dấu hiệu cần xem</span>' : ''}</button>`).join(''); };
  draw(''); if ($('#q')) $('#q').oninput = e => draw(e.target.value);
  $('#items').onclick = e => { const b = e.target.closest('[data-id]'); if (b) form(structuredClone(cs.find(c => c.id === b.dataset.id))); };
  if ($('#first')) $('#first').onclick = () => $('#pdf').click(); if ($('#bk')) $('#bk').onclick = saveBackup;
}
const resTag = c => `<span class="tag ${c.result?.startsWith('NKVM') ? 'b' : c.result === RESULTS[1] ? 'g' : ''}">${h(c.result || RESULTS[0])}</span>`;

// ---- Đọc PDF
async function next() {
  const f = queue.shift(); if (!f) { tab = 'list'; return render(); }
  const my = ++run, t0 = performance.now(); closePdf(); scrollTo(0, 0);
  view.innerHTML = `<div class="card"><h2>Đang đọc bệnh án</h2><p class="sub">${h(f.name)}</p><progress id="pr" max="1" value="0"></progress><p id="st" class="sub"></p></div>`;
  try {
    pdf = await readPdf(pdfjs, new Uint8Array(await f.arrayBuffer()), (i, n) => { if (my === run) { $('#pr').value = i / n; $('#st').textContent = `Trang ${i}/${n}`; } });
    if (my !== run) return;
    const r = parseRecord(pdf.pages, abList), F = r.fields;
    if (!F.code.v && !F.name.v && !F.surgeryDate.v) throw new Error('format');
    const c = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), result: RESULTS[0], woundClass: '', note: '', wbc: [], days: r.days, flags: r.flags, postAntibiotics: r.postAntibiotics, otherDrugs: r.otherDrugs, maxTemp: r.maxTemp };
    for (const k in F) c[k] = F[k].v;
    if (r.cdc.result) c.result = r.cdc.result; c.basis = r.cdc.why; c.woundBasis = F.woundClass.why;
    dirty = true; form(c, { F, r, secs: ((performance.now() - t0) / 1000).toFixed(1) });
  } catch (e) {
    if (my !== run) return; closePdf(); dirty = false;
    const m = e.name === 'PasswordException' ? 'Tệp có mật khẩu.' : e.message === 'format' ? 'Không nhận ra mẫu bệnh án EMR trong tệp này.' : 'Không đọc được tệp PDF.';
    view.innerHTML = `<div class="card"><h2>${m}</h2><p class="sub">${h(f.name)}</p><div class="row">${queue.length ? '<button id="n" class="primary">Tệp tiếp theo</button>' : ''}<button id="o">Đóng</button></div></div>`;
    if ($('#n')) $('#n').onclick = next; $('#o').onclick = () => go('list');
  }
}
async function showPage(n) {
  if (!pdf) return; const d = $('#dlg'); d.onclose = null; d.innerHTML = `<div class="row"><h2>Trang ${n}</h2></div><canvas></canvas><div class="row"><button>Đóng</button></div>`; d.onclick = e => { if (e.target.closest('button')) d.close(); }; d.showModal();
  const p = await pdf.doc.getPage(n), v = p.getViewport({ scale: 1.8 }), cv = d.querySelector('canvas'); if (!cv) return; cv.width = v.width; cv.height = v.height; await p.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise;
}

// ---- Biểu mẫu
function form(c, src) {
  scrollTo(0, 0); const F = src?.F || {}, manual = !src;
  const fld = (k, label, type = 'text') => { const f = F[k]; return `<div class="f ${f?.low ? 'low' : ''}"><label for="i_${k}"><span>${label}</span>${f?.page ? `<button type="button" class="pg" data-page="${f.page}">Trang ${f.page}</button>` : ''}</label>${type === 'area' ? `<textarea id="i_${k}" data-k="${k}" rows="2">${h(c[k])}</textarea>` : `<input id="i_${k}" data-k="${k}" type="${type}" value="${h(c[k])}">`}</div>`; };
  const sel = (k, label, opts, low, why, page) => `<div class="f ${low ? 'low' : ''}"><label for="i_${k}"><span>${label}</span>${pg(page)}</label><select id="i_${k}" data-k="${k}">${opts.map(o => `<option value="${h(o)}" ${o === (c[k] || '') ? 'selected' : ''}>${h(o || 'Chưa chọn')}</option>`).join('')}</select>${why ? `<p class="sub why">${h(why)}</p>` : ''}</div>`;
  const pg = n => pdf && n ? `<button type="button" class="pg" data-page="${n}">Trang ${n}</button>` : '';
  view.innerHTML = `<form id="fm" autocomplete="off">
  ${src ? `<div class="card"><h2>Kiểm tra trước khi lưu</h2><p class="sub">Đọc xong trong ${src.secs} giây. Ô vàng là mục chưa tìm thấy hoặc cần xem lại.</p></div>` : ''}
  ${c.flags?.length ? `<div class="card"><h2>Dấu hiệu cần xem</h2>${c.flags.map(x => `<span class="tag w">${vn(x.date)}: ${h(x.text)}</span>${pg(x.page)}`).join('')}</div>` : ''}
  <div class="card"><h2>Hành chính</h2><div class="two">${fld('code', 'Mã bệnh nhân')}${fld('birthYear', 'Năm sinh')}</div>${fld('name', 'Họ và tên')}<div class="two">${sel('gender', 'Giới tính', ['', 'Nam', 'Nữ'], F.gender?.low)}${fld('asa', 'ASA')}</div>${fld('department', 'Khoa')}<div class="two">${fld('admissionDate', 'Ngày vào viện', 'date')}${fld('dischargeDate', 'Ngày ra viện', 'date')}</div>${fld('diagnosis', 'Chẩn đoán', 'area')}</div>
  <div class="card"><h2>Phẫu thuật</h2>${fld('surgeryDate', 'Ngày mổ', 'date')}<div class="two">${fld('postOpStart', 'Bắt đầu hậu phẫu', 'date')}${fld('postOpEnd', 'Kết thúc hậu phẫu', 'date')}</div><p id="pd" class="sub"></p>${fld('procedure', 'Tên phẫu thuật', 'area')}<div class="two">${fld('anesthesia', 'Vô cảm')}${fld('surgeon', 'Phẫu thuật viên')}</div>${sel('woundClass', 'Loại vết mổ', CLASSES, src && (F.woundClass?.low || !c.woundClass), c.woundBasis, F.woundClass?.page)}<div class="two">${fld('drainStart', 'Đặt dẫn lưu', 'date')}${fld('drainEnd', 'Rút dẫn lưu', 'date')}</div><p id="dd" class="sub"></p></div>
  <div class="card"><h2>Kháng sinh</h2>${fld('preOp', 'Trước mổ')}${fld('prophylaxis', 'Dự phòng')}<div class="f"><label for="i_post">Sau mổ</label><textarea id="i_post" rows="4">${h((c.postAntibiotics || []).map(x => `${x.name}: ${vn(x.from)} - ${vn(x.to)}`).join('\n'))}</textarea></div>
  ${src && c.otherDrugs?.length ? `<p class="sub">Thuốc khác. Chạm vào nếu là kháng sinh.</p><div id="drugs">${c.otherDrugs.map(x => `<button type="button" class="tag" data-drug="${h(x)}">${h(x)}</button>`).join('')}</div>` : ''}</div>
  <div class="card"><h2>Xét nghiệm</h2>${src?.r.scanPages.length ? '<button type="button" id="ocr">Tìm bạch cầu, CRP</button><p id="os" class="sub"></p>' : ''}<div class="f"><label for="i_wbc">Bạch cầu, CRP</label><textarea id="i_wbc" rows="3" placeholder="Ngày, chỉ số, kết quả">${h((c.wbc || []).join('\n'))}</textarea></div></div>
  <div class="card"><h2>Diễn tiến sau mổ</h2>${(c.days || []).map(d => `<div class="day"><p><b>${vn(d.date)}</b> <span class="sub">N${diff(c.surgeryDate, d.date) ?? ''}</span> ${pg(d.page)}</p><p>${h(d.wound || 'Không ghi tình trạng vết mổ')}</p><p class="sub">${[d.temp && `${d.temp} °C`, d.pulse && `Mạch ${d.pulse}`, d.drain && `Dẫn lưu ${d.drain} ml`].filter(Boolean).join(' · ')}</p></div>`).join('') || '<p class="sub">Không có dữ liệu.</p>'}</div>
  <div class="card"><h2>Đánh giá</h2>${sel('result', src ? 'Kết luận nhiễm khuẩn vết mổ (gợi ý theo CDC)' : 'Kết luận nhiễm khuẩn vết mổ', RESULTS, src?.r.cdc.low, c.basis, src?.r.cdc.page)}${fld('note', 'Ghi chú', 'area')}</div>
  <div class="stick">${manual ? '<button type="button" id="del" class="danger">Xoá</button>' : ''}<button type="button" id="cancel">${queue.length ? 'Bỏ qua' : 'Đóng'}</button><button class="primary">Lưu</button></div></form>`;
  const fm = $('#fm'), touched = new Set();
  const postDays = () => { const n = diff($('#i_postOpStart').value, $('#i_postOpEnd').value); $('#pd').textContent = n === null ? '' : n < 0 ? 'Ngày kết thúc trước ngày bắt đầu hậu phẫu' : `Số ngày hậu phẫu: ${n}`; }; postDays();
  const drainDays = () => { const n = diff($('#i_drainStart').value, $('#i_drainEnd').value); $('#dd').textContent = n === null ? '' : n < 0 ? 'Ngày rút trước ngày đặt dẫn lưu' : `Số ngày dẫn lưu: ${n}`; }; drainDays();
  fm.oninput = e => { dirty = true; const k = e.target.dataset?.k; touched.add(k); if (k?.startsWith('drain')) drainDays(); if (k?.startsWith('postOp')) postDays();
    // Đã chọn khác gợi ý thì căn cứ cũ không còn đúng
    if (k === 'result' || k === 'woundClass') { c[k === 'result' ? 'basis' : 'woundBasis'] = ''; e.target.parentElement.querySelector('.why')?.remove(); } };
  fm.onclick = async e => {
    const p = e.target.closest('[data-page]'); if (p) return showPage(+p.dataset.page);
    const g = e.target.closest('[data-drug]'); if (g) { collect(c); const nm = g.dataset.drug.replace(/\s+[\d.,/%]+.*$/, '').trim(); abList = [...new Set([...abList, nm])]; await setMeta('abExtra', abList.filter(x => !defaultAntibiotics.includes(x))); const r = parseRecord(pdf.pages, abList); c.postAntibiotics = r.postAntibiotics; c.otherDrugs = r.otherDrugs; $('#i_post').value = c.postAntibiotics.map(x => `${x.name}: ${vn(x.from)} - ${vn(x.to)}`).join('\n'); if (!$('#i_prophylaxis').value) $('#i_prophylaxis').value = r.fields.prophylaxis.v; if (!$('#i_preOp').value) $('#i_preOp').value = r.fields.preOp.v; g.remove(); toast(`Đã thêm ${nm} vào danh sách kháng sinh`); }
  };
  if ($('#ocr')) $('#ocr').onclick = () => labs(src.r.scanPages);
  $('#cancel').onclick = async () => { if (dirty && !await ask('Bỏ ca này?', 'Nội dung chưa lưu sẽ mất.', [['Tiếp tục nhập', false, 'primary'], ['Bỏ', true, 'danger']])) return; dirty = false; run++; closePdf(); next(); };
  if ($('#del')) $('#del').onclick = async () => { if (await ask('Xoá ca bệnh?', `${c.name} · ${c.code}`, [['Giữ lại', false, 'primary'], ['Xoá', true, 'danger']])) { await put({ ...c, deleted: true }); dirty = false; toast('Đã xoá ca bệnh'); go('list'); } };
  fm.onsubmit = async e => {
    e.preventDefault(); collect(c);
    if (!c.name || !c.surgeryDate) return toast('Cần có họ tên và ngày mổ');
    if (c.dischargeDate && c.dischargeDate < c.surgeryDate) return toast('Ngày ra viện trước ngày mổ');
    const dup = c.code && (await live()).find(x => x.id !== c.id && x.code === c.code);
    if (dup) { const same = dup.surgeryDate === c.surgeryDate; const a = await ask('Bệnh nhân đã có hồ sơ', `${dup.name} · mổ ${vn(dup.surgeryDate)}`, same ? [['Cập nhật ca cũ', 'u', 'primary'], ['Tạo ca mới', 'n'], ['Xem lại', null]] : [['Tạo ca mới', 'n', 'primary'], ['Cập nhật ca cũ', 'u'], ['Xem lại', null]]); if (!a) return; if (a === 'u') { const keep = k => dup[k] && dup[k] !== RESULTS[0] && !manual && !touched.has(k); /* gợi ý không ghi đè kết luận đã lưu */ if (manual) await put({ ...c, deleted: true }); c = { ...dup, ...c, id: dup.id, createdAt: dup.createdAt, ...(keep('result') ? { result: dup.result, basis: dup.basis || '' } : {}), ...(keep('woundClass') ? { woundClass: dup.woundClass, woundBasis: dup.woundBasis || '' } : {}), note: c.note || dup.note, wbc: c.wbc.length ? c.wbc : dup.wbc }; } }
    try { await put(c); } catch { return toast('Không lưu được. Kiểm tra dung lượng máy.'); }
    navigator.storage?.persist?.(); dirty = false; run++; closePdf(); toast('Đã lưu hồ sơ'); queue.length ? next() : (tab = 'list', render());
  };
}
function collect(c) {
  document.querySelectorAll('[data-k]').forEach(i => { c[i.dataset.k] = i.value.trim(); });
  c.wbc = $('#i_wbc').value.split('\n').map(s => s.trim()).filter(Boolean);
  c.postAntibiotics = $('#i_post').value.split('\n').map(s => s.trim()).filter(Boolean).map(s => { const m = /^(.+?):\s*(\d\d)\/(\d\d)\/(\d{4})\s*-\s*(\d\d)\/(\d\d)\/(\d{4})$/.exec(s); return m ? { name: m[1], from: `${m[4]}-${m[3]}-${m[2]}`, to: `${m[7]}-${m[6]}-${m[5]}` } : { name: s, from: '', to: '' }; });
}

// ---- Nhận chữ trên ảnh xét nghiệm, chạy trên thiết bị
async function labs(pages) {
  const my = run, btn = $('#ocr'), st = $('#os'); btn.disabled = true; let w, z; const found = [];
  try {
    st.textContent = 'Đang chuẩn bị'; const { createWorker } = (await import('./vendor/tesseract.esm.min.js')).default;
    const base = new URL('./vendor/', import.meta.url).href;
    const mk = () => createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, gzip: false, workerBlobURL: false });
    w = await mk(); z = await mk(); await z.setParameters({ tessedit_char_whitelist: '0123456789.', tessedit_pageseg_mode: '7' });
    for (let i = 0; i < pages.length; i++) {
      if (my !== run) return; st.textContent = `Trang ảnh ${i + 1}/${pages.length}`;
      const p = await pdf.doc.getPage(pages[i]);
      const v = p.getViewport({ scale: 2 }), top = v.height * .1, cv = document.createElement('canvas'); cv.width = v.width; cv.height = v.height * .5;
      const cx = cv.getContext('2d'); cx.translate(0, -top); await p.render({ canvasContext: cx, viewport: v }).promise;
      const { data } = await w.recognize(cv); cv.width = 0;
      const day = (/\d{2}:\d{2}\s+(\d{2}\/\d{2}\/\d{4})/.exec(data.text) || [])[1] || 'chưa rõ ngày', mid = q => (q.bbox.y0 + q.bbox.y1) / 2;
      for (const k of (data.words || []).filter(q => /WBC|CRP/i.test(q.text))) {
        const num = data.words.filter(q => Math.abs(mid(q) - mid(k)) < 14 && q.bbox.x0 > k.bbox.x1 - 4 && /\d/.test(q.text)).sort((m, n) => m.bbox.x0 - n.bbox.x0)[0]; if (!num) continue;
        // Đọc lại riêng ô kết quả để không rớt dấu thập phân
        const B = num.bbox, e = document.createElement('canvas'); e.width = (B.x1 - B.x0 + 32) * 2; e.height = (B.y1 - B.y0 + 16) * 2;
        const y = e.getContext('2d'); y.fillStyle = '#fff'; y.fillRect(0, 0, e.width, e.height); y.translate(-(B.x0 - 16) * 2, -(B.y0 - 8 + top) * 2);
        await p.render({ canvasContext: y, viewport: p.getViewport({ scale: 4 }) }).promise;
        const first = num.text.replace(',', '.').replace(/[^\d.]/g, ''), again = (await z.recognize(e)).data.text.trim(), val = /^\d+(\.\d+)?$/.test(again) ? again : first;
        if (val) found.push(`${day} ${/CRP/i.test(k.text) ? 'CRP' : 'WBC'} ${val} (trang ${pages[i]})${again === val && val.includes('.') && first.replace('.', '') === val.replace('.', '') ? '' : ' - cần kiểm tra'}`);
      }
      p.cleanup();
    }
    if (my !== run) return;
    if (found.length) { const t = $('#i_wbc'); t.value = [...new Set([...t.value.split('\n').filter(Boolean), ...found])].join('\n'); t.closest('.f').classList.add('low'); }
    st.textContent = found.length ? `Tìm thấy ${found.length} kết quả. Đối chiếu với trang gốc trước khi lưu.` : 'Không tìm thấy. Nhập tay nếu có.';
  } catch (e) { console.warn('[labs]', e?.message || e); if (my === run) st.textContent = 'Không đọc được ảnh xét nghiệm. Nhập tay nếu có.'; }
  finally { await w?.terminate(); await z?.terminate(); if (my === run && btn.isConnected) btn.disabled = false; }
}

// ---- Thống kê
async function stats() {
  const cs = await live(), done = cs.filter(c => c.result && c.result !== RESULTS[0]), inf = done.filter(c => c.result.startsWith('NKVM')), pend = cs.filter(c => (!c.result || c.result === RESULTS[0]) && c.flags?.length);
  const grp = f => Object.entries(cs.reduce((o, c) => { const k = f(c) || 'Chưa rõ'; o[k] = (o[k] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]);
  const block = (t, g) => `<div class="card"><h2>${t}</h2>${g.map(([k, n]) => `<div>${h(k)} <b>${n}</b></div><div class="bar"><i style="width:${n / cs.length * 100}%"></i></div>`).join('') || '<p class="sub">Không có dữ liệu.</p>'}</div>`;
  view.innerHTML = `<div class="grid"><div class="card"><div class="num">${cs.length}</div>Tổng số ca</div><div class="card"><div class="num">${done.length}</div>Đã đánh giá</div><div class="card"><div class="num">${inf.length}</div>Nhiễm khuẩn vết mổ</div><div class="card"><div class="num">${done.length ? (inf.length / done.length * 100).toFixed(1) + '%' : '-'}</div>Tỷ lệ trên ca đã đánh giá</div></div>${pend.length ? `<div class="card"><b>${pend.length} ca có dấu hiệu, chưa đánh giá</b></div>` : ''}${block('Kết luận', grp(c => c.result))}${block('Loại vết mổ', grp(c => c.woundClass))}${block('Khoa', grp(c => c.department))}${block('Tháng mổ', grp(c => c.surgeryDate?.slice(0, 7).split('-').reverse().join('/')))}`;
  view.querySelectorAll('.bar i').forEach(i => { const w = i.getAttribute('style'); if (w) i.style.width = w.slice(6); });
}

// ---- Sao lưu
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`; };
async function send(name, type, text) {
  const f = new File([text], name, { type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true;
}
async function saveBackup() { const at = new Date().toISOString(), cases = await all(); if (await send(`GiamSatVetMo_${stamp()}.json`, 'application/json', JSON.stringify({ app: 'vetmo-offline', version: 1, exportedAt: at, cases }))) { await setMeta('lastBackup', at); toast('Đã xuất tệp sao lưu'); render(); } }
async function saveCsv() {
  const q = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }, cols = [['Mã BN', 'code'], ['Họ tên', 'name'], ['Năm sinh', 'birthYear'], ['Giới', 'gender'], ['Khoa', 'department'], ['Vào viện', c => vn(c.admissionDate)], ['Ngày mổ', c => vn(c.surgeryDate)], ['Ra viện', c => vn(c.dischargeDate)], ['Số ngày hậu phẫu', c => diff(c.postOpStart || c.surgeryDate, c.postOpEnd || c.dischargeDate)], ['Chẩn đoán', 'diagnosis'], ['Phẫu thuật', 'procedure'], ['Loại vết mổ', 'woundClass'], ['ASA', 'asa'], ['Kháng sinh trước mổ', 'preOp'], ['Kháng sinh dự phòng', 'prophylaxis'], ['Kháng sinh sau mổ', c => (c.postAntibiotics || []).map(x => `${x.name} ${vn(x.from)}-${vn(x.to)}`).join('; ')], ['Số ngày dẫn lưu', c => diff(c.drainStart, c.drainEnd)], ['Bạch cầu, CRP', c => (c.wbc || []).join('; ')], ['Dấu hiệu', c => (c.flags || []).map(x => `${vn(x.date)} ${x.text}`).join('; ')], ['Kết luận', 'result'], ['Căn cứ', 'basis'], ['Ghi chú', 'note']];
  await send(`GiamSatVetMo_${stamp()}.csv`, 'text/csv', '\ufeff' + [cols.map(x => q(x[0])), ...(await live()).map(c => cols.map(x => q(typeof x[1] === 'function' ? x[1](c) : c[x[1]])))].map(r => r.join(',')).join('\r\n'));
}
const S = (v, n = 2000) => typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, n) : '', D = v => /^\d{4}-\d\d-\d\d/.test(S(v)) ? S(v).slice(0, 10) : '';
export function fromOld(p) {
  const y = D(p.surgeryDate) || D(p.createdAt), cls = /\b(IV|III|II|I)\b/.exec(S(p.woundClass)), i = { I: 1, II: 2, III: 3, IV: 4 }[cls?.[1]] || 0;
  return { id: 'cu-' + S(p.id, 80), code: S(p.patientCode), name: S(p.fullName), birthYear: y && +p.age ? String(+y.slice(0, 4) - +p.age) : '', gender: S(p.gender), department: S(p.department), admissionDate: D(p.admissionDate), surgeryDate: D(p.surgeryDate), dischargeDate: D(p.dischargeDate), diagnosis: S(p.diagnosis), procedure: S(p.procedure), anesthesia: S(p.anesthesiaMethod), surgeon: S(p.attendingSurgeon), asa: S(p.asaScore), woundClass: CLASSES[i], preOp: S(p.preOpAntibiotic) === S(p.antibioticProphylaxis) ? '' : S(p.preOpAntibiotic), prophylaxis: S(p.antibioticProphylaxis), postAntibiotics: p.postOpAntibiotic ? [{ name: S(p.postOpAntibiotic), from: '', to: '' }] : [], drainStart: D(p.drainageStartDate), drainEnd: D(p.drainageEndDate), wbc: [], days: [], flags: [], result: RESULTS[0], note: p.cdcClassification ? `Đánh giá ở app cũ: ${S(p.cdcClassification)}` : '', createdAt: S(p.createdAt) || new Date().toISOString(), updatedAt: S(p.updatedAt) || new Date(0).toISOString() };
}
async function restore(file) {
  let inc; try { const j = JSON.parse(await file.text()); const arr = x => Array.isArray(x) ? x : null; inc = j.app === 'vetmo-offline' ? arr(j.cases)?.filter(c => c && typeof c.id === 'string') : (arr(j) || arr(j.patients) || arr(j.surveillance) || arr(j.data?.patients))?.filter(p => p && !p.isSample && !p.deletedAt && p.fullName).map(fromOld); if (!inc?.length) throw 0; } catch { return toast('Tệp không có ca bệnh hợp lệ'); }
  const cur = new Map((await all()).map(c => [c.id, c])), add = inc.filter(c => !cur.has(c.id)), upd = inc.filter(c => cur.has(c.id) && (c.updatedAt || '') > (cur.get(c.id).updatedAt || ''));
  if (!add.length && !upd.length) return toast('Dữ liệu đã đầy đủ');
  if (!await ask('Khôi phục dữ liệu?', `Thêm ${add.length} ca, cập nhật ${upd.length} ca. Ca mới hơn trên máy được giữ nguyên.`, [['Khôi phục', true, 'primary'], ['Huỷ', false]])) return;
  await tx('cases', 'readwrite', s => { let r; [...add, ...upd].forEach(c => { r = s.put(c); }); return r; }); toast('Đã khôi phục'); render();
}
async function backup() {
  const n = (await live()).length, last = await meta('lastBackup'), keep = await navigator.storage?.persisted?.();
  view.innerHTML = `<div class="card"><h2>Sao lưu</h2><p>${n} ca trên máy này</p><p class="sub">${last ? `Lần gần nhất: ${new Date(last).toLocaleString('vi-VN')}` : 'Chưa sao lưu lần nào.'}</p><div class="row"><button id="bk" class="primary">Sao lưu</button><button id="rs">Khôi phục</button></div><p class="sub">Dữ liệu chỉ nằm trên máy này. Xoá dữ liệu trình duyệt sẽ mất ca chưa sao lưu. Tệp sao lưu có thông tin bệnh nhân, nên cất ở nơi riêng tư.</p>${keep === false ? '<p class="sub">Thêm trang vào màn hình chính để dữ liệu được giữ ổn định hơn.</p>' : ''}</div><div class="card"><h2>Báo cáo</h2><button id="csv" ${n ? '' : 'disabled'}>Xuất bảng Excel (CSV)</button></div><p class="sub">Phiên bản ${h(PHIEN_BAN)}</p>`;
  $('#bk').onclick = saveBackup; $('#rs').onclick = () => $('#restore').click(); $('#csv').onclick = saveCsv;
}

$('#add').onclick = () => $('#pdf').click();
$('#pdf').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; if (dirty && !await ask('Bỏ ca đang nhập?', 'Nội dung chưa lưu sẽ mất.', [['Tiếp tục nhập', false, 'primary'], ['Bỏ', true, 'danger']])) return; dirty = false; queue = fs; next(); };
$('#restore').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(f); };
$('#tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); };
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
abList = [...new Set([...defaultAntibiotics, ...(await meta('abExtra') || [])])];
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
