/* Rafael Alves · Finanças — aba Evolução.
   Gráfico de linhas em R$ (ou índice: 0 = primeiro mês com dado), até 6 variáveis, 6 a 36 meses ou 5 anos.
   Remuneração/hora tem outra ordem de grandeza: junto de outras variáveis em R$, fica em uma faixa própria, abaixo.
   A seleção fica salva na conta (cfg.evo) e vale em todos os aparelhos. */
'use strict';
const EV_MAX = 6;
const EV_COL = ['#4F8DF7', '#FFB27A', '#4ADE80', '#C4B5FD', '#FACC15', '#F472B6'];
const EV_BASE = [['ativa', 'Renda ativa'], ['passiva', 'Renda passiva'], ['hora', 'Remuneração/hora'], ['bal', 'Balanço'], ['poup', 'Valor poupado'], ['desp', 'Despesas totais']];
const EV_LVL = { blk: 'Despesas por bloco', cat: 'Despesas por categoria', sub: 'Despesas por subcategoria' };
const EV_TAG = { blk: 'bloco', cat: 'categoria', sub: 'subcategoria' };
const EV_TAB = { ativa: ['renda', 'Renda'], passiva: ['renda', 'Renda'], hora: ['renda', 'Renda'], bal: ['balanco', 'Balanço'], poup: ['balanco', 'Balanço'], desp: ['despesas', 'Despesas'], blk: ['despesas', 'Despesas'], cat: ['despesas', 'Despesas'], sub: ['despesas', 'Despesas'] };
const EV_PER = [['6', '6m'], ['12', '12m'], ['24', '24m'], ['36', '36m'], ['5a', '5 anos']];
const EV_H = 300, EV_GAP = 34, EV_H2 = 90, EV_PX = 24;
let EVD = null;   // dados do último gráfico desenhado (para a dica ao passar o mouse)

