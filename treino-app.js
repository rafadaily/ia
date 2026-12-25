/* Rafael Alves · Treino — telas. O que está em andamento fica salvo no aparelho a cada toque:
   fechar o app, bloquear o celular ou ficar sem internet não perde nada. */
'use strict';
const T = TREINO;
const $ = id => document.getElementById(id);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- dados no aparelho ---------- */
const ZERO_SES = () => ({ ses: null, rep: null, base: null, reg: {}, cg: {}, mais: {}, add: [], novosS: {}, sai: [], ab: 0, sel: 0, conf: false, nx: null, outro: false, ov: '' });
const ZERO_CAR = () => ({ dist: '', tempo: '', ativ: '', oIni: '', oDur: '' });
const ZERO_ST = () => ({ tela: 'inicio', wk: 'IA', box: null, fim: null, desc: false, pk: null, ...ZERO_SES(), ...ZERO_CAR() });
const Loja = {
  chave: uid => 'treino:' + uid,
  uid() { try { return localStorage.getItem('treino:uid'); } catch (e) { return null; } },
  abre(uid) {
    let o = null; try { o = JSON.parse(localStorage.getItem(this.chave(uid))); } catch (e) {}
    return { uid, cfg: { ...T.cfgVazia(), ...(o && o.cfg) }, meses: (o && o.meses) || {}, fila: (o && o.fila) || [], st: { ...ZERO_ST(), ...(o && o.st) }, em: (o && o.em) || 0 };
  },
  grava() { if (!L) return; L.em = Date.now(); try { localStorage.setItem('treino:uid', L.uid); localStorage.setItem(this.chave(L.uid), JSON.stringify(L)); } catch (e) {} }
};
let L = null, st = ZERO_ST(), toast = null, foto = null, leitura = '', entrando = false, msgLogin = '', conta = null;   // conta: null = ainda conferindo o login

function usar(uid) {   // abre os dados da conta neste aparelho
  L = Loja.abre(uid); st = L.st;
  const ativo = st.ses || st.box || st.fim;
  if (!ativo && Date.now() - L.em > 10 * 6e4) Object.assign(st, ZERO_ST());   // sem nada em andamento, reabre na página inicial
  Object.assign(st, { pk: null, desc: false, conf: false });
}
const emUso = () => !!(st.ses || st.box || st.fim || st.nx || st.pk || st.dist || st.tempo || st.ativ || foto);
const pending = { get size() { return emUso() ? 1 : 0; } };   // atualizacao.js só recarrega a página quando isto é zero

function S(o) { Object.assign(st, o); Loja.grava(); render(); }

/* ---------- ícones ---------- */
const svg = (t, vb, sw, corpo, cor) => `<svg width="${t}" height="${t}" viewBox="0 0 ${vb} ${vb}" stroke-width="${sw}"${cor ? ` style="color:${cor}"` : ''} aria-hidden="true">${corpo}</svg>`;
const I = {
  boxe: '<path d="M17 33.5C13 30 9.5 25 9.5 18.5 9.5 11 15.5 6 23.5 6h4C35 6 40.5 10.8 40.5 17.5c0 6-3 10.5-7.5 13.5v2.5z"/><path d="M15.5 33.5h19a1.5 1.5 0 0 1 1.5 1.5v5a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2v-5a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M10 20.5c3 2.8 6.5 4 10.5 4H26a3.8 3.8 0 0 0 0-7.6h-6"/>',
  mus: '<path d="M18.5 24h11M3.5 24h3M41.5 24h3"/><rect x="12.5" y="12.5" width="6" height="23" rx="2.4"/><rect x="29.5" y="12.5" width="6" height="23" rx="2.4"/><rect x="6.5" y="17" width="6" height="14" rx="2.4"/><rect x="35.5" y="17" width="6" height="14" rx="2.4"/>',
  cardio: '<path d="M24 41 8.700 25.700a9.800 9.800 0 0 1 13.900-13.900L24 13.200l1.400-1.400a9.800 9.800 0 0 1 13.900 13.900z"/><path d="M12.500 24.500h6l3-5.500 5 10 3-4.500h6"/>',
  corrida: '<circle cx="30" cy="8" r="3.8"/><path d="M27 15.5 21.5 27l7.5 5.5-1.5 11"/><path d="M21.5 27 19 35H9.5"/><path d="M27 15.5l-9.5 1.5-3.5 7"/><path d="M27 15.5l5 7.5h7"/>',
  outro: '<circle cx="24" cy="27" r="15"/><path d="M24 18.5V27l5.5 4M20 5h8M24 5v7M36.5 13l2.5-2.5"/>',
  SA: '<path d="M24 3v5M8 11l3-3h26l3 3"/><circle cx="24" cy="17.5" r="3.8"/><path d="M13.5 8 12 18.500 18 26h12l6-7.500L34.500 8"/><path d="M18 26l1.800 11h8.400L30 26"/><path d="M12 43h24M19.800 37 17 43M28.200 37 31 43"/>',
  SB: '<circle cx="24" cy="8.5" r="3.8"/><path d="M7.500 18.500 18 17h12l10.500 1.500"/><path d="M4.500 13.500v10M43.500 13.500v10M7.500 15.500v6M40.500 15.500v6"/><path d="M18 17l1.800 14h8.400L30 17"/><path d="M19.800 31 18.500 43.500M28.200 31l1.300 12.500"/>',
  IA: '<circle cx="30.5" cy="7.5" r="3.8"/><circle cx="18.5" cy="16.5" r="5.2"/><path d="M23.500 19 14 31.500h16L26.500 43.500h8"/><path d="M22.500 21l8.500-1.500"/>',
  IB: '<circle cx="38" cy="14.5" r="3.8"/><path d="M32 17.500 13.500 20l4.500 11-3 12.500h8"/><path d="M32 17.500V29"/><circle cx="32" cy="35" r="5.8"/>',
  camera: '<path d="M8 14.500h7l3-5h12l3 5h7a3 3 0 0 1 3 3V36a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V17.500a3 3 0 0 1 3-3z"/><circle cx="24" cy="26" r="7.5"/>',
  imagem: '<rect x="6" y="8" width="36" height="32" rx="4"/><circle cx="16.5" cy="18" r="3.5"/><path d="M6.500 35.500 18 26l7 6 6-6.500 10.500 9.500"/>'
};
const RELOGIO = svg(20, 24, 2, '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', '#8B95A7');
const COR = { boxe: '#FF9E7A', mus: '#8AB4FF', corrida: '#F0A6CA', outro: '#F0A6CA' };

/* ---------- treino em execução ---------- */
const hoje = () => T.dia();
const EXd = k => T.exDe({ ...(L ? L.cfg.novos : {}), ...st.novosS }, k);
const refDe = k => (L && L.cfg.ref[k]) || null;
const base = () => st.base || (L ? T.base(L.cfg, st.wk, hoje()) : []);
const plano = () => [...base(), ...st.add].map((q, i) => [q[0], q[1] + (st.mais[i] || 0), q[2], q[3], q[4], q[5]]);
const feitasDe = i => (st.reg[i] || []).filter(Boolean).length;
const carga = i => { const v = st.cg[i]; if (v !== undefined && v !== '') return v; const r = refDe(plano()[i][0]); return T.nf(r ? r.c : 0); };
const vazia = (r, n) => Array.from({ length: n }, (_, j) => (r || [])[j] || null).findIndex(x => !x);
const comeca = () => ({ base: base(), ses: st.ses || { t0: Date.now(), h: T.hora() }, rep: st.rep || { t0: Date.now() } });
const semItem = (o, i) => Object.fromEntries(Object.entries(o).filter(([k]) => +k !== i).map(([k, v]) => [+k > i ? k - 1 : k, v]));
const totais = () => { const p = plano(); return { p, tot: p.reduce((a, q) => a + q[1], 0), feitas: p.reduce((a, q, i) => a + feitasDe(i), 0) }; };
const segBox = () => st.box ? (Date.now() - st.box.t0) / 1000 : 0, segSes = () => st.ses ? (Date.now() - st.ses.t0) / 1000 : 0;

