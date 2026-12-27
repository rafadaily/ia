/* Rafael Alves · endereço de cada app. Nos endereços próprios (agenda., financas. e saude.), o link de um app leva ao endereço do outro;
   no endereço original (rafadaily.github.io/ia), tudo continua lado a lado. A Agenda se chamava Escala: nos endereços antigos
   (workers.dev) e aqui no código, o nome dela continua 'escala'. */
const ENDERECO = (() => {
  const m = /^(?:agenda|escala|financas|saude)\.(.+)$/.exec(location.hostname), P = { escala: './', financas: 'financas.html', saude: 'saude.html' };
  const nome = app => app === 'escala' && !/\.workers\.dev$/.test(m[1]) ? 'agenda' : app;
  return app => m ? location.protocol + '//' + nome(app) + '.' + m[1] + (location.port ? ':' + location.port : '') + '/' : P[app];
})();
