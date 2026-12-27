/* Rafael Alves · Saúde — base das telas: estado, desenho e consultas aos documentos. */
'use strict';
const R = SAUDE, TR = TREINO, EX = EXERCICIOS;
const $ = id => document.getElementById(id);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { nf, dd, sdd, soma } = R;

const D = {};                                    // documentos do Firebase; indefinido = ainda não chegou
let conta = null, msgLogin = '';                 // conta: null = conferindo o login
const st = { aba: 'hoje', dia: R.hoje(), sem: R.segunda(R.hoje()), sd: null, m: 'ali', fm: 'n', s: ['peso'], sl: ['glicose', 'ldl', 'tg'], pop: false, fOn: false, mesesT: 4 };
let dl = null, toast = null;                     // janela aberta e aviso com "Desfazer"
const ABAS = [['hoje', 'Hoje'], ['alimentacao', 'Alimentação'], ['treinos', 'Treinos'], ['corpo', 'Corpo'], ['metas', 'Metas'], ['laboratorio', 'Laboratório']];
const pending = { get size() { return (dl ? 1 : 0) + (window.Banco ? Banco.salvando : 0); } };   // atualizacao.js só recarrega a página quando isto é zero

/* ---------- documentos: a tela pede, o Firebase entrega, a tela se redesenha ---------- */
const doc = id => { if (D[id] === undefined && window.Banco) Banco.quer(id); return D[id]; };
const mesDe = d => d.slice(0, 7);
const cfg = () => doc('saude-cfg') || {}, corpo = () => doc('saude-corpo') || {}, lab = () => doc('saude-lab') || {}, mesS = d => doc('saude-' + mesDe(d));
const mesE = d => doc('m-' + mesDe(d)), cfgT = () => doc('treino-cfg') || {};
const INI = R.TESTE;                             // o app começa na "Semana teste"
const hoje = () => R.hoje();
const mesesTreino = n => { const l = R.meses(INI, hoje()); return n ? l.slice(-n) : l; };
const treinos = n => R.treinosDe(mesesTreino(n).map(m => doc('treino-' + m)));
const inicioTreinos = () => { const c = cfgT().inicio, l = treinos(0); return [c, l[0] && l[0].d].filter(Boolean).sort()[0] || null; };
const vDia = d => R.valoresDia(mesS(d), d, R.noturno(mesE(soma(d, -1)), soma(d, -1)));
const aberto = d => d >= hoje();
const fx = (k, d) => R.fxDe(cfg(), k, d);
const medL = () => R.medidas(corpo());
const exDoc = d => doc(EX.doc(d)), exDia = (d, T = treinos(0)) => EX.dia(d, exDoc(d), T, hoje());   // exercícios de um dia: planejados aqui ou na Agenda e feitos no Treino
const limSem = () => st.aba === 'treinos' ? soma(R.segunda(hoje()), 182) : R.segunda(hoje());          // em Treinos, dá para planejar as próximas 26 semanas

