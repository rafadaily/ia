/* Rafael Alves · login único. Em rafa.log.br, só a página inicial (inicio.html) pede login; agenda., financas., saude. e treino.
   recebem dela a sessão. Cada endereço tem o próprio armazenamento, então o app pergunta por uma página invisível
   (sessao.html, na página inicial), que só responde a esses quatro. Sem sessão, leva à página inicial, que devolve ao app depois
   do login. Sair em um app sai de todos. Nos outros endereços (github.io e workers.dev), cada app mostra o próprio login, como antes.
   Uso: ENTRADA.busca(telaDeLogin) quando não há conta; ENTRADA.confere() quando há; ENTRADA.sair(comoAntes). */
const ENTRADA = (() => {
  const m = /^(agenda|financas|saude|treino)\.rafa\.log\.br$/.exec(location.hostname);
  if (!m) return { busca: tela => tela(), confere() {}, sair: antes => antes() };
  const CASA = 'https://rafa.log.br', aqui = location.href, G = localStorage, V = sessionStorage, ha = k => Date.now() - (+V.getItem(k) || 0);
  const instalado = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;   // na tela de início do iPhone: não sai do app para entrar
  let ocupada = false;

  /* pergunta à página inicial: { u: sessão ou null, saiu: quando saiu }. Sem resposta em 6 s (sem internet): null */
  const pede = o => new Promise(ok => {
    const q = document.createElement('iframe'); q.style.display = 'none'; q.setAttribute('aria-hidden', 'true');
    const fim = r => { clearTimeout(t); removeEventListener('message', ouve); q.remove(); ok(r); }, t = setTimeout(() => fim(null), 6000);
    const ouve = e => { if (e.source === q.contentWindow && e.origin === CASA && e.data && e.data.rafa === 'sessao') fim(e.data); };
    addEventListener('message', ouve); q.onload = () => q.contentWindow.postMessage({ rafa: o }, CASA);
    q.src = CASA + '/sessao.html'; document.documentElement.appendChild(q);
  });

  async function busca(tela) {
    if (ocupada) return; ocupada = true;
    const deve = G.getItem('deveSair'), r = await pede(deve ? 'sair' : 'quem'); if (r && deve) G.removeItem('deveSair');
    if (r && r.u && ha('veio') > 15000) {                              // guarda a sessão onde o Firebase a procura e abre de novo, já com a conta
      G.setItem('firebase:authUser:' + firebase.app().options.apiKey + ':[DEFAULT]', JSON.stringify(r.u)); G.setItem('entrou', Date.now()); V.setItem('veio', Date.now());
      history.replaceState(null, '', aqui); location.reload(); return;
    }
    ocupada = false;
    if (!r || r.u || instalado || ha('foi') < 10000) return tela();     // sem resposta, ou a ida à página inicial não resolveu: login aqui mesmo
    ocupada = true; V.setItem('foi', Date.now()); location.replace(CASA + '/?app=' + m[1]);
  }

  /* com a conta aberta: se saiu por outro app (ou trocou de conta) depois de entrar aqui, sai também */
  function confere() {
    if (!G.getItem('entrou')) G.setItem('entrou', Date.now());
    setTimeout(async () => {
      const a = firebase.auth(), r = ocupada ? null : await pede('quem'); if (!r || ocupada || !a.currentUser) return;
      if (r.saiu > +G.getItem('entrou') || (r.u && r.u.uid !== a.currentUser.uid)) { G.removeItem('entrou'); a.signOut(); }
    }, 2500);
  }

  async function sair() {
    if (ocupada) return; ocupada = true;
    if (!await pede('sair')) G.setItem('deveSair', '1');               // sem internet: avisa a página inicial na próxima vez
    G.removeItem('entrou'); await firebase.auth().signOut(); location.replace(CASA + '/');
  }
  return { busca, confere, sair };
})();