function evoCfg() {
  const e = cfg().evo || {};
  return { vars: Array.isArray(e.vars) ? e.vars.slice(0, EV_MAX) : [{ t: 'ativa' }, { t: 'desp' }, { t: 'bal' }], per: EV_PER.some(p => p[0] === e.per) ? e.per : '12', idx: !!e.idx };
}
function setEvo(fn) { U.evPin = null; setCfg(c => { const e = Object.assign({}, evoCfg()); fn(e); c.evo = e; }); }
/* variáveis que dependem da renda ativa: só valem como definitivas com o mês fechado (mesFechado, em fin-core.js) */
const EV_REL = { ativa: 1, hora: 1, bal: 1, poup: 1 };
const evOpen = (sp, y, m) => !!EV_REL[sp.t] && !mesFechado(y, m);
const evName = sp => sp.t === 'blk' ? (BL[sp.k] || ['?'])[0] : sp.k || (EV_BASE.find(b => b[0] === sp.t) || [0, '?'])[1];
const evSame = (a, b) => a.t === b.t && (a.k || '') === (b.k || '');
function evVal(sp, x) {
  switch (sp.t) {
    case 'ativa': return x.ativa; case 'passiva': return x.passiva; case 'hora': return x.hora; case 'bal': return x.bal; case 'poup': return x.poup; case 'desp': return x.desp;
    case 'blk': return x.d.has ? (x.d.grp[sp.k] || 0) : null;
    case 'cat': return x.d.has ? (x.d.cat[sp.k] || 0) : null;
    case 'sub': return x.d.has ? (x.d.sub[sp.k] || 0) : null;
  }
  return null;
}
/* períodos: meses terminando no mês atual, ou os últimos 5 anos (média mensal de cada ano) */
function evPeriods(per) {
  const Y = now.getFullYear(), Mo = now.getMonth();
  if (per === '5a') return [0, 1, 2, 3, 4].map(k => { const y = Y - 4 + k; return { lab: String(y), y, ann: true, cur: y === Y }; });
  const n = +per; return Array.from({ length: n }, (_, k) => { const [y, m] = ymAdd(Y, Mo, k - n + 1); return { lab: ymLab(y, m), y, m, cur: k === n - 1 }; });
}
function evCompute(c) {
  let per = evPeriods(c.per);
  const inc = [];
  const vals = per.map(q => {
    if (!q.ann) { const x = month(q.y, q.m); inc.push(c.vars.map(sp => q.cur || evOpen(sp, q.y, q.m))); return c.vars.map(sp => evVal(sp, x)); }
    /* ano: média dos meses fechados (no ano corrente, os anteriores ao mês atual; para as que dependem da
       renda ativa, os meses fechados). Remuneração/hora do ano: renda ÷ horas, e não a média dos meses */
    const acc = c.vars.map(() => [0, 0]);
    for (let m = 0; m <= 11; m++) {
      if (q.y * 12 + m > now.getFullYear() * 12 + now.getMonth()) break;
      const x = month(q.y, m), atual = q.y === now.getFullYear() && m === now.getMonth();
      c.vars.forEach((sp, j) => { if (EV_REL[sp.t] ? evOpen(sp, q.y, m) : atual) return; if (sp.t === 'hora') { if (x.hora !== null) { acc[j][0] += x.ativa; acc[j][1] += x.e.hWork; } return; } const v = evVal(sp, x); if (v !== null && v !== undefined) { acc[j][0] += v; acc[j][1]++; } });
    }
    inc.push(c.vars.map(() => q.cur));
    return acc.map(a => a[1] ? a[0] / a[1] : null);
  });
  /* começa no primeiro período com algum dado (os dados começam em jan/2024) */
  let s0 = vals.findIndex(r => r.some(v => v !== null && v !== undefined));
  if (s0 < 0) s0 = per.length;
  per = per.slice(s0);
  const raw = c.vars.map((sp, j) => vals.slice(s0).map(r => r[j] === undefined ? null : r[j]));
  const ser = c.vars.map((sp, j) => {
    const r = raw[j]; let base = null, bi = -1;
    /* base: primeiro mês com valor diferente de zero (a variação em % a partir de zero não existe) */
    if (c.idx) { bi = r.findIndex(v => v !== null && v !== 0); base = bi >= 0 ? r[bi] : null; }
    const ix = v => v === null || base === null ? null : (v - base) / Math.abs(base) * 100;
    return { sp, nm: evName(sp), c: EV_COL[j], raw: r, v: c.idx ? r.map(ix) : r, bi, inc: inc.slice(s0).map(a => a[j]) };
  });
  return { per, ser, idx: c.idx };
}
function evTicks(lo, hi, nd = 5) {
  if (lo === hi) { hi = lo + 1; lo = lo - 1; }
  /* menor passo "redondo" que cobre o intervalo com até nd divisões */
  const p = Math.pow(10, Math.floor(Math.log10((hi - lo) / 4)) - 1);
  let st = p, a, b;
  for (const k of [1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200]) { st = k * p; a = Math.floor(lo / st) * st; b = Math.ceil(hi / st) * st; if ((b - a) / st <= nd + 1e-9) break; }
  const out = []; for (let v = a; v <= b + st / 2; v += st) out.push(Math.abs(v) < st / 1e6 ? 0 : v);
  return out;
}
const evMoney = v => { const s = v < 0 ? '−' : '', a = Math.abs(v); return s + 'R$ ' + (a >= 1000 ? (a / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : Math.round(a).toLocaleString('pt-BR')); };
const evIdx = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: v !== 0 && Math.abs(v) < 10 ? 1 : 0 }) + '%';
const evX = (i, n) => n === 1 ? 500 : EV_PX + i * (1000 - 2 * EV_PX) / (n - 1);

