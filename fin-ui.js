/* Rafael Alves · Finanças — janelas, eventos, importação e login. */
'use strict';
let M = null;
const mr = () => $('mr');
const selBox = (attr, opts, cur) => '<span class="sel"><select ' + attr + '>' + opts.map(o => { const [v, n] = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(v) + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>' + CHEV + '</span>';
const dlg = (title, body, foot, wide) => '<div class="overlay" data-act="bg"><div class="dlg" role="dialog" aria-label="' + esc(title) + '" style="' + (wide ? 'width:min(' + wide + 'px,100%)' : '') + '">' +
  '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h3>' + esc(title) + '</h3><button class="xbtn" data-act="close" aria-label="Fechar">✕</button></div>' + body + (foot || '') + '</div></div>';
const foot = (save, extra) => '<div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap">' + (extra || '') + '<button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="' + save + '">Salvar</button></div>';
function closeModal() { M = null; renderModal(); }
function allCats() {
  const m = new Map(FinRules.CATLIST.map(([c, subs]) => [c, new Set(subs)]));
  const add = (c, s) => { if (!c) return; if (!m.has(c)) m.set(c, new Set()); if (s) m.get(c).add(s); };
  Object.values(cfg().rules || {}).forEach(r => Array.isArray(r) && add(r[0], r[1]));
  Object.values(cfg().txo || {}).forEach(r => Array.isArray(r) && add(r[0], r[1]));
  Object.values(D.tx).forEach(doc => (doc.items || []).forEach(t => t.cat && add(t.cat, t.sub)));
  return [...m.keys()].sort((a, b) => a.localeCompare(b, 'pt')).map(c => [c, [...m.get(c)].sort((a, b) => a.localeCompare(b, 'pt'))]);
}
const findTx = id => { for (const k of Object.keys(D.tx)) { const t = (D.tx[k].items || []).find(x => x.id === id); if (t) return [k, t]; } return [null, null]; };

function renderModal() {
  if (!M) { mr().innerHTML = ''; return; }
  const f = { submeta: mSubmeta, faixas: mFaixas, cls: mCls, com: mCom, tx: mTx, newtx: mNewTx, import: mImport, saldos: mSaldos, aporte: mAporte, evo: mEvo }[M.k];
  mr().innerHTML = f ? f() : '';
  const first = mr().querySelector('[data-focus]'); if (first) first.focus();
}

/* faixas de meta */
function openFaixas(meta) {
  const G = goalOf(meta, S.y, S.m), base = G ? G.v : GOALS[meta].v;
  M = { k: 'faixas', meta, scope: 'mes', from: ymk(S.y, S.m), to: ymk(...ymAdd(S.y, S.m, 4)), sem: !G, v: base.map(String) };
  renderModal();
}
function mFaixas() {
  const g = GOALS[M.meta], up = g.dir === 'up', pct = !!g.pct, num = s => digits(s);
  const [a, b, c] = M.v.map(num), ok = up ? a > b && b > c : a < b && b < c;
  const fmt = n => pct ? n + '%' : 'R$ ' + n.toLocaleString('pt-BR');
  const prev = up ? ['a partir de ' + fmt(a), fmt(b) + ' – ' + fmt(a), fmt(c) + ' – ' + fmt(b), 'abaixo de ' + fmt(c)] : ['até ' + fmt(a), fmt(a) + ' – ' + fmt(b), fmt(b) + ' – ' + fmt(c), 'acima de ' + fmt(c)];
  const seg = (on, act, v, txt) => '<button data-act="' + act + '" data-v="' + v + '" style="flex:1 1 0;height:36px;padding:0 14px;border-radius:9px;border:0;white-space:nowrap;' + (on ? 'background:#242B38;color:var(--ink)' : 'background:transparent;color:var(--mut)') + '">' + txt + '</button>';
  const body = '<label class="fld">Meta' + selBox('data-in="fmeta"', Object.keys(GOALS).map(k => [k, GOALS[k].nm]), M.meta) + '</label>' +
    '<div style="display:flex;flex-direction:column;gap:6px"><span style="font-size:12.5px;color:var(--mut)">Aplicar a</span><div style="display:flex;background:#0E121A;border:1px solid var(--b2);border-radius:12px;padding:4px;gap:2px">' +
    seg(M.scope === 'mes', 'fscope', 'mes', MS[S.m][0].toUpperCase() + MS[S.m].slice(1) + '/' + S.y) + seg(M.scope === 'ano', 'fscope', 'ano', String(S.y)) + seg(M.scope === 'per', 'fscope', 'per', 'Período') + '</div>' +
    (M.scope === 'per' ? '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px"><label class="fld" style="flex:1 1 180px">De<input class="inp" type="month" data-in="ffrom" value="' + M.from + '" style="color-scheme:dark"></label><label class="fld" style="flex:1 1 180px">Até<input class="inp" type="month" data-in="fto" value="' + M.to + '" style="color-scheme:dark"></label></div>' : '') + '</div>' +
    '<div style="display:flex;flex-wrap:wrap;background:#0E121A;border:1px solid var(--b2);border-radius:12px;padding:4px;gap:2px;align-self:flex-start">' + seg(!M.sem, 'fsem', '0', 'Com meta') + seg(M.sem, 'fsem', '1', 'Sem meta') + '</div>' +
    (M.sem ? '<div class="ex" style="padding:12px 14px;font-size:13px;color:var(--soft)">Sem formatação condicional: os valores aparecem em branco.</div>' :
      '<div style="display:flex;flex-direction:column;gap:10px"><span style="font-size:12.5px;color:var(--mut)">' + (up ? 'Informe o valor mínimo de cada faixa' : 'Informe o valor máximo de cada faixa') + '</span>' +
      [0, 1, 2].map(i => '<label style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><span style="flex:1 1 200px;display:flex;align-items:center;gap:10px;font-size:14px"><i style="width:12px;height:12px;border-radius:4px;flex:none;background:' + TB[i] + '"></i>' + TN[i] + '</span><span style="display:flex;align-items:center;gap:6px;flex:none"><span style="color:var(--mut);font-size:13px">' + (up ? 'a partir de' : 'até') + '</span><input class="inp" inputmode="numeric" data-in="fv" data-v="' + i + '" value="' + (pct ? num(M.v[i]) : num(M.v[i]).toLocaleString('pt-BR')) + '" aria-label="' + TN[i] + '" style="width:140px;height:42px;text-align:right;font-variant-numeric:tabular-nums"><span style="color:var(--mut);font-size:13px;min-width:44px">' + (pct ? '% CDI' : '') + '</span></span></label>').join('') + '</div>' +
      '<div class="ex" style="padding:12px 14px;gap:6px">' + prev.map((r, i) => '<div style="display:flex;justify-content:space-between;gap:10px;font-size:13px"><span style="display:flex;align-items:center;gap:8px">' + dot(TB[i]) + TN[i] + '</span><span style="color:var(--soft);white-space:nowrap" class="num">' + r + '</span></div>').join('') + '</div>') +
    (!ok && !M.sem ? '<span style="color:#F87171;font-size:12.5px">' + (up ? 'Os valores devem ser decrescentes: cumprida > parcial > não cumprida.' : 'Os valores devem ser crescentes: cumprida < parcial < não cumprida.') + '</span>' : '') +
    (M.meta === 'renda' ? '<span style="color:var(--mut);font-size:12px">Sincronizada com a ' + escLink + '.</span>' : '');
  return dlg('Faixas de meta', body, foot('fsave'));
}
async function saveFaixas() {
  const id = M.meta, v = M.v.map(digits), up = GOALS[id].dir === 'up';
  if (!M.sem && !(up ? v[0] > v[1] && v[1] > v[2] : v[0] < v[1] && v[1] < v[2])) return;
  let months = [], years = [];
  if (M.scope === 'mes') months = [ymk(S.y, S.m)];
  else if (M.scope === 'ano') years = [String(S.y)];
  else { let [y, m] = M.from.split('-').map(Number); m--; const end = M.to; let guard = 0; while (ymk(y, m) <= end && guard++ < 240) { months.push(ymk(y, m)); [y, m] = ymAdd(y, m, 1); } }
  setCfg(c => {
    c.none = c.none || {}; const nn = c.none[id] = c.none[id] || {}; nn.months = nn.months || {}; nn.years = nn.years || {};
    months.forEach(k => { if (M.sem) nn.months[k] = true; else delete nn.months[k]; });
    years.forEach(k => { if (M.sem) nn.years[k] = true; else delete nn.years[k]; });
    if (id !== 'renda' && !M.sem) {
      c.goals = c.goals || {}; const g = c.goals[id] = c.goals[id] || {}; g.months = g.months || {}; g.years = g.years || {};
      months.forEach(k => { g.months[k] = v; }); years.forEach(k => { g.years[k] = v; });
    }
  });
  if (id === 'renda' && !M.sem) {   // mesmas faixas da Agenda: grava nas configurações dela
    const gs = JSON.parse(JSON.stringify(D.escSet.goals || {})); gs.months = gs.months || {}; gs.years = gs.years || {};
    months.forEach(k => { gs.months[k] = { g: v[0], y: v[1], r: v[2] }; }); years.forEach(k => { gs.years[k] = { g: v[0], y: v[1], r: v[2] }; });
    D.escSet.goals = gs; S.ver++;
    try { await E.doc('settings').update({ goals: gs }); } catch (e) { try { await E.doc('settings').set({ goals: gs }, { merge: true }); } catch (e2) { S.status = 'error'; } }
  }
  closeModal(); render();
}

/* classificação das subcategorias em blocos */
function mCls() {
  const tot = {}, mon = new Set();
  Object.keys(D.tx).forEach(k => { const [y, m] = k.slice(3).split('-').map(Number), d = despMonth(y, m - 1); if (!d.has) return; mon.add(k); Object.entries(d.sub).forEach(([s, v]) => { tot[s] = (tot[s] || 0) + v; }); });
  const cat = {}; Object.keys(D.tx).forEach(k => { const [y, m] = k.slice(3).split('-').map(Number); despMonth(y, m - 1).items.forEach(t => { cat[t.sub] = t.cat; }); });
  const n = Math.max(1, mon.size), subs = Object.keys(tot).sort((a, b) => tot[b] - tot[a]), pend = subs.filter(s => groupOf(s) === 'N').length;
  const b = (s, k) => '<button class="tb" data-act="grp" data-s="' + esc(s) + '" data-v="' + k + '" style="height:32px;padding:0 10px;font-size:12.5px;' + (groupOf(s) === k ? 'background:' + BL[k][1] + ';color:#0B0E13;font-weight:600' : '') + '">' + { E: 'Essencial', P: 'Prioritário', S: 'Supérfluo' }[k] + '</button>';
  return '<div class="overlay" data-act="bg"><div class="dlg" role="dialog" aria-label="Classificação das subcategorias" style="width:min(760px,100%);gap:12px">' +
    '<div class="row"><div><h3>Classificação das subcategorias</h3><span style="color:var(--mut);font-size:12.5px">Vale para todos os meses · ' + (pend ? pend + ' sem bloco' : 'todas classificadas') + '</span></div><button class="btn pri" data-act="close">Concluir</button></div>' +
    leg([['Essencial', BL.E[1]], ['Prioritário', BL.P[1]], ['Supérfluo', BL.S[1]]]) +
    '<div style="display:flex;flex-direction:column;padding-right:4px" class="num">' + subs.map(s => '<div style="display:flex;align-items:center;gap:12px;padding:6px 0;border-top:1px solid #20263A;flex-wrap:wrap"><div style="flex:1 1 200px;display:flex;flex-direction:column"><span class="ell" style="font-size:13px">' + esc(s) + '</span><span class="ell" style="font-size:11.5px;color:var(--mut)">' + esc(cat[s] || '') + ' · ' + brl0(tot[s] / n) + '/mês</span></div><div class="seg" style="padding:3px;flex:none" role="group" aria-label="Bloco de ' + esc(s) + '">' + b(s, 'E') + b(s, 'P') + b(s, 'S') + '</div></div>').join('') + '</div></div></div>';
}

/* comentário no gráfico de despesas */
function openCom() {
  const ser = seriesFor(U.dim || 'b', despMonth(S.y, S.m)).map(s => s.nm);
  M = { k: 'com', ser, m: ymk(S.y, S.m), s: ser[0] }; M.t = (cfg().com || {})[M.m + '|' + M.s] || ''; renderModal();
}
function mCom() {
  const last = S.y === now.getFullYear() ? now.getMonth() : 11, opts = MS.slice(0, last + 1).map((l, m) => [ymk(S.y, m), l + '/' + S.y]);
  const body = '<div style="display:flex;gap:10px;flex-wrap:wrap"><label class="fld" style="flex:1 1 140px">Mês' + selBox('data-in="cm"', opts, M.m) + '</label><label class="fld" style="flex:2 1 200px">' + ({ b: 'Bloco', m: 'Meio', c: 'Categoria' }[U.dim || 'b']) + selBox('data-in="cs"', M.ser, M.s) + '</label></div>' +
    '<label class="fld">Comentário<textarea data-in="ct" rows="3" placeholder="Ex.: passagens do congresso" class="inp" style="height:auto;padding:10px 12px;resize:vertical;font:14px/1.45 Inter,system-ui,sans-serif">' + esc(M.t) + '</textarea></label>';
  return dlg('Inserir comentário', body, foot('csave'), 520);
}

/* meta de uma subcategoria de supérfluos */
function mSubmeta() {
  return dlg('Meta de ' + M.s, '<label class="fld">Meta mensal (deixe vazio para remover)<input class="inp" inputmode="numeric" data-in="smv" data-focus value="' + esc(M.v) + '" placeholder="R$ 0" style="text-align:right"></label>', foot('smsave'), 420);
}

/* reclassificar um lançamento */
function openTx(id) {
  const [, t] = findTx(id); if (!t) return;
  const c = classif(t) || { cat: 'Outros', sub: 'A identificar' }, an = anuais().ids.has(id);
  M = { k: 'tx', id, t, nm: t.man ? t.desc : FinRules.display(FinRules.merchant(t)), est: FinRules.merchant(t), cat: c.cat, sub: c.sub, scope: 'one', a: valTx(t), an, an0: an, an0k: an ? anRef(t, c).k : null };
  renderModal();
}
function mTx() {
  const t = M.t, cats = allCats(), subs = (cats.find(c => c[0] === M.cat) || [null, []])[1];
  const seg = (on, v, txt) => '<button data-act="txscope" data-v="' + v + '" style="flex:1 1 0;height:36px;padding:0 12px;border-radius:9px;border:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' + (on ? 'background:#242B38;color:var(--ink)' : 'background:transparent;color:var(--mut)') + '">' + esc(txt) + '</button>';
  const body = '<div class="ex" style="padding:12px 14px;gap:4px"><b style="font-size:15px">' + esc(M.nm) + '</b><span style="color:var(--soft);font-size:12.5px" class="num">' + t.d.split('-').reverse().join('/') + ' · ' + SRC[t.src][0] + ' · ' + brl(M.a) + (t.parc ? ' · parcela ' + t.parc : '') + '</span>' + (t.desc && t.desc !== M.nm ? '<span style="color:var(--mut);font-size:12px" class="ell">' + esc(t.desc) + '</span>' : '') + '</div>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap"><label class="fld" style="flex:1 1 200px">Categoria' + selBox('data-in="tcat"', cats.map(c => c[0]), M.cat) + '</label>' +
    '<label class="fld" style="flex:1 1 200px">Subcategoria<input class="inp" data-in="tsub" list="subl" value="' + esc(M.sub) + '"><datalist id="subl">' + subs.map(s => '<option value="' + esc(s) + '">').join('') + '</datalist></label></div>' +
    (t.man ? '' : '<div style="display:flex;flex-direction:column;gap:6px"><span style="font-size:12.5px;color:var(--mut)">Aplicar a</span><div style="display:flex;background:#0E121A;border:1px solid var(--b2);border-radius:12px;padding:4px;gap:2px">' + seg(M.scope === 'one', 'one', 'Só este lançamento') + seg(M.scope === 'all', 'all', 'Todos de ' + M.nm) + '</div></div>') + (M.a > 0 ? anCampo() : '');
  const extra = t.man ? '<button class="btn" data-act="txdel" style="margin-right:auto;color:#F87171">Excluir</button>' : '<button class="btn" data-act="txnot" style="margin-right:auto">Não é gasto</button>';
  return dlg('Classificar lançamento', body, foot('txsave', extra), 600);
}
/* subcategoria digitada que já existe: usa a grafia dela e, se ela só existe em outra categoria, troca a categoria
   (menos quando a categoria foi escolhida à mão nesta janela). Atualiza os campos sem redesenhar, para não perder o toque em Salvar */
function ajustaCat() {
  if (!M || (M.k !== 'tx' && M.k !== 'newtx')) return;
  const n = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(), q = n(M.sub); if (!q) return;
  const em = allCats().map(([c, subs]) => [c, subs.find(s => n(s) === q)]).filter(x => x[1]), alvo = em.find(x => x[0] === M.cat) || (!M.catSel && em.length === 1 ? em[0] : null);
  if (!alvo) return;
  [M.cat, M.sub] = alvo;
  const sc = mr().querySelector('[data-in="tcat"]'), si = mr().querySelector('[data-in="tsub"]'); if (sc) sc.value = M.cat; if (si && si.value !== M.sub) si.value = M.sub;
}
function saveTx(val) {
  if (val !== 'x') ajustaCat();
  const sub = (M.sub || '').trim();
  if (val !== 'x' && !sub) return;
  const v = val === 'x' ? 'x' : [M.cat, sub];
  if (val !== 'x' && M.a > 0) anSalva();
  if (M.t.man) {
    const [k] = findTx(M.id), doc = JSON.parse(JSON.stringify(D.tx[k]));
    const t = doc.items.find(x => x.id === M.id); t.cat = M.cat; t.sub = sub; save(k, doc);
  } else setCfg(c => {
    if (M.scope === 'all') { c.rules = c.rules || {}; c.rules[M.est] = v; if (c.txo) Object.keys(c.txo).forEach(id => { const [, t] = findTx(id); if (t && FinRules.merchant(t) === M.est) delete c.txo[id]; }); }
    else { c.txo = c.txo || {}; c.txo[M.id] = v; }
  });
  closeModal();
}

/* novo lançamento manual */
function mNewTx() {
  const cats = allCats(), subs = (cats.find(c => c[0] === M.cat) || [null, []])[1];
  const body = '<div style="display:flex;gap:10px;flex-wrap:wrap"><label class="fld" style="flex:1 1 160px">Data<input class="inp" type="date" data-in="nd" value="' + M.d + '" style="color-scheme:dark"></label><label class="fld" style="flex:1 1 160px">Valor<input class="inp" inputmode="decimal" data-in="nv" value="' + esc(M.v) + '" placeholder="R$ 0,00" data-focus></label></div>' +
    '<label class="fld">Descrição<input class="inp" data-in="nn" value="' + esc(M.n) + '" placeholder="Ex.: feira, diarista, presente"></label>' +
    '<label class="fld">Meio' + selBox('data-in="ns"', [['card', 'Cartão Nubank'], ['nu', 'Conta Nubank'], ['bb', 'Conta BB'], ['man', 'Outros (dinheiro, outro banco)']], M.s) + '</label>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap"><label class="fld" style="flex:1 1 200px">Categoria' + selBox('data-in="tcat"', cats.map(c => c[0]), M.cat) + '</label><label class="fld" style="flex:1 1 200px">Subcategoria<input class="inp" data-in="tsub" list="subl" value="' + esc(M.sub) + '"><datalist id="subl">' + subs.map(s => '<option value="' + esc(s) + '">').join('') + '</datalist></label></div>' +
    (M.err ? '<span style="color:#F87171;font-size:12.5px">' + esc(M.err) + '</span>' : '');
  return dlg('Novo lançamento', body, foot('nsave'), 560);
}
function saveNewTx() {
  ajustaCat();
  const t = String(M.v).replace(/[^\d,.-]/g, ''), v = parseFloat(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(M.d)) { M.err = 'Informe a data.'; return renderModal(); }
  if (!(v > 0)) { M.err = 'Informe um valor maior que zero.'; return renderModal(); }
  if (!(M.sub || '').trim()) { M.err = 'Informe a subcategoria.'; return renderModal(); }
  const k = 'tx-' + M.d.slice(0, 7), doc = D.tx[k] ? JSON.parse(JSON.stringify(D.tx[k])) : { items: [] };
  const nm = (M.n || '').trim() || M.sub.trim();
  doc.items.push({ id: 'm' + Date.now().toString(36), d: M.d, v: M.s === 'card' ? v : -v, src: M.s, desc: nm, est: nm, cat: M.cat, sub: M.sub.trim(), man: true });
  save(k, doc); closeModal();
}

/* patrimônio: saldos e movimentos */
function openSaldos() {
  const k = ymk(S.y, S.m), p = patMonth(S.y, S.m), cur = PATM()[k] || {}, rows = [], bb = p && p.acc.find(a => a.id === 'bb');
  rows.push({ id: 'nu', nm: 'Conta Nubank', fim: cur.nu ? cur.nu.fim : '', rend: cur.nu ? cur.nu.rend : '', lock: !!(cur.nu && cur.nu.src) });
  rows.push({ id: 'bb', nm: 'Conta BB', fim: cur.rf ? cur.rf.fim + bbCC(PATM(), k) : cur.bb && !cur.bb.src ? cur.bb.fim : '', hint: bb ? (bb.est ? 'estimado: ' : 'último: ') + brl0(bb.fim) : '' });
  const names = new Set(); Object.values(PATM()).forEach(x => Object.keys(x.man || {}).forEach(n => names.add(n)));
  [...names].sort().forEach(n => {
    const a = (cur.man || {})[n] || {}, last = p && p.acc.find(x => x.id === 'man:' + n), l = Object.values(PATMV()).filter(x => x.a === n && x.d.slice(0, 7) === k);
    const ap = a.ap !== undefined ? a.ap : l.length ? l.reduce((s, x) => s + x.v, 0) : '';
    rows.push({ id: 'man:' + n, nm: n, fim: a.fim !== undefined ? a.fim : '', ap, ap0: ap, warn: !!a.fa, hint: a.fa ? 'informe a entrada ou saída' : a.rend !== undefined ? 'rendeu ' + brl(a.rend) : last && last.asOf !== k ? 'último: ' + brl0(last.fim) : '' });
  });
  M = { k: 'saldos', rows, nn: '', nt: 'Renda fixa', nl: 'diária' }; renderModal();
}
/* saldo da conta corrente do BB, fora o Rende Fácil, até o mês */
const bbCC = (P, k) => { const j = Object.keys(P).filter(x => x <= k && P[x].bb && isFinite(P[x].bb.fim)).sort().pop(); return j && P[j].bb.fim > 0.5 ? P[j].bb.fim : 0; };
const money = v => v === '' || v === null || v === undefined ? '' : typeof v === 'string' ? v : brl(v).replace('R$ ', '');
const pmoney = s => { const t = String(s === 0 ? '0' : s || '').replace(/−/g, '-').replace(/[^\d,.-]/g, ''); if (!t) return null; const v = parseFloat(t.includes(',') || /^-?\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t); return isFinite(v) ? v : null; };
function mSaldos() {
  const inp = (k, i, v, ph, lock, kb) => '<input class="inp" ' + (kb ? 'inputmode="decimal" ' : '') + 'data-in="' + k + '" data-v="' + i + '" value="' + esc(money(v)) + '" placeholder="' + ph + '" aria-label="' + ph + ' · ' + esc(M.rows[i].nm) + '" ' + (lock ? 'disabled ' : '') + 'style="width:100%;text-align:right">';
  const sec = (t, c2, f, g) => { const l = M.rows.map((r, i) => [r, i]).filter(([r]) => f(r)); return !l.length ? '' : '<div style="display:flex;flex-direction:column;gap:10px"><div class="sld" style="font-size:12px;color:var(--mut)"><span style="font-weight:600;color:var(--soft)">' + t + '</span><span style="text-align:right">Saldo</span><span style="text-align:right">' + c2 + '</span></div>' +
    l.map(([r, i]) => '<div class="sld"><span style="display:flex;flex-direction:column"><span style="font-size:14px">' + esc(r.nm) + '</span>' + (r.hint || r.lock ? '<span style="font-size:11.5px;color:' + (r.warn ? '#FACC15' : 'var(--mut)') + '">' + (r.lock ? 'do extrato importado' : esc(r.hint)) + '</span>' : '') + '</span>' + inp('sal', i, r.fim, 'saldo', r.lock, true) + g(r, i) + '</div>').join('') + '</div>'; };
  const body = '<span style="color:var(--mut);font-size:12.5px">Saldos de fim de ' + MES[S.m].toLowerCase() + '/' + S.y + '. Os que vêm dos extratos importados já aparecem preenchidos.</span>' +
    sec('Contas', 'Rendeu no mês', r => !r.id.startsWith('man:'), (r, i) => r.id === 'nu' ? inp('salr', i, r.rend, 'rendeu', r.lock, true) : '<span></span>') +
    sec('Investimentos', 'Entrada / −saída', r => r.id.startsWith('man:'), (r, i) => inp('sala', i, r.ap, 'valor')) +
    '<div style="border-top:1px solid #20263A;padding-top:12px;display:flex;flex-direction:column;gap:8px"><span style="font-size:12.5px;color:var(--mut)">Outro investimento</span><div style="display:flex;gap:8px;flex-wrap:wrap"><input class="inp" data-in="snn" value="' + esc(M.nn) + '" placeholder="Nome (ex.: Tesouro Selic)" style="flex:2 1 200px"><input class="inp" data-in="snt" value="' + esc(M.nt) + '" placeholder="Tipo" style="flex:1 1 120px"><input class="inp" data-in="snl" value="' + esc(M.nl) + '" placeholder="Liquidez" style="flex:1 1 100px"></div></div>';
  return dlg('Atualizar saldos', body, foot('ssave'), 640);
}
function saveSaldos() {
  const k = ymk(S.y, S.m), pat = JSON.parse(JSON.stringify(D.pat || {})); pat.m = pat.m || {}; const cur = pat.m[k] = pat.m[k] || {}, nn = (M.nn || '').trim();
  M.rows.forEach(r => {
    if (r.lock) return;
    const fim = pmoney(r.fim), rend = pmoney(r.rend);
    if (r.id === 'nu') { if (fim === null) delete cur.nu; else cur.nu = { fim, rend: rend === null ? undefined : rend, ini: rend !== null ? fim - rend : undefined }; }
    else if (r.id === 'bb') { if (cur.bb && !cur.bb.src) delete cur.bb; if (fim === null) delete cur.rf; else cur.rf = { fim: Math.max(0, Math.round((fim - bbCC(pat.m, k)) * 100) / 100) }; }
    else {
      const n = r.id.slice(4); cur.man = cur.man || {}; if (fim === null) { delete cur.man[n]; return; }
      const era = cur.man[n] || Object.values(pat.m).map(x => (x.man || {})[n]).find(Boolean) || {}, ap = pmoney(r.ap), o = { fim, tipo: era.tipo, liq: era.liq };
      if (ap !== null && ((cur.man[n] && cur.man[n].ap !== undefined) || ap !== pmoney(r.ap0))) o.ap = ap;
      cur.man[n] = o;
    }
  });
  if (nn) { cur.man = cur.man || {}; if (!cur.man[nn]) cur.man[nn] = { fim: 0, tipo: M.nt || 'Investimento', liq: M.nl || '—' }; }
  const clean = o => JSON.parse(JSON.stringify(o));
  save('pat', clean(recalcInv(pat)));
  if (nn) { M.nn = ''; openSaldos(); M.rows.forEach(r => { if (r.id === 'man:' + nn && !r.fim) { r.fim = ''; r.hint = ''; r.warn = false; } }); renderModal(); return; }
  closeModal();
}
function mAporte() {
  const p = patMonth(S.y, S.m), accs = (p ? p.acc.filter(a => a.id.startsWith('man:')).map(a => [a.id.slice(4), a.nm]) : []).concat([['nu', 'Conta Nubank'], ['rf', 'Conta BB']]);
  const seg = (on, v, txt) => '<button data-act="aptp" data-v="' + v + '" style="flex:1 1 0;height:36px;padding:0 14px;border-radius:9px;border:0;' + (on ? 'background:#242B38;color:var(--ink)' : 'background:transparent;color:var(--mut)') + '">' + txt + '</button>';
  const body = '<div style="display:flex;background:#0E121A;border:1px solid var(--b2);border-radius:12px;padding:4px;gap:2px">' + seg(M.tp === 'a', 'a', 'Aporte') + seg(M.tp === 'r', 'r', 'Resgate') + '</div>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap"><label class="fld" style="flex:1 1 160px">Data<input class="inp" type="date" data-in="ad" value="' + M.d + '" style="color-scheme:dark"></label><label class="fld" style="flex:1 1 160px">Valor<input class="inp" inputmode="decimal" data-in="av" value="' + esc(M.v) + '" placeholder="R$ 0,00" data-focus></label></div>' +
    '<label class="fld">Conta ou investimento' + selBox('data-in="aa"', accs, M.a) + '</label>' + (M.err ? '<span style="color:#F87171;font-size:12.5px">' + esc(M.err) + '</span>' : '');
  return dlg('Aporte ou resgate', body, foot('asave'), 520);
}
function saveAporte() {
  const v = pmoney(M.v); if (!(v > 0)) { M.err = 'Informe um valor maior que zero.'; return renderModal(); }
  const p = patMonth(S.y, S.m), acc = p && p.acc.find(a => a.id === M.a || a.id === 'man:' + M.a);
  const pat = JSON.parse(JSON.stringify(D.pat || {})); pat.mv = pat.mv || {};
  pat.mv['u' + Date.now().toString(36)] = { d: M.d, a: M.a, v: M.tp === 'a' ? v : -v, nm: acc ? acc.nm : M.a === 'rf' ? 'Conta BB' : M.a };
  const inv = ((pat.m || {})[M.d.slice(0, 7)] || {}).man; if (inv && inv[M.a] && inv[M.a].ap !== undefined) inv[M.a].ap += M.tp === 'a' ? v : -v;
  save('pat', recalcInv(pat)); closeModal();
}

/* ---------- importação ---------- */
const LIBS = {};
function loadScript(src) { return new Promise((ok, err) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => err(new Error('não foi possível carregar ' + src)); document.head.appendChild(s); }); }
async function libs() {
  if (!window.pdfjsLib) { await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'); window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; }
  if (!window.JSZip) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
  return { pdfjs: window.pdfjsLib, JSZip: window.JSZip };
}
function mImport() {
  let body = '<label class="drop" id="drop" tabindex="0"><input type="file" id="fin-files" multiple style="display:none">' +
    (M.busy ? 'Lendo ' + esc(M.busy) + '…' : '<b style="color:var(--ink)">Escolher arquivos</b> ou arraste aqui<br><span style="font-size:12px;color:var(--mut)">Faturas do cartão Nubank e extratos das contas Nubank e BB, em PDF ou OFX, e tabela de investimentos em PDF. Pode ser .zip.</span>') + '</label>' +
    '<span style="font-size:12px;color:var(--mut)">Os arquivos são lidos aqui no navegador; só os lançamentos vão para a sua conta.</span>';
  if (M.res) {
    const kinds = { fatura: 'Fatura do cartão', nuconta: 'Extrato Nubank', ofx: 'Extrato' };
    const docs = M.res.docs.slice().sort((a, b) => (dKey(a) < dKey(b) ? -1 : 1));
    const cnt = (f) => docs.filter(f).length, nC = cnt(x => x.kind === 'fatura'), nN = cnt(x => x.kind === 'nuconta'), nB = cnt(x => x.kind === 'ofx' && x.bank === 'bb');
    body += '<div style="font-size:13px;color:var(--soft)">' + [nC ? nC + ' fatura' + (nC > 1 ? 's' : '') + ' do cartão' : '', nN ? nN + ' extrato' + (nN > 1 ? 's' : '') + ' da conta Nubank' : '', nB ? nB + ' extrato' + (nB > 1 ? 's' : '') + ' do BB' : '', cnt(x => x.kind === 'inv') ? '1 tabela de investimentos' : ''].filter(Boolean).join(' · ') + '</div>';
    body += '<div style="display:flex;flex-direction:column;gap:2px;max-height:300px;overflow-y:auto" class="num">' + docs.map(x => {
      if (x.kind === 'inv') return x.series.map(s => { const ks = Object.keys(s.m).sort(), u = ks[ks.length - 1]; return '<div class="row" style="padding:6px 0;border-top:1px solid #20263A;gap:10px"><span style="min-width:0;overflow-wrap:anywhere">' + esc(s.nome) + '</span><span style="color:var(--mut);text-align:right">' + ymLabK(ks[0]) + ' a ' + ymLabK(u) + ' · ' + brl0(s.m[u].fim) + '</span></div>'; }).join('');
      const n = x.kind === 'fatura' ? x.tx.length : x.tx.filter(t => t.v < 0).length;
      const lab = x.kind === 'fatura' ? 'Fatura ' + ymLabK(x.key) : x.kind === 'nuconta' ? 'Conta Nubank · ' + ymLabK(x.ini.slice(0, 7)) : 'Conta ' + (x.bank === 'bb' ? 'BB' : 'Nubank') + ' · ' + ymLabK(x.end.slice(0, 7));
      return '<div class="row" style="padding:6px 0;border-top:1px solid #20263A"><span class="ell">' + (x.ok === false ? '<span style="color:#F87171">⚠ </span>' : '') + esc(lab) + '</span><span style="color:var(--mut);white-space:nowrap">' + n + ' lançamentos' + (x.kind === 'fatura' ? ' · ' + brl0(x.total) : '') + '</span></div>';
    }).join('') + '</div>' +
      (M.res.errs.length ? '<div style="color:#F87171;font-size:12.5px">' + M.res.errs.map(esc).join('<br>') + '</div>' : '') +
      M.res.docs.filter(x => x.kind === 'inv').flatMap(x => { const q = poeInvest(JSON.parse(JSON.stringify(D.pat || {})), x); return x.series.flatMap(s => Object.keys(s.m).sort().filter(k => q.m[k].man[s.nome].fa).map(k => '<span style="color:#FACC15;font-size:12.5px">⚠ ' + esc(s.nome) + ', ' + ymLabK(k) + ': o saldo mudou sem entrada ou saída informada. O rendimento desse mês fica em branco até você informar, em Atualizar saldos.</span>')); }).join('') +
      M.res.docs.filter(x => x.ok === false && x.kind === 'fatura').map(x => '<span style="color:#FACC15;font-size:12.5px">⚠ Fatura ' + ymLabK(x.key) + ': a soma dos lançamentos difere do total em ' + brl(Math.abs(x.total - x.sum)) + ' (pode ser saldo da fatura anterior). Os lançamentos entram normalmente.</span>').join('') +
      M.res.docs.filter(x => x.fmt === 'pdf' && x.ok !== true).map(x => '<span style="color:#FACC15;font-size:12.5px">⚠ Conta BB ' + ymLabK(x.end.slice(0, 7)) + ': ' + (x.ok === null ? 'sem saldo anterior ou final no arquivo para conferir os lançamentos.' : 'os lançamentos lidos diferem do saldo final em ' + brl(Math.abs(x.dif)) + '.') + ' Confira antes de importar.</span>').join('');
  }
  if (M.done) body += '<div style="color:#4ADE80;font-size:13px">' + esc(M.done) + '</div>';
  if (M.rules && !M.done) body += '<div class="row" style="padding:6px 0;border-top:1px solid #20263A;font-size:13px"><span>Regras de classificação</span><span style="color:var(--mut)">' + Object.keys(M.rules.exact || {}).length + ' nomes · ' + (M.rules.rx || []).length + ' padrões</span></div>';
  if (!FinRules.loaded && !M.rules && !M.done) body += '<span style="color:#FACC15;font-size:12.5px">Inclua também o arquivo de regras (regras-financas.json) para os gastos já entrarem classificados.</span>';
  const nf = (M.res ? M.res.docs.length : 0) + (M.rules ? 1 : 0), can = nf && !M.done;
  return dlg('Importar extratos', body, '<div style="display:flex;justify-content:flex-end;gap:8px"><button class="btn" data-act="close">' + (M.done ? 'Fechar' : 'Cancelar') + '</button>' + (can ? '<button class="btn pri" data-act="isave">Importar ' + nf + ' arquivo' + (nf > 1 ? 's' : '') + '</button>' : '') + '</div>', 600);
}
/* arquivo único de dados (fin-pack): volta ao formato que a importação usa */
function unpack(o) {
  return (o.docs || []).map(x => {
    if (x.k === 'c') return { kind: 'fatura', key: x.key, total: x.total, sum: x.sum, ok: x.ok, tx: x.tx.map(([d, desc, v, id]) => { const pm = desc.match(/ - Parcela (\d+)\/(\d+)$/); return { d, desc, v, id, src: 'card', fat: x.key, parc: pm ? pm[1] + '/' + pm[2] : '', est: desc.replace(/ - Parcela \d+\/\d+$/, '') }; }) };
    const tx = x.tx.map(([d, type, party, v, id]) => ({ d, type, party, v, id, desc: party ? type + ' · ' + party : type, est: party || type, src: x.k === 'n' ? 'nu' : x.bank }));
    if (x.k === 'n') return { kind: 'nuconta', ini: x.ini, fim: x.fim, sum: x.sum, ok: true, tx };
    return { kind: 'ofx', bank: x.bank, start: x.start, end: x.end, bal: x.bal, balDate: x.balDate, tx };
  });
}
const dKey = x => x.kind === 'inv' ? 'i' + x.series.map(s => s.nome).join('|') : x.kind === 'fatura' ? 'c' + x.key : x.kind === 'nuconta' ? 'n' + x.ini : (x.bank || 'o') + x.end;
const ymLabK = k => MS[+k.slice(5, 7) - 1] + '/' + k.slice(0, 4);
async function readImport(files) {
  M.busy = files.length + ' arquivo' + (files.length > 1 ? 's' : ''); M.done = null; renderModal();
  try {
    const isJ = f => /\.(json|gz)$/i.test(f.name) || /json|gzip/i.test(f.type || ''), js = files.filter(isJ), rest = files.filter(f => !isJ(f));
    const packDocs = [];
    for (const f of js) {
      try {
        const buf = new Uint8Array(await f.arrayBuffer()), gz = buf[0] === 0x1f && buf[1] === 0x8b;   // pelo conteúdo: alguns navegadores já descompactam e mantêm o nome .gz
        const txt = gz ? await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(buf);
        const o = JSON.parse(txt);
        if (o && o.kind === 'fin-rules') M.rules = o;
        else if (o && o.kind === 'fin-pack') { if (o.rules) M.rules = o.rules; packDocs.push(...unpack(o)); }
        else throw 0;
      } catch (e) { M.res = M.res || { docs: [], errs: [] }; M.res.errs.push(f.name + ': arquivo inválido'); }
    }
    const L = rest.length ? await libs() : null, r = rest.length ? await FinImport.readFiles(rest, L) : { docs: [], errs: [] };
    r.docs = packDocs.concat(r.docs);
    if (M && M.k === 'import') {
      const prev = M.res || { docs: [], errs: [] }, by = new Map();
      prev.docs.concat(r.docs).forEach(x => by.set(dKey(x), x));   // o mesmo período em dois arquivos (PDF e OFX, ou baixado duas vezes) entra uma vez só
      M.res = { docs: [...by.values()], errs: prev.errs.concat(r.errs) };
    }
  } catch (e) { if (M) M.res = { docs: (M.res || {}).docs || [], errs: ['Falha ao ler: ' + (e.message || e)] }; }
  if (M) { M.busy = null; renderModal(); }
}
/* tabela de investimentos: os meses dela substituem os já gravados; a entrada ou saída informada à mão fica, se a tabela não trouxer outra */
function poeInvest(pat, x) {
  pat.m = pat.m || {};
  x.series.forEach(s => Object.entries(s.m).forEach(([k, o]) => {
    const c = pat.m[k] = pat.m[k] || {}, era = (c.man = c.man || {})[s.nome] || {}, ref = era.tipo ? era : Object.values(pat.m).map(q => (q.man || {})[s.nome]).find(q => q && q.tipo) || {};
    const n = { fim: o.fim, tipo: ref.tipo || 'Investimento', liq: ref.liq || '—' }, ap = o.ap !== undefined ? o.ap : era.ap; if (ap !== undefined) n.ap = ap; c.man[s.nome] = n;
  }));
  return recalcInv(pat);
}
function applyImport(docs) {
  const tx = {}; Object.keys(D.tx).forEach(k => { tx[k] = (D.tx[k].items || []).slice(); });
  const pat = JSON.parse(JSON.stringify(D.pat || {})); pat.m = pat.m || {}; pat.mv = pat.mv || {};
  const touched = new Set(), rm = f => Object.keys(tx).forEach(k => { const n = tx[k].length; tx[k] = tx[k].filter(t => t.man || !f(t)); if (tx[k].length !== n) touched.add(k); });
  let nNew = 0, nInv = 0;
  const add = t => { const k = 'tx-' + t.d.slice(0, 7); (tx[k] = tx[k] || []); if (tx[k].some(x => x.id === t.id)) return; const o = {}; ['id', 'd', 'v', 'src', 'desc', 'est', 'type', 'party', 'parc', 'fat', 'card'].forEach(f => { if (t[f] !== undefined && t[f] !== '') o[f] = t[f]; }); tx[k].push(o); touched.add(k); nNew++; };
  const antes = [];   // lançamentos do BB com classificação própria que vão ser lidos de novo
  const mv = (t, a, nm) => { pat.mv[t.id] = { d: t.d, a, v: -t.v, nm }; };
  docs.forEach(x => {
    if (x.kind === 'inv') { poeInvest(pat, x); nInv += x.series.reduce((a, s) => a + Object.keys(s.m).length, 0); }
    else if (x.kind === 'fatura') { rm(t => t.src === 'card' && t.fat === x.key); x.tx.forEach(add); }
    else if (x.kind === 'nuconta') {
      const a = x.ini, b = x.fim; rm(t => t.src === 'nu' && t.d >= a && t.d <= b);
      x.tx.forEach(t => { if (t.v < 0) add(t); if (/criptomoedas/i.test(t.type || '')) mv(t, 'cripto', 'Cripto Nubank'); else if (/Aplicação|Resgate|RDB|CDB/i.test(t.type || '')) mv(t, 'nu', /RDB|CDB/i.test(t.type) ? 'CDB/RDB Nubank' : 'Nubank'); });
      const k = a.slice(0, 7); pat.m[k] = pat.m[k] || {}; if (x.sum.fim !== null) pat.m[k].nu = { ini: x.sum.ini, fim: x.sum.fim, rend: x.sum.rend, src: 'ext' };
    } else if (x.kind === 'ofx') {
      /* PDF: troca só o período do arquivo; OFX: o mês. Os movimentos do Rende Fácil lidos antes saem junto, para não contar duas vezes */
      const k = x.end.slice(0, 7), s = x.bank, sai = x.fmt === 'pdf' ? d => d >= x.start && d <= x.end : d => d.slice(0, 7) === k;
      if (s === 'bb') {
        Object.values(tx).forEach(l => l.forEach(t => { if (!t.man && t.src === s && sai(t.d) && (cfg().txo || {})[t.id]) antes.push(t); }));
        Object.keys(pat.mv).forEach(id => { const q = pat.mv[id]; if (q.a === 'rf' && id[0] === 'b' && sai(q.d)) delete pat.mv[id]; });
      }
      rm(t => t.src === s && sai(t.d));
      x.tx.forEach(t => { if (t.v < 0) add(t); if (s === 'bb' && /Rende F[aá]cil/i.test(t.desc || '')) mv(t, 'rf', 'Conta BB'); });
      if (typeof x.bal === 'number' && isFinite(x.bal)) { const kb = (x.balDate || x.end).slice(0, 7); pat.m[kb] = pat.m[kb] || {}; if (s === 'bb') pat.m[kb].bb = { fim: x.bal, src: 'ofx' }; else if (!pat.m[kb].nu || !pat.m[kb].nu.src) pat.m[kb].nu = { fim: x.bal, src: 'ofx' }; }
    }
  });
  touched.forEach(k => save(k, { items: tx[k].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0) }));
  save('pat', recalcInv(pat));
  /* o mesmo lançamento pode ter outro código no PDF e no OFX: a classificação passa para o de mesma data e valor */
  const troca = {};
  antes.forEach(t => {
    const l = tx['tx-' + t.d.slice(0, 7)] || []; if (l.some(z => z.id === t.id)) return;
    const n = l.find(z => z.src === t.src && z.d === t.d && z.v === t.v && !(cfg().txo || {})[z.id] && !Object.values(troca).includes(z.id)); if (n) troca[t.id] = n.id;
  });
  if (Object.keys(troca).length) setCfg(c => { Object.entries(troca).forEach(([a, b]) => { c.txo[b] = c.txo[a]; delete c.txo[a]; }); });
  return { n: nNew, months: touched.size, inv: nInv };
}

/* ---------- eventos ---------- */
function go(dm) { [S.y, S.m] = ymAdd(S.y, S.m, dm); U.sub = null; U.cat = null; render(); }
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, v = el.dataset.v;
  if (a === 'bg') { if (ev.target === el && M && M.k !== 'import') closeModal(); return; }
  if (a !== 'tab' || !el.getAttribute('href')) ev.preventDefault();
  switch (a) {
    case 'tab': ev.preventDefault(); S.tab = v; history.replaceState(null, '', '#' + v); window.scrollTo(0, 0); render(); break;
    case 'prev': go(-1); break; case 'next': go(1); break;
    case 'gv': case 'tk': case 'rv': case 'dv': case 'dim': case 'bv': U[a] = v; render(); break;
    case 'semP': U.semP = !U.semP; render(); break;
    case 'cat': U.cat = U.cat === v ? null : v; render(); break;
    case 'blk': U.hid = Object.assign({}, U.hid, { [v]: !(U.hid || {})[v] }); render(); break;
    case 'sub': U.sub = U.sub === v ? null : v; render(); break;
    case 'faixas': openFaixas(v); break;
    case 'cls': M = { k: 'cls' }; renderModal(); break;
    case 'com': openCom(); break;
    case 'tx': openTx(v); break;
    case 'newtx': M = { k: 'newtx', d: (S.y === now.getFullYear() && S.m === now.getMonth()) ? now.toISOString().slice(0, 10) : ymk(S.y, S.m) + '-01', v: '', n: '', s: 'card', cat: 'Alimentação', sub: 'Mercado' }; renderModal(); break;
    case 'import': M = { k: 'import' }; renderModal(); break;
    case 'saldos': openSaldos(); break;
    case 'aporte': M = { k: 'aporte', tp: 'a', d: ymk(S.y, S.m) + '-' + pad(Math.min(28, now.getDate())), v: '', a: (((patMonth(S.y, S.m) || { acc: [] }).acc.find(z => z.id.startsWith('man:')) || {}).id || 'man:rf').slice(4) }; renderModal(); break;
    case 'close': closeModal(); render(); break;
    case 'submeta': { const m = (cfg().submetas || {})[v]; M = { k: 'submeta', s: v, v: m ? 'R$ ' + m.toLocaleString('pt-BR') : '' }; renderModal(); break; }
    case 'smsave': { const n = digits(M.v), s = M.s; setCfg(c => { c.submetas = c.submetas || {}; if (n) c.submetas[s] = n; else delete c.submetas[s]; }); closeModal(); render(); break; }
    case 'goto': { const [t, m, y] = v.split('|'); S.m = +m; if (y) S.y = +y; S.tab = t; U.sub = null; U.cat = null; history.replaceState(null, '', '#' + t); window.scrollTo(0, 0); render(); break; }
    /* janelas */
    case 'fscope': M.scope = v; renderModal(); break;
    case 'fsem': M.sem = v === '1'; renderModal(); break;
    case 'fsave': saveFaixas(); break;
    case 'grp': setCfg(c => { c.groups = c.groups || {}; const cur = groupOf(el.dataset.s); c.groups[el.dataset.s] = cur === v ? 'N' : v; }); renderModal(); break;
    case 'csave': setCfg(c => { c.com = c.com || {}; const k = M.m + '|' + M.s; if ((M.t || '').trim()) c.com[k] = M.t.trim(); else delete c.com[k]; }); closeModal(); break;
    case 'txscope': M.scope = v; renderModal(); break;
    case 'anseg': M.an = v === '1'; renderModal(); break;
    case 'ansim': case 'annao': { const x = anSugere().find(z => z.k === v); if (x) setCfg(c => { c.anual = c.anual || {}; c.anual[v] = a === 'ansim' ? x.min : false; }); break; }
    case 'txsave': saveTx(); break;
    case 'txnot': saveTx('x'); break;
    case 'txdel': { const [k] = findTx(M.id); if (k) { const doc = JSON.parse(JSON.stringify(D.tx[k])); doc.items = doc.items.filter(x => x.id !== M.id); save(k, doc); } closeModal(); break; }
    case 'nsave': saveNewTx(); break;
    case 'ssave': saveSaldos(); break;
    case 'aptp': M.tp = v; renderModal(); break;
    case 'asave': saveAporte(); break;
    default: if (/^ev/.test(a)) evoAct(a, v); break;
    case 'isave': {
      if (M.rules) { const rr = JSON.stringify(M.rules); setCfg(c => { c.seed = rr; }); }
      const r = M.res && M.res.docs.length ? applyImport(M.res.docs) : null;
      S.picked = false; pickStartMonth(); render();
      M.done = (r && (r.n || !r.inv) ? r.n + ' lançamentos novos em ' + r.months + ' meses. ' : '') + (r && r.inv ? r.inv + ' saldos de investimentos. ' : '') + (M.rules ? 'Regras de classificação salvas. ' : '') + 'Os dados já aparecem nas abas.'; M.res = null; M.rules = null; renderModal(); break; }
  }
});
document.addEventListener('change', ev => {
  const el = ev.target, k = el.dataset && el.dataset.in; if (!k) return;
  if (el.id === 'fin-files') return;
  if (k === 'alvo') { const n = digits(el.value); setCfg(c => { c.alvos = c.alvos || {}; c.alvos[el.dataset.v] = n; }); el.blur(); return; }
  if (k === 'submeta') { const n = digits(el.value); setCfg(c => { c.submetas = c.submetas || {}; if (n) c.submetas[el.dataset.v] = n; else delete c.submetas[el.dataset.v]; }); el.blur(); return; }
  if (!M) return;
  if (k === 'fmeta') { openFaixas(el.value); return; }
  if (k === 'fv') { M.v[+el.dataset.v] = el.value; renderModal(); return; }
  if (k === 'ffrom') M.from = el.value; else if (k === 'fto') M.to = el.value;
  else if (k === 'cm' || k === 'cs') { M[k === 'cm' ? 'm' : 's'] = el.value; M.t = (cfg().com || {})[M.m + '|' + M.s] || ''; renderModal(); }
  else if (k === 'tsub') ajustaCat();
  else if (k === 'tcat') { M.cat = el.value; M.catSel = true; const subs = (allCats().find(c => c[0] === M.cat) || [null, []])[1]; M.sub = subs[0] || ''; renderModal(); }
  else if (k === 'aa') M.a = el.value;
  else if (k === 'ns') M.s = el.value;
});
document.addEventListener('input', ev => {
  const el = ev.target, k = el.dataset && el.dataset.in; if (!k || !M) return;
  const map = { smv: 'v', ct: 't', tsub: 'sub', nd: 'd', nv: 'v', nn: 'n', snn: 'nn', snt: 'nt', snl: 'nl', ad: 'd', av: 'v' };
  if (map[k]) M[map[k]] = el.value;
  else if (k === 'sal') M.rows[+el.dataset.v].fim = el.value;
  else if (k === 'salr') M.rows[+el.dataset.v].rend = el.value;
  else if (k === 'sala') M.rows[+el.dataset.v].ap = el.value;
  else if (k === 'fv') M.v[+el.dataset.v] = el.value;
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && M) { closeModal(); render(); }
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('go')) { ev.preventDefault(); ev.target.click(); }
  if (ev.key === 'Enter' && ev.target.dataset && (ev.target.dataset.in === 'alvo' || ev.target.dataset.in === 'submeta')) ev.target.blur();
});
mr().addEventListener('change', ev => { if (ev.target.id === 'fin-files' && ev.target.files.length) readImport([...ev.target.files]); });
mr().addEventListener('dragover', ev => { const d = ev.target.closest && ev.target.closest('#drop'); if (d) { ev.preventDefault(); d.classList.add('on'); } });
mr().addEventListener('dragleave', ev => { const d = ev.target.closest && ev.target.closest('#drop'); if (d) d.classList.remove('on'); });
mr().addEventListener('drop', ev => { const d = ev.target.closest && ev.target.closest('#drop'); if (d) { ev.preventDefault(); d.classList.remove('on'); if (ev.dataTransfer.files.length) readImport([...ev.dataTransfer.files]); } });
window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (t && t !== S.tab && TABS.some(x => x[0] === t)) { S.tab = t; render(); } });