function lanca(v) {
  const i = st.ab, p = plano(), q = p[i]; if (!q || st.sel < 0) return;
  const r = Array.from({ length: q[1] }, (_, j) => (st.reg[i] || [])[j] || null); r[st.sel] = [v, T.num(carga(i))];
  const reg = { ...st.reg, [i]: r }, o = { ...comeca(), reg, outro: false, ov: '' }, prox = vazia(r, q[1]);
  if (prox >= 0) o.sel = prox;
  else { const n = p.length, k = Array.from({ length: n - 1 }, (_, j) => (i + 1 + j) % n).find(j => vazia(reg[j], p[j][1]) >= 0); o.ab = k === undefined ? -1 : k; o.sel = k === undefined ? -1 : vazia(reg[k], p[k][1]); }
  S(o);
}

/* ---------- registro que vai para o Saúde ---------- */
const novoId = t => t.toString(36) + Math.random().toString(36).slice(2, 6);
function registro() {
  const F = st.fim; if (!F) return null;
  const b = { id: F.id, tp: F.tp, d: F.d, cal: F.cal || null, gar: F.gar || [], fc: F.fc || null };
  if (F.tp === 'boxe') return { ...b, nome: 'Boxe', ini: F.a, fim: F.b, min: T.entre(F.a, F.b) || 0 };
  if (F.tp === 'mus') {
    const { p, tot, feitas } = totais();
    const ex = p.map((q, i) => {
      const r = (st.reg[i] || []).filter(Boolean), e = EXd(q[0]); if (!r.length) return null;
      const u = refDe(q[0]), c = r[r.length - 1][1];
      return { k: q[0], nome: e[0], un: e[2], alvo: { n: q[1] - (st.mais[i] || 0), a: q[2], b: q[3], cp: q[4] || '' }, s: r.map(x => ({ r: x[0], c: x[1] })), dif: u ? Math.round((c - u.c) * 100) / 100 : 0 };
    }).filter(Boolean);
    return { ...b, nome: T.WK[st.wk][0], wk: st.wk, ini: F.a, fim: F.b, min: T.entre(F.a, F.b) || 0, feitas, previstas: tot, ex };
  }
  if (F.tp === 'corrida') { const s = T.segundos(st.tempo); return { ...b, nome: 'Caminhada / Corrida', km: T.num(st.dist), seg: s, min: Math.round(s / 60) }; }
  const agora = T.mm(T.hora()), ini = T.mm(st.oIni);   // horário maior que o atual = atividade de ontem à noite
  return { ...b, d: ini > agora + 5 ? T.somaDias(F.d, -1) : F.d, nome: st.ativ.trim(), ini: st.oIni, min: +st.oDur || 0 };
}
function envia() {
  const r = registro(); if (!r) return;
  r.em = new Date().toISOString();
  const ops = [{ doc: 'treino-' + r.d.slice(0, 7), d: { itens: { [r.id]: r } }, reg: 1 }];
  if (r.tp === 'mus' && r.ex.length) {
    const c = { ref: {}, ult: { [st.wk]: r.d }, novos: {} };
    if (!L.cfg.inicio) c.inicio = r.d;
    r.ex.forEach(e => { c.ref[e.k] = { c: e.s[e.s.length - 1].c, r: e.s.map(x => x.r), n: e.alvo.n, d: r.d, nome: e.nome, un: e.un }; });
    const antes = L.cfg.fixo[st.wk] || [], depois = [...antes.filter(q => !st.sai.includes(q.k)), ...st.add.filter(q => q[5]).map(q => ({ k: q[0], n: q[1], a: q[2], b: q[3], cp: q[4] || '' }))];
    if (JSON.stringify(antes) !== JSON.stringify(depois)) c.fixo = { [st.wk]: depois };
    st.add.forEach(q => { if (st.novosS[q[0]]) c.novos[q[0]] = st.novosS[q[0]]; });
    if (!Object.keys(c.novos).length) delete c.novos;   // no Firestore, um mapa vazio apagaria o que já existe
    ops.push({ doc: 'treino-cfg', d: c });
  }
  ops.forEach(aplica);
  toast = { t0: Date.now(), n: r.nome, off: navigator.onLine === false };
  fechaFoto();
  Object.assign(st, { tela: 'inicio', fim: null, desc: false }, r.tp === 'mus' ? ZERO_SES() : {}, r.tp === 'corrida' || r.tp === 'outro' ? ZERO_CAR() : {});
  Loja.grava(); render(); setTimeout(render, 4100);
  if (window.Sync) Sync.envia();
}
/* aplica no aparelho e põe na fila para o Firebase */
function aplica(op) { op.id = novoId(Date.now()); L.fila.push(op); noLocal(op.doc, op.d); }
function noLocal(doc, d) { if (doc === 'treino-cfg') L.cfg = T.junta(L.cfg, d); else { const m = doc.slice(7); L.meses[m] = T.junta(L.meses[m] || {}, d.itens || {}); } }
/* o que chega do Firebase vale, com as alterações que ainda estão na fila por cima */
function recebe(doc, dados) {
  if (!L) return;
  if (doc === 'treino-cfg') L.cfg = { ...T.cfgVazia(), ...(dados || {}) }; else L.meses[doc.slice(7)] = (dados && dados.itens) || {};
  L.fila.filter(o => o.doc === doc).forEach(o => noLocal(doc, o.d));
  Loja.grava(); render();
}

/* ---------- telas ---------- */
const cab = t => `<header style="display:flex;align-items:center;gap:12px;flex:none"><button class="ib" aria-label="Voltar" data-a="volta">${svg(18, 24, 2.2, '<path d="M15 5l-7 7 7 7"/>')}</button><h1 class="d" style="font-size:24px;line-height:1.15;flex:1">${esc(t)}</h1></header>`;
const folha = (nome, corpo, fecha, gap = 18) => `<div class="ov" data-fora="${fecha}"><div class="sh" role="dialog" aria-modal="true" aria-label="${esc(nome)}" style="gap:${gap}px">${corpo}</div></div>`;
const botaoHora = (rot, v, c) => `<div class="fld"><span>${rot}</span><button class="inp hr" aria-label="${rot}: ${v}" data-a="hora" data-v="${c}">${v}${RELOGIO}</button></div>`;

