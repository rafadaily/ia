// RAFA.IA (página inicial, Agenda, Finanças, Treino e Saúde) — service worker: sempre busca a versão mais nova no servidor.
// Cada arquivo do próprio site é conferido com o servidor a cada acesso (cache 'no-cache':
// se não mudou, o servidor responde "304" e nada é baixado de novo). A cópia guardada só é
// usada quando não há internet.
// Treino: é usado na academia, então, se o servidor não responder em 2,5 s, abre a cópia guardada
// e avisa a página para trocar pela versão nova quando ela chegar.
const CACHE = 'rafa-ia-v2';
const FIXOS = /\/(treino|saude)\/[^/]+$/;                          // fontes, ícones e bibliotecas: nomes com versão, não mudam
const TREINO = /\/(treino(\.html|\.json|-[a-z]+\.js)|entrada\.js)$/, DO_TREINO = self.location.hostname.startsWith('treino.');   // em treino.rafa.log.br, ele é a própria raiz
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (FIXOS.test(url.pathname)) { e.respondWith(caches.match(req.url).then(r => r || daRede(req))); return; }
  if (TREINO.test(url.pathname) || (DO_TREINO && url.pathname === '/')) { e.respondWith(comPrazo(e, req)); return; }
  e.respondWith(daRede(req).catch(() => guardada(req)));
});
function daRede(req) {
  // Página aberta que manda para outro endereço (ex.: a de outro app): quem segue é o navegador, porque daqui só se busca o próprio site.
  return fetch(req.url, { cache: 'no-cache', credentials: 'same-origin', redirect: req.mode === 'navigate' ? 'manual' : 'follow' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req.url, copy)); }
    return res;
  });
}
const guardada = req => caches.match(req.url, { ignoreSearch: false }).then(r => r || caches.match(req.url, { ignoreSearch: true }));
async function comPrazo(e, req) {
  const copia = await caches.match(req.url), rede = daRede(req);
  if (!copia) return rede.catch(() => guardada(req));
  const r = await Promise.race([rede.catch(() => null), new Promise(ok => setTimeout(ok, 2500))]);
  if (r && r.ok) return r;
  const v = x => x.headers.get('etag') || x.headers.get('last-modified'), antes = v(copia);
  e.waitUntil(rede.then(async n => { if (n.ok && v(n) !== antes) (await self.clients.matchAll({ type: 'window' })).forEach(c => c.postMessage('versao-nova')); }).catch(() => {}));
  return copia;
}
