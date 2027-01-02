/* Rafael Alves · Finanças — gastos anuais, contados em 12 partes iguais.
   Regra por estabelecimento, guardada na conta (cfg.anual): { 'e:Nome': valor mínimo } ou { 's:Subcategoria': 0 }; false = contar no mês da compra.
   A regra pega o histórico e as renovações: toda cobrança do estabelecimento a partir do mínimo (metade do valor marcado), sem levar junto
   o IOF nem mensalidades antigas do mesmo serviço.
   Início: mês da compra. Anuidade de conselho, IPVA e licenciamento são do ano civil: janeiro a dezembro do ano em que começam a ser pagos.
   Compra parcelada: as parcelas são somadas (as que ainda vêm contam pelo valor da última) e o total é dividido por 12. */
'use strict';
const AN_CIVIL = /conselho regio|conselho de classe|anuidade|\bipva\b|licenciame|impostos e taxas do ve[ií]culo/i, AN_TERMO = /conselho regio|conselho de classe|\bnic\.? ?br\b|registro\.br/i;
const anCurto = s => { const p = /\(([^()]+)\)\s*$/.exec(s); return p ? p[1] : s; };   // "Conselho de classe (CRM)" → "CRM"
const anIdx = d => +d.slice(0, 4) * 12 + (+d.slice(5, 7)) - 1;
const anParc = t => { const p = /^(\d+)\/(\d+)$/.exec(t.parc || ''); return p ? [+p[1], +p[2]] : [1, 1]; };
/* regra a que um lançamento responde */
function anRef(t, c) {
  const est = FinRules.merchant(t), civil = AN_CIVIL.test(est + ' ' + c.sub);
  return { k: civil ? 's:' + c.sub : 'e:' + FinRules.base(est), civil };
}
const anMin = (ref, v) => ref.civil ? 0 : Math.round(Math.abs(v) * 50) / 100;
const AN = { ver: -1, list: [], ids: new Set() };
function anuais() {
  if (AN.ver === S.ver) return AN;
  const R = cfg().anual || {}, list = [], ids = new Set(), volta = [];
  if (Object.values(R).some(v => typeof v === 'number')) Object.keys(D.tx).sort().forEach(doc => ((D.tx[doc] || {}).items || []).slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0).forEach(t => {
    const c = classif(t); if (!c) return;
    const r = anRef(t, c), min = R[r.k], a = valTx(t); if (typeof min !== 'number' || Math.abs(a) < min) return;
    if (a < 0) { volta.push([t, r, a]); return; }
    const [n, N] = anParc(t), m0 = anIdx(t.d) - (n - 1);
    let g = N > 1 ? list.find(x => x.k === r.k && x.N === N && !x.vistas.has(n) && Math.abs(x.m0 - m0) <= 1 && Math.abs(x.v - a) <= a * .03) : null;
    /* gasto do ano civil sem o número da parcela: cobranças seguidas, de mesmo valor, são a mesma anuidade */
    if (!g && r.civil && N === 1) g = list.find(x => x.k === r.k && x.N === 1 && Math.abs(x.v - a) <= a * .03 && m0 - x.ult === 1);
    if (!g) list.push(g = { k: r.k, civil: r.civil, t, id: t.id, d: t.d, src: t.src, cat: c.cat, sub: c.sub, nm: r.civil ? anCurto(c.sub) : t.man ? t.desc : FinRules.display(FinRules.merchant(t)), N, m0, soma: 0, v: a, vistas: new Set() });
    g.soma += a; g.v = a; g.ult = m0; g.vistas.add(n); ids.add(t.id);
  }));
  list.forEach(g => { g.total = g.soma + Math.max(0, g.N - g.vistas.size) * g.v; g.ini = g.civil ? Math.floor(g.m0 / 12) * 12 : g.m0; });
  /* estorno: abate da compra anterior do mesmo estabelecimento */
  volta.forEach(([t, r, a]) => { const g = list.filter(x => x.k === r.k && x.d <= t.d).pop(); if (g) { g.total += a; ids.add(t.id); } });
  AN.ver = S.ver; AN.ids = ids; AN.list = list.filter(g => g.total > .005);
  return AN;
}
/* partes que caem em um mês */
const anDoMes = (y, m) => { const q = y * 12 + m; return anuais().list.filter(g => q >= g.ini && q < g.ini + 12).map(g => ({ g, n: q - g.ini + 1, a: g.total / 12 })); };
const anLab = q => ymLab(Math.floor(q / 12), q % 12);