const TELAS = {
  inicio() {
    const w = T.WK[st.wk][0], n = L ? L.fila.filter(o => o.reg).length : 0, erro = window.Sync && Sync.erro;
    const av = erro ? erro : n && !(toast && Date.now() - toast.t0 < 4000) && (navigator.onLine === false || (window.Sync && Sync.lento)) ? n + (n > 1 ? ' atividades' : ' atividade') + ' a enviar' : '';
    const caixa = (a, ic, cor, nome, extra) => `<button class="cx" data-a="ir" data-v="${a}">${svg(104, 48, 2.2, I[ic], cor)}<span class="d" style="font-size:24px">${nome}</span>${extra || ''}</button>`;
    return `<div class="pg ini" data-k="inicio"><header style="flex:none;display:flex;justify-content:space-between;align-items:flex-end;gap:12px"><div style="flex:none"><h1 class="d" style="font-weight:700;font-size:28px;letter-spacing:1px;line-height:1.05;white-space:nowrap">Rafael Alves</h1><div style="font-size:14px;color:#B4BCCB;font-weight:500">Treino</div></div>${av ? `<span role="status" style="font-size:12.5px;color:#F9DE92;text-align:right;line-height:1.3">${esc(av)}</span>` : ''}</header>
${caixa('boxe', 'boxe', '#FF9E7A', 'Boxe', st.box ? `<span style="color:#FF9E7A;font-weight:600">Em andamento · <span data-rel="box">${T.rel(segBox())}</span></span>` : '')}
${caixa('musculacao', 'mus', '#8AB4FF', 'Musculação', st.ses ? `<span style="color:#8AB4FF;font-weight:600">${w} · <span data-rel="ses">${T.rel(segSes())}</span></span>` : '')}
${caixa('cardio', 'cardio', '#F0A6CA', 'Cardio')}</div>`;
  },
  boxe() {
    const on = !!st.box;
    return `<div class="pg" data-k="boxe">${cab('Boxe')}<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:44px;padding-bottom:28px">
<div style="width:min(300px,100%);aspect-ratio:1;border-radius:50%;background:#131821;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:6px solid ${on ? '#FF9E7A' : '#242B38'}"><span class="rg" role="timer" data-rel="box" style="font-size:62px;line-height:1;letter-spacing:-1px">${T.rel(segBox())}</span><span style="color:#B4BCCB;min-height:21px">${on ? 'Início às ' + st.box.h : ''}</span></div>
<button aria-label="${on ? 'Encerrar' : 'Iniciar'}" data-a="boxe" style="width:112px;height:112px;border-radius:50%;border:0;display:flex;align-items:center;justify-content:center;color:#0B0E13;background:${on ? '#E8ECF2' : '#FF9E7A'}">${on ? '<svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="5.5" width="13" height="13" rx="2" style="fill:currentColor" stroke-width="1"/></svg>' : '<svg width="48" height="48" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.600L19 12z" style="fill:currentColor" stroke-width="2"/></svg>'}</button></div></div>`;
  },
  musculacao() {
    const d = hoje(), px = T.proximo(L.cfg, d);
    const cx = k => { const on = st.ses && st.wk === k, p = !st.ses && px === k, n = T.passados(L.cfg, k, d), t = on ? 'Em andamento' : p ? 'Próximo' : n === null ? 'ainda não feito' : n === 0 ? 'hoje' : n === 1 ? 'ontem' : 'há ' + n + ' dias';
      return `<button class="cx${on || p ? ' on' : ''}" data-a="abreTreino" data-v="${k}">${svg(126, 48, 2.2, I[k], '#8AB4FF')}<span class="d" style="font-size:21px">${T.WK[k][0]}</span><span class="l" style="font-size:13px;${on || p ? 'color:#8AB4FF;font-weight:600' : ''}">${t}</span></button>`; };
    return `<div class="pg" data-k="musculacao">${cab('Musculação')}<div class="gr" style="flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:1fr;gap:14px">${['SA', 'SB', 'IA', 'IB'].map(cx).join('')}</div></div>`;
  },
  treino() {
    const { p, tot, feitas } = totais(), nb = base().length;
    const rep = st.ses ? `<div style="flex:none;background:#131821;border:1px solid #20263A;border-radius:18px;padding:8px 8px 8px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px"><span class="rg" role="timer" aria-label="Contador de repouso" data-rel="rep" style="font-size:40px;line-height:1.1;letter-spacing:-.5px;color:#8AB4FF">${T.rel(st.rep ? (Date.now() - st.rep.t0) / 1000 : 0)}</span><button data-a="zera" style="height:60px;min-width:132px;padding:0 18px;border:0;border-radius:13px;background:#8AB4FF;color:#0B0E13;font-weight:700;font-size:16px;display:flex;align-items:center;justify-content:center;gap:8px">${svg(20, 24, 2.4, '<path d="M4 5v5h5M4.6 10a8 8 0 1 1-.6 4.5"/>')}Zerar</button></div>` : '';
    return `<div class="pg" data-k="treino">${cab(T.WK[st.wk][0])}${rep}
<div class="rol li" id="lista" style="flex:1 1 0;margin:-14px -16px -16px;padding:14px 16px 24px;display:flex;flex-direction:column;gap:8px;-webkit-mask-image:linear-gradient(transparent,#000 12px,#000 calc(100% - 22px),transparent);mask-image:linear-gradient(transparent,#000 12px,#000 calc(100% - 22px),transparent)">${p.map((q, i) => exercicio(q, i, nb)).join('')}
<button data-a="abreNx" style="flex:none;min-height:56px;border-radius:16px;border:1.5px dashed #3A4356;background:transparent;color:#8AB4FF;font-weight:600">+ Exercício</button></div>
<div style="flex:none;margin:0 -16px;padding:4px 16px 0;background:#0B0E13;display:flex;flex-direction:column"><button class="btn${!st.ses || feitas === tot ? ' pri' : ''}" data-a="${st.ses ? 'encerrar' : 'iniciar'}">${st.ses ? '<span>Encerrar treino · <span data-rel="sesmin">' + T.dur(Math.floor(segSes() / 60)) + '</span></span>' : 'Iniciar treino'}</button></div>
${st.nx ? novoEx() : ''}${st.conf ? folha('Encerrar treino', `<h2 class="rg" style="font-size:20px;text-align:center">${tot - feitas === 1 ? 'Falta 1 série' : 'Faltam ' + (tot - feitas) + ' séries'}</h2><div class="g2" style="gap:10px"><button class="btn" data-a="fechaConf">Voltar</button><button class="btn pri" data-a="encerra">Encerrar</button></div>`, 'fechaConf') : ''}</div>`;
  },
  cardio() {
    return `<div class="pg" data-k="cardio">${cab('Cardio')}<button class="cx" data-a="ir" data-v="corrida">${svg(136, 48, 2.2, I.corrida, '#F0A6CA')}<span class="d" style="font-size:24px">Caminhada / Corrida</span></button><button class="cx" data-a="ir" data-v="outro">${svg(136, 48, 2.2, I.outro, '#F0A6CA')}<span class="d" style="font-size:24px">Outro</span></button></div>`;
  },
  corrida() {
    const op = (a, ic, t) => `<button class="cx" style="min-height:176px;background:#0E121A;border-radius:16px" data-a="${a}">${svg(64, 48, 2.2, I[ic], '#F0A6CA')}<span style="font-weight:600;line-height:1.25">${t}</span></button>`;
    return `<div class="pg" data-k="corrida">${cab('Caminhada / Corrida')}<section class="card"><h2 class="d" style="font-size:18px">Por imagem</h2>${foto ? `<button data-a="amplia" aria-label="Ampliar a imagem" style="height:232px;border-radius:16px;background:#05070A;border:1px solid #2C3445;overflow:hidden;display:block;position:relative"><img src="${foto}" alt="Imagem escolhida" style="width:100%;height:100%;object-fit:contain;display:block">${leitura === 'lendo' ? '<span class="lendo" role="status"><i></i>Lendo a imagem…</span>' : ''}</button><button class="btn" style="min-height:44px" data-a="trocaImg">Trocar imagem</button>` : `<div class="g2">${op('camera', 'camera', 'Tirar foto')}${op('galeria', 'imagem', 'Enviar imagem')}</div>`}</section>
<section class="card"><div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px"><h2 class="d" style="font-size:18px;white-space:nowrap">${leitura === 'ok' || leitura === 'conferir' ? 'Lido da imagem' : 'Manual'}</h2>${AVISO_IMG[leitura] ? `<span role="status" style="font-size:13px;color:#F9DE92;text-align:right">${AVISO_IMG[leitura]}</span>` : ''}</div><div class="g2"><label class="fld"><span>Distância (km)</span><input class="inp" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="0,00" value="${esc(st.dist)}" data-i="dist"></label><label class="fld"><span>Tempo (min:s)</span><input class="inp" inputmode="numeric" enterkeyhint="done" autocomplete="off" placeholder="00:00" value="${esc(st.tempo)}" data-i="tempo"></label></div></section>
<button class="btn pri" id="segue" style="margin-top:auto;flex:none" aria-disabled="${!okCorrida()}" data-a="segueCorrida">Continuar</button>${st.amplia && foto ? `<div class="ov" style="align-items:center;background:#05070A" role="dialog" aria-modal="true" aria-label="Imagem ampliada" data-a="reduz"><img src="${foto}" alt="Imagem escolhida" style="width:100%;height:100%;object-fit:contain;padding:var(--pt) 0 var(--pb)"></div>` : ''}</div>`;
  },
  outro() {
    return `<div class="pg" data-k="outro">${cab('Outro')}<section class="card"><label class="fld"><span>Atividade</span><input class="inp" enterkeyhint="done" autocomplete="off" maxlength="40" value="${esc(st.ativ)}" data-i="ativ"></label><div style="display:flex;flex-wrap:wrap;gap:8px" id="sug">${sugestoes()}</div>
<div class="g2">${botaoHora('Início', st.oIni, 'oIni')}<label class="fld"><span>Duração (min)</span><input class="inp" inputmode="numeric" enterkeyhint="done" autocomplete="off" placeholder="0" value="${esc(st.oDur)}" data-i="oDur"></label></div></section>
<button class="btn pri" id="segue" style="margin-top:auto;flex:none" aria-disabled="${!okOutro()}" data-a="segueOutro">Continuar</button>${st.pk ? rodas() : ''}</div>`;
  },
  fim() {
    const F = st.fim, r = registro(), tp = F.tp, ic = { boxe: 'boxe', mus: 'mus', corrida: 'corrida', outro: 'outro' }[tp];
    const k = tp === 'mus' ? [['Duração', T.dur(r.min)], ['Séries', r.feitas + ' de ' + r.previstas]] : tp === 'boxe' ? [['Duração', T.dur(r.min)]] : tp === 'corrida' ? [['Distância', st.dist + ' km'], ['Tempo', st.tempo]] : [['Início', st.oIni], ['Duração', T.dur(r.min)]];
    const g = window.Sync ? Sync.garmin : '', cal = F.cal ? `<span class="rg" style="font-size:20px;line-height:1.2;white-space:nowrap">${T.nf(F.cal)} kcal</span>` : `<span style="color:${g === 'chave' ? '#F9DE92' : '#8B95A7'};font-size:15px;white-space:nowrap">${g === 'chave' ? 'chave do Garmin vencida' : 'aguardando Garmin'}</span>`;
    const hr = tp === 'mus' || tp === 'boxe';
    return `<div class="pg" data-k="fim"><div class="rol li" style="flex:1 1 0;margin:0 -16px;padding:0 16px;display:flex;flex-direction:column;gap:12px"><div style="flex:none;display:flex;align-items:center;gap:14px;min-height:60px"><span style="width:60px;height:60px;flex:none;border-radius:50%;background:#131821;border:1px solid #20263A;display:flex;align-items:center;justify-content:center;color:${COR[tp]}">${svg(38, 48, 2.8, I[ic])}</span><div style="flex:1"><h1 class="d" style="font-size:24px;line-height:1.15;overflow-wrap:anywhere">${esc(r.nome)}</h1><span style="color:#F9DE92;font-weight:600">Ainda não enviado</span></div></div>
<section class="card"><div style="display:grid;gap:12px;text-align:center;grid-template-columns:repeat(${k.length},minmax(0,1fr))">${k.map(x => `<div><div class="l">${x[0]}</div><div class="rg" style="font-size:24px;letter-spacing:-.3px;white-space:nowrap">${x[1]}</div></div>`).join('')}</div>${hr ? `<div class="g2">${botaoHora('Início', F.a, 'a')}${botaoHora('Fim', F.b, 'b')}</div>` : ''}
<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:38px;margin-bottom:-6px;padding-top:10px;border-top:1px solid #20263A"><span style="display:flex;align-items:center;gap:9px;color:#B4BCCB;font-size:15px">${svg(20, 24, 2, '<circle cx="12" cy="12" r="6.5"/><path d="M9 6.2 9.600 2.500h4.800L15 6.200M9 17.800l.600 3.700h4.800l.600-3.700M12 9.200V12l1.800 1.200"/>', '#8B95A7')}Calorias</span>${cal}</div></section>
${tp === 'mus' && r.ex.length ? `<section class="card" style="gap:0;padding:4px 16px">${r.ex.map((x, i) => `<div style="padding:8px 0;display:flex;align-items:center;justify-content:space-between;gap:12px;${i ? 'border-top:1px solid #20263A' : ''}"><div><div style="font-weight:600;line-height:1.25">${esc(x.nome)}</div><div class="l">${x.s.map(s => s.r).join(' · ')}${x.alvo.cp === 's' ? ' s' : ' repetições'}</div></div><div style="text-align:right;white-space:nowrap;flex:none"><div style="font-weight:600">${T.kgT(x.s[x.s.length - 1].c, x.un)}</div>${x.dif > 0 ? `<div style="font-size:12.5px;color:#4ADE80;font-weight:600">+${T.nf(x.dif)} kg</div>` : ''}</div></div>`).join('')}</section>` : ''}</div>
<div class="g2" style="flex:none;gap:10px"><button class="btn pri" style="grid-column:1 / -1" data-a="envia">Enviar ao Saúde</button><button class="btn" data-a="retoma">${hr ? 'Retomar' : 'Corrigir'}</button><button class="btn" style="color:#FF8F8F" data-a="abreDesc">Descartar</button></div>
${st.desc ? folha('Descartar atividade', `<h2 class="d" style="font-size:20px;text-align:center">Descartar esta atividade?</h2><div class="g2" style="gap:10px"><button class="btn" data-a="fechaDesc">Voltar</button><button class="btn" style="background:#A92B2B;border-color:#A92B2B;color:#fff" data-a="descarta">Descartar</button></div>`, 'fechaDesc') : ''}${st.pk ? rodas() : ''}</div>`;
  }
};
const AVISO_IMG = { conferir: 'Confira os números', nada: 'Não encontrei os números', falha: 'Não consegui ler agora', off: 'Sem internet para ler' };
const okCorrida = () => T.num(st.dist) > 0 && T.segundos(st.tempo) > 0;
const okOutro = () => !!st.ativ.trim() && T.mm(st.oIni) !== null && +st.oDur > 0;
const sugestoes = () => ['Remada', 'Ciclismo', 'Funcional'].map(n => `<button data-a="sug" data-v="${n}" style="min-height:44px;padding:0 14px;border-radius:999px;font-size:14px;${st.ativ === n ? 'background:#242B38;border:1px solid #6B7690;color:#E8ECF2' : 'background:#0E121A;border:1px solid #2C3445;color:#B4BCCB'}">${n}</button>`).join('');

