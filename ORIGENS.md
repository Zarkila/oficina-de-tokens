# De onde veio cada coisa

Nada entra no módulo sem estar nesta lista.

## Vai dentro do módulo

| O quê | De onde | Licença | Onde fica |
|---|---|---|---|
| preact 11.3.0 (desenha a janela) | npm, pacote `preact` | MIT | embutido em `scripts/principal.js`; texto em `licencas/preact.txt` |
| Alegreya Sans, 3 pesos (`alegreya-sans-latin-400-normal.woff2`, `alegreya-sans-latin-500-normal.woff2`, `alegreya-sans-latin-700-normal.woff2`) | as mesmas letras usadas no Iluminura; Juan Pablo del Peral, Huerta Tipográfica | SIL Open Font License 1.1 | `fontes/`; texto em `licencas/alegreya-sans.txt` (aqui, `src/fontes/LICENCA-alegreya-sans.txt`) |
| As contas e a tela do token | copiadas e adaptadas do Iluminura, programa do mesmo dono | do dono | `src/modelo`, `src/visual`, `src/tela` |
| Moldura simples | desenhada por código, vinda do Iluminura | do dono | `src/visual/token.ts` |

| 83 molduras | imagens entregues pelo dono em 28/12/2026, em três lotes (14, 35 e 34) | **a confirmar com o dono antes de publicar** | `molduras/`; lista abaixo |

### As 83 molduras

O dono entregou as imagens para irem com o módulo. O fundo foi tirado e o tamanho acertado por `ferramentas/molduras.ts`; nada foi desenhado por cima. As imagens inteiras ficam em `molduras-originais/<tema>/`, fora do git. `miniaturas.webp` é feita das 83. O nome e o tema de cada uma foram dados aqui, pela aparência; `catalogo-de-molduras.webp`, na raiz, mostra todas (não vai no módulo).

**Falta saber, antes de publicar:** como cada uma foi feita e com que licença. Seis trazem no fundo da imagem original uma marca que parece assinatura ou endereço, que saiu junto com o fundo: `corrente-eletrica`, `estrela-de-rubi` ("WWW.ART…COM"), `fera-de-fogo`, `mar-bravio`, `ouro-e-violeta` e `teias-e-rubis`.

| Tema | Molduras |
|---|---|
| Céu e estrelas (12) | Ankh celeste (`ankh-celeste`), Cetro da lua (`cetro-da-lua`), Cristal da noite (`cristal-da-noite`), Estrelas partidas (`estrelas-partidas`), Fases da lua (`fases-da-lua`), Nebulosa de bronze (`nebulosa-de-bronze`), Névoa astral (`nevoa-astral`), Orbe celeste (`orbe-celeste`), Rio celeste (`rio-celeste`), Salpicos cósmicos (`salpicos-cosmicos`), Sóis e luas (`sois-e-luas`), Via Láctea (`via-lactea`) |
| Natureza e terra (12) | Cipós dourados (`cipos-dourados`), Cogumelos rubros (`cogumelos-rubros`), Coração e mirtilos (`coracao-e-mirtilos`), Coroa do cervo (`coroa-do-cervo`), Flores do bosque (`flores-do-bosque`), Galhada e musgo (`galhada-e-musgo`), Galho estrelado (`galho-estrelado`), Jade entrelaçado (`jade-entrelacado`), Pedra e musgo (`pedra-e-musgo`), Ramo dourado (`ramo-dourado`), Rosa rubra (`rosa-rubra`), Terra e raízes (`terra-e-raizes`) |
| Fogo e lava (10) | Aço em chamas (`aco-em-chamas`), Coroa de fogo (`coroa-de-fogo`), Espinhos em brasa (`espinhos-em-brasa`), Fera de fogo (`fera-de-fogo`), Garras de lava (`garras-de-lava`), Gelo e fogo (`gelo-e-fogo`), Quatro elementos (`quatro-elementos`), Runas em chamas (`runas-em-chamas`), Sol em brasa (`sol-em-brasa`), Tempestade rubra (`tempestade-rubra`) |
| Mar e abismo (8) | Abraço do abismo (`abraco-do-abismo`), Anel de água (`anel-de-agua`), Barbatanas de nácar (`barbatanas-de-nacar`), Kraken acorrentado (`kraken-acorrentado`), Mar bravio (`mar-bravio`), Mil olhos (`mil-olhos`), Ondas e bronze (`ondas-e-bronze`), Tentáculos e olhos (`tentaculos-e-olhos`) |
| Vento e raios (7) | Anel do relâmpago (`anel-do-relampago`), Caracóis de vento (`caracois-de-vento`), Corrente elétrica (`corrente-eletrica`), Foices do vento (`foices-do-vento`), Raios e espinhos (`raios-e-espinhos`), Redemoinho (`redemoinho`), Sopro de gelo (`sopro-de-gelo`) |
| Ácido e veneno (3) | Ácido corrosivo (`acido-corrosivo`), Lodo borbulhante (`lodo-borbulhante`), Vapores tóxicos (`vapores-toxicos`) |
| Magia (7) | Espinhos arcanos (`espinhos-arcanos`), Estrela arcana (`estrela-arcana`), Fogo-fátuo (`fogo-fatuo`), Losangos de luz (`losangos-de-luz`), Ouro e violeta (`ouro-e-violeta`), Pergaminho e relíquias (`pergaminho-e-reliquias`), Véu da coruja (`veu-da-coruja`) |
| Música e teatro (5) | Compasso do trovão (`compasso-do-trovao`), Espectro sonoro (`espectro-sonoro`), Mascarada (`mascarada`), Notas de madrepérola (`notas-de-madreperola`), Onda sonora (`onda-sonora`) |
| Ossos e garras (8) | Asas de sangue (`asas-de-sangue`), Chifres acorrentados (`chifres-acorrentados`), Crânios e fumaça (`cranios-e-fumaca`), Lanterna e ossos (`lanterna-e-ossos`), Olho carmesim (`olho-carmesim`), Ossos e cogumelos (`ossos-e-cogumelos`), Penas e garras (`penas-e-garras`), Presas do deserto (`presas-do-deserto`) |
| Metal e joias (11) | Aro de espigões (`aro-de-espigoes`), Cajado de âmbar (`cajado-de-ambar`), Corrente de espinhos (`corrente-de-espinhos`), Estrela de rubi (`estrela-de-rubi`), Ferro antigo (`ferro-antigo`), Lâminas gêmeas (`laminas-gemeas`), Meandro dourado (`meandro-dourado`), Olhos de rubi (`olhos-de-rubi`), Ouro lascado (`ouro-lascado`), Runas de bronze (`runas-de-bronze`), Teias e rubis (`teias-e-rubis`) |

## Só para montar e testar (não vai no módulo)

| O quê | Licença |
|---|---|
| esbuild 0.28.2 | MIT |
| typescript 7.1.2 | Apache 2.0 |
| @playwright/test 1.66.1 | Apache 2.0 |
| @types/node | MIT |

Os testes leem três artes do livro de exemplo do Iluminura (garça, caranguejo e a velha), sem guardá-las neste projeto. A comparação abre uma cópia do Iluminura e o Electron dele, só durante o teste, e apaga a cópia no fim. As outras figuras e molduras de teste são feitas na hora pelo próprio teste. O Foundry e o dnd5e são os do dono, usados numa pasta de prova que o git ignora.