/* caixa com os valores de um período */
function evTip(i) {
  const E = EVD; if (!E || !E.per[i]) return '';
  const q = E.per[i], x = evX(i, E.per.length), right = x > 560;
  const rows = E.ser.map(s => {
    const r = s.raw[i], v = s.v[i], rs = r === null ? '' : brl0(r) + (s.sp.t === 'hora' ? '/h' : '');
    let val = r === null ? '<span style="color:var(--mut)">sem dado</span>' : E.idx ? '<b>' + (v === null ? '—' : evIdx(v)) + '</b> <span style="color:var(--mut)">' + rs + '</span>' : '<b>' + rs + '</b>';
    if (r !== null && s.inc[i] && !q.cur) val += ' <span style="color:#F9DE92">· em aberto</span>';
    return '<div class="row" style="gap:14px"><span class="ell" style="display:flex;align-items:center;gap:7px;color:var(--soft)">' + dot(s.c, 'width:8px;height:8px') + esc(s.nm) + '</span><span style="white-space:nowrap">' + val + '</span></div>';
  }).join('');
  const tabs = []; if (!q.ann) E.ser.forEach(s => { const t = EV_TAB[s.sp.t]; if (!tabs.some(z => z[0] === t[0])) tabs.push(t); });
  const head = (q.ann ? q.lab + ' · média mensal' : MES[q.m] + ' ' + q.y) + (q.cur ? ' · em andamento' : '');
  return '<div id="evtip" class="num" style="position:absolute;top:6px;' + (right ? 'right:' + (100 - x / 10).toFixed(2) + '%;margin-right:10px' : 'left:' + (x / 10).toFixed(2) + '%;margin-left:10px') + ';width:min(300px,calc(100% - 20px));background:#1A2030;border:1px solid #2C3445;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:5px;font-size:12.5px;z-index:3;box-shadow:0 8px 24px rgba(0,0,0,.45)">' +
    '<div class="row"><span style="color:var(--mut)">' + head + '</span>' + (U.evPin === i ? '<button class="ghost" data-act="evx" aria-label="Fechar" style="height:22px;padding:0 7px">✕</button>' : '') + '</div>' + rows +
    (tabs.length ? '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:4px"><span style="color:var(--mut);font-size:12px">Abrir em</span>' + tabs.map(t => '<button class="ghost" data-act="goto" data-v="' + t[0] + '|' + q.m + '|' + q.y + '" style="color:var(--ink)">' + t[1] + ' ›</button>').join('') + '</div>' : '') + '</div>';
}
function evShow(i) {
  const plot = document.getElementById('evplot'); if (!plot || !EVD) return;
  const old = document.getElementById('evtip'); if (old) old.remove();
  const ln = document.getElementById('evline');
  if (i === null || i === undefined || !EVD.per[i]) { if (ln) ln.style.display = 'none'; return; }
  plot.insertAdjacentHTML('beforeend', evTip(i));
  if (ln) { ln.style.display = 'block'; ln.style.left = (evX(i, EVD.per.length) / 10).toFixed(2) + '%'; }
}

