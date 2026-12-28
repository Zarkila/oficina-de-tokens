# De onde veio cada coisa

Nada entra no módulo sem estar nesta lista.

## Vai dentro do módulo

| O quê | De onde | Licença | Onde fica |
|---|---|---|---|
| preact 11.3.0 (desenha a janela) | npm, pacote `preact` | MIT | embutido em `scripts/principal.js`; texto em `licencas/preact.txt` |
| Alegreya Sans, 3 pesos (`alegreya-sans-latin-400-normal.woff2`, `alegreya-sans-latin-500-normal.woff2`, `alegreya-sans-latin-700-normal.woff2`) | as mesmas letras usadas no Iluminura; Juan Pablo del Peral, Huerta Tipográfica | SIL Open Font License 1.1 | `fontes/`; texto em `licencas/alegreya-sans.txt` (aqui, `src/fontes/LICENCA-alegreya-sans.txt`) |
| As contas e a tela do token | copiadas e adaptadas do Iluminura, programa do mesmo dono | do dono | `src/modelo`, `src/visual`, `src/tela` |
| Moldura simples | desenhada por código, vinda do Iluminura | do dono | `src/visual/token.ts` |

| 49 molduras | imagens entregues pelo dono em 28/12/2026, em dois lotes (14 e 35) | **a confirmar com o dono antes de publicar** | `molduras/`; lista abaixo |

### As 49 molduras

O dono entregou as imagens para irem com o módulo. O fundo foi tirado e o tamanho acertado por `ferramentas/molduras.ts`; nada foi desenhado por cima. As imagens inteiras ficam em `molduras-originais/`, fora do git. `miniaturas.webp` é feita das 49.

**Falta saber, antes de publicar:** como cada uma foi feita e com que licença. Duas trazem marcas no fundo da imagem original, que saíram junto com o fundo: `estrela-de-rubi` tem um texto que parece endereço de site ("WWW.ART…COM"), e `teias-e-rubis`, algo que parece uma assinatura.

`ankh-celeste`, `fogo-fatuo`, `lanterna-e-ossos`, `mascarada`, `meandro-dourado`, `mil-olhos`, `olho-carmesim`, `pergaminho-e-reliquias`, `presas-do-deserto`, `rosa-rubra`, `runas-de-bronze`, `sol-em-brasa`, `tempestade-rubra`, `veu-da-coruja`, `penas-e-garras`, `ossos-e-cogumelos`, `estrelas-partidas`, `olhos-de-rubi`, `laminas-gemeas`, `teias-e-rubis`, `ouro-lascado`, `corrente-de-espinhos`, `cetro-da-lua`, `runas-em-chamas`, `orbe-celeste`, `galhada-e-musgo`, `cipos-dourados`, `ramo-dourado`, `coroa-do-cervo`, `espinhos-em-brasa`, `estrela-de-rubi`, `cajado-de-ambar`, `ferro-antigo`, `losangos-de-luz`, `cranios-e-fumaca`, `fases-da-lua`, `aro-de-espigoes`, `sois-e-luas`, `asas-de-sangue`, `garras-de-lava`, `chifres-acorrentados`, `gelo-e-fogo`, `quatro-elementos`, `nevoa-astral`, `via-lactea`, `nebulosa-de-bronze`, `rio-celeste`, `cristal-da-noite`, `salpicos-cosmicos`.

## Só para montar e testar (não vai no módulo)

| O quê | Licença |
|---|---|
| esbuild 0.28.2 | MIT |
| typescript 7.1.2 | Apache 2.0 |
| @playwright/test 1.66.1 | Apache 2.0 |
| @types/node | MIT |

Os testes leem três artes do livro de exemplo do Iluminura (garça, caranguejo e a velha), sem guardá-las neste projeto. A comparação abre uma cópia do Iluminura e o Electron dele, só durante o teste, e apaga a cópia no fim. As outras figuras e molduras de teste são feitas na hora pelo próprio teste. O Foundry e o dnd5e são os do dono, usados numa pasta de prova que o git ignora.
