/* Rafael Alves · Finanças — classificação dos lançamentos.
   As regras de cada pessoa (estabelecimentos, nomes, blocos) não ficam neste arquivo público:
   vêm de um arquivo de regras importado pelo próprio usuário e guardado na conta dele (cfg.seed).
   Ordem: regra criada no app > nome exato > expressões das regras > padrões genéricos > "A identificar".
   Retorna null para o que não é gasto (transferências próprias, aplicações, pagamento de fatura, entradas). */
(function (root) {
  'use strict';
  /* categorias próprias do app, com o bloco de todas as suas subcategorias (a janela "Classificar subcategorias" pode mudar) */
  const CATBL = { 'Compras pessoais': 'S', 'Profissional': 'E' };
  const EMPTY = () => ({ people: {}, exact: {}, rx: [], conv: null, redemix: null, self: null, groups: {}, display: [], own: [], extra: [] });
  let RS = EMPTY();
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
  /* pessoas: nome igual, ou nome cortado pelo banco (mínimo 18 letras) */
  function person(name) {
    const n = norm(name); if (!n) return null;
    if (RS.people[n]) return RS.people[n];
    if (n.length >= 18) for (const k in RS.people) if (k.startsWith(n) || n.startsWith(k)) return RS.people[k];
    return null;
  }
  const mk = a => { try { return a && a[0] ? new RegExp(a[0], a[1] || '') : null; } catch (e) { return null; } };
  /* nomes: apelidos criados no app (cfg.nomes = [{ re, nm }]); valem sobre o nome original e sobre o nome dado pelas regras */
  function load(seed, nomes) {
    const own = (Array.isArray(nomes) ? nomes : []).map(o => [mk([o.re, 'i']), o.nm]).filter(r => r[0] && r[1]);
    if (typeof seed === 'string') { try { seed = JSON.parse(seed); } catch (e) { seed = null; } }   // guardado como texto: o Firestore não aceita listas dentro de listas
    if (!seed || seed.kind !== 'fin-rules') { RS = EMPTY(); RS.own = own; return; }
    const redemix = mk(seed.redemix);
    RS = {
      people: Object.fromEntries(Object.entries(seed.people || {}).map(([k, v]) => [norm(k), v])), exact: seed.exact || {}, conv: mk(seed.conv), redemix, self: mk(seed.self), groups: seed.groups || {},
      rx: (seed.rx || []).map(r => [r[0], r[1], mk([r[2], r[3]])]).filter(r => r[2]),
      display: (seed.display || []).map(r => [r[0] === '__REDEMIX__' ? redemix : mk([r[0], r[1]]), r[2]]).filter(r => r[0]), own,
      extra: seed.extraSubs || []
    };
  }
  const NOT_SPEND = /Pagamento de fatura|Aplicação|Resgate|RDB|CDB|Caixinha|Dinheiro guardado|Dinheiro resgatado|Rende F[aá]cil|Rendimento|Estorno de Pix|Devolução|criptomoedas/i;
  const COMPANY = /LTDA|\bS\/?A\b|S\.A|S A$|EIRELI|\bME\b|EPP|\d{2}\.\d{3}\.\d{3}|COMERCIO|SERVICOS|CREDITO|SEGUR|TECNOLOGIA|INSTITUTO|CLINICA|BANCO|PAGAMENTOS|HOTEIS/i;
  /* nome sem os apelidos do app (o que os apelidos usam como referência) */
  function base(est) { for (const [r, n] of RS.display) if (r.test(est)) return n; return est; }
  function display(est) { const b = base(est); for (const [r, n] of RS.own) if (r.test(est) || r.test(b)) return n; return b; }
  const reExact = nm => '^' + String(nm).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$';
  /* estabelecimento a partir do texto do lançamento (IOF e estornos herdam o nome da compra) */
  function merchant(t) {
    const m = t.desc && t.desc.match(/^(?:IOF de volta de|IOF de|Estorno de|Crédito de)\s+"?([^"]+)"?$/);
    return m ? m[1].trim() : (t.est || t.desc || '');
  }
  function classify(t, user) {
    if (t.src !== 'card') {
      if (t.v >= 0) return null;
      if (RS.self && (RS.self.test(t.party || '') || RS.self.test(t.desc || ''))) return null;
      if (NOT_SPEND.test(t.type || '') || (NOT_SPEND.test(t.party || '') && !/Wise/i.test(t.party || ''))) return null;
    }
    const est = merchant(t);
    const u = user && (user[est] || user[display(est)]);
    if (u) return u === 'x' ? null : { cat: u[0], sub: u[1] };
    if (t.src !== 'card') {   // saque e tarifa valem pelo tipo, não pelo local (ex.: caixa 24h dentro de um shopping)
      if (/Saque|Banco 24 ?Horas|TAA/i.test(t.type || '')) return { cat: 'Outros', sub: 'Saques em dinheiro' };
      if (/Tarifa/i.test(t.type || '')) return { cat: 'Outros', sub: 'Tarifas bancárias' };
    }
    if (t.src !== 'card') { const pp = person(t.party); if (pp) return pp === 'x' ? null : { cat: pp[0], sub: pp[1] }; }
    const ex = RS.exact[est]; if (ex) return { cat: ex[0], sub: ex[1] };
    if (RS.redemix && RS.redemix.test(est)) return { cat: 'Alimentação', sub: 'Mercado' };
    if (RS.conv && RS.conv.test(est)) return { cat: 'Alimentação', sub: 'Conveniência' };
    for (const r of RS.rx) if (r[2].test(est)) return { cat: r[0], sub: r[1] };
    if (t.src !== 'card') {
      if (/Pix|Transfer/i.test(t.type || '') && !COMPANY.test(t.party || '') && /^[A-Za-zÀ-ú]+( [A-Za-zÀ-ú]+){1,6}$/.test(t.party || '')) return { cat: 'Outros', sub: 'Pagamentos a pessoas' };
    }
    if (/^Ajuste a crédito$|^IOF /.test(t.desc || '')) return { cat: 'Outros', sub: 'IOF e ajustes' };
    return { cat: 'Outros', sub: 'A identificar' };
  }
  function catList() {
    const C = {};
    const add = (c, s) => { (C[c] = C[c] || new Set()).add(s); };
    RS.rx.forEach(r => add(r[0], r[1])); Object.values(RS.exact).forEach(r => add(r[0], r[1])); RS.extra.forEach(r => add(r[0], r[1]));
    [['Outros', 'Saques em dinheiro'], ['Outros', 'Tarifas bancárias'], ['Outros', 'Pagamentos a pessoas'], ['Outros', 'IOF e ajustes'], ['Outros', 'A identificar'], ['Compras pessoais', 'Compras pessoais'],
      ['Profissional', 'Conselho de classe (CRM)'], ['Profissional', 'Empresa (PJ)'], ['Profissional', 'Outros (profissional)']].forEach(r => add(r[0], r[1]));
    return Object.keys(C).sort((a, b) => a.localeCompare(b, 'pt')).map(c => [c, [...C[c]].sort((a, b) => a.localeCompare(b, 'pt'))]);
  }
  root.FinRules = { load, classify, display, base, reExact, merchant, catList, CATBL, get GROUPS() { return RS.groups; }, get CATLIST() { return catList(); }, get loaded() { return RS.rx.length > 0; } };
})(typeof window !== 'undefined' ? window : globalThis);