/* procura cobranças anuais ainda sem regra. certa: entra sozinha na primeira abertura; as demais aparecem como sugestão */
function anProcura() {
  const R = cfg().anual || {}, G = {}, dia = d => Date.parse(d + 'T12:00:00Z') / 864e5, hoje = now.getTime() / 864e5, out = [];
  Object.values(D.tx).forEach(doc => (doc.items || []).forEach(t => {
    const c = classif(t); if (!c || valTx(t) <= 0) return;
    const r = anRef(t, c); if (R[r.k] !== undefined) return;
    (G[r.k] = G[r.k] || []).push({ t, c, r, a: valTx(t), q: dia(t.d) });
  }));
  Object.values(G).forEach(L => {
    L.sort((x, y) => x.q - y.q);
    const ok = L.filter(x => {
      const dig = x.c.cat === 'Assinaturas e serviços digitais', prof = x.c.cat === 'Profissional', est = FinRules.merchant(x.t) + ' ' + x.c.sub;
      if (x.r.civil || AN_TERMO.test(est)) { x.certa = AN_TERMO.test(est); return true; }
      if (!(dig || prof) || x.a < 100 || anParc(x.t)[1] > 1) return false;
      const out2 = L.filter(y => y !== x), perto = out2.some(y => y.a >= x.a * .5 && Math.abs(y.q - x.q) < 300); if (perto) return false;
      const men = out2.filter(y => y.a < x.a * .5).map(y => y.a).sort((p, q) => p - q), med = men.length ? men[men.length >> 1] : 0;
      if (med && x.a < med * 8) return false;                                     // valor solto de um serviço avulso
      const rep = out2.some(y => { const g = Math.abs(y.q - x.q); return g >= 330 && g <= 430 && y.a / x.a > .65 && y.a / x.a < 1.5; });
      if (!rep && !(dig && med) && hoje - x.q < 45) return false;                   // primeira cobrança recente: pode ser mensal
      x.certa = dig || rep;
      return true;
    });
    if (!ok.length) return;
    const u = ok[ok.length - 1]; out.push({ k: u.r.k, t: u.t, d: u.t.d, a: u.a, nm: u.r.civil ? anCurto(u.c.sub) : FinRules.display(FinRules.merchant(u.t)), min: anMin(u.r, u.a), certa: ok.some(x => x.certa) });
  });
  return out;
}
/* sugestões na tela: só cobranças dos últimos 13 meses */
const AS = { ver: -1, l: [] };
function anSugere() {
  if (AS.ver !== S.ver) { const lim = now.getFullYear() * 12 + now.getMonth() - 13; AS.ver = S.ver; AS.l = cfg().anual ? anProcura().filter(x => anIdx(x.d) >= lim).sort((a, b) => b.a - a.a) : []; }
  return AS.l;
}
/* primeira abertura desta versão: marca os gastos anuais certos. Só depois de o servidor responder, para não passar por cima de uma escolha
   feita em outro aparelho, e gravando só este campo */
async function anInicio() {
  if (!S.pronto || !D.srv || !F || cfg().anual || !FinRules.loaded || !Object.keys(D.tx).length) return;
  const anual = {}; anProcura().filter(x => x.certa).forEach(x => { anual[x.k] = x.min; });
  const f = F; D.cfg = Object.assign({}, cfg(), { anual }); S.ver++; render();
  try { await f.doc(FP + 'cfg').update({ anual }); } catch (e) { /* tenta de novo na próxima abertura */ }
}

