/* Rafael Alves · abertura e fechamento do banco de dados da Agenda e de Finanças.
   Os dois guardam uma cópia local dos dados. O Safari mantém viva a página de onde se saiu e, com ela, essa cópia presa: ao voltar,
   o app abria sem dados. Por isso a página solta a cópia antes de sair, por qualquer caminho, e, se mesmo assim ela não responder,
   o app abre direto do servidor.
   Uso: BANCO.abre() ao iniciar; BANCO.abre(true) para abrir sem a cópia local; BANCO.falta = () => gravações ainda não enviadas. */
const BANCO = (() => {
  const espera = ms => new Promise(r => setTimeout(r, ms)), tenta = f => { try { return Promise.resolve(f()).catch(() => {}); } catch (e) { return Promise.resolve(); } };
  const b = { abre, falta: () => 0 };
  let db = null, saindo = false;

  function abre(direto) {
    if (db) tenta(() => db.terminate());                               // a próxima chamada abaixo já devolve um banco novo
    db = firebase.firestore();
    // direto: consulta comum em vez de conexão contínua, que algumas redes de hospital seguram
    try { db.settings({ ignoreUndefinedProperties: true, ...(direto ? { experimentalForceLongPolling: true } : {}) }); } catch (e) {}
    if (!direto) tenta(() => db.enablePersistence({ synchronizeTabs: true }));
    return db;
  }

  /* sair por um link: espera o que falta gravar (até 2,5 s), solta a cópia local e só então vai */
  async function sai(href) {
    if (saindo) return; saindo = true;
    if (db && navigator.onLine !== false) await Promise.race([(async () => { while (b.falta()) await espera(40); await tenta(() => db.waitForPendingWrites()); })(), espera(2500)]);
    if (db) await Promise.race([tenta(() => db.terminate()), espera(800)]);
    location.assign(href); setTimeout(() => { if (saindo) location.reload(); }, 8000);   // não saiu (sem internet): volta a funcionar aqui
  }
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download') || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || !/^https?:$/.test(a.protocol)) return;
    if (a.origin === location.origin && a.pathname === location.pathname) return;   // aba do próprio app
    e.preventDefault(); sai(a.href);
  });
  /* sair de outro jeito (voltar, recarregar, digitar um endereço, fechar) */
  addEventListener('pagehide', () => { if (db) tenta(() => db.terminate()); });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  return b;
})();
