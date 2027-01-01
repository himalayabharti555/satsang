/* Satsang offline: opens instantly from the saved copy; fresh content is fetched in the background and shows on the next open. */
const V = 42, C = 'satsang-v' + V;
const SHELL = ['./', 'index.html', 'data.js', 'data2.js', 'daily.js', 'photos.js', 'quiz.js', 'quiz2.js', 'say.js', 'voice/list.js', 'sync.js', 'manifest.webmanifest', 'circle-180.png', 'circle-192.png', 'circle-512.png', 'circle-64.png', 'img/home-b.jpg', 'img/home-s.jpg', 'img/home-m.jpg', 'img/home-h.jpg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).catch(() => {})); self.skipWaiting() });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('satsang-') && k !== C && k !== 'satsang-img2').map(k => caches.delete(k)))).then(() => self.clients.claim())) });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const own = u.origin === location.origin && u.pathname.startsWith(new URL('./', location).pathname);
  const font = u.hostname.endsWith('fonts.googleapis.com') || u.hostname.endsWith('fonts.gstatic.com') || u.hostname === 'www.gstatic.com';
  if (!own && !font) return;
  if (own && /(credits|founder|privacy|terms)\.html$/.test(u.pathname)) return;
  if (own && /\.mp3$/.test(u.pathname)) return;
  if (own && u.pathname.includes('/img/')) { e.respondWith(caches.open('satsang-img2').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r }))); return }
  const key = e.request.mode === 'navigate' || (own && /(\/|index\.html)$/.test(u.pathname)) ? 'index.html'
            : (own && /data\.js$/.test(u.pathname)) ? 'data.js' : (own && /data2\.js$/.test(u.pathname)) ? 'data2.js' : (own && /daily\.js$/.test(u.pathname)) ? 'daily.js' : (own && /photos\.js$/.test(u.pathname)) ? 'photos.js' : (own && /quiz\.js$/.test(u.pathname)) ? 'quiz.js' : (own && /quiz2\.js$/.test(u.pathname)) ? 'quiz2.js' : (own && /sync\.js$/.test(u.pathname)) ? 'sync.js' : (own && /say\.js$/.test(u.pathname)) ? 'say.js' : (own && /voice\/list\.js$/.test(u.pathname)) ? 'voice/list.js' : e.request;
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true });
    const src = typeof key === 'string' ? new URL(key, location).href : e.request;
    const net = fetch(src, { cache: 'no-cache' }).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(key, r.clone()); return r });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit }
    return net;
  }));
});
