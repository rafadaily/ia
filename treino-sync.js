/* Rafael Alves · Treino — conta Google, Firebase, calorias do Garmin e leitura de imagens.
   Tudo é gravado primeiro no aparelho; daqui segue ao Firebase quando houver internet.
   Registros: users/{conta}/data/treino-AAAA-MM   Cargas e preferências: users/{conta}/data/treino-cfg */
'use strict';
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBHKimiW25czdXMVLgg4NErrLmvvOTl1XM',
  authDomain: 'rafadaily-ia.firebaseapp.com',
  projectId: 'rafadaily-ia',
  storageBucket: 'rafadaily-ia.firebasestorage.app',
  messagingSenderId: '410799341843',
  appId: '1:410799341843:web:0e61b2d206d67cfdfc5ae6'
};
// Servidor pessoal na Cloudflare: confere o login e consulta o Garmin. A chave do Garmin só existe lá.
const SERVIDOR = 'https://conector.dr-rafaeldourado.workers.dev';

window.Sync = (() => {
  const s = { erro: '', lento: false, garmin: '', entrar, envia, calorias, leImagem };
  let auth = null, col = null, un = [], enviando = false, buscando = false, ultima = 0, repete = null;

  /* fila do aparelho → Firebase (repetir um envio não duplica nada: cada registro tem o próprio número) */
  async function envia() {
    if (enviando || !col || !L || !L.fila.length) return;
    enviando = true; const uid = L.uid, demora = setTimeout(() => { s.lento = true; render(); }, 8000);
    try {
      while (L && L.uid === uid && L.fila.length) {
        const op = L.fila[0]; let t;
        await Promise.race([col.doc(op.doc).set(op.d, { merge: true }), new Promise((_, n) => { t = setTimeout(() => n({ code: 'sem-resposta' }), 25000); })]).finally(() => clearTimeout(t));
        L.fila = L.fila.filter(o => o.id !== op.id); Loja.grava();
      }
      s.erro = ''; s.lento = false;
    } catch (e) {
      s.lento = true; s.erro = e && e.code === 'permission-denied' ? 'Sem permissão para salvar' : '';
      if (e && e.code !== 'sem-resposta') console.error('Treino: falha ao salvar', e && (e.code || e.message));
      clearTimeout(repete); repete = setTimeout(envia, 30000);
    }
    clearTimeout(demora); enviando = false; render();
  }

  /* calorias: pede as atividades do relógio ao servidor e encontra a de cada treino pelo horário */
  async function calorias(ja) {
    if (!auth || !auth.currentUser || !L || buscando || navigator.onLine === false || document.hidden) return;
    const h = T.dia(), lim = T.somaDias(h, -30), todos = Object.values(L.meses).flatMap(m => Object.values(m)).filter(r => r && r.d);
    const faltam = todos.filter(r => !r.cal && r.d >= lim).sort((a, b) => a.d < b.d ? -1 : 1), aberto = st.fim && !st.fim.cal;
    if (!faltam.length && !aberto) return;
    const intervalo = s.garmin === 'sem' || s.garmin === 'chave' ? 6e5 : ja ? 4000 : aberto ? 30000 : 180000;
    if (Date.now() - ultima < intervalo) return;
    buscando = true; ultima = Date.now();
    try {
      const de = T.somaDias([...faltam.map(r => r.d), ...(aberto ? [st.fim.d] : [])].sort()[0], -1), t = await auth.currentUser.getIdToken();
      const r = await fetch(SERVIDOR + '/treino/garmin?de=' + de + '&ate=' + h, { headers: { authorization: 'Bearer ' + t }, cache: 'no-store' }), j = await r.json().catch(() => null);
      if (!r.ok || !j) { s.garmin = j && j.erro === 'chave' ? 'chave' : 'falha'; return; }
      if (!j.configurado) { s.garmin = 'sem'; return; }
      s.garmin = 'ok';
      const usadas = new Set(todos.flatMap(x => x.gar || []));
      faltam.forEach(x => { const m = T.casar(x, j.atividades, usadas); if (!m) return; m.gar.forEach(g => usadas.add(g)); aplica({ doc: 'treino-' + x.d.slice(0, 7), d: { itens: { [x.id]: { cal: m.cal, gar: m.gar, fc: m.fc } } } }); });
      if (st.fim && !st.fim.cal) { const m = T.casar(registro(), j.atividades, usadas); if (m) st.fim = { ...st.fim, cal: m.cal, gar: m.gar, fc: m.fc }; }
      Loja.grava(); envia();
    } catch (e) { s.garmin = s.garmin || 'falha'; }
    finally { buscando = false; render(); }
  }

  /* distância e tempo lidos na imagem pelo servidor (a imagem não é guardada) */
  async function leImagem(jpeg) {
    if (!auth || !auth.currentUser || !jpeg) return null;
    const r = await fetch(SERVIDOR + '/treino/imagem', { method: 'POST', headers: { authorization: 'Bearer ' + await auth.currentUser.getIdToken(), 'content-type': 'image/jpeg' }, body: jpeg, cache: 'no-store', signal: AbortSignal.timeout(40000) });
    return r.ok ? r.json() : null;
  }

  async function entrar() {
    if (!auth) return; msgLogin = '';
    const p = new firebase.auth.GoogleAuthProvider();
    try { await auth.signInWithPopup(p); }
    catch (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) { try { await auth.signInWithRedirect(p); return; } catch (e2) { e = e2; } }
      if (e && e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') { msgLogin = e.code === 'auth/network-request-failed' ? 'Sem internet no momento. Tente de novo.' : 'Não foi possível entrar: ' + (e.message || e.code); render(); }
    }
  }

  function ouve(db, uid) {
    col = db.collection('users').doc(uid).collection('data');
    const m = T.dia().slice(0, 7), ant = T.somaDias(m + '-01', -1).slice(0, 7);
    un = ['treino-cfg', 'treino-' + m, 'treino-' + ant].map(id => col.doc(id).onSnapshot({ includeMetadataChanges: true }, x => {
      if (x.metadata.fromCache) return;   // só vale o que veio do servidor; sem internet, vale o aparelho
      recebe(id, x.exists ? x.data() : null); if (id !== 'treino-cfg') calorias();
    }, e => { s.erro = e && e.code === 'permission-denied' ? 'Sem permissão para ler os dados' : ''; render(); }));
    envia();
  }

  (() => {
    if (typeof firebase === 'undefined') { if (!L) { conta = false; msgLogin = 'Abra com internet para entrar pela primeira vez.'; } render(); return; }
    firebase.initializeApp(FIREBASE_CONFIG); auth = firebase.auth();
    const db = firebase.firestore(); try { db.settings({ ignoreUndefinedProperties: true, merge: true }); } catch (e) {}
    auth.onAuthStateChanged(u => {
      un.forEach(f => f()); un = []; col = null;
      if (!u) { const tela = () => { conta = false; render(); }; if (L && emUso()) tela(); else ENTRADA.busca(tela); return; } ENTRADA.confere();   // no meio de um treino, não sai da tela
      conta = true; msgLogin = ''; if (!L || L.uid !== u.uid) { usar(u.uid); Loja.grava(); }
      render(); ouve(db, u.uid); calorias();
    });
  })();
  const acorda = () => { if (!document.hidden) { envia(); calorias(); } };
  document.addEventListener('visibilitychange', acorda); window.addEventListener('online', acorda);
  setInterval(acorda, 30000);
  return s;
})();

/* cópia completa no aparelho, para abrir sem internet */
if ('serviceWorker' in navigator && 'caches' in window) {
  navigator.serviceWorker.ready.then(async () => {
    const c = await caches.open('rafa-ia-v2');
    const l = [location.origin + location.pathname, ...[...document.scripts].map(x => x.src).filter(x => x && new URL(x).origin === location.origin),
      ...['treino.json', 'treino/icon-192.png', 'treino/inter-400.woff2', 'treino/inter-500.woff2', 'treino/inter-600.woff2', 'treino/inter-700.woff2', 'treino/grotesk-600.woff2', 'treino/grotesk-700.woff2'].map(x => new URL(x, location.href).href)];
    for (const u of l) if (!(await c.match(u))) await c.add(u).catch(() => {});
  }).catch(() => {});
  // abriu com a cópia do aparelho porque a internet demorou, e havia versão nova: troca assim que nada estiver em uso
  let nova = false;
  const troca = () => { const e = document.activeElement; if (nova && !emUso() && !document.querySelector('[role="dialog"]') && !(e && e.nodeName === 'INPUT')) location.reload(); };
  navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'versao-nova') { nova = true; troca(); } });
  setInterval(troca, 5000);
}
