/* Rafael Alves · Finanças — dados e cálculos.
   Renda ativa: valores efetivamente recebidos na Agenda. Despesas: lançamentos importados dos extratos e faturas.
   Patrimônio e renda passiva: extratos das contas. Tudo salvo no Firestore, na conta Google do usuário. */
'use strict';
const MES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const MS = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const ESCALA_URL = ENDERECO('escala');
const pad = n => String(n).padStart(2, '0');
const ymk = (y, m) => y + '-' + pad(m + 1);
const ymAdd = (y, m, k) => { const t = y * 12 + m + k; return [Math.floor(t / 12), t % 12]; };
const ymLab = (y, m) => MS[m] + '/' + String(y).slice(2);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const brl0 = n => (n < 0 ? '−' : '') + 'R$ ' + Math.round(Math.abs(Number(n) || 0)).toLocaleString('pt-BR');
const brl = n => (n < 0 ? '−' : '') + 'R$ ' + Math.abs(Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (n, d = 1) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
const sgn = (n, d = 1) => (n >= 0 ? '+' : '−') + Math.abs(n).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
const kf = n => (n / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const kmil = v => 'R$ ' + (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil';
const digits = s => Number(String(s || '').replace(/\D/g, '')) || 0;
const escLink = '<a class="esc" href="' + ESCALA_URL + '">Agenda</a>';

/* serviços da Agenda (mesmas cores) */
const SV = {
  rd: { name: 'Rede D’Or', c: '#FF7A6B' }, hm: { name: 'Hospital Municipal', short: 'Municipal', c: '#F5C542' }, rbd: { name: 'RBD', c: '#3DDC84' }, hsi: { name: 'Hospital Santa Izabel', short: 'Santa Izabel', c: '#4F8DF7' },
  pt: { name: 'Português', c: '#FB923C' }, mat: { name: 'Maternidade', c: '#E879F9' }, cid: { name: 'Cidade', c: '#22D3EE' }, met: { name: 'Metropolitano', c: '#8B5CF6' },
  sab: { name: 'Sabin', c: '#A3E635' }, sf: { name: 'Simões Filho', c: '#D6A35C' }, fbc: { name: 'FBC', c: '#2DD4BF' }
};
const PAID = ['rd', 'hm', 'rbd', 'hsi', 'pt', 'mat', 'cid', 'met', 'sab', 'sf', 'fbc'];
const KHB = { turno: 6, rbdT: 3, mt: 6, pd: 12, pn: 12, cin: 5 };
const isAcad = e => e.acad === true || e.svc === 'aula' || e.svc === 'estudo' || (e.svc === 'hsi' && e.hsi && e.hsi !== 'trab');
const PASS_C = '#C4B5FD';

/* cores */
const TX = ['#4ADE80', '#FACC15', '#F87171', '#C93434'];          // texto por faixa
const TB = ['#22C55E', '#EAB308', '#EF4444', '#7F1D1D'];          // fundo/pílula por faixa
const TN = ['Meta cumprida', 'Parcial', 'Não cumprida', 'Alerta'];
const TCARD = [
  'background:#0F2A1B;border:1px solid #1F5C38;color:#D7F7E3', 'background:#2A2410;border:1px solid #5E4E12;color:#FBEFC2',
  'background:#2E1314;border:1px solid #6B2224;color:#FFD9D9', 'background:#1F0A0A;border:1px solid #7F1D1D;color:#FFC9C9'];
const TPILL = ['background:#22C55E;color:#062012', 'background:#EAB308;color:#231C02', 'background:#EF4444;color:#fff', 'background:#7F1D1D;color:#FFE2E2'];
const BL = { E: ['Essenciais', '#4F8DF7'], P: ['Prioritários', '#C4B5FD'], S: ['Supérfluos', '#FFB27A'], N: ['Sem bloco', '#4D566A'] };
const SRC = { card: ['Cartão Nubank', '#7C3AED'], nu: ['Conta Nubank', '#A78BFA'], bb: ['Conta BB', '#F5C542'], man: ['Outros', '#8B95A7'] };
const CC = ['#8AB4FF', '#FFB27A', '#C4B5FD', '#3DDC84', '#F5C542', '#4D566A'];

/* metas e faixas padrão */
const GOALS = {
  renda: { nm: 'Renda ativa', dir: 'up', v: [40000, 35000, 30000] },
  despesas: { nm: 'Despesas do mês', dir: 'dn', v: [16000, 18000, 20000] },
  cartao: { nm: 'Cartão de crédito', dir: 'dn', v: [13000, 14500, 16000] },
  superfluos: { nm: 'Gastos supérfluos', dir: 'dn', v: [3000, 4000, 5000] },
  balanco: { nm: 'Balanço (superávit)', dir: 'up', v: [18000, 15000, 12000] },
  hora: { nm: 'Remuneração/hora', dir: 'up', v: [200, 180, 160] },
  cdi: { nm: 'Rentabilidade', dir: 'up', v: [100, 90, 80], pct: true }
};
const LIMITE = 18000;

/* ---------- estado ---------- */
const now = new Date();
const S = { y: now.getFullYear(), m: now.getMonth(), tab: (location.hash || '').slice(1) || 'geral', status: 'loading', pronto: false, ver: 0 };
const D = { esc: {}, escSet: {}, cfg: {}, pat: {}, tx: {}, escOk: false, finOk: false };
const U = {};   // estados de tela (alternâncias, janelas)

/* ---------- configuração (com padrões) ---------- */
const cfg = () => D.cfg || {};
const groupOf = sub => (cfg().groups || {})[sub] || FinRules.GROUPS[sub] || blocoCat()[sub] || 'N';
/* subcategorias das categorias com bloco próprio (ex.: Compras pessoais), exceto nomes que também existem em outra categoria */
const BC = { ver: -1, m: {} };
function blocoCat() {
  if (BC.ver === S.ver) return BC.m;
  const m = {}, fora = new Set();
  allCats().forEach(([c, subs]) => subs.forEach(s => { const b = FinRules.CATBL[c]; if (b) m[s] = b; else fora.add(s); }));
  fora.forEach(s => { delete m[s]; });
  BC.ver = S.ver; return (BC.m = m);
}

function goalOf(id, y, m) {
  const k = ymk(y, m), g = GOALS[id];
  const gs = id === 'renda' ? (D.escSet.goals || {}) : ((cfg().goals || {})[id] || {});
  const none = ((cfg().none || {})[id] || {});
  const pick = (o, key) => o && o[key];
  if (pick(none.months, k) || (!pick(gs.months, k) && pick(none.years, String(y))) || (!pick(gs.months, k) && !pick(gs.years, String(y)) && none.def)) return null;
  let v = pick(gs.months, k) || pick(gs.years, String(y)) || gs.def;
  if (id === 'renda') v = v ? [v.g, v.y, v.r] : g.v; else v = Array.isArray(v) ? v : g.v;
  return { dir: g.dir, v };
}
function tierOf(id, y, m, val) {
  if (val === null || val === undefined || !isFinite(val)) return null;
  const G = goalOf(id, y, m); if (!G) return null;
  const [a, b, c] = G.v;
  return G.dir === 'up' ? (val >= a ? 0 : val >= b ? 1 : val >= c ? 2 : 3) : (val <= a ? 0 : val <= b ? 1 : val <= c ? 2 : 3);
}
const txColor = t => t === null ? 'color:var(--ink)' : 'color:' + TX[t];

/* mudanças pedidas uma vez só: gravadas na conta, depois de o servidor responder, e não se repetem (cfg.feitos). Dali em diante vale o que
   for escolhido nas telas. Estabelecimento: pelo código do nome, porque nomes pessoais não ficam neste arquivo público */
async function ajustaConta() {
  if (!S.pronto || !D.srv || !F || !Object.keys(D.tx).length || !cfg().anual) return;
  const fe = Object.assign({}, cfg().feitos), novo = {};
  if (!fe.prof) { fe.prof = true; novo.groups = Object.assign({}, cfg().groups, { 'Conselho de classe (CRM)': 'E', 'Empresa (PJ)': 'E', 'Outros (profissional)': 'E' }); }
  if (!fe.anual1) { const x = anPeloCodigo('bjcmr7taczl1'); if (x) { fe.anual1 = true; novo.anual = Object.assign({}, cfg().anual, { [x.k]: x.min }); } }
  if (!Object.keys(novo).length) return;
  novo.feitos = fe; const f = F; D.cfg = Object.assign({}, cfg(), novo); S.ver++; render();
  try { await f.doc(FP + 'cfg').update(novo); } catch (e) { /* tenta de novo na próxima abertura */ }
}

/* ---------- Agenda: renda ativa e horas ---------- */
function escMonth(y, m) {
  const mo = D.esc['m-' + ymk(y, m)] || {};
  const real = mo.real || {}, by = {}, hrs = {};
  let renda = 0, any = false, hWork = 0;
  PAID.forEach(s => { const v = real[s]; if (typeof v === 'number' && isFinite(v)) { by[s] = v; renda += v; any = true; } });
  (mo.entries || []).forEach(e => {
    if (!e || e.rep || isAcad(e) || !SV[e.svc]) return;
    const h = KHB[e.kind] || 0; hWork += h; hrs[e.svc] = (hrs[e.svc] || 0) + h;
  });
  return { renda: any ? renda : null, by, hrs, hWork };
}
/* mês fechado: pagaram todos os serviços com horas no mês, exceto o Santa Izabel, que paga depois e não segura o fechamento.
   2024 e 2025: sempre fechados, a pedido. De janeiro a outubro/2026 vale também a regra antiga (3 ou mais serviços pagos). */
function mesFechado(y, m) {
  if (y === 2024 || y === 2025) return true;
  const e = escMonth(y, m), pagos = PAID.filter(s => e.by[s] > 0), trab = PAID.filter(s => e.hrs[s] > 0);
  return pagos.length > 0 && trab.length > 0 && trab.every(s => s === 'hsi' || e.by[s] > 0) || (ymk(y, m) < '2026-11' && pagos.length >= 3);
}

/* ---------- despesas ---------- */
const txItems = (y, m) => ((D.tx['tx-' + ymk(y, m)] || {}).items || []);
const memo = {};
/* categoria de um lançamento (null = não é gasto) e seu valor como gasto */
function classif(t) {
  const o = (cfg().txo || {})[t.id]; if (o === 'x') return null;
  return o ? { cat: o[0], sub: o[1] } : t.cat ? { cat: t.cat, sub: t.sub } : FinRules.classify(t, cfg().rules || {});
}
const valTx = t => t.src === 'card' ? t.v : -t.v;
function despMonth(y, m) {
  const key = ymk(y, m) + '|' + S.ver; if (memo[key]) return memo[key];
  const items = [], reais = txItems(y, m), anu = anuais().ids;
  let card = false;
  reais.forEach(t => {
    if (t.src === 'card') card = true;
    const c = classif(t);
    if (!c || anu.has(t.id)) return;
    items.push(Object.assign({}, t, { a: valTx(t), cat: c.cat, sub: c.sub, grp: groupOf(c.sub), nm: t.man ? t.desc : FinRules.display(FinRules.merchant(t)) }));
  });
  /* gastos anuais: a parte do mês, no lugar da cobrança inteira (só em meses com lançamentos importados) */
  if (reais.length) anDoMes(y, m).forEach(({ g, n, a }) => items.push(Object.assign({}, g.t, { a, cat: g.cat, sub: g.sub, grp: groupOf(g.sub), nm: g.nm, parc: '', an: n + '/12' })));
  const sum = (f) => { const o = {}; items.forEach(t => { const k = f(t); o[k] = (o[k] || 0) + t.a; }); return o; };
  const T = items.reduce((a, t) => a + t.a, 0);
  /* o mês só conta como completo quando há lançamentos do cartão (a maior parte dos gastos) */
  const r = { T, items, n: items.length, src: sum(t => t.src), cat: sum(t => t.cat), sub: sum(t => t.sub), grp: sum(t => t.grp), has: card || ((cfg().done || {})[ymk(y, m)] === true) };
  return (memo[key] = r);
}

/* ---------- patrimônio e renda passiva ----------
   pat.m[AAAA-MM] = { nu:{ini,fim,rend}, bb:{fim}, rf:{fim}, man:{nome:{fim,ap,ini,rend,tipo,liq}} }
   pat.mv[id] = { d, a:'nu'|'rf'|nome, v (+ aporte, − resgate), nm }
   Saldo de cada conta: o último informado até o mês (asOf). Rendimento: só do próprio mês.
   Conta BB = saldo da conta + Rende Fácil (rf), que é a aplicação automática da própria conta.
   Investimento (man): informa-se o saldo (fim) e a entrada ou saída do mês (ap); o rendimento sai da conta em recalcInv. */
const PATM = () => (D.pat && D.pat.m) || {};
const PATMV = () => (D.pat && D.pat.mv) || {};
function lastUpTo(k, f) { const ks = Object.keys(PATM()).filter(x => x <= k && f(PATM()[x])).sort(); return ks.length ? ks[ks.length - 1] : null; }
function rfBal(k) {
  const end = k + '-31', j = lastUpTo(k, p => p.rf && isFinite(p.rf.fim));
  let v = j ? PATM()[j].rf.fim : 0, any = !!j;
  Object.values(PATMV()).forEach(x => { if (x.a === 'rf' && x.d <= end && (!j || x.d > j + '-31')) { v += x.v; any = true; } });
  return any && v > 0.5 ? { fim: v, asOf: j || k, est: !j || Object.values(PATMV()).some(x => x.a === 'rf' && x.d > j + '-31' && x.d <= end) } : null;
}
/* rendimento dos investimentos = saldo − saldo do mês anterior − entradas + saídas. Fica gravado (ini, rend) para o conector ler pronto.
   Sem entrada ou saída informada, queda de saldo ou alta acima de 3% no mês não é rendimento: fica em branco, com aviso (fa), até ser informada. */
const INV_MAX = 0.03;
function recalcInv(pat) {
  const P = pat.m || {}, ks = Object.keys(P).sort(), mvs = Object.values(pat.mv || {});
  ks.forEach(k => Object.entries(P[k].man || {}).forEach(([n, a]) => {
    const [y, m] = k.split('-').map(Number), pk = ymk(...ymAdd(y, m - 1, -1)), ant = P[pk] && P[pk].man && P[pk].man[n], primeiro = !ks.some(x => x < k && P[x].man && P[x].man[n]);
    const l = mvs.filter(x => x.a === n && x.d.slice(0, 7) === k), ap = isFinite(a.ap) ? a.ap : l.length ? l.reduce((s, x) => s + x.v, 0) : null;
    const ini = ant && isFinite(ant.fim) ? ant.fim : primeiro && ap !== null ? 0 : null;
    ['ini', 'rend', 'fa', 'mov'].forEach(c => { delete a[c]; });
    if (ini === null) return;
    const r = Math.round((a.fim - ini - (ap || 0)) * 100) / 100;
    if (ap === null && (r < 0 || r > ini * INV_MAX)) { a.fa = 1; return; }
    a.ini = ini; a.rend = r; if (ap) a.mov = 1;
  }));
  return pat;
}
function patMonth(y, m) {
  const k = ymk(y, m), P = PATM(), acc = [];
  const jn = lastUpTo(k, p => p.nu && isFinite(p.nu.fim));
  if (jn) { const p = P[jn].nu; acc.push({ id: 'nu', nm: 'Conta Nubank', tipo: 'Conta · CDI', liq: 'diária', fim: p.fim, ini: jn === k ? p.ini : null, rend: jn === k && isFinite(p.rend) ? p.rend : null, asOf: jn, c: '#7C3AED' }); }
  const rf = rfBal(k);
  const jb = lastUpTo(k, p => p.bb && isFinite(p.bb.fim)), cc = jb && P[jb].bb.fim > 0.5 ? P[jb].bb.fim : 0;
  if (rf || cc) acc.push({ id: 'bb', nm: 'Conta BB', tipo: 'Conta corrente', liq: rf ? 'diária' : 'imediata', fim: cc + (rf ? rf.fim : 0), ini: null, rend: null, asOf: [rf && rf.asOf, cc && jb].filter(Boolean).sort()[0], est: !!(rf && rf.est), c: '#F5C542' });
  const names = new Set(); Object.keys(P).forEach(x => { if (x <= k) Object.keys(P[x].man || {}).forEach(n => names.add(n)); });
  [...names].sort().forEach((n, i) => {
    const j = lastUpTo(k, p => p.man && p.man[n] && isFinite(p.man[n].fim)); if (!j) return;
    const a = P[j].man[n]; if (!(a.fim > 0)) return;
    acc.push({ id: 'man:' + n, nm: n, tipo: a.tipo || 'Investimento', liq: a.liq || '—', fim: a.fim, ini: j === k && isFinite(a.ini) ? a.ini : null, rend: j === k && isFinite(a.rend) ? a.rend : null, mov: j === k && !!a.mov, fa: j === k && !!a.fa, asOf: j, c: ['#A78BFA', '#DDD6FE', '#8B5CF6', '#6D28D9'][i % 4] });
  });
  if (!acc.length) return null;
  /* % no mês: em branco quando houve entrada ou saída no investimento, porque sem a data ela não sairia exata; em reais, tudo conta */
  acc.forEach(x => { x.pct = x.rend !== null && x.ini > 0 && !x.mov ? x.rend / x.ini * 100 : null; });
  const total = acc.reduce((a, x) => a + x.fim, 0);
  const wr = acc.filter(x => x.rend !== null);
  const rend = wr.length ? wr.reduce((a, x) => a + x.rend, 0) : null;
  const wp = acc.filter(x => x.pct !== null), base = wp.reduce((a, x) => a + x.ini, 0);
  return { acc, total, rend, pct: base > 0 ? wp.reduce((a, x) => a + x.rend, 0) / base * 100 : null, exact: jn === k, asOf: acc.map(x => x.asOf).sort()[0] };
}
const IR_CDI = 0.15;   // CDI comparado já líquido de IR (alíquota de 15%, aplicações com mais de 2 anos)
/* O Banco Central publica o mês em andamento com o valor acumulado até o dia. O CDI de um mês só é usado depois de fechado,
   ou seja, quando o Banco Central já publicou algum dia do mês seguinte; antes disso, nada é mostrado. */
function cdiOf(y, m) {
  const c = cfg().cdi || {}, k = ymk(y, m), v = c[k];
  return typeof v === 'number' && isFinite(v) && Object.keys(c).some(x => x > k) ? v : null;
}

/* ---------- resumo de um mês ---------- */
function month(y, m) {
  const e = escMonth(y, m), d = despMonth(y, m), p = patMonth(y, m);
  const passiva = p ? p.rend : null;
  const ativa = e.renda;
  const bal = ativa !== null && d.has ? ativa - d.T : null;
  const poup = bal !== null ? bal + (passiva || 0) : null;
  const hora = ativa !== null && e.hWork > 0 ? ativa / e.hWork : null;
  const cdi = cdiOf(y, m), cdiLiq = cdi !== null ? cdi * (1 - IR_CDI) : null;
  return { y, m, e, d, p, ativa, passiva, total: ativa !== null ? ativa + (passiva || 0) : null, desp: d.has ? d.T : null, bal, poup, hora, cdi, cdiLiq, pctCdi: p && p.pct !== null && cdiLiq ? p.pct / cdiLiq * 100 : null };
}
/* meses com algum dado, para as médias e os anos */
function yearsWithData() {
  /* anos com pelo menos um mês completo (renda da Agenda e despesas com cartão) */
  const ys = new Set();
  Object.keys(D.tx).forEach(k => ys.add(+k.slice(3, 7)));
  return [...ys].filter(y => y >= 2023 && y <= now.getFullYear()).filter(y => { for (let m = 0; m < 12; m++) { const x = month(y, m); if (x.ativa !== null && x.desp !== null) return true; } return false; }).sort();
}
function yearAvg(y, upto) {
  const last = y === S.y ? S.m : 11, out = { ativa: 0, passiva: 0, desp: 0, n: 0, nd: 0, na: 0 };
  for (let m = 0; m <= last; m++) {
    const x = month(y, m);
    if (x.ativa !== null) { out.ativa += x.ativa; out.na++; }
    if (x.passiva !== null) out.passiva += x.passiva;
    if (x.desp !== null) { out.desp += x.desp; out.nd++; }
  }
  return { ativa: out.na ? out.ativa / out.na : null, passiva: out.na ? out.passiva / Math.max(out.na, 1) : 0, desp: out.nd ? out.desp / out.nd : null, na: out.na, nd: out.nd, sumAtiva: out.ativa, sumDesp: out.desp, sumPass: out.passiva };
}

/* ---------- Firestore ---------- */
let fdb = null, E = null, F = null, FP = '';
const pending = new Map(), indo = new Map();   // alterações por confirmar; as já entregues ao Firestore
function save(id, data) {
  if (!S.pronto) return;                                              // nada é gravado antes de os dados chegarem
  if (id === 'cfg') { D.cfg = data; FinRules.load(data.seed, data.nomes); } else if (id === 'pat') D.pat = data; else D.tx[id] = data;
  S.ver++; pending.set(id, data); flush(); render();
}
/* cada alteração é entregue ao Firestore na hora, sem esperar a anterior: ele guarda no aparelho e envia em ordem, mesmo com a rede lenta.
   Uma que falhe não trava as outras e é tentada de novo a cada 30 s. */
function flush() {
  if (!F) return; const f = F;
  for (const [id, data] of [...pending.entries()]) {
    if (indo.get(id) === data) continue; indo.set(id, data);
    f.doc(FP + id).set(data).then(() => {
      if (f !== F) return; if (indo.get(id) === data) indo.delete(id); if (pending.get(id) === data) pending.delete(id);
      if (!pending.size) { S.err = null; if (S.status === 'error') S.status = 'ok'; } setStatus();
    }, e => {
      if (f !== F) return; if (indo.get(id) === data) indo.delete(id); console.error('Falha ao salvar ' + id, e); S.err = e; S.status = 'error'; setStatus();
      if (!S.retry) S.retry = setTimeout(() => { S.retry = null; flush(); }, 30000);
    });
  }
  setStatus();
}
function setCfg(fn) { const c = JSON.parse(JSON.stringify(D.cfg || {})); fn(c); save('cfg', c); }
function setStatus() {
  const el = document.getElementById('st'); if (!el) return;
  const e = S.err, code = e && e.code;
  el.textContent = S.status === 'error' ? (code === 'permission-denied' ? 'Sem permissão para salvar na sua conta' : code === 'unavailable' ? 'Sem conexão: tentando salvar de novo' : 'Erro ao salvar: ' + ((e && (e.message || code)) || 'desconhecido').slice(0, 120)) : S.status === 'slow' ? 'Demorando para carregar: se não abrir, recarregue a página' : S.status === 'local' ? 'Sem sincronização' : pending.size ? 'Salvando…' : '';
}

/* CDI do mês (Banco Central, série 4391 — CDI acumulado no mês, % a.m.). Consulta ao abrir o app, até o CDI do mês anterior fechar.
   Grava só o campo do CDI: o resto da configuração pode ter mudado em outro aparelho. */
async function loadCdi() {
  try {
    const h = new Date(), f = F; if (!f || cdiOf(...ymAdd(h.getFullYear(), h.getMonth(), -1)) !== null) return;
    const r = await fetch('https://api.bcb.gov.br/dados/serie/bcdata.sgs.4391/dados?formato=json&dataInicial=01/01/2023', { cache: 'no-store' });
    if (!r.ok) return;
    const arr = await r.json(), cdi = Object.assign({}, cfg().cdi); let mudou = false;
    arr.forEach(x => { const p = x.data.split('/'), k = p[2] + '-' + p[1], v = parseFloat(String(x.valor).replace(',', '.')); if (isFinite(v) && cdi[k] !== v) { cdi[k] = v; mudou = true; } });
    if (!mudou || f !== F) return;
    D.cfg = Object.assign({}, cfg(), { cdi }); S.ver++; render();
    await f.doc(FP + 'cfg').update({ cdi });
  } catch (e) { /* sem internet ou bloqueado: segue com o que há */ }
}