function exercicio(q, i, nb) {
  const [k, ns, lo, hi, cp, fx] = q, e = EXd(k), r = st.reg[i] || [], nf0 = feitasDe(i), ok = nf0 === ns, ab = st.ab === i, seg = cp === 's', u = refDe(k), c = carga(i), extra = st.mais[i] || 0;
  const alvo = ns + ' × ' + lo + ' a ' + hi + (cp ? ' ' + cp : ''), borda = ab ? '#8AB4FF' : ok ? '#1E5637' : '#20263A';
  if (!ab) {
    const sub = nf0 ? r.filter(Boolean).map(x => x[0]).join(' · ') + (seg ? ' s' : '') + (ok ? '' : ' (' + nf0 + ' de ' + ns + ')') : alvo;
    return `<section data-k="f${i}" style="flex:none;border-radius:16px;background:#131821;border:1px solid ${borda}"><button data-a="abre" data-v="${i}" style="width:100%;min-height:60px;border:0;background:transparent;display:flex;align-items:center;gap:12px;text-align:left;padding:8px 14px"><span style="width:28px;height:28px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;${ok ? 'background:#17422B;color:#4ADE80' : 'background:#1A2030;color:#B4BCCB'}">${ok ? svg(15, 24, 3.2, '<path d="M5 12.5l4.5 4.5L19 7.5"/>') : i + 1}</span><span style="flex:1"><span style="display:block;font-weight:600;line-height:1.25;overflow-wrap:anywhere">${esc(e[0])}</span><span class="l">${sub}</span></span><span style="flex:none;font-weight:600;white-space:nowrap;color:#B4BCCB">${u || nf0 || T.num(c) ? T.kgT(T.num(c), e[2]) : ''}</span></button></section>`;
  }
  const sobe = T.bateuTopo(u, hi) && T.num(c) <= u.c, vid = e[1] ? 'https://www.youtube.com/watch?v=' + e[1] : 'https://www.youtube.com/results?search_query=' + encodeURIComponent(e[0] + ' execução correta');
  const sets = Array.from({ length: ns }, (_, j) => `<button data-a="serie" data-v="${j}" aria-pressed="${j === st.sel}" style="height:62px;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;background:${r[j] ? '#10251B' : '#0E121A'};border:${j === st.sel ? '2px solid #8AB4FF' : '1px solid ' + (r[j] ? '#1E5637' : '#2C3445')}"><span style="font-size:12px;color:#B4BCCB;white-space:nowrap">${r[j] ? T.kgT(r[j][1], 'kg') : 'Série ' + (j + 1)}</span><span class="rg" style="font-size:20px;line-height:1.2">${r[j] ? r[j][0] + (seg ? ' s' : '') : '–'}</span></button>`).join('');
  const b0 = seg ? Math.max(5, lo - 5) : Math.max(1, lo - 3), inc = seg ? 5 : 1, cheia = !!r[st.sel];
  const reps = Array.from({ length: 9 }, (_, j) => { const v = b0 + j * inc, d = v >= lo && v <= hi; return `<button data-a="lanca" data-v="${v}" style="height:46px;border-radius:11px;font-weight:600;border:1px solid ${d ? '#3A4356' : '#20263A'};background:${d ? '#242B38' : '#0E121A'};color:${d ? '#E8ECF2' : '#8B95A7'}">${v}</button>`; }).join('');
  return `<section data-k="a${i}-${k}" id="aberto" style="flex:none;border-radius:16px;background:#131821;border:1px solid ${borda}"><div style="padding:14px;display:flex;flex-direction:column;gap:14px">
<div style="display:flex;align-items:center;gap:12px"><div style="flex:1"><h2 class="d" style="font-size:19px;line-height:1.2;overflow-wrap:anywhere">${esc(e[0])}</h2><div style="color:#B4BCCB;font-size:14px;margin-top:2px">${alvo}</div></div><a href="${vid}" target="_blank" rel="noopener" class="ib" style="width:auto;padding:0 12px;gap:7px;background:#0E121A;font-size:13px;font-weight:600">${svg(18, 24, 2, '<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10.3 9.3v5.4l4.6-2.7z" style="fill:currentColor"/>')}Vídeo</a></div>
<div style="display:flex;flex-direction:column;gap:8px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:24px"><span class="l">${u ? 'Última: ' + T.kgT(u.c, e[2]) + ' · ' + u.r.join(', ') + (seg ? ' s' : '') : 'Primeira vez'}</span>${sobe ? '<span style="font-size:12px;font-weight:700;padding:3px 9px;border-radius:999px;background:#17422B;color:#B6F3CD;white-space:nowrap">Subir carga</span>' : ''}</div>
<div style="display:grid;grid-template-columns:56px minmax(0,1fr) 56px;gap:8px"><button aria-label="Diminuir carga" class="ib" style="width:100%;height:52px;background:#0E121A;font-size:24px" data-a="passo" data-v="-1">−</button><label style="height:52px;border-radius:12px;border:1px solid #2C3445;background:#0E121A;display:flex;align-items:center;justify-content:center;gap:6px"><input aria-label="Carga em kg" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="${esc(c)}" data-i="carga" class="rg" style="width:${larg(c)}px;height:48px;border:0;background:transparent;text-align:right;font-size:24px;outline:0;padding:0;border-radius:0"><span style="color:#8B95A7;white-space:nowrap;flex:none">${e[2]}</span></label><button aria-label="Aumentar carga" class="ib" style="width:100%;height:52px;background:#0E121A;font-size:24px" data-a="passo" data-v="1">+</button></div></div>
<div style="display:grid;gap:8px;grid-template-columns:${ns < 4 ? 'repeat(' + ns + ',minmax(0,1fr)) 52px' : 'repeat(4,minmax(0,1fr))'}">${sets}<button aria-label="Incluir série" data-a="maisSerie" style="height:62px;border-radius:12px;border:1.5px dashed #3A4356;background:transparent;color:#8AB4FF;font-size:24px;line-height:1">+</button></div>
${st.sel >= 0 ? `<div style="display:flex;flex-direction:column;gap:8px"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:20px"><span class="l">${seg ? 'Segundos' : 'Repetições'} na série ${st.sel + 1}</span>${cheia || extra ? `<button class="lnk" style="margin:-12px 0" data-a="${cheia ? 'limpa' : 'tiraSerie'}">${cheia ? 'Limpar' : 'Remover série'}</button>` : ''}</div><div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px">${reps}<button data-a="outroValor" style="height:46px;border-radius:11px;font-weight:600;font-size:13px;border:1px solid #20263A;background:#0E121A;color:#8AB4FF">Outro</button></div>${st.outro ? `<div style="display:grid;grid-template-columns:minmax(0,1fr) 96px;gap:8px"><input class="inp" id="ov" aria-label="Outro valor" inputmode="numeric" enterkeyhint="done" autocomplete="off" placeholder="Outro valor" value="${esc(st.ov)}" data-i="ov"><button class="btn" data-a="okOutroValor">OK</button></div>` : ''}</div>` : ''}
${i >= nb || fx ? '<button data-a="tiraEx" style="min-height:44px;border:0;background:transparent;color:#FF8F8F;font-size:14px;font-weight:600">Remover exercício</button>' : ''}</div></section>`;
}
const larg = c => Math.max(1, String(c).length) * 15 + 4;

