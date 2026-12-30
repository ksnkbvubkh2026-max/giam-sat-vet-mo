// Máy chủ xem trước (AI Studio, hoặc chạy trên máy): npm run dev. App thật không dùng file này.
// Thư viện nặng không nằm trong mã nguồn, nên lấy từ app đang chạy.
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const goc = path.dirname(fileURLToPath(import.meta.url)), APP = 'https://ksnkbvubkh2026-max.github.io/giam-sat-vet-mo/';
const loai = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const nho = new Map();
http.createServer(async (q, r) => {
  try {
    const f = path.posix.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html', p = path.join(goc, f);
    if (f.split('/').some(x => x.startsWith('.')) || !p.startsWith(goc + path.sep)) throw 0;
    let d;
    if (fs.existsSync(p) && fs.statSync(p).isFile()) d = fs.readFileSync(p);
    else if (/^vendor\/[\w.-]+$/.test(f)) { if (!nho.has(f)) { const k = await fetch(APP + f); if (!k.ok) throw 0; nho.set(f, Buffer.from(await k.arrayBuffer())); } d = nho.get(f); }
    else throw 0;
    r.writeHead(200, { 'Content-Type': loai[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d);
  } catch { r.writeHead(404); r.end('Không có'); }
}).listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('Xem trước: http://localhost:' + (process.env.PORT || 3000)));
