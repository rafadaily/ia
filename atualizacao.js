// RAFA.IA — mantém Escala e Finanças sempre na versão mais nova publicada.
// 1) Registra o service worker (que agora sempre confere com o servidor antes de usar cópia).
// 2) Ao abrir e sempre que o app volta para a tela, confere se algum arquivo da página mudou
//    no servidor; se mudou, recarrega sozinho (espera fechar janela aberta, campo em edição
//    ou gravação pendente, para não perder nada).
(() => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
  }

  const files = () => [location.pathname].concat(
    [...document.scripts].map(s => s.src && new URL(s.src, location.href)).filter(u => u && u.origin === location.origin).map(u => u.pathname + u.search));
  const sig = () => Promise.all(files().map(f =>
    fetch(f, { method: 'HEAD', cache: 'no-store' })
      .then(r => r.ok ? (r.headers.get('etag') || r.headers.get('last-modified') || '') : null)
      .catch(() => null)))
    .then(a => a.includes(null) ? null : a.join('|'));   // sem rede: não decide nada

  const busy = () => {
    const el = document.activeElement;
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return true;
    if (document.querySelector('[role="dialog"]')) return true;
    try { if (typeof pending !== 'undefined' && pending.size) return true; } catch (e) {}
    return false;
  };

  let base = null, last = 0, waiting = false;
  const check = () => {
    if (document.hidden || Date.now() - last < 20000) return;
    last = Date.now();
    sig().then(s => {
      if (!s) return;
      if (base === null) { base = s; return; }
      if (s !== base) { waiting = true; tryReload(); }
    });
  };
  const tryReload = () => { if (waiting && !document.hidden && !busy()) location.reload(); };

  window.addEventListener('load', () => setTimeout(check, 1500));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = 0; check(); tryReload(); } });
  window.addEventListener('focus', check);
  setInterval(() => { check(); tryReload(); }, 5 * 60 * 1000);
  document.addEventListener('focusout', () => setTimeout(tryReload, 300));
  document.addEventListener('click', () => setTimeout(tryReload, 600));
})();