function tabEvolucao() {
  const c = evoCfg(), E = evCompute(c); EVD = E;
  const n = E.per.length;
  const chips = c.vars.map((sp, j) => '<span class="chip">' + dot(EV_COL[j], 'width:8px;height:8px') + (EV_TAG[sp.t] ? '<span style="color:var(--mut)">' + EV_TAG[sp.t] + '</span> ' : '') + '<span class="ell">' + esc(evName(sp)) + '</span><button data-act="evrm" data-v="' + j + '" aria-label="Remover ' + esc(evName(sp)) + '">✕</button></span>').join('') +
    (c.vars.length < EV_MAX ? '<button class="chip add" data-act="evnew">+ Variável <span style="color:var(--mut)">' + c.vars.length + '/' + EV_MAX + '</span></button>' : '<span class="chip add" style="cursor:default">' + EV_MAX + '/' + EV_MAX + ' variáveis</span>');
  const ctrl = '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' + segBtns('evp', c.per, EV_PER) +
    '<button class="btn sm" data-act="evidx" aria-pressed="' + c.idx + '"' + (c.idx ? ' style="border-color:#8AB4FF;color:#B4CEFF"' : '') + '>' + (c.idx ? 'Ver em R$' : 'Ver como índice') + '</button></div>';
  let plot;
  const all = E.ser.flatMap(s => s.v).filter(v => v !== null && isFinite(v));
  if (!c.vars.length) plot = '<div class="empty">Escolha até ' + EV_MAX + ' variáveis em <b>+ Variável</b>.</div>';
  else if (!all.length || !n) plot = '<div class="empty">Sem dados para as variáveis escolhidas neste período.</div>';
  else {
    /* faixa própria da remuneração/hora, só quando há outra variável em R$ com dados */
    const isH = s => !c.idx && s.sp.t === 'hora', vs = f => E.ser.filter(f).flatMap(s => s.v).filter(v => v !== null && isFinite(v));
    const vh = vs(isH), vo = vs(s => !isH(s)), duo = vh.length > 0 && vo.length > 0, H = duo ? EV_H + EV_GAP + EV_H2 : EV_H, main = duo ? vo : all;
    const tk = evTicks(Math.min(0, ...main), Math.max(0, ...main)), lo = tk[0], hi = tk[tk.length - 1];
    const Y = v => 8 + (hi - v) / (hi - lo) * (EV_H - 16);
    const tk2 = duo ? evTicks(Math.min(...vh), Math.max(...vh), 3) : [], lo2 = tk2[0], hi2 = tk2[tk2.length - 1];
    const Y2 = v => EV_H + EV_GAP + 6 + (hi2 - v) / (hi2 - lo2) * (EV_H2 - 12), YS = s => duo && isH(s) ? Y2 : Y;
    const gl = (v, y, z) => '<line x1="0" x2="1000" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + (z ? '#4D566A' : '#1D2433') + '" stroke-width="' + (z ? 1.5 : 1) + '" vector-effect="non-scaling-stroke"/>';
    const grid = tk.map(v => gl(v, Y(v), v === 0)).join('') + tk2.map(v => gl(v, Y2(v), false)).join('');
    const lines = E.ser.map(s => {
      let solid = '', dash = ''; const Yv = YS(s);
      for (let i = 1; i < n; i++) {
        const a = s.v[i - 1], b = s.v[i]; if (a === null || b === null) continue;
        const seg = 'M' + evX(i - 1, n).toFixed(1) + ' ' + Yv(a).toFixed(1) + 'L' + evX(i, n).toFixed(1) + ' ' + Yv(b).toFixed(1);
        if (s.inc[i] || s.inc[i - 1]) dash += seg; else solid += seg;
      }
      return (solid ? '<path d="' + solid + '" fill="none" stroke="' + s.c + '" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>' : '') +
        (dash ? '<path d="' + dash + '" fill="none" stroke="' + s.c + '" stroke-width="2.25" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>' : '');
    }).join('');
    const dots = E.ser.map(s => s.v.map((v, i) => v === null ? '' : '<i class="evd" style="left:' + (evX(i, n) / 10).toFixed(2) + '%;top:' + (YS(s)(v) / H * 100).toFixed(2) + '%;' + (s.inc[i] ? 'background:#0B0E13;border:2px solid ' + s.c : 'background:' + s.c) + (n > 24 ? ';width:5px;height:5px' : '') + '"></i>').join('')).join('');
    const w = n === 1 ? 1000 : (1000 - 2 * EV_PX) / (n - 1);
    const hits = E.per.map((q, i) => '<div class="evh go" data-act="evm" data-v="' + i + '" role="button" tabindex="0" aria-label="' + esc(q.ann ? q.lab : MES[q.m] + ' ' + q.y) + '" style="left:' + Math.max(0, (evX(i, n) - w / 2) / 10).toFixed(2) + '%;width:' + (w / 10).toFixed(2) + '%"></div>').join('');
    const step = Math.ceil(n / 12);
    const xl = E.per.map((q, i) => i % step ? '' : '<span class="' + ((i / step) % 2 ? 'xo' : '') + '" style="left:' + (evX(i, n) / 10).toFixed(2) + '%' + (q.cur ? ';color:var(--soft)' : '') + '">' + q.lab + '</span>').join('');
    const yl = tk2.map(v => '<span style="top:' + (Y2(v) / H * 100).toFixed(2) + '%">' + evMoney(v) + '</span>').join('') + tk.map(v => '<span style="top:' + (Y(v) / H * 100).toFixed(2) + '%' + (v === 0 && c.idx ? ';color:var(--ink);font-weight:600' : '') + '">' + (c.idx ? (v === 0 ? '0' : evIdx(v)) : evMoney(v)) + '</span>').join('');
    const pin = U.evPin !== null && U.evPin !== undefined && U.evPin < n ? U.evPin : null;
    plot = '<div class="evwrap num"><div class="evy" style="height:' + H + 'px">' + yl + '</div><div><div id="evplot" class="evplot" style="height:' + H + 'px">' +
      '<svg viewBox="0 0 1000 ' + H + '" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%" role="img" aria-label="Evolução das variáveis escolhidas">' + grid + lines + '</svg>' + (duo ? '<span class="evb" style="top:' + (EV_H + 8) + 'px">Remuneração/hora</span>' : '') +
      '<div id="evline" class="evl" style="' + (pin !== null ? 'display:block;left:' + (evX(pin, n) / 10).toFixed(2) + '%' : '') + '"></div>' + dots + hits + (pin !== null ? evTip(pin) : '') + '</div>' +
      '<div class="evx">' + xl + '</div></div></div>' +
      '<div class="legend"><span style="color:var(--mut)">' + (c.idx ? '0 = primeiro mês com valor de cada variável · acima de 0 subiu, abaixo caiu' : c.per === '5a' ? 'média mensal de cada ano' : 'valores mensais em R$') + '</span>' +
      (E.ser.some(s => s.inc.some(Boolean)) ? '<span style="color:var(--mut);display:flex;align-items:center;gap:6px"><i style="width:18px;border-top:2px dashed var(--soft)"></i>' + (c.per === '5a' ? 'ano em andamento' : 'mês em aberto' + (c.vars.some(sp => EV_REL[sp.t]) ? ' (faltam pagamentos na Agenda)' : '')) + '</span>' : '') + '</div>';
  }
  return '<section class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2 class="h2">Evolução</h2>' + ctrl + '</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px">' + chips + '</div>' + plot + '</section>';
}