/* novo exercício: da lista dos outros treinos ou com nome novo */
function grupos() {
  const visto = new Set(plano().map(q => q[0])), d = hoje(), ir = T.IRMAO[st.wk];
  const l = [...[ir, ...['SA', 'SB', 'IA', 'IB'].filter(w => w !== ir && w !== st.wk)].map(w => [T.WK[w][0], T.programa(L.cfg, w, d)]), ['Outros', Object.entries({ ...L.cfg.novos, ...st.novosS }).map(([k, x]) => [k, x.n, x.a, x.b, ''])]];
  return l.map(([n, x]) => [n, x.filter(q => !visto.has(q[0]) && visto.add(q[0]))]).filter(g => g[1].length);
}
function escolhido() {
  const N = st.nx, todos = grupos().flatMap(g => g[1]);
  const igual = todos.find(q => N.nova ? T.limpo(EXd(q[0])[0]) === T.limpo(N.nome) : q[0] === N.k);
  const repetido = N.nova && plano().some(q => T.limpo(EXd(q[0])[0]) === T.limpo(N.nome));
  return { igual, ok: N.nova ? !!N.nome.trim() && !repetido && +N.a > 0 && +N.b >= +N.a : !!igual };
}
function novoEx() {
  const N = st.nx, aba = b => b ? 'background:#242B38;color:#E8ECF2' : 'background:transparent;color:#8B95A7';
  const lista = () => `<div class="rol" id="nxl" style="flex:0 1 382px;min-height:0;margin:0 -16px -16px;padding:0 16px 24px;-webkit-mask-image:linear-gradient(#000 calc(100% - 28px),transparent);mask-image:linear-gradient(#000 calc(100% - 28px),transparent);display:flex;flex-direction:column;gap:18px">${grupos().map(([n, l]) => `<div style="flex:none;display:flex;flex-direction:column;gap:8px"><span class="l" style="font-weight:600">${n}</span>${l.map(q => { const e = EXd(q[0]), on = N.k === q[0], u = refDe(q[0]); return `<button aria-pressed="${on}" data-a="nxK" data-v="${q[0]}" style="min-height:56px;flex:none;border-radius:13px;padding:8px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;${on ? 'background:#1A2030;border:2px solid #8AB4FF' : 'background:#0E121A;border:1px solid #20263A'}"><span><span style="display:block;font-weight:600;line-height:1.25;overflow-wrap:anywhere">${esc(e[0])}</span><span class="l">${q[1]} × ${q[2]} a ${q[3]}${q[4] ? ' ' + q[4] : ''}</span></span><span style="flex:none;white-space:nowrap;font-weight:600;color:#B4BCCB">${u ? T.kgT(u.c, e[2]) : ''}</span></button>`; }).join('')}</div>`).join('')}</div>`;
  const nova = () => `<label class="fld"><span>Nome</span><input class="inp" enterkeyhint="done" autocomplete="off" maxlength="40" value="${esc(N.nome)}" data-i="nxNome"></label>
<div class="g2"><div class="fld"><span>Séries</span><div class="st3"><button aria-label="Menos séries" data-a="nxS" data-v="-1">−</button><span class="rg" style="text-align:center;font-size:17px">${N.ser}</span><button aria-label="Mais séries" data-a="nxS" data-v="1">+</button></div></div>
<div class="fld"><span>Repetições</span><div style="display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center"><input class="inp" aria-label="Mínimo de repetições" inputmode="numeric" enterkeyhint="done" value="${esc(N.a)}" data-i="nxA" style="padding:0 6px;text-align:center"><span>a</span><input class="inp" aria-label="Máximo de repetições" inputmode="numeric" enterkeyhint="done" value="${esc(N.b)}" data-i="nxB" style="padding:0 6px;text-align:center"></div></div></div>`;
  return folha('Novo exercício', `<h2 class="d" style="font-size:20px;flex:none">Novo exercício</h2><div role="group" aria-label="Origem do exercício" style="flex:none;display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#0E121A;border:1px solid #242B38;border-radius:14px;padding:4px"><button data-a="nxAba" data-v="" style="height:44px;border:0;border-radius:11px;font-weight:600;${aba(!N.nova)}">Da lista</button><button data-a="nxAba" data-v="1" style="height:44px;border:0;border-radius:11px;font-weight:600;${aba(N.nova)}">Novo</button></div>${N.nova ? nova() : lista()}
<label style="flex:none;display:flex;align-items:center;gap:10px;min-height:44px;color:#B4BCCB"><span style="position:relative;width:26px;height:26px;flex:none"><input type="checkbox" class="ck"${N.fix ? ' checked' : ''} data-c="nxFix">${N.fix ? `<svg width="18" height="18" viewBox="0 0 24 24" stroke-width="3" style="position:absolute;left:4px;top:4px;color:#0B0E13;pointer-events:none" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>` : ''}</span>Manter nos próximos treinos</label>
<div style="flex:none;display:grid;grid-template-columns:1fr 2fr;gap:10px"><button class="btn" data-a="fechaNx">Cancelar</button><button class="btn pri" id="nxok" aria-disabled="${!escolhido().ok}" data-a="incluiNx">Incluir</button></div>`, 'fechaNx', 16);
}

