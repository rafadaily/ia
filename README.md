# RAFA.IA · Escala, Finanças e Treino

Apps pessoais: escala de plantões (`index.html`), finanças (`financas.html`) e treinos (`treino.html`).
Os dados ficam no Firebase (Firestore), protegidos por login com Google.

## Treino
- `treino-dados.js`: exercícios, treinos e regras · `treino-app.js`: telas · `treino-sync.js`: conta, Firebase e calorias do Garmin.
- Tudo é gravado primeiro no aparelho e segue ao Firebase quando há internet: `data/treino-AAAA-MM` (registros) e `data/treino-cfg` (cargas de referência, exercícios mantidos ou criados, último dia de cada treino).
- As calorias (Garmin) e a leitura de fotos e prints vêm do servidor pessoal na Cloudflare; a imagem não é guardada. Nenhuma chave fica neste repositório.
- Ao mudar os arquivos `treino-*.js`, subir o `?v=` em `treino.html`. Arquivos da pasta `treino/` não mudam: conteúdo novo recebe nome novo.
