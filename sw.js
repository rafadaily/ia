// RAFA.IA (Escala e Finanças) — service worker: sempre busca a versão mais nova no servidor.
// Cada arquivo do próprio site é conferido com o servidor a cada acesso (cache 'no-cache':
// se não mudou, o servidor responde "304" e nada é baixado de novo). A cópia guardada só é
// usada quando não há internet.
const CACHE = 'rafa-ia-v2';
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
    if (res.redirected && req.mode === 'navigate') return Response.redirect(res.url, 302);
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req.url, copy)); }
    return res;
  }).catch(() => caches.match(req.url, { ignoreSearch: false }).then(r => r || caches.match(req.url, { ignoreSearch: true }))));
});