/* horário por rolagem: horas e minutos em colunas separadas, 48 px por linha */
function rodas() {
  const P = st.pk, t = P.c === 'b' ? 'Fim' : 'Início', col = (k, n, nome) => `<div class="rol wh" data-w="${k}" role="group" aria-label="${nome}">${Array.from({ length: n }, (_, i) => `<button class="rg${P[k] === i ? ' on' : ''}" data-a="roda" data-v="${i}">${T.p2(i)}</button>`).join('')}</div>`;
  return folha(t, `<h2 class="d" style="font-size:20px;text-align:center">${t}</h2><div style="width:min(280px,100%);margin:0 auto"><div class="l" style="display:grid;grid-template-columns:1fr 24px 1fr;text-align:center"><span>Horas</span><span></span><span>Minutos</span></div><div style="position:relative;display:grid;grid-template-columns:1fr 24px 1fr;align-items:center"><div aria-hidden="true" style="position:absolute;left:0;right:0;top:96px;height:48px;border-radius:12px;background:#242B38"></div>${col('h', 24, 'Horas')}<span class="rg" aria-hidden="true" style="position:relative;text-align:center;font-size:27px;line-height:46px">:</span>${col('m', 60, 'Minutos')}</div></div>
<div style="display:grid;grid-template-columns:1fr 2fr;gap:10px"><button class="btn" data-a="fechaPk">Cancelar</button><button class="btn pri" data-a="okPk">OK</button></div>`, 'fechaPk', 14);
}
function login() {
  return `<div class="pg" data-k="login" style="align-items:center;justify-content:center"><div class="card" style="width:100%;max-width:380px;align-items:center;text-align:center;padding:28px 20px;gap:18px"><img src="treino/icon-192.png" width="84" height="84" alt="" style="border-radius:20px"><div><div class="d" style="font-weight:700;font-size:28px;letter-spacing:1px;line-height:1.05">Rafael Alves</div><div style="font-size:14px;color:#B4BCCB;font-weight:500">Treino</div></div><button class="btn pri" style="width:100%" data-a="entrar">Entrar com Google</button>${msgLogin ? `<div role="alert" style="color:#FF8F8F;font-size:13px">${esc(msgLogin)}</div>` : ''}</div></div>`;
}