/* janela para escolher variáveis */
function mEvo() {
  const c = evoCfg(), used = c.vars.length;
  if (!M.lvl) {
    const row = (act, v, txt, sub, on) => '<button data-act="' + act + '" data-v="' + v + '" style="display:flex;justify-content:space-between;align-items:center;gap:10px;height:46px;padding:0 14px;border-radius:12px;border:1px solid var(--b2);background:#0E121A;color:' + (on ? 'var(--mut)' : 'var(--ink)') + ';text-align:left;width:100%"><span class="ell">' + txt + '</span><span style="color:var(--mut);font-size:12.5px;white-space:nowrap">' + sub + '</span></button>';
    const body = '<div style="display:flex;flex-direction:column;gap:8px">' +
      EV_BASE.map(([t, nm]) => { const on = c.vars.some(v => v.t === t); return row('evadd', t, nm, on ? 'no gráfico' : '', on); }).join('') +
      Object.keys(EV_LVL).map(t => { const k = c.vars.filter(v => v.t === t).length; return row('evlvl', t, EV_LVL[t], (k ? k + ' no gráfico ' : '') + '›'); }).join('') + '</div>' +
      '<span class="l">' + used + ' de ' + EV_MAX + ' variáveis</span>';
    return dlg('Adicionar variável', body, '', 460);
  }
  const t = M.lvl, others = c.vars.filter(v => v.t !== t).length, full = others + M.sel.length >= EV_MAX;
  const box = (k, txt) => { const on = M.sel.includes(k), dis = !on && full; return '<button data-act="evtg" data-v="' + esc(k) + '" aria-pressed="' + on + '" style="display:flex;align-items:center;gap:10px;min-height:38px;padding:6px 10px;border:0;border-radius:10px;background:' + (on ? '#1A2030' : 'transparent') + ';color:' + (dis ? 'var(--mut)' : 'var(--ink)') + ';text-align:left;width:100%;' + (dis ? 'cursor:not-allowed' : '') + '"><span style="flex:none;width:18px;height:18px;border-radius:5px;border:1.5px solid ' + (on ? '#8AB4FF' : 'var(--b3)') + ';background:' + (on ? '#8AB4FF' : 'transparent') + ';color:#0B0E13;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center">' + (on ? '✓' : '') + '</span><span class="ell">' + esc(txt) + '</span></button>'; };
  let list;
  if (t === 'blk') list = ['E', 'P', 'S', 'N'].map(k => box(k, BL[k][0])).join('');
  else if (t === 'cat') list = allCats().map(([cat]) => box(cat, cat)).join('');
  else list = allCats().filter(([, subs]) => subs.length).map(([cat, subs]) => '<div style="font-size:12px;color:var(--mut);padding:10px 10px 2px">' + esc(cat) + '</div>' + subs.map(s => box(s, s)).join('')).join('');
  const body = '<button class="ghost" data-act="evlvl" data-v="" style="align-self:flex-start">‹ Voltar</button>' +
    '<div style="display:flex;flex-direction:column;gap:2px;max-height:52vh;overflow-y:auto;border:1px solid var(--b2);border-radius:12px;padding:6px;background:#0E121A">' + list + '</div>' +
    '<span class="l" style="' + (full ? 'color:#F9DE92' : '') + '">' + (others + M.sel.length) + ' de ' + EV_MAX + ' variáveis' + (full ? ' · limite atingido' : '') + '</span>';
  return dlg(EV_LVL[t], body, '<div style="display:flex;justify-content:flex-end;gap:8px"><button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="evok">Aplicar</button></div>', 520);
}

