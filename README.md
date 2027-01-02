# RAFA.IA · Agenda, Finanças, Treino e Saúde

Página inicial (`inicio.html`, em `rafa.log.br`), com os quatro apps pessoais: agenda de plantões (`index.html`), finanças (`financas.html`), treinos (`treino.html`) e saúde (`saude.html`).

A Agenda se chamava Escala até 27/12/2026. O nome antigo continua no que não aparece na tela: dados, códigos (`ENDERECO('escala')`, `por: 'escala'`), arquivos de ícone e o endereço antigo `escala.`.

Os dados ficam no Firebase (Firestore), protegidos por login com Google.

## Símbolos
- Agenda e Finanças: pasta `icones/` (com os desenhos em SVG) · Treino e Saúde: pastas `treino/` e `saude/` · `dashboard/`: símbolo dos quatro quadrados, da página inicial.
- `icon-*.png` e `apple-touch-icon.png` na raiz: endereço antigo, com o símbolo da Agenda, para quem ainda o tiver guardado.
- Cada app tem a própria ficha de instalação: `manifest.json` (Agenda), `financas.json`, `treino.json` e `saude.json`; a da página inicial é `inicio.json`.

## Endereços
- Original: `rafadaily.github.io/ia` (Agenda na raiz; `financas.html`, `saude.html` e `treino.html`). Continua funcionando.
- Um por app, em `rafa.log.br` (Registro.br, DNS na Cloudflare): `agenda.`, `financas.`, `saude.` e `treino.`. O Safari guarda um só símbolo por endereço, então cada app precisa do seu. `rafa.log.br`, sem nada na frente, é a página inicial.
- Os anteriores (`escala.`, `financas.` e `saude.` em `dr-rafaeldourado.workers.dev`) levam aos novos quando `MUDOU` for `true` em `enderecos/worker.js`.
- `enderecos/worker.js` atende todos e busca os arquivos sempre no site publicado aqui: não é preciso publicar de novo na Cloudflare quando os apps mudam.
- `enderecos.js`: links de um app para o outro. Usar `ENDERECO('escala')` etc., nunca o caminho direto.
- Endereço novo precisa estar em `SITES`, no conector, e em Firebase › Authentication › Settings › Authorized domains (`rafa.log.br` vale para todos os que terminam nele).

## Login único
- Em `rafa.log.br` só a página inicial pede login. Cada endereço tem o próprio armazenamento, então os apps pedem a sessão a ela por uma página invisível, `sessao.html`, que só responde aos quatro (`entrada.js`).
- App aberto sem conta: vai para a página inicial e volta depois do login. Sair em um app sai de todos.
- App instalado na tela de início do iPhone, ou página inicial fora do ar: o app mostra o próprio login. Em `github.io` e `workers.dev`, tudo como antes.
- Ao mudar `entrada.js`, subir o `?v=` nos quatro apps. App novo: incluir em `entrada.js`, `sessao.html`, `inicio.html` e `enderecos/worker.js`.

## Dados na tela e gravação (Agenda e Finanças)
- `banco.js` abre e fecha o Firestore dos dois. A cópia local precisa ser solta antes de sair da página, inclusive para outro endereço: no Safari, a página anterior a mantinha presa e o app reabria sem dados. Se ela não responder em 5 s, o app abre direto do servidor.
- Nada é mostrado nem gravado antes de os dados chegarem (`S.pronto`): gravar com a tela vazia sobrescreveria o mês inteiro. Cópia local vazia não conta como resposta.
- Cada alteração é entregue ao Firestore na hora (`flush`), sem esperar a anterior.
- Campo que o app formata enquanto se digita (ex.: Líquido recebido) não pode depender do evento `change`: o Safari não o dispara. Guardar ao sair do campo (`focusout`).
- Ao mudar `banco.js`, subir o `?v=` em `index.html` e em `financas.html`.