/* ---------- login e dados ---------- */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBHKimiW25czdXMVLgg4NErrLmvvOTl1XM",
  authDomain: "rafadaily-ia.firebaseapp.com",
  projectId: "rafadaily-ia",
  storageBucket: "rafadaily-ia.firebasestorage.app",
  messagingSenderId: "410799341843",
  appId: "1:410799341843:web:0e61b2d206d67cfdfc5ae6"
};
function loginScreen(msg) {
  $('app').innerHTML = '<div class="wrap login"><div class="card" style="text-align:center;align-items:center;max-width:380px;width:100%;padding:28px"><img src="icones/financas-192.png" width="84" height="84" alt="" style="border-radius:20px"><div class="brand"><div><div class="n">Rafael Alves</div><div class="s">Finanças</div></div></div>' +
    '<button class="btn pri" id="glogin" style="width:100%;height:48px">Entrar com Google</button>' + (msg ? '<div style="color:#F87171;font-size:13px">' + esc(msg) + '</div>' : '') + '<span class="l">Mesma conta da ' + escLink + '</span></div></div>';
  $('glogin').onclick = async () => {
    const prov = new firebase.auth.GoogleAuthProvider();
    try { await firebase.auth().signInWithPopup(prov); }
    catch (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) { try { await firebase.auth().signInWithRedirect(prov); return; } catch (e2) { e = e2; } }
      if (e && e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') loginScreen('Não foi possível entrar: ' + (e.message || e.code));
    }
  };
}
function ingest(id, data) {
  if (id === 'cfg') { if (!pending.has('cfg')) { D.cfg = data || {}; FinRules.load(D.cfg.seed, D.cfg.nomes); } }
  else if (id === 'pat') { if (!pending.has('pat')) D.pat = data || {}; }
  else if (/^tx-\d{4}-\d{2}$/.test(id)) { if (!pending.has(id)) D.tx[id] = data; }
}
function pickStartMonth() {
  if (S.picked) return; S.picked = true;
  if (location.hash.length > 1 && /m=/.test(location.search)) return;
  for (let k = 0; k >= -6; k--) { const [y, m] = ymAdd(now.getFullYear(), now.getMonth(), k), x = month(y, m); if (x.ativa !== null && x.desp !== null) { S.y = y; S.m = m; return; } }
}
const primeira = () => { anInicio(); ajustaConta(); };
let rTimer = null;
const soon = () => { clearTimeout(rTimer); rTimer = setTimeout(() => { S.ver++; if (D.escOk && D.finOk) { if (!S.pronto) { S.pronto = true; loadCdi(); primeira(); } pickStartMonth(); S.status = S.status === 'loading' || S.status === 'slow' ? 'ok' : S.status; } render(); }, 30); };
(() => {
  if (typeof firebase === 'undefined') { $('app').innerHTML = '<div class="wrap"><div class="card">Não foi possível carregar o Firebase. Verifique a conexão.</div></div>'; return; }
  firebase.initializeApp(FIREBASE_CONFIG);
  fdb = BANCO.abre(); BANCO.falta = () => pending.size;
  // Só os documentos deste app: os dos outros (como fotos e exames do Saúde) não são baixados nem guardados aqui.
  const soDaqui = (c, de, ate, op, f, er) => {
    const id = firebase.firestore.FieldPath.documentId(); let a = null, b = null;
    const vai = () => { if (a && b) f({ docs: a.docs.concat(b.exists ? [b] : []), size: a.size + (b.exists ? 1 : 0), metadata: { fromCache: a.metadata.fromCache || b.metadata.fromCache } }); };
    const u1 = c.where(id, '>=', de).where(id, '<', ate).onSnapshot(op, s => { a = s; vai(); }, er), u2 = c.doc('settings').onSnapshot(op, s => { b = s; vai(); }, er);
    return () => { u1(); u2(); };
  };
  let un = [], vigia = null;
  const desliga = () => { clearTimeout(vigia); un.forEach(f => f()); un = []; };
  function liga(u) {
    indo.clear();
    const base = fdb.collection('users').doc(u.uid);
    E = base.collection('data');
    let lastE = null;
    const useFallback = () => { indo.clear(); F = { doc: id => E.doc('fin-' + id) }; FP = ''; if (lastE) lastE.docs.forEach(doc => { if (doc.id.startsWith('fin-')) ingest(doc.id.slice(4), doc.data()); }); D.finOk = true; flush(); soon(); };
    un.push(soDaqui(E, 'fin-', 'm.', { includeMetadataChanges: true }, snap => {
      if (!D.escOk && snap.metadata.fromCache && !snap.size) return;   // cópia local vazia não quer dizer que não há dados: espera o servidor
      lastE = snap;
      snap.docs.forEach(doc => {
        const id = doc.id;
        if (id === 'settings') D.escSet = doc.data() || {};
        else if (/^m-\d{4}-\d{2}$/.test(id)) D.esc[id] = doc.data();
        else if (id.startsWith('fin-') && F && !F.real) ingest(id.slice(4), doc.data());
      });
      if (!snap.metadata.fromCache && F && !F.real && !D.srv) { D.srv = true; setTimeout(primeira, 0); }
      D.escOk = true; soon();
    }, () => { S.status = 'error'; render(); }));
    const fc = base.collection('fin');
    F = { real: true, doc: id => fc.doc(id) }; FP = '';
    un.push(fc.onSnapshot({ includeMetadataChanges: true }, snap => {
      if (!snap.metadata.fromCache && !D.srv) { D.srv = true; if (D.finOk) setTimeout(primeira, 0); }
      if (D.finOk ? !snap.docChanges().length : snap.metadata.fromCache && !snap.size) return;
      snap.docs.forEach(doc => ingest(doc.id, doc.data()));
      D.finOk = true; soon(); flush();
    }, err => {
      if (err && err.code === 'permission-denied') useFallback();   // regras do Firestore só liberam a coleção da Agenda
      else { S.status = 'error'; render(); }
    }));
  }
  firebase.auth().onAuthStateChanged(u => {
    desliga(); D.escOk = D.finOk = D.srv = S.pronto = false;
    if (!u) { E = F = null; ENTRADA.busca(() => loginScreen()); return; } ENTRADA.confere();
    S.status = 'loading'; liga(u); render();
    setTimeout(() => { if (S.status === 'loading') { S.status = 'slow'; setStatus(); } }, 12000);
    vigia = setTimeout(() => { if (S.pronto) return; desliga(); D.escOk = D.finOk = false; fdb = BANCO.abre(true); liga(u); }, 5000);   // a cópia local não respondeu: abre direto do servidor
  });
})();