/* ---------- desenho: só troca na página o que mudou ---------- */
function morph(de, para) {
  let a = de.firstChild, b = para.firstChild;
  while (b) {
    const nb = b.nextSibling;
    if (!a) de.appendChild(b);
    else {
      const na = a.nextSibling;
      if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || (a.nodeType === 1 && a.getAttribute('data-k') !== b.getAttribute('data-k'))) de.replaceChild(b, a);
      else if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; }
      else if (a.nodeType === 1 && !a.isEqualNode(b)) {
        for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
        for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
        if (a.nodeName !== 'INPUT') morph(a, b);
      }
      if (a.nodeName === 'INPUT' && a.isConnected) { if (a.type === 'checkbox') a.checked = b.hasAttribute('checked'); else if (document.activeElement !== a && a.value !== (b.getAttribute('value') || '')) a.value = b.getAttribute('value') || ''; }
      a = na;
    }
    b = nb;
  }
  while (a) { const na = a.nextSibling; a.remove(); a = na; }
}
let chaveAberto = '';
function render() {
  const tpl = document.createElement('template');
  const semConta = conta === false && !(L && emUso());
  let h = semConta ? login() : !L ? '<div class="pg" data-k="espera" style="align-items:center;justify-content:center"><img src="treino/icon-192.png" width="84" height="84" alt="Abrindo o Treino" style="border-radius:20px"></div>' : (TELAS[st.tela] || TELAS.inicio)();
  if (L && !semConta && st.tela === 'inicio' && toast && Date.now() - toast.t0 < 4000) h += `<div role="status" data-k="toast" style="position:absolute;left:16px;right:16px;top:calc(var(--pt) - 4px);z-index:8;min-height:58px;border-radius:14px;background:#17422B;border:1px solid #1E6B3F;color:#B6F3CD;font-weight:600;display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 16px;text-align:center;line-height:1.25">${svg(20, 24, 2.6, '<path d="M5 12.5l4.5 4.5L19 7.5"/>')}<span>${toast.off ? esc(toast.n) + ' salvo: segue ao Saúde quando houver internet' : esc(toast.n) + ' enviado ao Saúde'}</span></div>`;
  tpl.innerHTML = h.replace(/>\s*\n\s*</g, '><');
  morph($('app'), tpl.content);
  // rodas de horário na posição certa ao abrir
  if (st.pk) document.querySelectorAll('.wh').forEach(el => { if (el._id !== st.pk.id) { el._id = st.pk.id; el.scrollTop = st.pk[el.dataset.w] * 48; } });
  // leva a lista até o exercício aberto quando ele não cabe inteiro
  const c = st.tela + '|' + st.wk + '|' + st.ab + '|' + st.add.length, antes = chaveAberto; chaveAberto = c;
  if (L && c !== antes && antes.startsWith('treino') && st.tela === 'treino') {
    const l = $('lista'), x = $('aberto');
    if (l && x) { const y = x.offsetTop - l.offsetTop - 14, z = y + x.offsetHeight + 28; if (y < l.scrollTop || z > l.scrollTop + l.clientHeight) l.scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  }
}
/* relógios: atualiza só os números */
setInterval(() => {
  if (document.hidden) return;
  const v = { box: () => T.rel(segBox()), ses: () => T.rel(segSes()), rep: () => T.rel(st.rep ? (Date.now() - st.rep.t0) / 1000 : 0), sesmin: () => T.dur(Math.floor(segSes() / 60)) };
  document.querySelectorAll('[data-rel]').forEach(el => { const t = v[el.dataset.rel](); if (el.textContent !== t) el.textContent = t; });
}, 250);

/* ---------- ações ---------- */
function fechaFoto() { if (foto) URL.revokeObjectURL(foto); foto = null; leitura = ''; st.amplia = false; }
/* foto da esteira ou print: reduz no aparelho (e tira a localização), manda ler e preenche os campos vazios */
async function leFoto(url) {
  if (navigator.onLine === false) { leitura = 'off'; return render(); }
  leitura = 'lendo'; render(); let r = null;
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    r = await Sync.leImagem(await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85)));
  } catch (e) { console.warn('Treino: leitura da imagem', e && e.message); }
  if (foto !== url) return;   // trocou ou fechou a imagem enquanto lia
  leitura = !r ? 'falha' : !r.km && !r.seg ? 'nada' : r.conferir || !r.km || !r.seg ? 'conferir' : 'ok';
  const o = {}; if (r && r.km && !st.dist) o.dist = r.km.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });
  if (r && r.seg && !st.tempo) o.tempo = T.p2(Math.floor(r.seg / 60)) + ':' + T.p2(r.seg % 60);
  S(o);
}
const novoFim = (tp, o) => ({ tp, id: novoId(Date.now()), d: hoje(), ...o });
const A = {
  ir(v) { S(v === 'musculacao' && st.ses ? { tela: 'treino' } : v === 'outro' ? { tela: v, oIni: st.oIni || T.hora() } : { tela: v }); },
  volta() { const p = { treino: 'musculacao', corrida: 'cardio', outro: 'cardio' }[st.tela] || 'inicio'; if (st.tela === 'corrida' || st.tela === 'outro') { fechaFoto(); Object.assign(st, ZERO_CAR()); } S({ tela: p }); },
  boxe() {
    if (!st.box) return S({ box: { t0: Date.now(), h: T.hora() } });
    const s = segBox(); S({ box: null, tela: 'fim', fim: novoFim('boxe', { a: st.box.h, b: T.hhmm(T.mm(st.box.h) + Math.round(s / 60)), box: st.box, d: T.dia(st.box.t0) }) }); garminJa();
  },
  abreTreino(k) { if (st.ses) return S({ tela: 'treino' }); S({ ...ZERO_SES(), tela: 'treino', wk: k, base: T.base(L.cfg, k, hoje()) }); const l = $('lista'); if (l) l.scrollTop = 0; },
  iniciar() { S(comeca()); },
  zera() { S({ rep: { t0: Date.now() } }); },
  abre(v) { S({ ab: +v, sel: vazia(st.reg[v], plano()[v][1]), outro: false, ov: '' }); },
  serie(v) { S({ sel: +v, outro: false, ov: '' }); },
  lanca(v) { lanca(+v); },
  outroValor() { S({ outro: !st.outro, ov: '' }); const e = $('ov'); if (e) e.focus(); },
  okOutroValor() { if (+st.ov > 0) lanca(+st.ov); },
  passo(v) { const i = st.ab; S({ cg: { ...st.cg, [i]: T.nf(Math.max(0, T.num(carga(i)) + v * EXd(plano()[i][0])[3])).replace(/\./g, '') } }); },
  maisSerie() { const i = st.ab, n = plano()[i][1]; S({ base: base(), mais: { ...st.mais, [i]: (st.mais[i] || 0) + 1 }, sel: n, outro: false, ov: '' }); },
  limpa() { const i = st.ab, r = [...(st.reg[i] || [])]; r[st.sel] = null; S({ reg: { ...st.reg, [i]: r } }); },
  tiraSerie() { const i = st.ab, n = plano()[i][1], r = Array.from({ length: n }, (_, j) => (st.reg[i] || [])[j] || null); r.splice(st.sel, 1); S({ reg: { ...st.reg, [i]: r }, mais: { ...st.mais, [i]: st.mais[i] - 1 }, sel: vazia(r, n - 1) }); },
  tiraEx() {
    const i = st.ab, b = base(), o = { reg: semItem(st.reg, i), cg: semItem(st.cg, i), mais: semItem(st.mais, i), ab: -1, sel: -1 };
    if (i >= b.length) o.add = st.add.filter((_, j) => j !== i - b.length); else { o.base = b.filter((_, j) => j !== i); o.sai = [...st.sai, b[i][0]]; }
    S(o);
  },
  abreNx() { S({ nx: { nome: '', ser: 2, a: '8', b: '12', k: null, nova: false, fix: false } }); },
  fechaNx() { S({ nx: null }); },
  nxAba(v) { S({ nx: { ...st.nx, nova: !!v } }); },
  nxK(v) { S({ nx: { ...st.nx, k: st.nx.k === v ? null : v } }); },
  nxS(v) { S({ nx: { ...st.nx, ser: Math.min(6, Math.max(1, st.nx.ser + +v)) } }); },
  incluiNx() {
    const N = st.nx, { igual, ok } = escolhido(); if (!ok) return;
    const k = igual ? igual[0] : 'x' + novoId(Date.now()), q = N.nova ? [k, N.ser, +N.a, +N.b, igual ? igual[4] || '' : '', N.fix ? 1 : 0] : [igual[0], igual[1], igual[2], igual[3], igual[4] || '', N.fix ? 1 : 0];
    S({ nx: null, base: base(), add: [...st.add, q], novosS: igual ? st.novosS : { ...st.novosS, [k]: { nome: N.nome.trim(), n: N.ser, a: +N.a, b: +N.b } }, ab: plano().length, sel: 0, outro: false, ov: '' });
  },
  encerrar() { const { tot, feitas } = totais(); if (feitas < tot) S({ conf: true }); else A.encerra(); },
  fechaConf() { S({ conf: false }); },
  encerra() { S({ tela: 'fim', conf: false, fim: novoFim('mus', { a: st.ses.h, b: T.hora(), d: T.dia(st.ses.t0) }) }); garminJa(); },
  camera() { $('cam').click(); }, galeria() { $('gal').click(); },
  trocaImg() { const lida = leitura === 'ok' || leitura === 'conferir'; fechaFoto(); S(lida ? { dist: '', tempo: '' } : {}); }, amplia() { S({ amplia: true }); }, reduz() { S({ amplia: false }); },
  segueCorrida() { if (okCorrida()) { S({ tela: 'fim', fim: novoFim('corrida') }); garminJa(); } },
  sug(v) { S({ ativ: v }); },
  segueOutro() { if (okOutro()) { S({ tela: 'fim', fim: novoFim('outro') }); garminJa(); } },
  hora(c) { const v = T.mm(c === 'oIni' ? st.oIni : st.fim[c]), x = v === null ? T.mm(T.hora()) : v; S({ pk: { c, h: Math.floor(x / 60), m: x % 60, id: Date.now() } }); },
  roda(v, el) { el.parentElement.scrollTo({ top: v * 48, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
  fechaPk() { S({ pk: null }); },
  okPk() {
    document.querySelectorAll('.wh').forEach(leRoda);
    const P = st.pk, v = T.p2(P.h) + ':' + T.p2(P.m);
    if (P.c === 'oIni') return S({ pk: null, oIni: v });
    S({ pk: null, fim: { ...st.fim, [P.c]: v, cal: null, gar: [], fc: null } }); garminJa();   // horário mudou: procura as calorias de novo
  },
  envia() { envia(); },
  retoma() {
    const F = st.fim;
    if (F.tp === 'boxe') S({ tela: 'boxe', fim: null, box: F.box });
    else if (F.tp === 'mus') S({ tela: 'treino', fim: null, ses: { ...st.ses, h: F.a } });
    else S({ tela: F.tp, fim: null });
  },
  abreDesc() { S({ desc: true }); }, fechaDesc() { S({ desc: false }); },
  descarta() { const tp = st.fim.tp; fechaFoto(); S({ tela: 'inicio', fim: null, desc: false, ...(tp === 'mus' ? ZERO_SES() : {}), ...(tp === 'corrida' || tp === 'outro' ? ZERO_CAR() : {}) }); },
  entrar() { if (window.Sync) Sync.entrar(); }
};
const garminJa = () => { if (window.Sync) Sync.calorias(true); };
function leRoda(el) { const k = el.dataset.w, max = k === 'h' ? 23 : 59, i = Math.max(0, Math.min(max, Math.round(el.scrollTop / 48))); if (st.pk && st.pk[k] !== i) { st.pk[k] = i; [...el.children].forEach((b, j) => b.classList.toggle('on', j === i)); } }

const app = $('app');
document.addEventListener('touchstart', () => {}, { passive: true });   // no iPhone, é o que faz o botão reagir ao toque
app.addEventListener('click', ev => {
  const fora = ev.target.dataset && ev.target.dataset.fora; if (fora) return A[fora]();   // toque fora da janela = voltar
  const b = ev.target.closest('[data-a]'); if (b && app.contains(b) && A[b.dataset.a]) A[b.dataset.a](b.dataset.v, b);
});
const soDig = (v, n) => v.replace(/\D/g, '').slice(0, n);
app.addEventListener('input', ev => {
  const el = ev.target, k = el.dataset.i; if (!k) return;
  let v = el.value; const seguir = ok => { const b = $('segue'); if (b) b.setAttribute('aria-disabled', !ok); };
  if (k === 'carga') { v = T.mascNum(v); st.cg = { ...st.cg, [st.ab]: v }; el.style.width = larg(v) + 'px'; }
  else if (k === 'ov') st.ov = v = soDig(v, 3);
  else if (k === 'dist') { st.dist = v = T.mascNum(v); seguir(okCorrida()); }
  else if (k === 'tempo') { st.tempo = v = T.mascTempo(v); seguir(okCorrida()); }
  else if (k === 'ativ') { st.ativ = v; seguir(okOutro()); const s = $('sug'); if (s) s.innerHTML = sugestoes(); }
  else if (k === 'oDur') { st.oDur = v = soDig(v, 3); seguir(okOutro()); }
  else if (k === 'nxNome') st.nx.nome = v;
  else if (k === 'nxA') st.nx.a = v = soDig(v, 2);
  else if (k === 'nxB') st.nx.b = v = soDig(v, 2);
  if (st.nx && $('nxok')) $('nxok').setAttribute('aria-disabled', !escolhido().ok);
  if (el.value !== v) el.value = v;
  Loja.grava();
});
app.addEventListener('change', ev => { if (ev.target.dataset.c === 'nxFix') S({ nx: { ...st.nx, fix: ev.target.checked } }); });
app.addEventListener('scroll', ev => { if (ev.target.classList && ev.target.classList.contains('wh')) leRoda(ev.target); }, true);
app.addEventListener('focusin', ev => { if (ev.target.dataset.i === 'carga') { const el = ev.target; setTimeout(() => { try { el.setSelectionRange(0, 99); } catch (e) {} }, 0); } });
app.addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && ev.target.nodeName === 'INPUT' && ev.target.type !== 'checkbox') { ev.preventDefault(); if (ev.target.dataset.i === 'ov') A.okOutroValor(); else ev.target.blur(); }
  if (ev.key === 'Escape') { if (st.pk) A.fechaPk(); else if (st.nx) A.fechaNx(); else if (st.conf) A.fechaConf(); else if (st.desc) A.fechaDesc(); else if (st.amplia) A.reduz(); }
});
// ao sair de um campo: redesenha e desfaz o deslocamento que o teclado do iPhone deixa na página
app.addEventListener('focusout', () => setTimeout(() => { const el = document.activeElement; if (el && el.nodeName === 'INPUT') return; window.scrollTo(0, 0); if (L) S({}); }, 60));
['cam', 'gal'].forEach(id => $(id).addEventListener('change', ev => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ''; if (!f) return; fechaFoto(); foto = URL.createObjectURL(f); S({ tela: 'corrida' }); leFoto(foto); }));
window.addEventListener('pagehide', () => Loja.grava());
document.addEventListener('visibilitychange', () => { if (document.hidden) Loja.grava(); else render(); });
window.addEventListener('online', render); window.addEventListener('offline', render);

/* abre na hora com o que está no aparelho; o login é conferido em seguida */
{ const u = Loja.uid(); if (u) usar(u); }
render();