## Finanças
- `fin-core.js`: dados e contas · `fin-anual.js`: gastos anuais · `fin-app.js`: telas · `fin-evo.js`: aba Evolução · `fin-import.js`: leitura dos arquivos dos bancos · `fin-rules.js`: categorias · `fin-ui.js`: janelas, importação e login · `fin-nomes.js`: apelidos. Ao mudar, subir o `?v=` de todos em `financas.html`.
- O conector repete `fin-rules.js` e parte do `fin-core.js`: mudança em regra ou cálculo precisa ir também para lá.
- CDI: o Banco Central publica o mês em andamento com valor parcial. O CDI de um mês só é usado quando já há valor do mês seguinte; até lá, a comparação com o CDI fica em branco, sem valor provisório.
- Mês fechado (`mesFechado`): pagaram todos os serviços com horas no mês, exceto o Santa Izabel. 2024 e 2025: sempre fechados. De janeiro a outubro/2026 vale também a regra antiga, de 3 ou mais serviços pagos.
- Extrato do BB em PDF: modelo do site (C/D) e do app (+/−), com os mesmos textos do OFX. Confere saldo anterior + lançamentos = saldo final e avisa se não bater. Importar o mesmo mês em outro formato substitui, sem duplicar, e mantém as classificações.
- Patrimônio: a Conta BB soma a conta e o Rende Fácil (`rf`), que é a aplicação automática dela. Investimentos ficam em `pat.m[mês].man[nome]`: informa-se o saldo (`fim`) e a entrada ou saída do mês (`ap`); `recalcInv` calcula o rendimento (saldo − saldo anterior − entradas + saídas) e o grava (`ini`, `rend`) para o conector. Mudança de saldo sem explicação (queda, ou alta acima de 3% no mês) não vira rendimento: fica em branco até a entrada ou saída ser informada (`fa`). Em mês com entrada ou saída, o rendimento conta em reais e a porcentagem do investimento fica em branco.
- Tabela de investimentos em PDF (`parseInvest`): uma ou mais tabelas lado a lado, com título, meses e as colunas Saldo e Entradas / Saídas. Importar de novo substitui os meses da tabela.
- Gastos anuais (`fin-anual.js`): contam em 12 partes, a partir do mês da compra; anuidade de conselho, IPVA e licenciamento, de janeiro a dezembro do ano; parcelas são somadas. Regra por estabelecimento em `cfg.anual` (valor mínimo; `false` = no mês da compra), que vale para o histórico e as renovações. Na primeira abertura, `anInicio` marca as cobranças certas; as outras viram sugestão no quadro. Nenhum nome pessoal fica no código.
- Categoria com bloco próprio: `CATBL`, em `fin-rules.js` (Compras pessoais = Supérfluos; Profissional = Essenciais, exceto subcategoria classificada à parte). Mudança única na conta: `ajustaConta`.

## Exercícios (Agenda, Saúde e Treino)
- `exercicios.js`: regras em comum da Agenda e do Saúde. Ao mudar, subir o `?v=` em `index.html` e em `saude.html`.
- Planejados em `data/saude-exe-AAAA-MM` (`it`: exercícios, `ord`: ordem das caixas de cada período na Agenda; depois de `|`, fim do turno). Os feitos vêm dos registros do Treino (`data/treino-AAAA-MM`) e são ligados aos planejados na hora de mostrar.
- Não feito no dia: fica como falta no Saúde e some da Agenda. Cancelado: some dos dois. Data passada: pela Agenda entra como feito; pelo Saúde, só se marcado.
- Turnos de 3h (RBD e prescrição noturna do HSI) e exercícios aparecem em uma linha no calendário.

## Treino
- `treino-dados.js`: exercícios, treinos e regras · `treino-app.js`: telas · `treino-sync.js`: conta, Firebase e calorias do Garmin.
- Tudo é gravado primeiro no aparelho e segue ao Firebase quando há internet: `data/treino-AAAA-MM` (registros) e `data/treino-cfg` (cargas de referência, exercícios mantidos ou criados, último dia de cada treino).
- As calorias (Garmin) e a leitura de fotos e prints vêm do servidor pessoal na Cloudflare; a imagem não é guardada. Nenhuma chave fica neste repositório.
- Ao mudar os arquivos `treino-*.js`, subir o `?v=` em `treino.html`. Arquivos da pasta `treino/` não mudam: conteúdo novo recebe nome novo.

## Saúde
- `saude-dados.js`: regras e contas (o conector usa uma cópia: ao mudar aqui, rodar `npm run regras` lá) · `saude-app.js`: base das telas · `saude-telas.js`: as seis abas · `saude-janelas.js`: janelas · `saude-sync.js`: conta, Firebase, histórico e Garmin · `saude-pdf.js`: relatório de exercícios.
- Documentos em `data/`: `saude-AAAA-MM` (refeições, gasto e sono), `saude-cfg` (metas, faixas, plano padrão, refeições salvas), `saude-corpo` (medidas), `saude-foto-…` (uma foto cada), `saude-lab` (exames, pressão, medicações) e `saude-hist-AAAA-MM` (histórico, com os valores de antes para desfazer). Lê a Agenda (`m-AAAA-MM`) e o Treino (`treino-…`).
- O PDF de exames é lido no próprio navegador; nada é enviado a outro lugar. Código de barras: consulta à base aberta Open Food Facts.
- Pasta `saude/`: ícones, bibliotecas (jsPDF 4.2.1, PDF.js 6.5.438, ZXing 0.21.3), fontes do relatório e `taco-1.json` (Tabela Brasileira de Composição de Alimentos, TACO, 4ª edição, NEPA/UNICAMP: valores por 100 g). Conteúdo novo recebe nome novo.
- Ao mudar os arquivos `saude-*.js`, subir o `?v=` em `saude.html` (o do `saude-pdf.js` fica em `saude-janelas.js`).
