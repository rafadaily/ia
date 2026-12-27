/* Rafael Alves · endereço de cada app. Nos endereços próprios (escala., financas. e saude.), o link de um app leva ao endereço do outro;
   no endereço original (rafadaily.github.io/ia), tudo continua lado a lado. */
const ENDERECO = (() => {
  const m = /^(?:escala|financas|saude)\.(.+)$/.exec(location.hostname), P = { escala: './', financas: 'financas.html', saude: 'saude.html' };
  return app => m ? location.protocol + '//' + app + '.' + m[1] + (location.port ? ':' + location.port : '') + '/' : P[app];
})();