function evoAct(a, v) {
  switch (a) {
    case 'evp': setEvo(e => { e.per = v; }); break;
    case 'evidx': setEvo(e => { e.idx = !e.idx; }); break;
    case 'evrm': setEvo(e => { e.vars = e.vars.filter((_, j) => j !== +v); }); break;
    case 'evnew': M = { k: 'evo', lvl: null }; renderModal(); break;
    case 'evadd': { const c = evoCfg(); if (c.vars.some(x => x.t === v) || c.vars.length >= EV_MAX) { closeModal(); render(); break; } setEvo(e => { e.vars = e.vars.concat([{ t: v }]); }); closeModal(); break; }
    case 'evlvl': M.lvl = v || null; M.sel = v ? evoCfg().vars.filter(x => x.t === v).map(x => x.k) : []; renderModal(); break;
    case 'evtg': {
      const i = M.sel.indexOf(v);
      if (i >= 0) M.sel.splice(i, 1);
      else if (evoCfg().vars.filter(x => x.t !== M.lvl).length + M.sel.length < EV_MAX) M.sel.push(v);
      renderModal(); break;
    }
    case 'evok': {
      const t = M.lvl, sel = M.sel.slice();
      /* mantém a ordem das que já estavam; as novas entram no fim */
      setEvo(e => { const keep = e.vars.filter(x => x.t !== t || sel.includes(x.k)); sel.forEach(k => { if (!keep.some(x => evSame(x, { t, k }))) keep.push({ t, k }); }); e.vars = keep.slice(0, EV_MAX); });
      closeModal(); break;
    }
    case 'evm': {
      const i = +v, q = EVD && EVD.per[i]; if (!q) break;
      if (U.evPin === i && !q.ann) { const t = EV_TAB[EVD.ser[0].sp.t][0]; U.evPin = null; S.m = q.m; S.y = q.y; S.tab = t; U.sub = null; U.cat = null; history.replaceState(null, '', '#' + t); window.scrollTo(0, 0); render(); break; }
      U.evPin = i; evShow(i); break;
    }
    case 'evx': U.evPin = null; evShow(null); break;
  }
}
/* mouse: mostra os valores do mês sob o cursor; ao sair, volta ao mês fixado (se houver) */
if (window.matchMedia && matchMedia('(hover: hover)').matches) {
  document.addEventListener('mouseover', e => { const h = e.target.closest && e.target.closest('.evh'); if (h && +h.dataset.v !== U.evHov) { U.evHov = +h.dataset.v; evShow(U.evHov); } });
  document.addEventListener('mouseout', e => {
    const p = e.target.closest && e.target.closest('#evplot'); if (!p || (e.relatedTarget && p.contains(e.relatedTarget))) return;
    U.evHov = null; evShow(U.evPin !== undefined ? U.evPin : null);
  });
}
