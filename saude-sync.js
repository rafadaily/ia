/* Rafael Alves · Saúde — conta Google, Firebase, histórico e dados do Garmin.
   Documentos em users/{conta}/data: saude-AAAA-MM (refeições, sono e gasto), saude-cfg (metas, plano, refeições salvas),
   saude-corpo, saude-lab, saude-foto-{id}, saude-hist-AAAA-MM (histórico) e saude-exe-AAAA-MM (exercícios, em comum com a Agenda: regras em exercicios.js).
   Lê também a Agenda (m-AAAA-MM) e o Treino. */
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

window.Banco = (() => {
  const s = { erro: '', salvando: 0, garmin: '', quer, grava, desfaz, entrar, sair, foto, novaFoto, tiraFoto };
  let auth = null, db = null, col = null, un = {}, espera = null, buscando = false, ultima = 0, antigos = false, trouxe = 0;
  const FV = () => firebase.firestore.FieldValue, FP = p => new (firebase.firestore.FieldPath)(...p), hist = t => 'saude-hist-' + t.slice(0, 7);

  /* leitura: cada documento é pedido uma vez e continua atualizado (outro aparelho, o Claude ou o Treino podem mudar) */
  function quer(id) {
    if (!col || un[id]) return;
    un[id] = col.doc(id).onSnapshot({ includeMetadataChanges: true }, x => {
      if (x.metadata.fromCache && !x.metadata.hasPendingWrites && D[id] === undefined) { if (!x.exists) { clearTimeout(espera); espera = setTimeout(() => { if (D['saude-cfg'] === undefined) { s.erro = 'Sem internet no momento.'; redesenha(); } }, 1500); } return; }
      if (D[id] === undefined && x.metadata.fromCache) return;       // só vale depois que o servidor respondeu
      const novo = x.exists ? x.data() : null; if (s.erro === 'Sem internet no momento.') s.erro = '';
      if (D[id] !== undefined && JSON.stringify(D[id]) === JSON.stringify(novo)) return;
      D[id] = novo; redesenha(); if (/^(saude-20|treino-20)/.test(id)) setTimeout(garmin, 400); if (id === 'saude-cfg') setTimeout(inicio, 50);
    }, e => { s.erro = e && e.code === 'permission-denied' ? 'Sem permissão para ler os dados' : 'Não consegui ler os dados'; console.error('Saúde: leitura', id, e && (e.code || e.message)); redesenha(); });
  }

  /* gravação: tudo o que muda junto vai em um único pacote (ou grava tudo, ou nada) */
  function poe(lote, ops) {
    ops.forEach(o => { const v = o.v === null || o.v === undefined ? FV().delete() : o.v, d = {}; let x = d; o.p.slice(0, -1).forEach(k => { x = x[k] = {}; }); x[o.p[o.p.length - 1]] = v; lote.set(col.doc(o.doc), d, { mergeFields: [FP(o.p)] }); });
  }
  function envia(lote) {
    s.salvando++; redesenha();
    return lote.commit().then(() => { s.salvando--; if (/salvar/.test(s.erro)) s.erro = ''; redesenha(); return true; }, e => { s.salvando--; s.erro = e && e.code === 'permission-denied' ? 'Sem permissão para salvar' : 'Não consegui salvar a última alteração'; console.error('Saúde: gravação', e && (e.code || e.message)); toast = null; redesenha(); return false; });
  }
  function registra(ops, txt, semVolta) {
    const em = new Date().toISOString(), id = R.novoId(), a = semVolta ? null : JSON.stringify(ops.map(o => ({ doc: o.doc, p: o.p, v: R.pega(D[o.doc], o.p) ?? null })));
    return { id, mes: em.slice(0, 7), op: { doc: hist(em), p: ['h', id], v: { id, em, por: 'app', txt, ...(a ? { a } : {}) } } };
  }
  function grava(ops, txt, o = {}) {
    if (!col || !ops.length) return; const h = registra(ops, txt), l = db.batch(); poe(l, [...ops, h.op]); envia(l);
    quer(hist(h.op.v.em)); if (!o.quieto) avisa(txt, h.id + '|' + h.mes);
  }
  function desfaz(ref, m) {
    const [id, mes] = m ? [ref, m] : ref.split('|'), todos = Object.keys(D).filter(k => /^saude-hist-/.test(k)).flatMap(k => Object.values((D[k] || {}).h || {})), h = todos.find(x => x.id === id);
    if (!h || h.desf || !h.a || !col) return avisa('Não encontrei esta alteração');
    const p = R.posterior(todos, h); if (p) return avisa('Desfaça antes a mais recente: ' + p.txt);
    const l = db.batch(); poe(l, [...R.antes(h), { doc: 'saude-hist-' + mes, p: ['h', id, 'desf'], v: new Date().toISOString() }]); envia(l); avisa('Desfeito: ' + h.txt);
  }

  /* fotos: um documento para cada uma, pedido só quando aparece na tela */
  function foto(id) { const f = doc('saude-foto-' + id), j = f && f.j; return typeof j === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(j) ? j : ''; }
  function novaFoto(f, j) { if (!col) return; const t = 'Foto de ' + R.dda(f.d) + ' (' + f.lado + ')', h = registra([], t, true), l = db.batch(); D['saude-foto-' + f.id] = { j }; l.set(col.doc('saude-foto-' + f.id), { j }); poe(l, [{ doc: 'saude-corpo', p: ['fotos', f.id], v: f }, h.op]); envia(l); avisa(t); }
  function tiraFoto(id) { if (!col) return; const f = ((D['saude-corpo'] || {}).fotos || {})[id], t = 'Foto excluída' + (f ? ': ' + R.dda(f.d) + ' (' + f.lado + ')' : ''), h = registra([], t, true), l = db.batch(); l.delete(col.doc('saude-foto-' + id)); poe(l, [{ doc: 'saude-corpo', p: ['fotos', id], v: null }, h.op]); envia(l); avisa(t); }

  /* Garmin: gasto e sono de cada dia, e as calorias dos treinos que ainda não têm. O que foi digitado (ou enviado pelo Claude) não é trocado. */
  async function pede(rota, de, ate) {
    const r = await fetch(SERVIDOR + rota + '?de=' + de + '&ate=' + ate, { headers: { authorization: 'Bearer ' + await auth.currentUser.getIdToken() }, cache: 'no-store' }), j = await r.json().catch(() => null);
    if (!r.ok || !j) { s.garmin = j && j.erro === 'chave' ? 'chave' : 'falha'; return null; } s.garmin = j.configurado ? 'ok' : 'sem'; return j.configurado ? j : null;
  }
  /* primeira visita: a altura e as metas combinadas vêm do servidor pessoal, porque este código é público */
  async function inicio() {
    const c = D['saude-cfg']; if (c === undefined || (c && c.alt && c.metas) || trouxe > 4) return; trouxe++;
    try { const r = await fetch(SERVIDOR + '/saude/inicio', { headers: { authorization: 'Bearer ' + await auth.currentUser.getIdToken() }, cache: 'no-store' }), j = r.ok ? await r.json() : null, e = D['saude-cfg'] || {}; if (!j || !col) return; const ops = ['alt', 'metas'].filter(k => j[k] && !e[k]).map(k => ({ doc: 'saude-cfg', p: [k], v: j[k] })); if (ops.length) { const l = db.batch(); poe(l, ops); envia(l); } } catch (e) {}
  }
  async function garmin() {
    if (!auth || !auth.currentUser || !col || buscando || navigator.onLine === false || document.hidden) return;
    inicio();
    const h = hoje(), ini = [soma(h, -6), INI].sort()[1], ms = R.meses(ini, h); if (ms.some(m => D['saude-' + m] === undefined)) { ms.forEach(m => quer('saude-' + m)); return; }
    if (Date.now() - ultima < (s.garmin === 'sem' || s.garmin === 'chave' ? 6e5 : 180000)) return;
    buscando = true; ultima = Date.now(); const eu = col;
    try {
      const ops = [], dias = async (de, ate) => {
        const j = await pede('/saude/garmin', de, ate); if (!j || col !== eu) return !!j;
        (j.dias || []).forEach(x => {
          if (!R.valida(x.d) || x.d < INI || x.d > h || D['saude-' + mesDe(x.d)] === undefined) return; const a = ((D['saude-' + mesDe(x.d)] || {}).dia || {})[x.d] || {}, meu = v => v && v.por && v.por !== 'garmin', id = 'saude-' + mesDe(x.d);
          if (x.gas > 0 && !meu(a.gas) && (!a.gas || a.gas.v !== x.gas)) ops.push({ doc: id, p: ['dia', x.d, 'gas'], v: { v: x.gas, por: 'garmin' } });
          if (x.son && x.son.seg > 0 && !meu(a.son)) { const v = { seg: x.son.seg, nota: x.son.nota ?? null, prof: x.son.prof ?? null, ini: x.son.ini || '', fim: x.son.fim || '', por: 'garmin' }; if (!a.son || ['seg', 'nota', 'prof', 'ini', 'fim'].some(k => (a.son[k] ?? null) !== v[k])) ops.push({ doc: id, p: ['dia', x.d, 'son'], v }); }
        }); return true;
      };
      if (await dias(ini, h)) {
        if (!antigos && ini > INI) {                                 // uma vez por visita: completa dias mais antigos que ficaram sem dado (até 84)
          antigos = true; const de = [soma(h, -90), INI].sort()[1], m2 = R.meses(de, h); m2.forEach(m => quer('saude-' + m)); await new Promise(r => setTimeout(r, 2500));
          const falta = []; for (let d = de; d < ini; d = soma(d, 1)) { const m = D['saude-' + mesDe(d)]; if (m === undefined) continue; const a = ((m || {}).dia || {})[d] || {}; if (!a.gas || !a.son) falta.push(d); }
          for (let i = 0; i < falta.length;) { const de1 = falta[i], ate1 = [soma(de1, 27), falta[falta.length - 1]].sort()[0]; if (!await dias(de1, ate1)) break; while (i < falta.length && falta[i] <= ate1) i++; }
        }
        ops.push(...await calorias(h));
      }
      if (ops.length && col === eu) for (let i = 0; i < ops.length; i += 200) { const l = db.batch(); poe(l, ops.slice(i, i + 200)); envia(l); }
    } catch (e) { s.garmin = s.garmin === 'ok' ? 'ok' : 'falha'; }
    finally { buscando = false; redesenha(); }
  }
  async function calorias(h) {
    const T0 = treinos(0), lim = soma(h, -30), f = T0.filter(r => r.d >= lim && (!r.cal || (R.tipo(r) === 'car' && r.gar && !r.gi && !r.ini))); if (!f.length) return [];
    const j = await pede('/treino/garmin', soma(f[0].d, -1), h); if (!j) return []; const usadas = new Set(T0.flatMap(x => x.gar || [])), ops = [], hr = t => R.hora(t);
    f.forEach(x => {
      const m = x.cal ? { gar: x.gar } : TR.casar(x, j.atividades, usadas); if (!m) return; m.gar.forEach(g => usadas.add(g)); const id = 'treino-' + mesDe(x.d), p = ['itens', x.id], at = j.atividades.filter(a => m.gar.includes(a.id));
      if (!x.cal) ops.push({ doc: id, p: [...p, 'cal'], v: m.cal }, { doc: id, p: [...p, 'gar'], v: m.gar }, ...(m.fc ? [{ doc: id, p: [...p, 'fc'], v: m.fc }] : []));
      if (R.tipo(x) === 'car' && !x.ini && at.length) { const a = Math.min(...at.map(y => y.inicio)), b = Math.max(...at.map(y => y.inicio + (y.total || y.seg) * 1000)); ops.push({ doc: id, p: [...p, 'gi'], v: hr(a) }, { doc: id, p: [...p, 'gf'], v: hr(b) }); }
    }); return ops;
  }

  async function entrar() {
    if (!auth) return; msgLogin = ''; const p = new firebase.auth.GoogleAuthProvider();
    try { await auth.signInWithPopup(p); }
    catch (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) { try { await auth.signInWithRedirect(p); return; } catch (e2) { e = e2; } }
      if (e && e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') { msgLogin = e.code === 'auth/network-request-failed' ? 'Sem internet no momento. Tente de novo.' : 'Não foi possível entrar: ' + (e.message || e.code); render(); }
    }
  }
  function sair() { if (auth) ENTRADA.sair(() => auth.signOut()); }

  setTimeout(() => {
    if (typeof firebase === 'undefined') { conta = false; msgLogin = 'Abra com internet para entrar.'; render(); return; }
    firebase.initializeApp(FIREBASE_CONFIG); auth = firebase.auth(); db = firebase.firestore(); try { db.settings({ ignoreUndefinedProperties: true, merge: true }); } catch (e) {}
    auth.onAuthStateChanged(u => {
      Object.values(un).forEach(f => f()); un = {}; col = null; Object.keys(D).forEach(k => delete D[k]); dl = null; toast = null; s.erro = ''; antigos = false; ultima = 0; trouxe = 0;
      if (!u) { conta = null; render(); ENTRADA.busca(() => { conta = false; render(); }); return; } ENTRADA.confere();
      conta = true; msgLogin = ''; col = db.collection('users').doc(u.uid).collection('data'); render(); garmin();
    });
  }, 0);
  const acorda = () => { if (!document.hidden) garmin(); };
  document.addEventListener('visibilitychange', acorda); addEventListener('online', acorda); setInterval(acorda, 60000);
  return s;
})();
rota();