/* regra de um estabelecimento a partir do código do nome (FinImport.hash), com a maior cobrança dele */
function anPeloCodigo(h) {
  let x = null;
  Object.values(D.tx).forEach(doc => (doc.items || []).forEach(t => { const c = classif(t), a = valTx(t); if (!c || a <= 0) return; const r = anRef(t, c); if (FinImport.hash(r.k) === h && (!x || a > x.a)) x = { k: r.k, a, min: anMin(r, a) }; }));
  return x;
}

/* ---------- telas ---------- */
/* quadro da aba Despesas: o que está sendo dividido no mês escolhido */
function anCard(y, m) {
  const L = anDoMes(y, m).sort((a, b) => b.a - a.a), sg = anSugere(); if (!L.length && !sg.length) return '';
  return '<section class="card num"><div class="row"><h2 class="h2">Gastos anuais</h2><span style="font-size:12.5px;color:var(--mut);white-space:nowrap">' + brl0(L.reduce((s, x) => s + x.a, 0)) + ' por mês</span></div>' +
    (L.length ? '<table><thead><tr><th style="width:31%">Gasto</th><th style="width:23%">Por mês</th><th>Cobrança</th><th style="width:18%">Renova</th></tr></thead><tbody>' + L.map(({ g, a }) =>
      '<tr><td><button class="anb" data-act="tx" data-v="' + esc(g.id) + '">' + esc(g.nm) + '</button></td><td>' + brl(a) + '</td><td style="color:var(--soft)">' + brl(g.total) + '</td><td style="color:var(--soft)">' + anLab(g.m0 + 12) + '</td></tr>').join('') + '</tbody></table>' : '') +
    sg.map(x => '<div class="ans"><span style="flex:1 1 150px;overflow-wrap:anywhere">' + esc(x.nm) + ' <span style="color:var(--mut);white-space:nowrap">' + brl(x.a) + '</span></span><span style="display:flex;gap:6px;align-items:center"><span style="color:var(--mut)">é anual?</span><button class="ghost" data-act="ansim" data-v="' + esc(x.k) + '">Sim</button><button class="ghost" data-act="annao" data-v="' + esc(x.k) + '">Não</button></span></div>').join('') + '</section>';
}
/* opção na janela "Classificar lançamento" */
function anCampo() {
  const t = M.t, c = { cat: M.cat, sub: (M.sub || '').trim() }, r = anRef(t, c), a = Math.abs(valTx(t)), [n, N] = anParc(t);
  const g = anuais().list.find(x => x.k === r.k && (x.id === t.id || (x.N === N && N > 1 && Math.abs(x.m0 - (anIdx(t.d) - n + 1)) <= 1))), total = g ? g.total : a * N, m0 = anIdx(t.d) - (n - 1), ini = r.civil ? Math.floor(m0 / 12) * 12 : m0;
  const seg = (on, v, txt) => '<button data-act="anseg" data-v="' + v + '" aria-pressed="' + on + '" style="flex:1 1 0;height:36px;padding:0 12px;border-radius:9px;border:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' + (on ? 'background:#242B38;color:var(--ink)' : 'background:transparent;color:var(--mut)') + '">' + txt + '</button>';
  return '<div style="display:flex;flex-direction:column;gap:6px"><span style="font-size:12.5px;color:var(--mut)">Contar como gasto</span><div style="display:flex;background:#0E121A;border:1px solid var(--b2);border-radius:12px;padding:4px;gap:2px">' + seg(!M.an, '0', N > 1 ? 'No mês de cada parcela' : 'No mês da compra') + seg(M.an, '1', 'Em 12 meses') + '</div>' +
    (M.an ? '<span class="num" style="font-size:12.5px;color:var(--soft)">' + brl(total / 12) + ' por mês, de ' + anLab(ini) + ' a ' + anLab(ini + 11) + '</span>' : '') + '</div>';
}
function anSalva() {
  const t = M.t, r = anRef(t, { sub: (M.sub || '').trim() }), antes = M.an0k;
  if (M.an === M.an0 && !(M.an && r.k !== antes)) return;
  const v = M.an ? anMin(r, valTx(t)) : false, k = M.an ? r.k : antes || r.k;
  setCfg(c => { c.anual = c.anual || {}; c.anual[k] = v; });
}