/* ---------- peças ---------- */
const X = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>';
const ESQ = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>', DIR = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>';
const BX = (t = 16, w = 2.4) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="#B4BCCB" stroke-width="${w}" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg>`;
const CK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>';
const LIN = ['#A92B2B', '#EAB308', '#22C55E', '#3B82F6', '#8B95A7'], CEL = ['background:#571B1B;color:#FFD0D0', 'background:#4A3B0E;color:#FCE7A1', 'background:#17422B;color:#B6F3CD', 'background:#173A6B;color:#CFE2FF', 'background:#242B38;color:#C9D1DE', 'background:#1A2030;color:#C9D1DE'], VAZ = 'background:#0E121A;color:#8B95A7';
const topo = (t, extra = '') => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><h2 class="big" style="margin:0;font-size:20px;line-height:1.25">${t}</h2>${extra}</div><button class="btn q" aria-label="Fechar" data-a="fecha">${X}</button></div>`;
const janela = (nome, corpo, cls = '') => `<div class="ov" data-k="ov" data-fora="1"><div class="dlg ${cls}" id="dlg" role="dialog" aria-modal="true" aria-label="${esc(nome)}" tabindex="-1" data-k="${esc(dl ? dl.t : '')}">${corpo}</div></div>`;
const botoes = (sim = 'Salvar', a = 'salva', dis = false, nao = 'Cancelar') => `<div style="display:flex;gap:8px"><button class="btn" style="flex:1" data-a="fecha">${nao}</button><button class="btn pri" style="flex:2" data-a="${a}"${dis ? ' disabled' : ''}>${sim}</button></div>`;
const campo = (rot, c, v, o = {}) => `<label class="fld"><span>${rot}</span><input class="inp${o.er ? ' er' : ''}" data-c="${c}" type="${o.tp || 'text'}"${o.im ? ` inputmode="${o.im}"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.max ? ` max="${o.max}"` : ''}${o.min ? ` min="${o.min}"` : ''} autocomplete="off" value="${esc(v)}"></label>`;
const lista = (rot, c, v, ops) => `<label class="fld"><span>${rot}</span><span class="sel"><select class="inp" data-c="${c}">${ops.map(o => Array.isArray(o) ? `<option value="${esc(o[0])}"${o[0] === v ? ' selected' : ''}>${esc(o[1])}</option>` : `<option value="${esc(o)}"${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>${BX()}</span></label>`;
const segs = (l, v, a, cls = '') => l.map(q => `<button class="tb${q[0] === v ? ' on' : ''}" aria-pressed="${q[0] === v}" data-a="${a}" data-v="${esc(q[0])}">${esc(q[1])}</button>`).join('');
const q = c => `<i class="q" style="background:${c}"></i>`;
const LEG = ['Alerta', 'Não cumprida', 'Cumprida', 'Excedente'].map((n, i) => `<span style="display:flex;align-items:center;gap:6px">${q(LIN[i])}${n}</span>`).join('');
const legenda = `<div style="display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:#B4BCCB">${LEG}</div>`;

function cabecalho(centro, dir) {
  return `<header style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px" data-k="cab"><div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap"><div style="display:flex;align-items:center;gap:12px"><img src="saude/icon-192.png" width="44" height="44" alt="" style="flex:none;display:block;border-radius:10px;box-shadow:0 0 0 1px #2C3445"><div><div style="font-family:'Space Grotesk',Inter,sans-serif;font-weight:700;font-size:28px;letter-spacing:1px;line-height:1.05;white-space:nowrap">Rafael Alves</div><div style="font-size:14px;color:#B4BCCB;font-weight:500">Saúde</div></div></div><nav class="seg" aria-label="Abas">${ABAS.map(a => `<a class="tb${a[0] === st.aba ? ' on' : ''}" href="#${a[0]}"${a[0] === st.aba ? ' aria-current="page"' : ''}>${a[1]}</a>`).join('')}</nav></div>${centro || ''}<div style="display:flex;gap:8px;flex-wrap:wrap;margin-left:auto">${dir || ''}</div></header>`;
}
const navega = (tit, sub, ant, prox, larg) => `<div style="display:flex;align-items:center;gap:8px"><button class="btn q" aria-label="Anterior" data-a="ant"${ant ? '' : ' disabled'}>${ESQ}</button><div style="min-width:${larg}px;text-align:center"><h1 class="big" style="font-size:20px;line-height:1.2;margin:0;white-space:nowrap">${tit}</h1>${sub ? `<div class="l">${sub}</div>` : ''}</div><button class="btn q" aria-label="Próximo" data-a="prox"${prox ? '' : ' disabled'}>${DIR}</button></div>`;
const obsSem = s => s === R.TESTE ? 'fora das médias' : s === R.segunda(hoje()) ? 'em andamento' : s === soma(R.segunda(hoje()), 7) ? 'próxima' : s > hoje() ? 'futura' : 'completa';
const navSem = () => navega(R.nomeSem(st.sem), dd(st.sem) + ' a ' + dd(soma(st.sem, 6)) + ' · ' + obsSem(st.sem), st.sem > INI, st.sem < limSem(), 196);

/* indicador com meta: a linha fica completa no limite superior */
function indicador(k, v, d, ab, o = {}) {
  const f = fx(k, d), tem = v !== null && v !== undefined, b = tem ? R.faixa(k, v, f, ab) : -1;
  return `<button class="kpi" data-a="faixas" data-v="${k}${o.dia ? '|' + d : ''}"><div class="row" style="font-size:12px"><span class="l">${o.n || R.FX[k].n}</span><span class="l" style="color:#B4BCCB">${tem ? R.NB[b] : ''}</span></div><span class="v">${tem ? R.fmt(k, v) + (k === 'son' ? '' : ` <span>${R.FX[k].u}</span>`) : '–'}</span><div class="bar"><i style="${tem ? 'width:' + R.cheia(k, v, f, b).toFixed(0) + '%;background:' + LIN[b] : 'width:0'}"></i></div><span class="l">${o.sub || R.metaTxt(k, f)}</span></button>`;
}
const simples = (n, v, u, s, o = {}) => `<${o.a ? `button data-a="${o.a}" data-v="${o.v || ''}"` : 'div'} class="kpi"><span class="l">${n}</span><span class="v"${o.c ? ` style="color:${o.c}"` : ''}>${v === null ? '–' : v + (u ? ` <span>${u}</span>` : '')}</span><span class="l">${s || '&nbsp;'}</span></${o.a ? 'button' : 'div'}>`;

/* gráfico de linhas: uma variável mostra o valor real; duas ou mais, a variação desde a primeira medição */
function grafico(vs, vazio, marcas = []) {
  const S = vs.filter(v => v.p.length), pc = vs.length > 1, eixo = 48;
  const ts = [...S.flatMap(s => s.p.map(p => R.T(p[0])))]; let a = Math.min(...ts), b = Math.max(...ts, ...(S.length ? [R.T(hoje())] : []));
  if (!S.length) { a = R.T(soma(hoje(), -56)); b = R.T(hoje()); } if (b - a < 14 * R.DIA) b = a + 14 * R.DIA;
  const X0 = t => 1.5 + (t - a) / (b - a) * 97, Q = S.map(s => ({ ...s, q: s.p.map(p => [R.T(p[0]), pc ? (p[1] / s.p[0][1] - 1) * 100 : p[1], p]) })), tudo = Q.flatMap(s => s.q.map(p => p[1])).concat(pc ? [0] : []);
  let lo = tudo.length ? Math.min(...tudo) : 0, hi = tudo.length ? Math.max(...tudo) : 0, yt = [], H = 270;
  if (S.length) {
    const br = (hi - lo || Math.max(1, Math.abs(hi) * 0.02)) / 3, mg = 10 ** Math.floor(Math.log10(br)), pa = [1, 2, 5, 10].map(z => z * mg).find(z => z >= br); lo = Math.floor(lo / pa + 1e-9) * pa; hi = Math.ceil(hi / pa - 1e-9) * pa; if (hi - lo < pa / 2) { hi += pa; lo -= pa; }
    const c = pa >= 1 ? 0 : Math.min(2, Math.ceil(-Math.log10(pa) - 1e-9)); for (let i = 0; i <= Math.round((hi - lo) / pa); i++) { const v = lo + pa * i; yt.push([v, (pc && v > pa / 2 ? '+' : '') + nf(v, c) + (pc ? '%' : '')]); }
  } else { lo = 0; hi = 3; yt = [[0, ''], [1, ''], [2, ''], [3, '']]; }
  const Y = v => 262 - (v - lo) / (hi - lo) * 254, n = Math.min(innerWidth < 620 ? 4 : 7, Math.max(2, Math.floor((b - a) / R.DIA / 7) + 1)), xl = Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  const mk = marcas.filter(m => { const t = R.T(m.d); return t >= a && t <= b; }), util = Math.min(innerWidth, 1400) - (innerWidth < 620 ? 126 : 150), postos = [], faixas = [...new Set(mk.map(m => m.c))];
  [...mk.filter(m => m.muda), ...mk.filter(m => !m.muda)].forEach(m => { const x = X0(R.T(m.d)) / 100 * util, w = m.t.length * 5.8 + 8; if (postos.every(p => p.m.c !== m.c || Math.abs(p.x - x) >= (p.w + w) / 2)) postos.push({ m, x, w }); });   // cada remédio em uma linha, sem um texto cobrir o outro
  return `<div style="display:grid;grid-template-columns:${eixo}px minmax(0,1fr);gap:8px" class="num"><div style="position:relative;height:${H}px">${yt.map(y => `<span style="position:absolute;right:0;transform:translateY(-50%);font-size:11px;color:#8B95A7;white-space:nowrap;top:${Y(y[0]).toFixed(0)}px">${y[1]}</span>`).join('')}</div><div><div style="position:relative;height:${H}px" role="img" aria-label="${esc(S.length ? 'Evolução de ' + S.map(s => s.n).join(', ') : vazio)}"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:${H}px;overflow:visible" aria-hidden="true">${yt.map(y => `<line x1="0" x2="100" y1="${Y(y[0]).toFixed(1)}" y2="${Y(y[0]).toFixed(1)}" stroke="#20263A" vector-effect="non-scaling-stroke"></line>`).join('')}${mk.map(m => `<line x1="${X0(R.T(m.d)).toFixed(2)}" x2="${X0(R.T(m.d)).toFixed(2)}" y1="0" y2="${H}" stroke="${m.c}" stroke-opacity=".5" stroke-dasharray="4 6" vector-effect="non-scaling-stroke"></line>`).join('')}${Q.map(s => `<polyline points="${s.q.map(p => X0(p[0]).toFixed(2) + ',' + Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"></polyline>`).join('')}</svg>${Q.flatMap(s => s.q.map(p => `<i title="${esc(s.n + ' · ' + R.dda(p[2][0]) + ': ' + nf(p[2][1], s.d) + ' ' + s.u)}" style="position:absolute;width:9px;height:9px;border-radius:50%;transform:translate(-50%,-50%);left:${X0(p[0]).toFixed(2)}%;top:${Y(p[1]).toFixed(1)}px;background:${s.c}"></i>`)).join('')}${S.length ? '' : `<div class="vz" style="position:absolute;inset:0;display:grid;place-items:center">${vazio}</div>`}</div>${mk.length ? `<div style="position:relative;height:${4 + faixas.length * 16}px">${postos.map(p => p.m).map(m => `<span style="position:absolute;top:${4 + faixas.indexOf(m.c) * 16}px;transform:translateX(-50%);font-size:10.5px;line-height:14px;white-space:nowrap;left:${X0(R.T(m.d)).toFixed(2)}%;color:${m.c}">${esc(m.t)}</span>`).join('')}</div>` : ''}<div style="position:relative;height:18px;margin-top:8px;font-size:11px;color:#8B95A7">${xl.map((t, i) => `<span style="position:absolute;white-space:nowrap;${i === n - 1 ? 'right:0' : i ? 'transform:translateX(-50%);left:' + X0(t).toFixed(2) + '%' : 'left:0'}">${dd(R.iso(t))}</span>`).join('')}</div></div></div>`;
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
      a = na;
    }
    b = nb;
  }
  while (a) { const na = a.nextSibling; a.remove(); a = na; }
}
/* o que está nos campos acompanha o que foi desenhado (menos o campo em uso) */
function campos() {
  $('app').querySelectorAll('input,select').forEach(e => {
    if (e.nodeName === 'SELECT') { const o = [...e.options].findIndex(x => x.hasAttribute('selected')); if (o >= 0 && e.selectedIndex !== o) e.selectedIndex = o; }
    else if (e.type === 'checkbox') e.checked = e.hasAttribute('checked');
    else if (document.activeElement !== e && e.value !== (e.getAttribute('value') || '')) e.value = e.getAttribute('value') || '';
  });
}
let agendado = false, abertaAntes = null, voltaFoco = null;
const redesenha = () => { if (agendado) return; agendado = true; requestAnimationFrame(() => { agendado = false; render(); }); setTimeout(() => { if (agendado) { agendado = false; render(); } }, 120); };
function render() {
  let h;
  if (conta === false) h = `<div class="login" data-k="login"><div class="card" style="width:100%;max-width:380px;align-items:center;text-align:center;padding:28px 20px;gap:18px"><img src="saude/icon-192.png" width="84" height="84" alt="" style="border-radius:20px"><div><div style="font-family:'Space Grotesk',Inter,sans-serif;font-weight:700;font-size:28px;letter-spacing:1px;line-height:1.05">Rafael Alves</div><div style="font-size:14px;color:#B4BCCB;font-weight:500">Saúde</div></div><button class="btn pri" style="width:100%;min-height:52px" data-a="entrar">Entrar com Google</button>${msgLogin ? `<div role="alert" style="color:#FF8F8F;font-size:13px">${esc(msgLogin)}</div>` : ''}</div></div>`;
  else if (conta === null || D['saude-cfg'] === undefined) { h = `<div class="login" data-k="espera"><div style="display:grid;gap:18px;justify-items:center"><img src="saude/icon-192.png" width="84" height="84" alt="Abrindo o Saúde" style="border-radius:20px">${window.Banco && Banco.erro ? `<div role="alert" style="color:#FF8F8F;font-size:13px">${esc(Banco.erro)}</div>` : ''}</div></div>`; if (conta) cfg(); }
  else h = `<div class="pag" data-k="${st.aba}">${TELAS[st.aba]()}${rodape()}</div>${dl ? JANELAS[dl.t]() : ''}${aviso()}`;
  const tpl = document.createElement('template'); tpl.innerHTML = h; morph($('app'), tpl.content); campos();
  document.querySelectorAll('[data-fim]').forEach(e => { if (!e.noFim) { e.noFim = true; e.scrollLeft = e.scrollWidth; } });   // tabelas largas começam no dia mais recente
  document.documentElement.classList.toggle('trava', !!dl);
  const ab = dl ? dl.t + (dl.id || '') : null;
  if (ab !== abertaAntes) { const j = $('dlg'); if (j) { if (!abertaAntes) voltaFoco = document.activeElement; const f = j.querySelector('[autofocus]'); (f && matchMedia('(hover:hover)').matches ? f : j).focus({ preventScroll: true }); } else if (voltaFoco && voltaFoco.isConnected) voltaFoco.focus({ preventScroll: true }); abertaAntes = ab; }
}
function rodape() {
  const B = window.Banco || {}, off = navigator.onLine === false;
  const s = B.salvando ? `<span>${off ? 'Sem internet: ' + B.salvando + ' a salvar' : 'Salvando…'}</span>` : B.erro ? `<span role="alert" style="color:#FF8F8F">${esc(B.erro)}</span>` : off ? '<span>Sem internet</span>' : B.garmin === 'chave' ? '<span style="color:#FACC15">Garmin: chave recusada ou vencida</span>' : '';
  return `<footer class="rod" data-k="rod"><button class="lk" data-a="abre" data-v="hal">Histórico de alterações</button><button class="lk" data-a="sair">Sair</button>${s}</footer>`;
}
const aviso = () => toast ? `<div class="toast" role="status" data-k="toast">${esc(toast.txt)}${toast.id ? `<button class="lk" data-a="desfazJa" style="font-weight:600;min-height:40px;padding:0 8px">Desfazer</button>` : `<span style="height:40px"></span>`}</div>` : '';
function avisa(txt, id) { const eu = toast = { txt, id }; redesenha(); setTimeout(() => { if (toast === eu) { toast = null; redesenha(); } }, id ? 9000 : 4500); }

