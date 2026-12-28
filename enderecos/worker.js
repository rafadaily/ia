/* Rafael Alves · endereço próprio de cada app (Cloudflare Workers).
   O mesmo código atende rafa.log.br (página inicial, com o login de todos) e agenda., financas., saude. e treino.: o app é
   escolhido pelo começo do endereço. Os endereços antigos (escala., financas. e saude. em workers.dev) levam aos novos quando
   MUDOU for true. Os arquivos vêm sempre do site publicado no GitHub, conferidos a cada acesso (sem cópia guardada na
   Cloudflare: 'no-store'), então uma mudança lá aparece aqui sem publicar nada de novo.
   Só entrega os arquivos do site, que já são públicos: login e dados continuam no Firebase. */
const SITE = 'https://rafadaily.github.io/ia', NOVO = 'rafa.log.br', MUDOU = false;
const APP = { agenda: 'escala', escala: 'escala', financas: 'financas', saude: 'saude', treino: 'treino' };   // começo do endereço -> app
const PAG = { inicio: '/inicio.html', escala: '/index.html', financas: '/financas.html', saude: '/saude.html', treino: '/treino.html' };
const ICONE = { inicio: ['/dashboard/icon-192.png', '/dashboard/apple-touch-icon.png'], treino: ['/treino/icon-192.png', '/treino/apple-touch-icon.png'], escala: ['/icones/escala-192.png', '/icones/escala-apple-180.png'], financas: ['/icones/financas-192.png', '/icones/financas-apple-180.png'], saude: ['/saude/icon-192.png', '/saude/apple-touch-icon.png'] };
const PASSA = ['content-type', 'last-modified'];

export default { async fetch(req) {
  const url = new URL(req.url), i = url.hostname.indexOf('.'), raiz = url.hostname === NOVO, comeco = raiz ? '' : url.hostname.slice(0, i), app = raiz ? 'inicio' : APP[comeco], antigo = url.hostname.endsWith('.workers.dev');
  const resto = url.hostname.slice(i) + (url.port ? ':' + url.port : ''), nome = a => a === 'escala' && !antigo ? 'agenda' : a;
  if (!app) return new Response('Endereço desconhecido', { status: 404 });
  if (url.protocol === 'http:' && url.hostname.endsWith(NOVO)) return new Response(null, { status: 301, headers: { location: 'https://' + url.host + url.pathname + url.search } });   // digitado sem https
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
  const vai = para => new Response(null, { status: 302, headers: { location: para, 'cache-control': 'no-store' } });
  let p = url.pathname;
  if (antigo && MUDOU) return vai('https://' + (app === 'escala' ? 'agenda' : app) + '.' + NOVO + (Object.values(PAG).includes(p) ? '/' : p) + url.search);
  const outro = Object.keys(PAG).find(a => a !== app && PAG[a] === p); if (outro === 'inicio') return vai('https://' + NOVO + '/' + url.search);
  if (outro === 'treino' && antigo) return vai(SITE + p + url.search);                // nos endereços antigos, o Treino continua no original
  if (outro) return vai(url.protocol + '//' + nome(outro) + (raiz ? '.' + url.host : resto) + '/' + url.search);   // página de outro app: vai para o endereço dele
  if (p === '/') p = PAG[app];
  if (p === '/favicon.ico') p = ICONE[app][0]; else if (/^\/apple-touch-icon(-precomposed)?(-\d+x\d+)?(-precomposed)?\.png$/.test(p)) p = ICONE[app][1];
  const h = new Headers(); ['if-none-match', 'if-modified-since', 'accept'].forEach(k => { const v = req.headers.get(k); if (v) h.set(k, v); });
  let r; try { r = await fetch(SITE + p + url.search, { method: req.method, headers: h, cache: 'no-store' }); } catch (e) { return new Response('Sem resposta do site. Tente de novo em instantes.', { status: 502, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } }); }
  const s = new Headers({ 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' }); if (!antigo) s.set('content-security-policy', "frame-ancestors 'self' https://" + NOVO + ' https://*.' + NOVO);   // só os próprios apps podem abrir estas páginas dentro deles (login único)
  PASSA.forEach(k => { const v = r.headers.get(k); if (v) s.set(k, v); });
  const et = r.headers.get('etag'); if (et) s.set('etag', 'W/' + et.replace(/^W\//, ''));   // sempre a mesma forma: a página compara versões por aqui
  return new Response(r.status === 304 || req.method === 'HEAD' ? null : r.body, { status: r.status, headers: s });
} };
