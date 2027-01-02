/* Rafael Alves · Finanças — telas. Depende de fin-core.js, fin-rules.js e fin-import.js. */
'use strict';
const $ = id => document.getElementById(id);
const CHEV = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#B4BCCB" stroke-width="2.5" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg>';
const ARR = (o, s) => '<svg width="' + (s || 12) + '" height="' + (s || 12) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true" style="flex:none' + (o ? ';transform:rotate(90deg)' : '') + '"><path d="M9 6l6 6-6 6"></path></svg>';
const PN = ['Cumprida', 'Parcial', 'Não cumprida', 'Alerta'];
const pill = (t, long) => t === null || t === undefined ? '<span class="pill" style="background:#242B38;color:#B4BCCB">Sem meta</span>' : '<span class="pill" style="' + TPILL[t] + '">' + (long ? TN[t] : PN[t]) + '</span>';
const dot = (c, x) => '<i class="dot" style="background:' + c + (x ? ';' + x : '') + '"></i>';
const leg = arr => '<div class="legend">' + arr.map(x => typeof x === 'string' ? x : '<span>' + dot(x[1]) + esc(x[0]) + '</span>').join('') + '</div>';
const segBtns = (act, cur, opts) => '<div class="seg sm">' + opts.map(([v, n]) => '<button class="tb' + (cur === v ? ' on' : '') + '" data-act="' + act + '" data-v="' + v + '">' + n + '</button>').join('') + '</div>';
const exBox = (l, v, st) => '<div class="ex"><span class="l">' + l + '</span><b style="' + (st || '') + '">' + v + '</b></div>';
const kpi = (l, v, sub, st) => '<div class="kpi"><span class="l">' + esc(l) + '</span><span class="v" style="' + (st || '') + '">' + v + '</span><span class="l">' + sub + '</span></div>';
const tierOfMonth = (id, x) => tierOf(id, x.y, x.m, valOf(id, x));
const signed = n => (n > 0 ? '+' : '') + brl0(n);
const varTxt = (v, avg, y) => v !== null && avg ? sgn((v / avg - 1) * 100) + ' vs média de ' + y : '';
const poupColor = v => v === null ? 'color:var(--ink)' : v > 0 ? 'color:#4ADE80' : v < 0 ? 'color:#F87171' : 'color:var(--ink)';
function valOf(id, x) {
  switch (id) {
    case 'renda': return x.ativa;
    case 'despesas': return x.desp;
    case 'cartao': return x.d.has ? (x.d.src.card || 0) : null;
    case 'superfluos': return x.d.has ? (x.d.grp.S || 0) : null;
    case 'balanco': return x.desp !== null && x.ativa !== null ? x.ativa - x.desp : null;
    case 'hora': return x.hora;
    case 'cdi': return x.pctCdi;
  }
  return null;
}
const fmtG = (id, n) => id === 'cdi' ? Math.round(n) + '%' : id === 'hora' ? 'R$ ' + Math.round(n).toLocaleString('pt-BR') : kmil(n);
function rng(id, a, b) {
  if (id === 'cdi') return Math.round(a) + ' – ' + Math.round(b) + '%';
  if (id === 'hora') return 'R$ ' + a + ' – ' + b;
  const k = n => (n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  return 'R$ ' + k(a) + ' – ' + k(b) + ' mil';
}
function ranges(id, G) {
  const [a, b, c] = G.v, f = n => fmtG(id, n);
  return G.dir === 'up' ? ['a partir de ' + f(a), rng(id, b, a), rng(id, c, b), 'abaixo de ' + f(c)] : ['até ' + f(a), rng(id, a, b), rng(id, b, c), 'acima de ' + f(c)];
}
function goalLine(id, val, G, low) {
  const a = G.v[0], f = n => fmtG(id, n), d = Math.abs(val - a), dv = id === 'hora' ? 'R$ ' + Math.round(d) : id === 'cdi' ? Math.round(d) + ' p.p.' : brl0(d);
  if (G.dir === 'up') return val >= a ? dv + ' acima da meta de ' + f(a) : (low ? 'faltam ' + dv + ' para ' + f(a) : 'Faltam ' + dv + ' para a meta de ' + f(a));
  return val <= a ? dv + ' abaixo da meta de ' + f(a) : dv + ' acima da meta de ' + f(a);
}
const goalW = (val, G) => Math.max(0, Math.min(100, G.dir === 'up' ? val / (G.v[0] * 1.25) * 100 : val / (G.v[2] * 1.25) * 100));

/* ---------- cabeçalho ---------- */
const TABS = [['geral', 'Geral'], ['renda', 'Renda'], ['despesas', 'Despesas'], ['balanco', 'Balanço'], ['metas', 'Metas'], ['evolucao', 'Evolução']];
function header() {
  return '<header class="top">' +
    '<div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap"><div class="brand"><img src="icones/financas-192.png" width="44" height="44" alt=""><div><div class="n">Rafael Alves</div><div class="s">Finanças</div></div></div>' +
    '<nav class="seg" aria-label="Abas">' + TABS.map(([v, n]) => '<a class="tb' + (S.tab === v ? ' on' : '') + '" href="#' + v + '" data-act="tab" data-v="' + v + '">' + n + '</a>').join('') + '</nav></div>' +
    (S.tab === 'evolucao' ? '' : '<div class="nav" style="display:flex;align-items:center;gap:8px"><button class="btn" data-act="prev" aria-label="Mês anterior" style="width:44px;padding:0"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></button>' +
    '<h1>' + MES[S.m] + ' ' + S.y + '</h1>' +
    '<button class="btn" data-act="next" aria-label="Próximo mês" style="width:44px;padding:0"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></button></div>') +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-left:auto;align-items:center"><a class="btn sm" href="' + ESCALA_URL + '">Agenda</a>' + (S.pronto ? '<button class="btn sm" data-act="import">Importar extrato</button><button class="btn sm pri" data-act="newtx">+ Lançamento</button>' : '') + '</div>' +
    '<div style="flex-basis:100%;display:flex;justify-content:flex-end;margin-top:-8px"><span id="st" class="status"></span></div>' +
    '</header>';
}
const toolRow = btns => '<div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-bottom:-8px">' + btns + '</div>';
const faixasBtn = meta => '<button class="btn md" data-act="faixas" data-v="' + meta + '">Faixas de meta</button>';

/* ---------- gráficos de colunas ---------- */
function columns(cols, H, opt) {
  opt = opt || {};
  /* opt.go = aba de destino: clicar num mês abre essa aba naquele mês */
  const gv = (c, i) => { const q = opt.per && opt.per[i]; return opt.go && q && !q.avg ? ' data-act="goto" data-v="' + opt.go + '|' + q.m + '|' + q.y + '" title="Abrir ' + MS[q.m] + '/' + q.y + '" role="link" tabindex="0"' : ''; };
  return '<div class="chart num" style="grid-template-columns:repeat(' + cols.length + ',minmax(0,1fr))" role="' + (opt.go ? 'group' : 'img') + '" aria-label="' + esc(opt.aria || 'Gráfico') + '">' + cols.map((c, i) =>
    '<div class="col' + (gv(c, i) ? ' go' : '') + '"' + gv(c, i) + '><span class="tv" style="color:' + (opt.tc || '#B4BCCB') + '">' + esc(c.top) + '</span>' +
    '<div class="plot" style="height:' + H + 'px">' + (opt.line && opt.line.p !== null ? '<div style="position:absolute;left:0;right:0;bottom:' + opt.line.p.toFixed(1) + '%;border-top:1px dashed ' + opt.line.c + '"></div>' : '') + c.inner + '</div>' +
    '<span class="lab ell">' + esc(c.lab) + '</span></div>').join('') + '</div>';
}
function stack(total, max, segs, tip) {
  if (!total || total <= 0) return '<div class="stack" style="height:0"></div>';
  const S2 = segs.filter(s => s.v > 0);
  return '<div class="stack" title="' + esc(tip || '') + '" style="height:' + Math.min(100, total / max * 100).toFixed(1) + '%">' +
    S2.map(s => '<i title="' + esc(s.tip || '') + '" style="flex:0 0 calc(' + (s.v / total * 100).toFixed(2) + '% - 1px);background:' + s.c + (s.ring ? ';box-shadow:inset 0 0 0 2px #E8ECF2' : '') + '"></i>').join('') + '</div>';
}
/* períodos dos gráficos: 12 meses do ano escolhido, ou médias anuais */
function periods(view) {
  if (view === 'a') return yearsWithData().map(y => ({ lab: y + ' · média', y, avg: true }));
  return MS.map((l, m) => ({ lab: l, y: S.y, m }));
}
function avgMonths(y, f) {
  let n = 0, s = 0; const last = y === now.getFullYear() ? now.getMonth() : 11;
  for (let m = 0; m <= last; m++) { const v = f(month(y, m)); if (v !== null && v !== undefined) { s += v; n++; } }
  return n ? s / n : null;
}

/* ---------- aba Geral ---------- */
function tabGeral() {
  const x = month(S.y, S.m), A = yearAvg(S.y);
  const tR = tierOf('renda', S.y, S.m, x.ativa), tD = tierOf('despesas', S.y, S.m, x.desp), bal = valOf('balanco', x), tB = tierOf('balanco', S.y, S.m, bal), tH = tierOf('hora', S.y, S.m, x.hora);
  const GD = goalOf('despesas', S.y, S.m), lim = GD ? GD.v[1] : null;
  let h = '<section class="k4 num" aria-label="Indicadores do mês">' +
    kpi('Renda ativa', x.ativa !== null ? brl0(x.ativa) : '—', x.ativa !== null ? varTxt(x.ativa, A.ativa, S.y) : 'aguardando a ' + escLink, txColor(tR)) +
    kpi('Despesas', x.desp !== null ? brl0(x.desp) : '—', x.desp !== null ? (lim ? Math.round(x.desp / lim * 100) + '% do limite de ' + brl0(lim) : 'cartão + contas correntes') : 'sem fatura do cartão no mês', txColor(tD)) +
    kpi('Balanço', bal !== null ? signed(bal) : '—', 'renda ativa − despesas', txColor(tB)) +
    kpi('Valor poupado', x.desp !== null && x.poup !== null ? brl0(x.poup) : '—', 'balanço + renda passiva', x.desp !== null ? poupColor(x.poup) : '') +
    kpi('Remuneração/hora', x.hora !== null ? brl0(x.hora) : '—', x.e.hWork ? (Math.round(x.e.hWork) + ' h na ' + escLink) : 'horas da ' + escLink, txColor(tH)) +
    '</section>';
  /* metas do mês */
  const gm = [['renda', 'Renda ativa'], ['superfluos', 'Gastos supérfluos'], ['balanco', 'Balanço']].map(([id, nm]) => {
    const v = valOf(id, x), G = goalOf(id, S.y, S.m), t = tierOf(id, S.y, S.m, v);
    if (v === null) return '<div style="display:flex;flex-direction:column;gap:6px"><div class="row"><span style="color:var(--soft)">' + nm + '</span><span class="pill" style="background:#242B38;color:#B4BCCB">Sem dados</span></div><div class="row"><b style="font-size:18px;font-family:var(--dis)">—</b><span class="l">sem dados no mês</span></div></div>';
    return '<div style="display:flex;flex-direction:column;gap:6px"><div class="row"><span style="color:var(--soft)">' + nm + '</span>' + pill(t) + '</div>' +
      '<div class="row"><b style="font-size:18px;font-family:var(--dis)">' + brl0(v) + '</b><span style="color:var(--mut);font-size:12px">' + (G ? goalLine(id, v, G, true) : '') + '</span></div>' +
      (G ? (id === 'superfluos' ? tierBar(v, G, t, 10, '#1A2030') : '<div class="bar"><i style="width:' + goalW(v, G).toFixed(1) + '%;background:' + TB[t] + '"></i></div>') : '') + '</div>';
  }).join('');
  /* renda × despesas */
  const view = U.gv || 'm', per = periods(view);
  const vals = per.map(p => {
    if (p.avg) {
      const a = avgMonths(p.y, z => z.ativa), pa = avgMonths(p.y, z => z.ativa !== null ? z.passiva || 0 : null), g = avgMonths(p.y, z => z.desp);
      return { lab: p.lab, a, p: pa || 0, g };
    }
    const z = month(p.y, p.m); return { lab: p.lab, a: z.ativa, p: z.passiva || 0, g: z.desp };
  });
  const max = Math.max(1, ...vals.map(v => Math.max((v.a || 0) + v.p, v.g || 0)));
  const cols = vals.map(v => ({
    lab: v.lab, top: v.a !== null && v.g !== null ? (v.a + v.p - v.g >= 0 ? '+' : '−') + kf(Math.abs(v.a + v.p - v.g)) : '—',
    inner: (v.a !== null ? stack(v.a + v.p, max, [{ v: v.p, c: PASS_C }, { v: v.a, c: '#5C7FBF' }], 'Renda ' + brl0(v.a + v.p) + ' (passiva ' + brl0(v.p) + ')') : '<div class="stack"></div>') +
      (v.g !== null ? stack(v.g, max, [{ v: v.g, c: '#4D566A' }], 'Despesas ' + brl0(v.g)) : '<div class="stack"></div>')
  }));
  const poupY = (() => { let s = 0, any = false; for (let m = 0; m <= (S.y === now.getFullYear() ? Math.min(S.m, now.getMonth()) : S.m); m++) { const z = month(S.y, m); if (z.desp !== null && z.poup !== null) { s += z.poup; any = true; } } return any ? s : null; })();
  const poupAvg = avgMonths(S.y, z => z.desp !== null ? z.poup : null);
  h += '<div class="flex"><section class="card" style="flex:1 1 340px"><div class="row"><h2 class="h2">Metas do mês</h2><a href="#metas" data-act="tab" data-v="metas" style="font-size:12.5px;white-space:nowrap">Ver metas</a></div><div style="display:flex;flex-direction:column;gap:16px" class="num">' + gm + '</div></section>' +
    '<section class="card" style="flex:999 1 620px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2 class="h2">Renda × despesas</h2><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">' +
    leg([['Ativa', '#5C7FBF'], ['Passiva', PASS_C], ['Despesas', '#4D566A'], '<span style="color:#A8F0C8">poupado (R$ mil)</span>']) + segBtns('gv', view, [['m', '12 meses'], ['a', 'Anos']]) + '</div></div>' +
    columns(cols, 170, { go: 'geral', per, tc: '#A8F0C8', aria: 'Renda, gastos e valor poupado por período' }) +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px" class="num">' +
    exBox('Poupado em ' + S.y, poupY !== null ? brl0(poupY) : '—', 'color:#A8F0C8') + exBox('Renda média · ' + S.y, A.ativa !== null ? brl0(A.ativa + (A.passiva || 0)) : '—') + exBox('Despesa média · ' + S.y, A.desp !== null ? brl0(A.desp) : '—') + exBox('Poupado · média ' + S.y, poupAvg !== null ? brl0(poupAvg) : '—') +
    '</div></section></div>';
  /* para onde foi a renda */
  const tot = x.total;
  let onde = '<div class="empty">Sem renda e despesas completas neste mês.</div>';
  if (tot && x.desp !== null) {
    const parts = [['Poupado', tot - x.desp, '#3DDC84'], ['Essenciais', x.d.grp.E || 0, BL.E[1]], ['Prioritários', x.d.grp.P || 0, BL.P[1]], ['Supérfluos', x.d.grp.S || 0, BL.S[1]], ['Sem bloco', x.d.grp.N || 0, BL.N[1]]];
    onde = '<div class="bar" style="height:16px;gap:2px;background:transparent">' + parts.filter(p => p[1] > 0).map(p => '<i style="width:' + (p[1] / tot * 100).toFixed(2) + '%;background:' + p[2] + ';border-radius:4px"></i>').join('') + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px" class="num">' + parts.map(p => '<div class="row"><span style="display:flex;align-items:center;gap:8px;color:var(--soft)">' + dot(p[2]) + p[0] + '</span><span style="display:flex;gap:10px;white-space:nowrap"><span style="width:52px;text-align:right">' + pc(p[1] / tot * 100) + '</span><span style="width:84px;text-align:right;color:var(--mut)">' + brl0(p[1]) + '</span></span></div>').join('') + '</div>';
  }
  /* receitas do mês */
  const src = incomeParts(x, false);
  /* maiores categorias */
  const tk = U.tk || 'c', obj = tk === 'c' ? x.d.cat : x.d.sub, top = Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, 5);
  h += '<div class="flex"><section class="card" style="flex:1 1 360px"><h2 class="h2">Para onde foi a renda</h2>' + onde + '</section>' +
    '<section class="card" style="flex:1 1 300px"><div class="row"><h2 class="h2">Receitas do mês</h2><a href="#renda" data-act="tab" data-v="renda" style="font-size:12.5px;white-space:nowrap">Ver renda</a></div>' +
    (src.T ? '<div style="display:flex;justify-content:center;padding:6px 0">' + donut(src, 170, 114) + '</div><div class="legend" style="justify-content:center;gap:6px 12px">' + src.parts.map(p => '<span>' + dot(p.c) + esc(p.nm) + '</span>').join('') + '</div>' : '<div class="empty">Sem receitas lançadas na ' + escLink + '.</div>') + '</section>' +
    '<section class="card" style="flex:1 1 360px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2 class="h2">' + (tk === 'c' ? 'Maiores categorias' : 'Maiores subcategorias') + '</h2>' + segBtns('tk', tk, [['c', 'Categorias'], ['s', 'Subcategorias']]) + '</div>' +
    '<div style="display:flex;flex-direction:column;gap:10px" class="num">' + (top.length ? top.map(t => '<div><div class="row"><span style="color:var(--soft)" class="ell">' + esc(t[0]) + '</span><span>' + brl0(t[1]) + '</span></div><div class="bar" style="height:8px;margin-top:5px"><i style="width:' + (t[1] / top[0][1] * 100).toFixed(1) + '%;background:#8AB4FF"></i></div></div>').join('') : '<div class="empty">Sem despesas no mês.</div>') + '</div>' +
    '<a href="#despesas" data-act="tab" data-v="despesas" style="font-size:12.5px;align-self:flex-end">Ver despesas</a></section></div>';
  return h;
}
function incomeParts(x, semP) {
  const parts = Object.keys(x.e.by).filter(s => x.e.by[s] > 0).sort((a, b) => x.e.by[b] - x.e.by[a]).map(s => ({ id: s, nm: SV[s].short || SV[s].name, v: x.e.by[s], c: SV[s].c, h: x.e.hrs[s] || 0 }));
  if (!semP && x.passiva > 0) parts.push({ id: 'pass', nm: 'Rendimentos', v: x.passiva, c: PASS_C, h: 0 });
  return { parts, T: parts.reduce((a, p) => a + p.v, 0) };
}
function donut(src, D1, D2) {
  let acc = 0;
  const g = src.parts.map(p => { const s = acc; acc += p.v / src.T * 100; return p.c + ' ' + s.toFixed(2) + '% ' + acc.toFixed(2) + '%'; }).join(',');
  return '<div title="' + esc(src.parts.map(p => p.nm + ' ' + pc(p.v / src.T * 100)).join(' · ')) + '" style="width:' + D1 + 'px;height:' + D1 + 'px;border-radius:50%;background:conic-gradient(' + g + ');display:flex;align-items:center;justify-content:center;flex:none" role="img" aria-label="Participação de cada fonte na renda">' +
    '<div style="width:' + D2 + 'px;height:' + D2 + 'px;border-radius:50%;background:var(--s2);display:flex;flex-direction:column;align-items:center;justify-content:center" class="num"><span class="l">Total</span><b style="font-family:var(--dis);font-size:18px">' + brl0(src.T) + '</b></div></div>';
}