/* ---------- toques, teclado e endereço ---------- */
const A = {
  entrar() { if (window.Banco) Banco.entrar(); }, sair() { if (Banco.salvando && !confirm('Ainda há alterações sendo salvas. Sair mesmo assim?')) return; Banco.sair(); },
  fecha() { if (window.Camera) Camera.para(); dl = null; render(); },
  abre(v) { const [t, ...a] = v.split('|'); dl = { t, ...(ABRE[t] ? ABRE[t](...a) : {}) }; render(); },
  ir(v) { const [aba, d] = v.split('|'); if (d) { st.dia = d; st.sem = R.segunda(d); st.sd = d; } if (location.hash === '#' + aba) { st.aba = aba; render(); } else location.hash = aba; scrollTo(0, 0); },
  desfazJa() { const t = toast; toast = null; if (t && t.id) Banco.desfaz(t.id); render(); }
};
const ABRE = {};
const app = $('app');
app.addEventListener('click', ev => {
  if (ev.target.dataset && ev.target.dataset.fora) { if (dl && dl.ver) A.fecha(); return; }                // toque fora só fecha janelas de consulta
  const b = ev.target.closest('[data-a]'); if (b && app.contains(b) && !b.disabled && A[b.dataset.a]) { if (b.nodeName === 'A') ev.preventDefault(); A[b.dataset.a](b.dataset.v, b); }
});
const muda = ev => {
  const c = ev.target.dataset && ev.target.dataset.c; if (!c || !dl || (ev.type === 'input' && ev.target.nodeName === 'SELECT')) return;   // lista: só o "change", para não contar duas vezes
  const v = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value;
  if (dl.muda) dl.muda(c, v); else dl[c] = v;
  redesenha();
};
app.addEventListener('input', muda); app.addEventListener('change', muda);
document.addEventListener('keydown', ev => {
  if (!dl) return;
  if (ev.key === 'Escape') { ev.preventDefault(); return A.fecha(); }
  if (ev.key === 'Enter' && ev.target.nodeName === 'INPUT' && ev.target.type !== 'checkbox') { ev.preventDefault(); if (dl.enter) return dl.enter(ev.target); const b = $('dlg') && $('dlg').querySelector('.pri'); if (b && !b.disabled) { ev.target.blur(); render(); b.click(); } return; }
  if (ev.key === 'Tab') { const l = [...$('dlg').querySelectorAll('button,a[href],input,select')].filter(e => !e.disabled && e.offsetParent); if (!l.length) return; const i = l.indexOf(document.activeElement); if (ev.shiftKey ? i <= 0 : i === l.length - 1) { ev.preventDefault(); l[ev.shiftKey ? l.length - 1 : 0].focus(); } }
});
function rota() { const h = location.hash.slice(1); st.aba = ABAS.some(a => a[0] === h) ? h : 'hoje'; dl = null; st.pop = false; if (window.Camera) Camera.para(); render(); }
addEventListener('hashchange', rota);
let largura = innerWidth; addEventListener('resize', () => { if (innerWidth !== largura) { largura = innerWidth; redesenha(); } });
addEventListener('online', redesenha); addEventListener('offline', redesenha);
addEventListener('beforeunload', ev => { if (window.Banco && Banco.salvando) { ev.preventDefault(); ev.returnValue = ''; } });
let diaAberto = R.hoje(); setInterval(() => { const h = R.hoje(); if (h === diaAberto) return; if (st.dia === diaAberto) st.dia = h; if (st.sem === R.segunda(diaAberto)) st.sem = R.segunda(h); if (st.sd === diaAberto) st.sd = null; diaAberto = h; redesenha(); }, 30000);   // virou o dia com o site aberto
