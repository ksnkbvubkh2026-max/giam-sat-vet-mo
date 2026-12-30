// Tự kiểm tra trước khi cập nhật app. Chỉ dùng bệnh án giả. Chạy: node kiem-tra/kiem-tra.mjs
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const goc = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), doc = f => fs.readFileSync(path.join(goc, f), 'utf8');
let sai = 0; const bao = (ok, ten, chiTiet = '') => { console.log(ok ? 'ĐẠT' : 'LỖI', ten, ok ? '' : chiTiet); if (!ok) sai++; };
// Viết sai dấu nháy, dấu phẩy, ngoặc
for (const f of ['quy-tac.js', 'reader.js', 'app.js', 'sw.js']) { const tam = path.join(goc, 'kiem-tra', '.tam-' + f.replace('.js', f === 'sw.js' ? '.cjs' : '.mjs')); fs.writeFileSync(tam, doc(f)); try { execFileSync(process.execPath, ['--check', tam], { stdio: 'pipe' }); bao(true, 'cú pháp ' + f); } catch (e) { bao(false, 'cú pháp ' + f, '\n' + String(e.stderr).split('\n').slice(0, 4).join('\n')); } finally { fs.unlinkSync(tam); } }
if (sai) { console.log('\nKHÔNG ĐẠT. Sửa lỗi cú pháp ở trên rồi thử lại.'); process.exit(1); }
const Q = await import('../quy-tac.js'), { readPdf, parseRecord } = await import('../reader.js');
for (const [k, v] of Object.entries(Q)) if (Array.isArray(v)) { const xau = v.filter(x => typeof x !== 'string' || x.trim().length < 2); bao(v.length && !xau.length, 'danh sách ' + k, 'có mục trống hoặc quá ngắn: ' + JSON.stringify(xau)); }
const trung = Q.KHANG_SINH.filter(x => Q.KHONG_PHAI_KHANG_SINH.some(y => x.toLowerCase() === y.toLowerCase())); bao(!trung.length, 'thuốc không nằm ở cả hai danh sách', trung.join(', '));
// File app cần dùng phải có đủ, và không có dữ liệu bệnh nhân
const can = [...doc('sw.js').matchAll(/'([\w./-]+\.\w+)'/g)].map(m => m[1]); const coThuVien = fs.existsSync(path.join(goc, 'vendor/pdf.min.mjs')); if (!coThuVien) { console.log('Đang tải thư viện từ app đang chạy'); fs.mkdirSync(path.join(goc, 'vendor'), { recursive: true }); for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs']) fs.writeFileSync(path.join(goc, 'vendor', f), Buffer.from(await (await fetch('https://ksnkbvubkh2026-max.github.io/giam-sat-vet-mo/vendor/' + f)).arrayBuffer())); }
bao(can.filter(f => coThuVien || !f.startsWith('vendor/')).every(f => fs.existsSync(path.join(goc, f))), 'đủ file của app', can.filter(f => !fs.existsSync(path.join(goc, f))).join(', '));
// File được gọi tới phải có trong danh sách của sw.js, nếu không app thật sẽ thiếu file
const goi = ['app.js', 'reader.js', 'quy-tac.js'].flatMap(f => [...doc(f).matchAll(/(?:from|import)\s*\(?\s*'\.\/([^']+)'/g)].map(m => m[1])).concat([...doc('index.html').matchAll(/(?:src|href)="(?:\.?\/)?([\w./-]+)"/g)].map(m => m[1]));
const sot = [...new Set(goi)].filter(f => !can.includes(f)); bao(goi.length > 5 && !sot.length, 'file mới đã khai báo trong sw.js', sot.join(', '));
// Không gửi dữ liệu ra ngoài
const csp = /connect-src ([^;"]*)/.exec(doc('index.html'))?.[1].trim(); bao(csp === "'self' data: blob:" && /default-src 'none'/.test(doc('index.html')) && /script-src 'self' 'wasm-unsafe-eval';/.test(doc('index.html')), 'chặn gửi dữ liệu ra ngoài', 'Content-Security-Policy trong index.html đã bị đổi');
bao(/indexedDB\.open\('vetmo', 1\)/.test(doc('app.js')), 'giữ nguyên nơi lưu ca bệnh', 'tên hoặc phiên bản IndexedDB đã đổi, ca cũ có thể không mở được');
const tat = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(x => ['.git', 'node_modules', '_site', 'dist'].includes(x.name) ? [] : x.isDirectory() ? tat(path.join(d, x.name)) : [path.relative(goc, path.join(d, x.name)).replace(/\\/g, '/')]);
const cam = tat(goc).filter(f => (/\.(pdf|csv|xlsx?|docx?|zip|jpe?g|heic)$/i.test(f) && f !== 'kiem-tra/benh_an_mau.pdf') || (/\.json$/i.test(f) && !/^(package|package-lock|metadata|tsconfig)\.json$/.test(f))); bao(!cam.length, 'không có file bệnh án hay sao lưu', cam.join(', '));
// Đọc thử một PDF giả từ đầu đến cuối
const pdfjs = await import('../vendor/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
{ const p = await readPdf(pdfjs, new Uint8Array(fs.readFileSync(path.join(goc, 'kiem-tra/benh_an_mau.pdf')))), r = parseRecord(p.pages), F = r.fields;
  const can = { code: '99990001', name: 'BỆNH NHÂN MẪU', birthYear: '1980', gender: 'Nữ', admissionDate: '2026-12-01', dischargeDate: '2026-12-10', surgeryDate: '2026-12-03', asa: '2', drainStart: '2026-12-04', drainEnd: '2026-12-05', prophylaxis: 'Biofazolin', woundClass: 'Sạch (I)' };
  for (const k in can) bao(F[k].v === can[k], 'PDF mẫu: ' + k, `cần ${can[k]}, ra ${F[k].v}`); await p.task.destroy(); }
// Bệnh án giả cho từng quy tắc
const mk=(notes,proc='Cắt thùy tuyến giáp',extra='')=>['I. HÀNH CHÍNH\nMã YT: 99990001',`PHIẾU PHẪU THUẬT\n- Phẫu thuật/ thủ thuật lúc: 09 giờ ngày 03/12/2026\n- Phương pháp phẫu thuật/ thủ thuật: ${proc}\n- Loại\n${extra}`,'TỜ ĐIỀU TRỊ MS: 36\n'+notes.map(([d,t])=>`${d}/12/2026 07:30 ${t}`).join('\n')];
const T=(name,want,notes,proc,extra)=>{const r=parseRecord(mk(notes,proc,extra)),F=r.fields;const got=[F.woundClass.v,r.cdc.result,F.preOp.v,F.prophylaxis.v,r.postAntibiotics.map(x=>x.name+x.from.slice(8)+'-'+x.to.slice(8)).join(),F.drainStart.v.slice(8),F.drainEnd.v.slice(8)].join('|');bao(got===want,name,`\n  can ${want}\n  ra  ${got}  ${r.cdc.why}`);};
const N='Không nhiễm khuẩn',S='Sạch (I)';
T('khô',`${S}|${N}|||||`,[['04','Vết mổ khô, đau ít']]);
T('không đỏ',`${S}|${N}|||||`,[['04','Vết mổ không đỏ']]);
T('không sưng nề mủ',`${S}|${N}|||||`,[['04','Vết mổ khô, không sưng, nề, không chảy mủ']]);
T('mủ',`|NKVM nông|||||`,[['04','Vết mổ khô'],['06','Vết mổ chảy mủ']]);
T('toác + mủ',`|NKVM sâu|||||`,[['06','Vết mổ toác, có mủ']]);
T('áp xe ổ bụng',`|NKVM cơ quan/khoang|||||`,[['06','CT: áp xe tồn lưu ổ bụng']]);
T('đàm mủ',`${S}|${N}|||||`,[['06','Vết mổ khô. Ho đàm mủ']]);
T('theo dõi NKVM',`${S}|${N}|||||`,[['06','Vết mổ khô. Theo dõi nhiễm khuẩn vết mổ']]);
T('không ghi vết mổ',`||||||`,[['06','Bệnh tỉnh']]);
T('sạch nhiễm ghi rõ',`Sạch - nhiễm (II)|${N}|||||`,[['06','Vết mổ khô']],'Cắt đại tràng','- Loại vết mổ: Sạch - nhiễm\n');
T('3 nhóm KS, DP trùng sau mổ',`${S}|${N}|Ceftriaxon|Oramycin|Oramycin03-05||`,[['01','Viêm\nCeftriaxon 1g\n1g x 2 Lọ'],['03','Soạn mổ\nOramycin 750mg\n750mg x 1 Lọ\n1 lọ x 1 lần TMC trước mổ 30 phút'],['03','Bệnh mổ về khoa, vết mổ khô\nOramycin 750mg\n750mg x 1 Lọ\n1 lọ TMC 16h'],['05','Vết mổ khô\nOramycin 750mg\n750mg x 1 Lọ']]);
T('hoá trị, dị ứng',`${S}|${N}|||||`,[['01','Dị ứng Ceftriaxon'],['05','Vết mổ khô\nBleomycin 15mg\n15mg x 1 Lọ']]);
T('dẫn lưu hết dịch',`${S}|${N}||||04|06`,[['04','Vết mổ khô\nDẫn lưu ra 20 ml/24h'],['06','Vết mổ khô, không còn ra dịch']],undefined,'Đặt dẫn lưu áp lực.');
T('dẫn lưu rút sau hết dịch',`${S}|${N}||||04|06`,[['04','Vết mổ khô\nDẫn lưu ra 20 ml/24h'],['06','Vết mổ khô, dẫn lưu không ra thêm dịch'],['07','Rút dẫn lưu']],undefined,'Đặt dẫn lưu áp lực.');
T('nhận diện Dalbavancin',`${S}|${N}|||Dalbavancin04-04||`,[['04','Vết mổ khô\nDalbavancin 500mg\n500mg x 1 Lọ']]);

// Hậu phẫu và dẫn lưu theo ví dụ của Kiên
{ const nov=(proc,notes)=>mk([],proc).slice(0,1).concat(`PHIẾU PHẪU THUẬT\n- Phẫu thuật/ thủ thuật lúc: 09 giờ ngày 02/09/2026\n- Phương pháp phẫu thuật/ thủ thuật: ${proc}\n- Loại\nĐặt dẫn lưu`,'TỜ ĐIỀU TRỊ MS: 36\n'+notes);
 const chk=(name,want,t)=>{const F=parseRecord(nov('Cắt tuyến vú',t)).fields,g=['postOpStart','postOpEnd','drainStart','drainEnd'].map(k=>F[k].v.slice(5)).join('|');bao(g===want,name,`cần ${want}, ra ${g}`);};
 const a='02/09/2026 12:40 Bệnh tỉnh, sinh hiệu ổn, vết mổ khô, VAS : 3 điểm. Kính chuyển khoa Ngoại ĐCV\n03/09/2026 07:30 Bệnh tỉnh, tiếp xúc tốt, vết mổ khô\ndẫn lưu ra dịch đỏ bầm 20ml/24h\n';
 chk('ví dụ Kiên','09-02|09-19|09-03|09-16',a+'16/09/2026 07:30 Vết mổ khô\nDẫn lưu không ra thêm dịch\n19/09/2026 07:30 Bệnh tỉnh\nVết mổ khô\nChọ ra viện lúc 15h');
 chk('không ghi rút: để trống, không lấy ngày ra viện','09-02|09-19|09-03|',a+'19/09/2026 07:30 Vết mổ khô\nCho ra viện lúc 15h'); }

console.log(sai ? `\nKHÔNG ĐẠT: ${sai} lỗi. Đừng cập nhật app.` : '\nĐẠT TẤT CẢ. Có thể cập nhật app.'); process.exit(sai ? 1 : 0);