/* ---------- aba Renda ---------- */
const passMax = { ver: -1, v: 1 };
function tabRenda() {
  const x = month(S.y, S.m), A = yearAvg(S.y), tR = tierOf('renda', S.y, S.m, x.ativa), tH = tierOf('hora', S.y, S.m, x.hora);
  const p = x.p, cdi = x.cdiLiq;
  const pasSub = x.passiva !== null ? (p.pct !== null ? pc(p.pct, 2) + ' no mês' : '') + (x.pctCdi !== null ? ' · ' + Math.round(x.pctCdi) + '% do CDI' : '') : 'sem extrato do mês';
  let h = toolRow(faixasBtn('hora')) + '<section class="k4 num" aria-label="Indicadores de renda">' +
    kpi('Renda total', x.total !== null ? brl0(x.total) : '—', 'ativa + passiva') +
    kpi('Renda ativa', x.ativa !== null ? brl0(x.ativa) : '—', x.ativa !== null ? varTxt(x.ativa, A.ativa, S.y) : 'aguardando a ' + escLink, txColor(tR)) +
    kpi('Renda passiva', x.passiva !== null ? brl0(x.passiva) : '—', pasSub, 'color:' + PASS_C) +
    kpi('Remuneração/hora', x.hora !== null ? brl0(x.hora) : '—', Math.round(x.e.hWork) + ' h trabalhadas na ' + escLink, txColor(tH)) +
    kpi('Renda passiva', x.passiva !== null && x.desp ? Math.round(x.passiva / x.desp * 100) + '%' : '—', 'dos gastos') + '</section>';
  /* receitas do mês */
  const semP = !!U.semP, all = incomeParts(x, false), use = incomeParts(x, semP);
  const rows = all.parts.map(q => {
    const off = semP && q.id === 'pass', vh = q.h ? q.v / q.h : null, th = vh !== null ? tierOf('hora', S.y, S.m, vh) : null;
    return '<tr style="' + (off ? 'color:#4D566A' : '') + '"><td class="ell">' + dot(off ? '#3A4152' : q.c, 'margin-right:8px') + esc(q.nm) + '</td><td>' + brl0(q.v) + '</td><td>' + (off ? '—' : pc(q.v / use.T * 100)) + '</td><td style="' + (vh !== null && !off ? txColor(th) : '') + '">' + (vh !== null ? brl0(vh) : '—') + '</td></tr>';
  }).join('');
  h += '<div class="flex"><section class="card" style="flex:999 1 620px"><div class="row" style="align-items:center"><h2 class="h2">Receitas do mês</h2>' + (x.passiva > 0 ? '<button class="ghost" data-act="semP" aria-pressed="' + semP + '">' + (semP ? 'incluir renda passiva' : 'excluir renda passiva') + '</button>' : '') + '</div>' +
    (use.T ? '<div style="display:flex;flex-wrap:wrap;gap:24px;align-items:center"><div style="flex:0 0 180px">' + donut(use, 180, 120) + '</div><div style="flex:1 1 340px;overflow-x:auto"><table class="num" style="min-width:340px"><thead><tr><th style="width:42%">Fonte</th><th>Valor</th><th>%</th><th>R$/hora</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' : '<div class="empty">Sem receitas lançadas na ' + escLink + ' neste mês.</div>') + '</section>';
  /* renda passiva */
  const acc = p ? p.acc.filter(a => a.rend !== null) : [];
  h += '<section class="card" style="flex:1 1 340px"><h2 class="h2">Renda passiva</h2>' +
    '<div class="row num"><b style="font-family:var(--dis);font-size:26px;color:' + PASS_C + '">' + (x.passiva !== null ? brl0(x.passiva) : '—') + '</b><span style="color:var(--soft);white-space:nowrap">' + (p && p.pct !== null ? pc(p.pct, 2) + ' a.m.' : '') + '</span></div>' +
    '<div style="display:flex;flex-direction:column;gap:6px" class="num"><div class="row"><span style="color:var(--soft)">Sua carteira</span><b>' + (p && p.pct !== null ? pc(p.pct, 2) : '—') + '</b></div><div class="row"><span style="color:var(--soft)">CDI líquido de IR no mês</span><span>' + (cdi !== null ? pc(cdi, 2) : '—') + '</span></div>' +
    '<div class="row" style="border-top:1px solid #20263A;padding-top:8px"><span style="color:var(--soft)">Rendimento relativo</span><b>' + (x.pctCdi !== null ? Math.round(x.pctCdi) + '% do CDI' : '—') + '</b></div></div>' +
    (acc.length ? '<table class="num"><thead><tr><th style="width:46%">Aplicação</th><th>Rendeu</th><th>% a.m.</th></tr></thead><tbody>' + acc.map(a => '<tr><td style="white-space:normal">' + esc(a.nm) + '</td><td>' + brl0(a.rend) + '</td><td>' + (a.pct !== null ? pc(a.pct, 2) : '—') + '</td></tr>').join('') + '</tbody></table>' : '<div class="empty">Importe o extrato da conta Nubank do mês para ver os rendimentos.</div>') +
    '<span class="l" style="white-space:normal">' + (acc.some(a => a.id.startsWith('man:')) ? 'conta: líquido de IR, como no extrato · investimentos: pela variação do saldo informado' : 'rendimento líquido de IR, como no extrato') + '</span></section></div>';
  /* evolução por fonte */
  const view = U.rv || 'm', per = periods(view), svcs = new Set();
  const vals = per.map(q => {
    const o = {};
    if (q.avg) {
      let n = 0; const last = q.y === now.getFullYear() ? now.getMonth() : 11;
      for (let m = 0; m <= last; m++) { const z = month(q.y, m); if (z.ativa === null) continue; n++; Object.keys(z.e.by).forEach(s => { o[s] = (o[s] || 0) + z.e.by[s]; }); o.pass = (o.pass || 0) + (z.passiva || 0); }
      if (!n) return null; Object.keys(o).forEach(k => { o[k] /= n; });
    } else { const z = month(q.y, q.m); if (z.ativa === null) return null; Object.assign(o, z.e.by); o.pass = z.passiva || 0; }
    Object.keys(o).forEach(k => { if (k !== 'pass' && o[k] > 0) svcs.add(k); });
    return o;
  });
  const tsum = k => vals.reduce((a, o) => a + (o && o[k] || 0), 0), order = [...svcs].sort((a, b) => tsum(b) - tsum(a));
  const col = k => k === 'pass' ? PASS_C : SV[k].c, nmk = k => k === 'pass' ? 'Rendimentos' : (SV[k].short || SV[k].name);
  const max = Math.max(1, ...vals.map(o => o ? Object.values(o).reduce((a, b) => a + b, 0) : 0));
  const cols = per.map((q, i) => {
    const o = vals[i]; if (!o) return { lab: q.lab, top: '—', inner: '<div class="stack"></div>' };
    const t = Object.values(o).reduce((a, b) => a + b, 0), keys = ['pass'].concat(order.slice().reverse());
    return { lab: q.lab, top: kf(t), inner: stack(t, max, keys.map(k => ({ v: o[k] || 0, c: col(k), tip: nmk(k) + ' ' + brl0(o[k] || 0) })), keys.filter(k => o[k]).map(k => nmk(k) + ' ' + brl0(o[k])).join(' · ')) };
  });
  /* evolução da renda passiva */
  /* sempre os 12 meses até o mês escolhido (sem passar do mês atual) */
  const [ey, em] = S.y > now.getFullYear() || (S.y === now.getFullYear() && S.m > now.getMonth()) ? [now.getFullYear(), now.getMonth()] : [S.y, S.m];
  const pas = Array.from({ length: 12 }, (_, i) => { const [y, m] = ymAdd(ey, em, i - 11); return { l: MS[m], y, z: month(y, m) }; });
  /* escala fixa: o maior rendimento mensal de todo o histórico, para comparar meses diferentes */
  if (passMax.ver !== S.ver) { passMax.ver = S.ver; passMax.v = Math.max(1, ...Object.keys(PATM()).map(k => { const [y, m] = k.split('-').map(Number); return month(y, m - 1).passiva || 0; })); }
  const pmax = Math.max(passMax.v, ...pas.map(q => q.z.passiva || 0));
  const pcts = pas.map(q => q.z.p && q.z.p.pct).filter(v => v !== null && v !== undefined);
  h += '<div class="flex"><section class="card" style="flex:999 1 620px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2 class="h2">Evolução da renda por fonte</h2>' + segBtns('rv', view, [['m', '12 meses'], ['a', 'Anos']]) + '</div>' +
    columns(cols, 170, { go: 'renda', per, aria: 'Renda por fonte em cada período' }) + leg(order.map(k => [nmk(k), col(k)]).concat([['Rendimentos', PASS_C], '<span style="color:var(--mut)">total em R$ mil</span>'])) + '</section>' +
    '<section class="card" style="flex:1 1 340px"><h2 class="h2">Evolução da renda passiva</h2>' +
    '<div style="display:grid;grid-template-columns:repeat(' + pas.length + ',minmax(0,1fr));gap:5px;align-items:end;height:150px;border-bottom:1px solid var(--b2)" role="img" aria-label="Rendimentos mensais">' + pas.map(q => '<div title="' + q.l + '/' + q.y + ': ' + (q.z.passiva !== null ? brl0(q.z.passiva) : 'sem extrato') + '" style="background:' + PASS_C + ';border-radius:3px 3px 1px 1px;height:' + ((q.z.passiva || 0) / pmax * 100).toFixed(1) + '%"></div>').join('') + '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(' + pas.length + ',minmax(0,1fr));gap:5px;font-size:10.5px;color:var(--mut);text-align:center">' + pas.map(q => '<span class="ell">' + q.l + '</span>').join('') + '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px" class="num">' + exBox('Valor investido', p ? brl0(p.total) : '—') + exBox('Média anual (% a.m.)', pcts.length ? pc(pcts.reduce((a, b) => a + b, 0) / pcts.length, 2) : '—') + '</div></section></div>';
  return h;
}

