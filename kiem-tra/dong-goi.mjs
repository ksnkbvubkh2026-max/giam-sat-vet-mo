// Gom đúng các file app cần (ghi trong sw.js) vào _site để đăng lên.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const goc = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), ra = path.join(goc, '_site');
const can = [...fs.readFileSync(path.join(goc, 'sw.js'), 'utf8').matchAll(/'([\w./-]+\.\w+)'/g)].map(m => m[1]);
fs.rmSync(ra, { recursive: true, force: true });
for (const f of [...new Set([...can, 'sw.js', 'vendor/tesseract-core-lstm.wasm.js', 'vendor/LICENSE-pdfjs', 'vendor/LICENSE-tesseract.md'])]) { fs.mkdirSync(path.dirname(path.join(ra, f)), { recursive: true }); fs.copyFileSync(path.join(goc, f), path.join(ra, f)); }
console.log('Đã gom', can.length, 'file');
