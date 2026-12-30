// Có mạng thì lấy bản mới nhất, mất mạng hoặc mạng chậm thì dùng bản đã lưu. Sửa app không cần sửa file này.
const V = 'vetmo-2', CODE = ['./', 'index.html', 'style.css', 'app.js', 'reader.js', 'quy-tac.js', 'manifest.webmanifest'];
const FIXED = ['icon.svg', 'icon-192.png', 'icon-512.png', 'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs', 'vendor/tesseract.esm.min.js', 'vendor/worker.min.js', 'vendor/tesseract-core-simd-lstm.wasm.js', 'vendor/eng.traineddata'];
const url = f => new URL(f, self.registration.scope).href;
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll([...CODE, ...FIXED].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('vetmo-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = u.origin + u.pathname, saved = () => caches.match(key, { cacheName: V });
  if (!CODE.some(f => url(f) === key)) return e.respondWith(saved().then(r => r || fetch(e.request)));
  const net = fetch(key, { cache: 'no-cache' }).then(async r => { if (!r.ok) throw 0; const c = await caches.open(V); await c.put(key, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(new Promise(ok => { const t = setTimeout(async () => { const r = await saved(); if (r) ok(r); }, 2500); net.then(r => { clearTimeout(t); ok(r); }, async () => { clearTimeout(t); ok(await saved() || Response.error()); }); }));
});