/* ---------- aba Despesas ---------- */
function seriesFor(dim, ref) {
  if (dim === 'm') return [['card', 'Cartão Nubank', SRC.card[1]], ['nu', 'Conta Nubank', SRC.nu[1]], ['bb', 'Conta BB', SRC.bb[1]], ['man', 'Outros', SRC.man[1]]].map(s => ({ nm: s[1], c: s[2], f: d => d.src[s[0]] || 0 }));
  if (dim === 'c') {
    const top = Object.entries(ref.cat).sort((a, b) => b[1] - a[1]).slice(0, 5).map(e => e[0]);
    return top.map((k, j) => ({ nm: k, c: CC[j], f: d => d.cat[k] || 0 })).concat([{ nm: 'Outras', c: CC[5], f: d => d.T - top.reduce((a, k) => a + (d.cat[k] || 0), 0) }]);
  }
  return ['E', 'P', 'S', 'N'].map(k => ({ nm: BL[k][0], c: BL[k][1], f: d => d.grp[k] || 0 }));
}
function parcelas() {
  /* parcelas ainda por vir, a partir dos lançamentos do cartão até o mês escolhido */
  const lastK = ymk(S.y, S.m), seen = [];
  Object.keys(D.tx).filter(k => k.slice(3) <= lastK).forEach(k => (D.tx[k].items || []).forEach(t => {
    if (t.src !== 'card' || !t.parc) return;
    /* a primeira parcela costuma ter centavos a mais: diferença de até R$ 0,20 é a mesma compra */
    const [n, N] = t.parc.split('/').map(Number), i = seen.findIndex(p => p.est === t.est && p.N === N && Math.abs(p.v - t.v) < .2);
    const novo = { est: t.est, nm: FinRules.display(t.est), n, N, v: t.v, ym: t.d.slice(0, 7) }; if (i < 0) seen.push(novo); else if (seen[i].n < n) seen[i] = novo;
  }));
  return seen.filter(p => p.N > p.n).map(p => {
    const [y, m] = p.ym.split('-').map(Number), left = p.N - p.n, [ey, em] = ymAdd(y, m - 1, left);
    const off = (S.y * 12 + S.m) - (y * 12 + m - 1);   // meses entre a última parcela vista e o mês escolhido
    return Object.assign(p, { left: left - off, fim: ymLab(ey, em) });
  }).filter(p => p.left > 0).sort((a, b) => b.v * b.left - a.v * a.left);
}
function tabDespesas() {
  const x = month(S.y, S.m), d = x.d, A = yearAvg(S.y), T = d.T || 0;
  const tD = tierOf('despesas', S.y, S.m, x.desp), tC = tierOf('cartao', S.y, S.m, valOf('cartao', x)), tS = tierOf('superfluos', S.y, S.m, valOf('superfluos', x));
  const GS = goalOf('superfluos', S.y, S.m), cc = T - (d.src.card || 0), pT = v => T ? pc(v / T * 100) + ' das despesas' : '';
  let h = toolRow('<button class="btn md" data-act="cls">Classificar subcategorias</button>' + faixasBtn('despesas'));
  h += '<section class="k6 num" aria-label="Indicadores de despesas">' +
    kpi('Despesas do mês', d.n ? brl0(T) : '—', d.has ? varTxt(T, A.desp, S.y) : (d.n ? 'sem fatura do cartão no mês' : ''), d.has ? txColor(tD) : '') +
    kpi('Cartão de crédito', d.n ? brl0(d.src.card || 0) : '—', pT(d.src.card || 0), d.has ? txColor(tC) : '') +
    kpi('Contas correntes', d.n ? brl0(cc) : '—', pT(cc)) +
    kpi('Gastos essenciais', d.n ? brl0(d.grp.E || 0) : '—', pT(d.grp.E || 0)) +
    kpi('Gastos prioritários', d.n ? brl0(d.grp.P || 0) : '—', pT(d.grp.P || 0)) +
    kpi('Gastos supérfluos', d.n ? brl0(d.grp.S || 0) : '—', GS ? 'meta de até ' + brl0(GS.v[0]) : 'sem meta', d.has ? txColor(tS) : '') + '</section>';
  /* por meio */
  const meios = [['card', 'Cartão Nubank'], ['nu', 'Conta Nubank'], ['bb', 'Conta BB'], ['man', 'Outros']].filter(s => d.src[s[0]] > 0);
  if (T > 0) h += '<section class="card num" style="gap:8px;padding:12px 18px" aria-label="Despesas por meio"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px 18px;flex-wrap:wrap;font-size:12.5px"><span style="font-weight:600;font-size:13px">Por meio</span><span style="display:flex;gap:6px 16px;flex-wrap:wrap;color:var(--soft)">' +
    meios.map(s => '<span style="display:flex;align-items:center;gap:6px">' + dot(SRC[s[0]][1]) + s[1] + ' <b style="color:var(--ink)">' + brl0(d.src[s[0]]) + '</b> ' + pc(d.src[s[0]] / T * 100) + '</span>').join('') + '</span></div>' +
    '<div class="bar" style="height:6px;gap:2px;background:transparent">' + meios.map(s => '<i style="width:' + (d.src[s[0]] / T * 100).toFixed(2) + '%;background:' + SRC[s[0]][1] + ';border-radius:3px"></i>').join('') + '</div></section>';
  /* evolução */
  const view = U.dv || 'm', dim = U.dim || 'b', per = periods(view), ser = seriesFor(dim, d.n ? d : despMonth(S.y, S.m));
  const com = cfg().com || {}, GD = goalOf('despesas', S.y, S.m), lim = GD ? GD.v[1] : null;
  const vals = per.map(q => {
    if (q.avg) {
      let n = 0; const acc = ser.map(() => 0); let t = 0; const last = q.y === now.getFullYear() ? now.getMonth() : 11;
      for (let m = 0; m <= last; m++) { const z = despMonth(q.y, m); if (!z.has) continue; n++; t += z.T; ser.forEach((s, j) => { acc[j] += s.f(z); }); }
      return n ? { t: t / n, parts: acc.map(v => v / n) } : null;
    }
    const z = despMonth(q.y, q.m); return z.has ? { t: z.T, parts: ser.map(s => s.f(z)) } : null;
  });
  const max = Math.max(1, lim ? lim * 1.15 : 0, ...vals.map(v => v ? v.t : 0));
  const cols = per.map((q, i) => {
    const v = vals[i]; if (!v) return { lab: q.lab, top: '—', inner: '<div class="stack"></div>' };
    return { lab: q.lab, top: kf(v.t), inner: stack(v.t, max, ser.map((s, j) => { const c = !q.avg ? com[ymk(q.y, q.m) + '|' + s.nm] : null; return { v: Math.max(0, v.parts[j]), c: s.c, ring: !!c, tip: q.lab + ' · ' + s.nm + ': ' + brl0(v.parts[j]) + (c ? '\n' + c : '') }; }).reverse()) };
  });
  h += '<section class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2 class="h2">Evolução das despesas</h2><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
    '<button class="ghost" style="height:30px" data-act="com">inserir comentário</button>' + segBtns('dim', dim, [['b', 'Bloco'], ['m', 'Meio'], ['c', 'Categoria']]) + segBtns('dv', view, [['m', '12 meses'], ['a', 'Anos']]) + '</div></div>' +
    columns(cols, 180, { go: 'despesas', per, aria: 'Despesas por período', line: lim ? { p: lim / max * 100, c: '#FF8A80' } : null }) +
    leg(ser.map(s => [s.nm, s.c]).concat([(lim ? '<span style="color:#FF8A80"><i style="width:16px;border-top:1px dashed #FF8A80"></i>limite ' + brl0(lim) + '</span>' : ''), '<span>' + dot('transparent', 'box-shadow:inset 0 0 0 2px #E8ECF2') + 'com comentário</span>', '<span style="color:var(--mut)">total em R$ mil</span>'])) + '</section>';
  /* próximas parcelas */
  const P = parcelas(), pm = [0, 1, 2, 3, 4, 5].map(i => P.reduce((a, p) => a + (p.left > i ? p.v : 0), 0)), pmMax = Math.max(1, ...pm);
  const parcCard = '<section class="card num"><div class="row"><h2 class="h2">Próximas parcelas</h2><span style="font-size:12.5px;color:var(--mut);white-space:nowrap">' + brl0(P.reduce((a, p) => a + p.v * p.left, 0)) + ' a pagar</span></div>' +
    (P.length ? '<div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;align-items:end;height:90px;border-bottom:1px solid var(--b2)" role="img" aria-label="Parcelas a pagar nos próximos 6 meses">' + pm.map(v => '<div style="display:flex;flex-direction:column;justify-content:flex-end;height:100%;gap:3px"><span style="font-size:10.5px;color:var(--soft);text-align:center" class="ell">' + (v ? kf(v) : '') + '</span><div style="background:#7C3AED;border-radius:3px 3px 1px 1px;height:' + (v / pmMax * 72).toFixed(1) + 'px"></div></div>').join('') + '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;font-size:11px;color:var(--mut);text-align:center">' + [1, 2, 3, 4, 5, 6].map(i => '<span>' + MS[ymAdd(S.y, S.m, i)[1]] + '</span>').join('') + '</div>' +
      '<table><thead><tr><th style="width:40%">Compra</th><th>Próxima</th><th>Valor</th><th>Termina</th></tr></thead><tbody>' + P.slice(0, 8).map(p => '<tr><td class="ell">' + esc(p.nm) + '</td><td style="color:var(--soft)">' + (p.N - p.left + 1) + '/' + p.N + '</td><td>' + brl(p.v) + '</td><td style="color:var(--soft)">' + p.fim + '</td></tr>').join('') + '</tbody></table>' : '<div class="empty">Nenhuma compra parcelada em aberto.</div>') + '</section>';
  /* por categoria */
  const cm = {}; d.items.forEach(t => { (cm[t.cat] = cm[t.cat] || {})[t.sub] = (cm[t.cat][t.sub] || 0) + t.a; });
  const cats = Object.entries(d.cat).sort((a, b) => b[1] - a[1]);
  const catCard = '<section class="card"><div class="row"><h2 class="h2">Por categoria</h2><span style="color:var(--mut);font-size:12px">toque para abrir</span></div><div style="display:flex;flex-direction:column;gap:2px" class="num">' +
    (cats.length ? cats.map(([c, v]) => { const o = U.cat === c; return '<div style="display:flex;flex-direction:column"><button data-act="cat" data-v="' + esc(c) + '" aria-expanded="' + o + '" style="display:flex;flex-direction:column;gap:5px;padding:8px 6px;border:0;border-radius:10px;background:transparent;color:var(--ink);text-align:left;width:100%"><span class="row" style="width:100%"><span style="display:flex;align-items:center;gap:8px;color:var(--soft)" class="ell">' + ARR(o) + esc(c) + '</span><span style="white-space:nowrap">' + brl0(v) + ' <span style="color:var(--mut)">· ' + pc(v / T * 100) + '</span></span></span><span class="bar" style="height:6px;width:100%"><i style="width:' + (v / cats[0][1] * 100).toFixed(1) + '%;background:#8AB4FF"></i></span></button>' +
      (o ? '<div style="display:flex;flex-direction:column;gap:6px;padding:4px 6px 10px 26px">' + Object.entries(cm[c]).sort((a, b) => b[1] - a[1]).map(([s, w]) => '<div class="row" style="font-size:12.5px"><span style="display:flex;align-items:center;gap:8px;color:var(--soft)" class="ell">' + dot(BL[groupOf(s)][1], 'width:8px;height:8px') + esc(s) + '</span><span style="white-space:nowrap">' + brl0(w) + '</span></div>').join('') + '</div>' : '') + '</div>'; }).join('') : '<div class="empty">Sem despesas no mês.</div>') + '</div></section>';
  /* por bloco */
  const hid = U.hid || {};
  const blk = ['E', 'P', 'S', 'N'].filter(k => (d.grp[k] || 0) !== 0 || k !== 'N');
  const blkCard = '<section class="card" style="flex:999 1 560px"><div class="row"><h2 class="h2">Despesas por bloco</h2><span style="color:var(--mut);font-size:12px">% sobre o total de despesas</span></div>' +
    (T > 0 ? '<div class="bar" style="height:22px;gap:2px;background:transparent">' + blk.filter(k => d.grp[k] > 0).map(k => '<i style="border-radius:5px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#0B0E13;font-style:normal;overflow:hidden;white-space:nowrap;width:' + (d.grp[k] / T * 100).toFixed(2) + '%;background:' + BL[k][1] + '">' + (d.grp[k] / T >= .05 ? pc(d.grp[k] / T * 100) : '') + '</i>').join('') + '</div>' : '') +
    '<div style="display:flex;flex-direction:column;gap:14px" class="num">' + blk.map(k => {
      const open = !hid[k], subs = Object.entries(d.sub).filter(([s]) => groupOf(s) === k).sort((a, b) => b[1] - a[1]), v = d.grp[k] || 0;
      return '<div style="display:flex;flex-direction:column"><button data-act="blk" data-v="' + k + '" aria-expanded="' + open + '" style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:8px 6px;border:0;border-bottom:1px solid var(--b3);background:transparent;color:var(--ink);font-size:14px;text-align:left;width:100%"><span style="display:flex;align-items:center;gap:8px;font-weight:600">' + ARR(open) + dot(BL[k][1]) + BL[k][0] + '</span><span style="white-space:nowrap"><b>' + brl0(v) + '</b> <span style="color:var(--mut)">· ' + (T ? pc(v / T * 100) : '—') + '</span></span></button>' +
        (open ? subs.map(([s, w]) => {
          const so = U.sub === s;
          return '<div style="display:flex;flex-direction:column"><button data-act="sub" data-v="' + esc(s) + '" aria-expanded="' + so + '" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 6px 7px 24px;border:0;border-bottom:1px solid #1A2030;background:transparent;color:var(--ink);font-size:13px;text-align:left;width:100%"><span style="display:flex;align-items:center;gap:8px;color:var(--soft)" class="ell">' + ARR(so, 11) + esc(s) + '</span><span style="white-space:nowrap">' + brl0(w) + ' <span style="color:var(--mut);display:inline-block;min-width:44px;text-align:right">' + pc(w / T * 100) + '</span></span></button>' +
            (so ? '<div style="margin:6px 0 8px 24px;background:#0E121A;border:1px solid #20263A;border-radius:12px;padding:4px 12px">' + d.items.filter(t => t.sub === s).sort((a, b) => a.d < b.d ? -1 : 1).map(t => '<button data-act="tx" data-v="' + esc(t.id) + '" title="Reclassificar" style="display:grid;grid-template-columns:54px minmax(0,1fr) 110px 90px;gap:10px;align-items:center;padding:7px 0;border:0;border-bottom:1px solid #1A2030;background:transparent;color:var(--ink);font-size:12.5px;width:100%;text-align:left"><span style="color:var(--mut)">' + t.d.slice(8) + '/' + t.d.slice(5, 7) + '</span><span class="ell">' + (t.an ? '<span class="an" title="gasto anual, dividido em 12 meses">' + t.an + '</span>' : '') + esc(t.nm) + (t.parc ? ' <span style="color:var(--mut)">' + t.parc + '</span>' : '') + '</span><span class="ell" style="color:var(--mut)">' + SRC[t.src][0] + '</span><span style="text-align:right">' + brl(t.a) + '</span></button>').join('') + '</div>' : '') + '</div>';
        }).join('') : '') + '</div>';
    }).join('') + '</div></section>';
  h += '<div class="flex" style="align-items:flex-start"><div style="flex:1 1 400px;display:flex;flex-direction:column;gap:20px">' + catCard + anCard(S.y, S.m) + parcCard + '</div>' + blkCard + '</div>';
  return h;
}

