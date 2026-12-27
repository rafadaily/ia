/* Rafael Alves · endereço próprio de cada app (Cloudflare Workers).
   O mesmo código atende escala., financas. e saude.: o app é escolhido pelo começo do endereço. Os arquivos vêm sempre do site
   publicado no GitHub, conferidos a cada acesso (sem cópia guardada na Cloudflare: 'no-store'), então uma mudança lá aparece
   aqui sem publicar nada de novo.
   Só entrega os arquivos do site, que já são públicos: login e dados continuam no Firebase. */
const SITE = 'https://rafadaily.github.io/ia';
const PAG = { escala: '/index.html', financas: '/financas.html', saude: '/saude.html' };
const ICONE = { escala: ['/icones/escala-192.png', '/icones/escala-apple-180.png'], financas: ['/icones/financas-192.png', '/icones/financas-apple-180.png'], saude: ['/saude/icon-192.png', '/saude/apple-touch-icon.png'] };
const PASSA = ['content-type', 'last-modified'];

export default { async fetch(req) {
  const url = new URL(req.url), i = url.hostname.indexOf('.'), app = url.hostname.slice(0, i), resto = url.hostname.slice(i) + (url.port ? ':' + url.port : '');
  if (!PAG[app]) return new Response('Endereço desconhecido', { status: 404 });
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
  const vai = para => new Response(null, { status: 302, headers: { location: para, 'cache-control': 'no-store' } });
  let p = url.pathname;
  const outro = Object.keys(PAG).find(a => a !== app && PAG[a] === p); if (outro) return vai(url.protocol + '//' + outro + resto + '/' + url.search);   // página de outro app: vai para o endereço dele
  if (p === '/treino.html') return vai(SITE + p + url.search);                       // o Treino continua no endereço original
  if (p === '/') p = PAG[app];
  if (p === '/favicon.ico') p = ICONE[app][0]; else if (/^\/apple-touch-icon(-precomposed)?(-\d+x\d+)?(-precomposed)?\.png$/.test(p)) p = ICONE[app][1];
  const h = new Headers(); ['if-none-match', 'if-modified-since', 'accept'].forEach(k => { const v = req.headers.get(k); if (v) h.set(k, v); });
  let r; try { r = await fetch(SITE + p + url.search, { method: req.method, headers: h, cache: 'no-store' }); } catch (e) { return new Response('Sem resposta do site. Tente de novo em instantes.', { status: 502, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } }); }
  const s = new Headers({ 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' });
  PASSA.forEach(k => { const v = r.headers.get(k); if (v) s.set(k, v); });
  const et = r.headers.get('etag'); if (et) s.set('etag', 'W/' + et.replace(/^W\//, ''));   // sempre a mesma forma: a página compara versões por aqui
  return new Response(r.status === 304 || req.method === 'HEAD' ? null : r.body, { status: r.status, headers: s });
} };
