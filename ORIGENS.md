# De onde veio cada coisa

Nada entra no módulo sem estar nesta lista.

## Vai dentro do módulo

| O quê | De onde | Licença | Onde fica |
|---|---|---|---|
| preact 11.3.0 (desenha a janela) | npm, pacote `preact` | MIT | embutido em `scripts/principal.js`; texto em `licencas/preact.txt` |
| Alegreya Sans, 3 pesos (`alegreya-sans-latin-400-normal.woff2`, `alegreya-sans-latin-500-normal.woff2`, `alegreya-sans-latin-700-normal.woff2`) | as mesmas letras usadas no Iluminura; Juan Pablo del Peral, Huerta Tipográfica | SIL Open Font License 1.1 | `fontes/`; texto em `licencas/alegreya-sans.txt` (aqui, `src/fontes/LICENCA-alegreya-sans.txt`) |
| As contas e a tela do token | copiadas e adaptadas do Iluminura, programa do mesmo dono | do dono | `src/modelo`, `src/visual`, `src/tela` |
| Moldura simples | desenhada por código, vinda do Iluminura | do dono | `src/visual/token.ts` |

Nenhuma imagem vai no módulo. As molduras são instaladas por quem usa.

## Só para montar e testar (não vai no módulo)

| O quê | Licença |
|---|---|
| esbuild 0.28.2 | MIT |
| typescript 7.1.2 | Apache 2.0 |
| @playwright/test 1.66.1 | Apache 2.0 |
| @types/node | MIT |

Os testes leem três artes do livro de exemplo do Iluminura (garça, caranguejo e a velha), sem guardá-las neste projeto. A comparação abre uma cópia do Iluminura e o Electron dele, só durante o teste, e apaga a cópia no fim. As outras figuras e molduras de teste são feitas na hora pelo próprio teste. O Foundry e o dnd5e são os do dono, usados numa pasta de prova que o git ignora.