/* ---------- aba Balanço ---------- */
function tabBalanco() {
  const x = month(S.y, S.m), bal = valOf('balanco', x), tR = tierOf('renda', S.y, S.m, x.ativa), tD = tierOf('despesas', S.y, S.m, x.desp), tB = tierOf('balanco', S.y, S.m, bal), p = x.p;
  let h = toolRow(faixasBtn('balanco')) + '<section class="k4 num" aria-label="Indicadores do balanço">' +
    kpi('Renda ativa', x.ativa !== null ? brl0(x.ativa) : '—', 'plantões, turnos e laudos', txColor(tR)) +
    kpi('Gastos', x.desp !== null ? brl0(x.desp) : '—', 'cartão + contas correntes', txColor(tD)) +
    kpi('Balanço', bal !== null ? signed(bal) : '—', bal !== null && x.ativa ? pc(bal / x.ativa * 100) + ' da renda ativa' : 'renda ativa − gastos', txColor(tB)) +
    kpi('Renda passiva', x.passiva !== null ? '+' + brl0(x.passiva) : '—', x.passiva !== null ? (p.pct !== null ? pc(p.pct, 2) + ' no mês' : '') + (x.pctCdi !== null ? ' · ' + Math.round(x.pctCdi) + '% do CDI' : '') : 'sem extrato do mês', 'color:' + PASS_C) +
    kpi('Valor poupado', bal !== null ? brl0(x.poup) : '—', 'balanço + renda passiva', bal !== null ? poupColor(x.poup) : '') + '</section>';
  /* da renda ao valor poupado */
  let wf = '<div class="empty">Sem renda e despesas completas neste mês.</div>';
  if (bal !== null) {
    /* cascata: cada coluna vai de a até b; valores negativos ficam abaixo da linha base */
    const ps = x.passiva || 0, pp = bal + ps;
    const top = Math.max(x.ativa, bal, bal + ps, pp, 0), bot = Math.min(0, bal, bal + ps, pp), rg = Math.max(top - bot, 1);
    const Y = v => ((v - bot) / rg * 100).toFixed(2), zero = Y(0);
    const bx = (a, b, col, lab, val, vc) => {
      const lo = Math.min(a, b), hi = Math.max(a, b), r = lo === 0 ? '4px 4px 1px 1px' : hi === 0 ? '1px 1px 4px 4px' : '4px';
      return '<div style="display:flex;flex-direction:column;gap:6px"><b style="font-size:12.5px;text-align:center;' + (vc ? 'color:' + vc : '') + '">' + val + '</b><div style="position:relative;height:200px">' +
        (hi > lo ? '<i style="position:absolute;left:0;right:0;bottom:' + Y(lo) + '%;height:' + ((hi - lo) / rg * 100).toFixed(2) + '%;background:' + col + ';border-radius:' + r + '"></i>' : '') +
        '<i style="position:absolute;left:0;right:0;bottom:' + zero + '%;border-top:1px solid var(--b2)"></i></div><span style="font-size:11.5px;color:var(--mut);text-align:center" class="ell">' + lab + '</span></div>';
    };
    wf = '<div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px" class="num" role="img" aria-label="Renda ativa menos gastos é o balanço; com a renda passiva, vira o valor poupado">' +
      bx(0, x.ativa, '#5C7FBF', 'Renda ativa', kf(x.ativa)) + bx(bal, x.ativa, '#4D566A', 'Gastos', '−' + kf(x.desp), '#FF8A80') + bx(0, bal, bal < 0 ? '#A13A3A' : '#1F8F55', 'Balanço', (bal < 0 ? '−' : '') + kf(Math.abs(bal)), bal < 0 ? '#FF8A80' : '#A8F0C8') +
      bx(bal, bal + ps, PASS_C, 'Passiva', '+' + kf(ps), PASS_C) + bx(0, pp, pp < 0 ? '#C2453F' : '#3DDC84', 'Poupado', (pp < 0 ? '−' : '') + kf(Math.abs(pp)), pp < 0 ? '#FF8A80' : '#3DDC84') + '</div><span style="color:var(--mut);font-size:12px">em R$ mil</span>';
  }
  /* renda × despesas em 12 meses */
  const base = [-15, -14, -13, -12, -11, -10, -9].map(k => ymAdd(S.y, S.m, k));
  const avgB = f => { const v = base.map(([y, m]) => f(month(y, m))).filter(v => v !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const aR = avgB(z => z.ativa), aD = avgB(z => z.desp);
  const vR = aR && x.ativa !== null ? (x.ativa / aR - 1) * 100 : null, vD = aD && x.desp !== null ? (x.desp / aD - 1) * 100 : null;
  const line = (nm, a, b, v, good) => '<span style="color:var(--soft)" class="ell">' + nm + '</span><span style="text-align:right">' + (a !== null ? brl0(a) : '—') + '</span><span style="text-align:right">' + (b !== null ? brl0(b) : '—') + '</span><b style="text-align:right;' + (v !== null ? 'color:' + (good(v) ? '#4ADE80' : '#F87171') : '') + '">' + (v !== null ? sgn(v) : '—') + '</b>';
  const gap = vR !== null && vD !== null ? vR - vD : null, gapT = gap !== null ? Math.abs(gap).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' p.p.' : '';
  const cmp = '<section class="card num"><h2 class="h2">Renda × despesas em 12 meses</h2><div style="display:grid;grid-template-columns:minmax(0,1.2fr) repeat(3,minmax(0,1fr));gap:8px 12px;font-size:13px;align-items:baseline"><span></span><span class="l" style="text-align:right;white-space:normal">há 12 meses</span><span class="l" style="text-align:right">' + ymLab(S.y, S.m) + '</span><span class="l" style="text-align:right">variação</span>' +
    line('Renda ativa', aR, x.ativa, vR, v => v >= 0) + line('Despesas', aD, x.desp, vD, v => v <= 0) + '</div>' +
    '<div style="border-top:1px solid #20263A;padding-top:10px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12.5px">' + (gap !== null ? '<b style="color:' + (gap >= 0 ? '#4ADE80' : '#F87171') + '">' + (gap >= 0 ? 'Renda cresceu ' + gapT + ' a mais que as despesas' : 'Despesas cresceram ' + gapT + ' a mais que a renda') + '</b>' : '<b style="color:var(--mut)">Sem dados suficientes de 12 meses atrás</b>') + '<span style="color:var(--mut)">base: média de ' + ymLab(...base[0]) + ' a ' + ymLab(...base[6]) + '</span></div></section>';
  /* patrimônio */
  let pat = '<div class="empty">Importe os extratos das contas para ver o patrimônio.</div>', ptot = '';
  if (p) {
    const prev = patMonth(...ymAdd(S.y, S.m, -1)), dm = p.exact && prev && prev.exact ? p.total - prev.total : null, cdi = x.cdiLiq;
    ptot = '<b style="font-family:var(--dis);font-size:22px">' + brl0(p.total) + '</b>' + (dm !== null ? '<span style="color:' + (dm >= 0 ? '#A8F0C8' : '#FF8A80') + ';font-size:12.5px;white-space:nowrap">' + signed(dm) + ' no mês</span>' : '');
    const rc = a => { if (a.pct === null || !cdi) return ''; const r = a.pct / cdi; return 'color:' + (r >= 1 ? '#4ADE80' : r >= .8 ? '#FACC15' : '#F87171') + ';font-weight:600'; };
    const mv = Object.entries(PATMV()).filter(([id, v]) => !(v.a === 'rf' && id[0] === 'b')).map(([, v]) => v).filter(v => v.d <= ymk(S.y, S.m) + '-31' && Math.abs(v.v) >= 100).sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 3);
    pat = '<div class="bar" style="height:14px;gap:2px;background:transparent">' + p.acc.map(a => '<i style="width:' + (a.fim / p.total * 100).toFixed(2) + '%;background:' + a.c + ';border-radius:4px"></i>').join('') + '</div>' +
      '<div style="overflow-x:auto"><table class="num" style="min-width:700px"><thead><tr><th style="width:26%">Conta ou investimento</th><th style="text-align:left">Tipo</th><th>Saldo</th><th>%</th><th>Rendeu</th><th>% no mês</th><th>Liquidez</th></tr></thead><tbody>' +
      p.acc.map(a => '<tr><td style="white-space:normal"><span style="display:flex;align-items:center;gap:8px">' + dot(a.c, 'flex:none') + '<span>' + esc(a.nm) + '</span></span></td><td style="text-align:left;color:var(--soft);white-space:normal">' + esc(a.tipo) + '</td><td' + (a.asOf !== ymk(S.y, S.m) || a.est ? ' title="' + (a.est ? 'estimado pelas aplicações e resgates do extrato do BB' : 'último saldo informado: ' + ymLab(+a.asOf.slice(0, 4), +a.asOf.slice(5) - 1)) + '"' : '') + '>' + brl0(a.fim) + (a.asOf !== ymk(S.y, S.m) || a.est ? '<span style="color:var(--mut)">*</span>' : '') + '</td><td>' + pc(a.fim / p.total * 100) + '</td><td style="' + (a.rend === null ? 'color:var(--mut)' : '') + '">' + (a.rend !== null ? brl0(a.rend) : a.fa ? '<span title="falta a entrada ou saída do mês" style="color:#FACC15">informar</span>' : '—') + '</td><td style="' + (a.pct === null ? 'color:var(--mut)' : rc(a)) + '">' + (a.pct !== null ? pc(a.pct, 2) : '—') + '</td><td style="color:var(--soft)">' + esc(a.liq) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<div class="legend num"><span style="color:var(--mut)">CDI líquido de IR (15%) no mês: ' + (cdi !== null ? pc(cdi, 2) : '—') + '</span><span>' + dot('#4ADE80') + 'acima do CDI</span><span>' + dot('#FACC15') + '0,8 a 1× o CDI</span><span>' + dot('#F87171') + 'abaixo de 0,8× o CDI</span>' + (p.acc.some(a => a.asOf !== ymk(S.y, S.m) || a.est) ? '<span style="color:var(--mut)">* último saldo conhecido ou estimado</span>' : '') + '</div>' +
      (mv.length ? '<div style="display:flex;flex-wrap:wrap;gap:8px 18px;font-size:12.5px;color:var(--soft)" class="num"><span>Últimos movimentos:</span>' + mv.map(v => '<span>' + v.d.slice(8) + '/' + v.d.slice(5, 7) + ' ' + (v.v >= 0 ? 'aporte' : 'resgate') + ' ' + esc(v.a === 'rf' ? 'Conta BB' : v.nm) + ' <b style="color:' + (v.v >= 0 ? '#A8F0C8' : '#FF8A80') + '">' + signed(v.v) + '</b></span>').join('') + '</div>' : '');
  }
  h += '<div class="flex"><div style="flex:1 1 460px;display:flex;flex-direction:column;gap:20px"><section class="card"><h2 class="h2">Da renda ao valor poupado</h2>' + wf + '</section>' + cmp + '</div>' +
    '<section class="card" style="flex:999 1 640px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap" class="num"><h2 class="h2">Patrimônio</h2>' + ptot + '</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn md" data-act="saldos">Atualizar saldos</button><button class="btn md" data-act="aporte">+ Aporte ou resgate</button></div></div>' + pat + '</section></div>';
  /* evolução do balanço */
  const view = U.bv || 'm', GB = goalOf('balanco', S.y, S.m);
  let evo;
  if (view === 'm') {
    const vals = MS.map((l, m) => { const z = month(S.y, m), b = valOf('balanco', z); return b === null ? null : { b, p: z.passiva || 0 }; });
    const max = Math.max(1, GB ? GB.v[0] * 1.5 : 0, ...vals.map(v => v ? Math.max(v.b + v.p, 0) : 0));
    const cols = MS.map((l, m) => { const v = vals[m]; if (!v) return { lab: l, top: '—', inner: '<div class="stack"></div>' }; const t = v.b + v.p; return { lab: l, top: (t < 0 ? '−' : '') + kf(Math.abs(t)), inner: t > 0 ? stack(t, max, [{ v: v.p, c: PASS_C }, { v: Math.max(v.b, 0), c: '#1F8F55' }], l + ': balanço ' + brl0(v.b) + ' + passiva ' + brl0(v.p)) : '<div class="stack"></div>' }; });
    evo = columns(cols, 160, { go: 'balanco', per: MS.map((l, m) => ({ y: S.y, m })), tc: '#3DDC84', aria: 'Balanço e valor poupado por mês', line: GB ? { p: GB.v[0] / max * 100, c: '#22C55E' } : null }) +
      leg([['Balanço', '#1F8F55'], ['Renda passiva', PASS_C], '<span style="color:#3DDC84">Valor poupado (R$ mil)</span>', GB ? '<span style="color:#4ADE80"><i style="width:16px;border-top:1px dashed #22C55E"></i>Meta ' + kmil(GB.v[0]) + '</span>' : '']);
  } else {
    evo = '<div style="overflow-x:auto"><table class="num" style="min-width:620px;table-layout:auto"><thead><tr><th>Ano</th><th>Renda ativa</th><th>Gastos</th><th>Balanço</th><th>Passiva</th><th>Poupado</th></tr></thead><tbody>' + yearsWithData().map(y => {
      let ra = 0, ga = 0, pa = 0, n = 0; const last = y === now.getFullYear() ? now.getMonth() : 11;
      for (let m = 0; m <= last; m++) { const z = month(y, m); if (z.ativa === null || z.desp === null) continue; n++; ra += z.ativa; ga += z.desp; pa += z.passiva || 0; }
      return '<tr><td style="text-align:left">' + y + (y === now.getFullYear() ? ' <span style="color:var(--mut)">até ' + MS[last] + '</span>' : '') + (n && n < last + 1 ? ' <span style="color:var(--mut)">· ' + n + ' meses</span>' : '') + '</td><td>' + (n ? brl0(ra) : '—') + '</td><td>' + (n ? brl0(ga) : '—') + '</td><td>' + (n ? brl0(ra - ga) : '—') + '</td><td>' + (n ? brl0(pa) : '—') + '</td><td style="color:#3DDC84">' + (n ? brl0(ra - ga + pa) : '—') + '</td></tr>';
    }).join('') + '</tbody></table></div><span class="l">somente meses com renda e despesas completas</span>';
  }
  /* evolução do patrimônio */
  const pts = []; for (let k = -11; k <= 0; k++) { const [y, m] = ymAdd(S.y, S.m, k), q = patMonth(y, m); if (q && q.exact) pts.push({ i: k + 11, v: q.total, l: MS[m], t: ymLab(y, m) }); }
  let svg = '<div class="empty">Sem saldos suficientes nos últimos 12 meses.</div>';
  if (pts.length >= 2) {
    const lo = Math.min(...pts.map(q => q.v)), hi = Math.max(...pts.map(q => q.v)), pad2 = (hi - lo) * .15 || hi * .05, y0 = lo - pad2, y1 = hi + pad2;
    const XY = pts.map(q => (q.i * 400 / 11).toFixed(1) + ',' + (170 - (q.v - y0) / (y1 - y0) * 150).toFixed(1));
    svg = '<svg viewBox="0 0 400 180" preserveAspectRatio="none" style="width:100%;height:180px" role="img" aria-label="Patrimônio nos últimos 12 meses"><line x1="0" y1="20" x2="400" y2="20" stroke="#20263A" vector-effect="non-scaling-stroke"/><line x1="0" y1="95" x2="400" y2="95" stroke="#20263A" vector-effect="non-scaling-stroke"/><line x1="0" y1="170" x2="400" y2="170" stroke="#20263A" vector-effect="non-scaling-stroke"/>' +
      '<polygon points="' + XY[0].split(',')[0] + ',180 ' + XY.join(' ') + ' ' + XY[XY.length - 1].split(',')[0] + ',180" fill="#3DDC84" fill-opacity="0.12"/><polyline points="' + XY.join(' ') + '" fill="none" stroke="#3DDC84" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>' +
      '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--mut)">' + pts.map(q => '<span title="' + q.t + ': ' + brl0(q.v) + '">' + q.l + '</span>').join('') + '</div>';
  }
  /* crescimento no ano: a partir do saldo de dezembro anterior ou, sem ele, do primeiro mês do ano com extrato */
  let gBase = null, gLab = String(S.y);
  for (let k = -1; k <= S.m; k++) { const [y, m] = k < 0 ? [S.y - 1, 11] : [S.y, k], q = patMonth(y, m); if (q && q.exact) { gBase = q; if (k >= 0) gLab = 'desde ' + ymLab(y, m); break; } }
  const growth = p && p.exact && gBase && gBase !== p ? p.total - gBase.total : null;
  const aporte = aporteMedio();
  const alvo = alvoOf('prox'), est = estimate(p ? p.total : null, alvo, aporte);
  h += '<div class="flex"><section class="card" style="flex:999 1 620px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2 class="h2">Evolução do balanço mensal</h2>' + segBtns('bv', view, [['m', '12 meses'], ['a', 'Anos']]) + '</div>' + evo + '</section>' +
    '<section class="card" style="flex:1 1 380px"><h2 class="h2">Evolução do patrimônio</h2>' + svg +
    '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px" class="num">' + exBox(gLab === String(S.y) ? 'Crescimento em ' + S.y : gLab[0].toUpperCase() + gLab.slice(1), growth !== null ? signed(growth) : '—', 'color:#A8F0C8') + exBox('Aporte médio mensal', aporte !== null ? brl0(aporte) : '—') +
    '<label class="ex" style="border-color:var(--b3);cursor:text"><span class="l">Próxima meta</span><input inputmode="numeric" data-in="alvo" data-v="prox" value="' + (alvo ? 'R$ ' + alvo.toLocaleString('pt-BR') : '') + '" aria-label="Próxima meta de patrimônio" style="width:100%;border:0;background:transparent;color:var(--ink);font-family:var(--dis);font-size:16px;font-weight:700;padding:0;outline:none"></label>' +
    exBox('Data estimada', est, 'color:' + PASS_C) + '</div></section></div>';
  return h;
}
function alvoOf(id) {
  const a = (cfg().alvos || {})[id]; if (typeof a === 'number') return a;
  const p = patMonth(S.y, S.m), tot = p ? p.total : 0;
  if (id === 'prox') return Math.ceil((tot + 1) / 500000) * 500000;
  const dd = avgMonths(S.y, z => z.desp) || avgMonths(S.y - 1, z => z.desp);
  return dd ? Math.round(dd * 12 * 25 / 100000) * 100000 : 0;
}
/* médias das projeções: últimos 12 meses completos (sem o mês em andamento) até o mês escolhido */
const INFL_IF = 0.05; /* inflação anual prevista, só na independência financeira */
function last12() {
  const cur = now.getFullYear() * 12 + now.getMonth(), sel = S.y * 12 + S.m, e = Math.min(sel, cur - 1);
  const out = []; for (let k = 11; k >= 0; k--) { const t = e - k; out.push([Math.floor(t / 12), t % 12]); } return out;
}
function aporteMedio() {
  const v = last12().map(([y, m]) => valOf('balanco', month(y, m))).filter(v => v !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
function estMonths(tot, alvo, aporte, infl) {
  const ps = []; last12().forEach(([y, m]) => { const q = patMonth(y, m); if (q && q.pct !== null) ps.push(q.pct); });
  const r = ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length / 100 : 0.008;
  const rc = infl ? (1 + r) / Math.pow(1 + infl, 1 / 12) - 1 : r; /* rendimento real, em reais de hoje */
  let P = tot, n = 0; while (P < alvo && n < 600) { P = P * (1 + rc) + (aporte || 0); n++; }
  return { n, r };
}
function estimate(tot, alvo, aporte) {
  if (!alvo || tot === null) return '—';
  if (tot >= alvo) return 'já atingida';
  const { n } = estMonths(tot, alvo, aporte);
  if (n >= 600) return 'acima de 50 anos';
  const [y, m] = ymAdd(S.y, S.m, n); return MS[m] + '/' + y;
}
/* previsão em texto, abaixo das barras da aba Metas */
function forecast(tot, alvo, aporte, infl) {
  if (!alvo || tot === null) return 'Previsão indisponível: falta o saldo do mês.';
  if (tot >= alvo) return 'Meta já alcançada.';
  const { n, r } = estMonths(tot, alvo, aporte, infl);
  const base = 'aporte médio de ' + (aporte ? brl0(aporte) : 'R$ 0') + '/mês e rendimento de ' + pc(r * 100, 2) + ' a.m.' + (infl ? ' (considerando inflação de ' + pc(infl * 100, 0) + ' a.a.)' : '');
  if (n >= 600) return 'No ritmo atual (' + base + '), levaria mais de 50 anos.';
  const [y, m] = ymAdd(S.y, S.m, n), a = Math.floor(n / 12), mm = n % 12;
  const prazo = [a ? a + (a > 1 ? ' anos' : ' ano') : '', mm ? mm + (mm > 1 ? ' meses' : ' mês') : ''].filter(Boolean).join(' e ');
  return 'No ritmo atual, alcançada em <b style="color:var(--ink)">' + MS[m] + '/' + y + '</b> (daqui a ' + prazo + '), com ' + base;
}

/* ---------- aba Metas ---------- */
function goalCard(id, title, x, extra) {
  const v = valOf(id, x), G = goalOf(id, S.y, S.m), t = tierOf(id, S.y, S.m, v);
  const st = t === null || v === null ? 'background:var(--s2);border:1px solid #20263A;color:var(--ink)' : TCARD[t];
  return '<section class="goal" style="' + st + '"><div class="row"><span style="font-size:13px">' + title + '</span>' + (v === null ? '<span class="pill" style="background:#242B38;color:#B4BCCB">Sem dados</span>' : pill(G ? t : null, true)) + '</div>' +
    '<div class="big">' + (v !== null ? brl0(v) : '—') + '</div>' +
    (G && v !== null ? '<div style="font-size:13px">' + goalLine(id, v, G) + '</div>' + (id === 'superfluos' ? tierBar(v, G, t, 10) : '<div class="gbar"><i style="width:' + goalW(v, G).toFixed(1) + '%;background:' + TB[t] + '"></i></div>') : '') +
    (G ? '<div style="display:flex;flex-direction:column;gap:4px;font-size:12.5px;margin-top:4px">' + ranges(id, G).map((r, i) => '<div class="row"><span style="display:flex;align-items:center;gap:8px">' + dot(TB[i], i === 3 ? 'outline:1px solid #FFC9C9' : '') + TN[i] + '</span><span>' + r + '</span></div>').join('') + '</div>' : '<div style="font-size:12.5px;opacity:.85">Sem meta definida para este mês.</div>') +
    (extra || '') + '</section>';
}
/* barra de meta em voltas (supérfluos e suas subcategorias): cheia = meta; acima dela, o excesso volta a cobrir a barra a partir da esquerda
   (branco + amarelo até 1,25×, branco + vermelho até 2×, vermelho + vermelho escuro até 3×; acima de 3×, vermelho escuro com brilho pulsante) */
const TBS = ['#22C55E', '#EAB308', '#EF4444', '#B91C1C'];
function lapBar(v, m, h, bg) {
  h = h || 5;
  const r = h / 2;
  const seg = (w, c) => '<i style="position:absolute;left:0;top:0;bottom:0;border-radius:' + r + 'px;width:' + Math.max(0, Math.min(100, w)).toFixed(1) + '%;background:' + c + (c === TBS[3] ? ';box-shadow:inset 0 0 0 1px #FFC9C9' : '') + '"></i>';
  const track = inner => '<div style="position:relative;height:' + h + 'px;border-radius:' + r + 'px;background:' + (bg || 'rgba(255,255,255,.12)') + '">' + inner + '</div>';
  if (!m) return track(seg(v / 1500 * 100, 'rgba(255,255,255,.7)'));
  const q = v / m;
  if (q <= 1) return track(seg(q * 100, TBS[0]));
  if (q <= 1.25) return track(seg(100, '#FFFFFF') + seg((q - 1) * 100, TBS[1]));
  if (q <= 2) return track(seg(100, '#FFFFFF') + seg((q - 1) * 100, TBS[2]));
  if (q <= 3) return track(seg(100, TBS[2]) + seg((q - 2) * 100, TBS[3]));
  return track('<i class="estouro" title="Meta estourada" style="border-radius:' + r + 'px"></i>' + '<i style="position:absolute;left:0;top:0;bottom:0;width:100%;border-radius:' + r + 'px;background:' + TBS[3] + '"></i>');
}
/* barra da meta de supérfluos pelas faixas: cheia = meta; verde até a meta; amarelo, vermelho ou vermelho escuro (com brilho pulsante) cheios conforme a faixa */
function tierBar(v, G, t, h, bg) {
  const m = G.v[0];
  if (t === 0 || t === null) return lapBar(v, m, h, bg);
  if (t === 3) return lapBar(m * 4, m, h, bg);
  return lapBar(0, m, h, bg).replace('</div>', '<i style="position:absolute;left:0;top:0;bottom:0;border-radius:' + h / 2 + 'px;width:100%;background:' + TBS[t] + '"></i></div>');
}
/* meta de subcategoria: verde até a meta, amarelo até 1,25×, vermelho até 2×, vermelho escuro acima */
const DELIV = 'Delivery (iFood)';
const subTier = (v, m) => !m || v === null || v === undefined ? null : v <= m ? 0 : v <= m * 1.25 ? 1 : v <= m * 2 ? 2 : 3;
function tabMetas() {
  const x = month(S.y, S.m);
  /* 3 maiores supérfluos; a meta de cada um é ajustada ao tocar no nome */
  const sm = cfg().submetas || {}, sup = Object.entries(x.d.sub).filter(([s]) => groupOf(s) === 'S').sort((a, b) => b[1] - a[1]).slice(0, 3);
  const TXT = ['#4ADE80', '#FACC15', '#FCA5A5', '#FFFFFF'];
  const top5 = sup.length ? '<div style="display:flex;flex-direction:column;gap:8px;margin-top:6px;padding-top:10px;border-top:1px solid rgba(255,255,255,.14)"><span style="font-size:12px;opacity:.85">3 maiores supérfluos · toque no nome para ajustar a meta</span>' + sup.map(([s, v]) => {
    const m = sm[s], k = subTier(v, m);
    const vst = k === null ? 'color:#FFFFFF' : 'color:' + TXT[k], bar = lapBar(v, m);
    return '<div style="display:flex;flex-direction:column;gap:4px"><div class="row" style="font-size:12.5px;align-items:center"><button data-act="submeta" data-v="' + esc(s) + '" title="Ajustar a meta de ' + esc(s) + '" style="display:flex;align-items:center;gap:8px;min-width:0;background:none;border:0;padding:0;color:inherit;font:inherit;cursor:pointer;text-align:left"><span style="flex:none;display:flex">' + dot(k === null ? '#FFFFFF' : TBS[k], 'width:8px;height:8px') + '</span><span class="ell" style="text-decoration:underline dotted rgba(255,255,255,.45);text-underline-offset:3px">' + esc(s) + '</span></button><span style="display:flex;align-items:center;gap:6px;white-space:nowrap"><b style="' + vst + '">' + brl0(v) + '</b><span style="opacity:.75">' + (m ? '/ ' + brl0(m) : '') + '</span></span></div>' +
      bar + '</div>';
  }).join('') + '</div>' : '';
  let h = toolRow(faixasBtn('renda')) + '<div class="flex num">' +
    goalCard('renda', 'Renda ativa · mensal', x, '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span style="font-size:12px;opacity:.85">Mesmas faixas da ' + escLink + '</span></div>') +
    goalCard('superfluos', 'Gastos supérfluos · mensal', x, top5) + goalCard('balanco', 'Balanço · superávit mensal', x) + '</div>';
  /* histórico */
  const rowsH = [['renda', 'Renda ativa'], ['despesas', 'Despesas'], ['superfluos', 'Gastos supérfluos'], ['delivery', 'Delivery'], ['balanco', 'Balanço'], ['hora', 'Remuneração/hora'], ['cdi', 'Rentabilidade']];
  const grid = 'grid-template-columns:150px repeat(12,minmax(44px,1fr)) 90px';
  const GOTO = { renda: 'renda', despesas: 'despesas', superfluos: 'despesas', delivery: 'despesas', balanco: 'balanco', hora: 'renda', cdi: 'balanco' };
  const hist = rowsH.map(([id, nm]) => {
    let ok = 0, n = 0;
    const cells = MS.map((l, m) => {
      const z = month(S.y, m), v = id === 'delivery' ? (z.desp === null ? null : z.d.sub[DELIV] || 0) : valOf(id, z);
      if (v === null || v === undefined) return '<div class="c" title="' + l + ': sem dados" style="background:#1A2030"></div>';
      const t = id === 'delivery' ? subTier(v, (cfg().submetas || {})[DELIV]) : tierOf(id, S.y, m, v), txt = id === 'cdi' ? Math.round(v) + '%' : id === 'hora' ? String(Math.round(v)) : kf(v), full = id === 'cdi' ? Math.round(v) + '% do CDI' : id === 'hora' ? 'R$ ' + Math.round(v) + '/h' : brl0(v);
      n++; if (t === 0) ok++;
      return '<button class="c" data-act="goto" data-v="' + GOTO[id] + '|' + m + '" title="' + l + ': ' + full + (t !== null ? ' · ' + PN[t] : ' · sem meta') + ' · abrir ' + l + '" style="border:0;padding:0;min-width:0;font:inherit;cursor:pointer;' + (t === null ? 'background:#242B38;color:var(--soft)' : TPILL[t]) + '">' + txt + '</button>';
    }).join('');
    return '<div class="hm"><span style="font-size:13px;color:var(--soft)" class="ell">' + nm + '</span>' + cells + '<span style="font-size:13px;text-align:right;white-space:nowrap">' + (n ? ok + ' de ' + n : '—') + '</span></div>';
  }).join('');
  const th = tierOf('hora', S.y, S.m, x.hora), tc = tierOf('cdi', S.y, S.m, x.pctCdi), GC = goalOf('cdi', S.y, S.m);
  const small = (title, t, big, sub) => '<section style="flex:1;border-radius:18px;padding:16px 18px;display:flex;flex-direction:column;gap:4px;' + (t === null || t === undefined ? 'background:var(--s2);border:1px solid #20263A' : TCARD[t]) + '"><div class="row"><span style="font-size:13px">' + title + '</span>' + (t === undefined ? '<span class="pill" style="background:#242B38;color:#B4BCCB">Sem dados</span>' : pill(t)) + '</div><div style="font-family:var(--dis);font-size:32px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + big + '</div><span style="font-size:12px;opacity:.85">' + sub + '</span></section>';
  h += '<div class="flex"><section class="card" style="flex:999 1 700px"><div class="row"><h2 class="h2">Histórico das metas · ' + S.y + '</h2><span style="color:var(--mut);font-size:12px">toque num mês para abrir a aba correspondente</span></div><div style="overflow-x:auto"><div style="display:flex;flex-direction:column;gap:6px;min-width:820px" class="num">' +
    '<div class="hm"><span></span>' + MS.map(l => '<span style="font-size:11px;color:var(--mut);text-align:center">' + l + '</span>').join('') + '<span style="font-size:11px;color:var(--mut);text-align:right">cumpridas</span></div>' + hist + '</div></div>' +
    leg([['Cumprida', TB[0]], ['Parcial', TB[1]], ['Não cumprida', TB[2]], '<span>' + dot(TB[3], 'outline:1px solid #FFC9C9') + 'Alerta</span>', '<span style="color:var(--mut)">valores em R$ mil, exceto remuneração/hora (R$) e rentabilidade (% do CDI)</span>']) + '</section>' +
    '<div style="flex:1 1 300px;display:flex;flex-direction:column;gap:14px" class="num">' +
    small('Remuneração/hora', x.hora !== null ? th : undefined, x.hora !== null ? brl0(x.hora) : '—', x.ativa !== null ? brl0(x.ativa) + ' em ' + Math.round(x.e.hWork) + ' h (' + escLink + ')' : 'aguardando a ' + escLink) +
    small('Rentabilidade', x.pctCdi !== null ? tc : undefined, x.pctCdi !== null ? Math.round(x.pctCdi) + '% do CDI' : '—', x.pctCdi === null && x.p && x.p.pct !== null ? 'aguardando o CDI do mês' : GC ? 'meta ≥ ' + GC.v[0] + '% do CDI' : 'sem meta') + '</div></div>';
  /* alvos de patrimônio */
  const p = patMonth(S.y, S.m), tot = p ? p.total : 0;
  const aporte = aporteMedio();
  h += [['prox', 'Próxima meta', '#3DDC84'], ['if', 'Independência financeira', PASS_C]].map(([id, nm, c]) => {
    const v = alvoOf(id), pp = v ? Math.min(100, tot / v * 100) : 0;
    return '<section class="card num" style="gap:8px;padding:12px 18px"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px 16px;flex-wrap:wrap;font-size:13px"><span style="font-weight:600">' + nm + '</span><span style="color:var(--soft);display:flex;align-items:center;gap:6px;white-space:nowrap"><span style="color:var(--ink)">' + (p ? brl0(tot) : '—') + '</span> de <input inputmode="numeric" data-in="alvo" data-v="' + id + '" value="' + (v ? 'R$ ' + v.toLocaleString('pt-BR') : '') + '" aria-label="Valor da meta ' + nm + '" style="width:130px;height:28px;border-radius:7px;border:1px solid var(--b3);background:#0E121A;color:var(--ink);font-size:13px;padding:0 8px;text-align:right"> (<b style="color:' + c + '">' + (v ? pc(pp) : '—') + '</b>)</span></div>' +
      '<div style="height:6px;border-radius:3px;background:#1A2030;overflow:hidden" role="img" aria-label="' + pc(pp) + ' da meta ' + nm + '"><i style="display:block;height:100%;width:' + pp.toFixed(1) + '%;background:' + c + '"></i></div>' +
      '<span style="font-size:12px;color:var(--soft)">' + forecast(p ? tot : null, v, aporte, id === 'if' ? INFL_IF : 0) + '</span></section>';
  }).join('');
  return h;
}

/* ---------- render ---------- */
let renderLater = false;
function render() {
  const ae = document.activeElement;
  if (ae && ae.dataset && ae.dataset.in && $('app').contains(ae)) { renderLater = true; return; }
  renderLater = false;
  const tab = { geral: tabGeral, renda: tabRenda, despesas: tabDespesas, balanco: tabBalanco, metas: tabMetas, evolucao: tabEvolucao }[S.tab] || tabGeral;
  let body;
  if (!S.pronto) body = '<div class="empty" style="padding:28px;text-align:center">' + (S.status === 'error' ? 'Não foi possível abrir as finanças. Recarregue a página para tentar de novo.' : 'Carregando suas finanças…') + '</div>';
  else try { body = tab(); } catch (e) { console.error(e); body = '<div class="card" style="color:#F87171">Erro ao montar a tela: ' + esc(e.message) + '</div>'; }
  const empty = !Object.keys(D.tx).length && !Object.keys(PATM()).length;
  $('app').innerHTML = '<div class="wrap">' + header() + (S.pronto && empty && S.status !== 'loading' && S.status !== 'slow' ? '<section class="card" style="border-color:#5E4E12"><b>Nenhum extrato importado ainda.</b><span style="color:var(--soft);font-size:13px">Use <b>Importar extrato</b> para carregar as faturas do cartão (PDF) e os extratos das contas (PDF ou OFX, também dentro de .zip). Os arquivos são lidos no seu navegador e os dados ficam só na sua conta.</span></section>' : '') + body + '</div>';
  setStatus();
}
document.addEventListener('focusout', () => { if (renderLater) setTimeout(() => { if (renderLater) render(); }, 0); });
