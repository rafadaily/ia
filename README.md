# RAFA.IA · Agenda, Finanças, Treino e Saúde

Apps pessoais: agenda de plantões (`index.html`), finanças (`financas.html`), treinos (`treino.html`) e saúde (`saude.html`).

A Agenda se chamava Escala até 27/12/2026. O nome antigo continua no que não aparece na tela: dados, códigos (`ENDERECO('escala')`, `por: 'escala'`), arquivos de ícone e o endereço antigo `escala.`.

Os dados ficam no Firebase (Firestore), protegidos por login com Google.

## Símbolos
- Agenda e Finanças: pasta `icones/` (com os desenhos em SVG) · Treino e Saúde: pastas `treino/` e `saude/` · `dashboard/`: símbolo dos quatro quadrados, guardado para o futuro Dashboard.
- `icon-*.png` e `apple-touch-icon.png` na raiz: endereço antigo, com o símbolo da Agenda, para quem ainda o tiver guardado.
- Cada app tem a própria ficha de instalação: `manifest.json` (Agenda), `financas.json`, `treino.json` e `saude.json`.

## Endereços
- Original: `rafadaily.github.io/ia` (Agenda na raiz; `financas.html`, `saude.html` e `treino.html`). Continua funcionando.
- Um por app, em `rafa.log.br` (Registro.br, DNS na Cloudflare): `agenda.`, `financas.` e `saude.`. O Safari guarda um só símbolo por endereço, então cada app precisa do seu. `rafa.log.br` leva à Agenda até existir o Dashboard, e `treino.` leva ao Treino, no endereço original.
- Os anteriores (`escala.`, `financas.` e `saude.` em `dr-rafaeldourado.workers.dev`) levam aos novos quando `MUDOU` for `true` em `enderecos/worker.js`.
- `enderecos/worker.js` atende todos e busca os arquivos sempre no site publicado aqui: não é preciso publicar de novo na Cloudflare quando os apps mudam.
- `enderecos.js`: links de um app para o outro. Usar `ENDERECO('escala')` etc., nunca o caminho direto.
- Endereço novo precisa estar em `SITES`, no conector, e em Firebase › Authentication › Settings › Authorized domains (`rafa.log.br` vale para todos os que terminam nele).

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
