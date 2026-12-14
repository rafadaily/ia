/* Rafael Alves · Finanças — nome exibido de um estabelecimento, na janela "Classificar lançamento".
   O apelido fica na conta (cfg.nomes) e vale para todos os lançamentos com o mesmo nome. */
'use strict';
(() => {
  const baseOpen = openTx, baseView = mTx, baseSave = saveTx;
  const CAT = '<div style="display:flex;gap:10px;flex-wrap:wrap"><label class="fld" style="flex:1 1 200px">Categoria';
  openTx = id => { baseOpen(id); if (M && M.k === 'tx') { M.nm2 = M.nm; renderModal(); } };
  mTx = () => {
    const h = baseView();
    if (M.t.man) return h;
    const f = '<label class="fld">Nome · todos os lançamentos<input class="inp" data-in="tnm" value="' + esc(M.nm2 === undefined ? M.nm : M.nm2) + '" placeholder="' + esc(FinRules.base(M.est)) + '"></label>';
    return h.replace(CAT, f + CAT);
  };
  function saveNome() {
    if (M.t.man || M.nm2 === undefined) return;
    const nm = M.nm2.trim(), b = FinRules.base(M.est), re = FinRules.reExact(b);
    if (nm === M.nm) return;
    setCfg(c => {
      c.nomes = (Array.isArray(c.nomes) ? c.nomes : []).filter(o => o.re !== re);
      if (nm && nm !== b) c.nomes.push({ re, nm });
    });
  }
  saveTx = val => { if (val === 'x' || (M.sub || '').trim()) saveNome(); baseSave(val); };
  document.addEventListener('input', ev => { if (M && ev.target.dataset && ev.target.dataset.in === 'tnm') M.nm2 = ev.target.value; });
})();
