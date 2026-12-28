# Progresso

## Onde está

**Versão 0.3.0, pronta para o dono testar.** Além do que já havia (escolha da arte, ajuste, "Tirar o fundo…", "Sair da moldura…", guardar e voltar ao antigo):

- o "Pincel exato" foi consertado;
- a tela "Preparar a moldura" ajuda a tornar usável qualquer moldura que a pessoa traga;
- 49 molduras do dono vêm com o módulo;
- jogador e mestre usam igual, com um mestre no mundo para gravar.

O token com a moldura simples continua idêntico ao do Iluminura, byte por byte, nos seis casos da comparação.

## Próximo passo

Esperar o dono testar no Foundry dele. Ficou para ele decidir: a origem e a licença das molduras (ver `ORIGENS.md`), o nome final, a licença do módulo e se vai publicar.

## Como rodar

- `npm install` (uma vez).
- `npm run conferir`: tipos, montagem, conferência do módulo e contas.
- Depois de montar, os testes no Foundry de prova, que é separado. Cada um tem a sua pasta e a sua porta; rode dois por vez:
  - `npm run ao-vivo`: a janela do token. Fotos em `dist-teste/fotos`. `PARTES=fundo,fora` roda só essas; os nomes estão no fim do arquivo.
  - `npm run comparar`: o módulo e o Iluminura lado a lado. Imagens em `dist-teste/comparacao`. `SO=laco` roda um caso só; `MOTOR=chromium` abre no navegador comum, com pequenas diferenças (decisão 23).
  - `npm run molduras`: a lista, o preparo e o mapa. Fotos em `dist-teste/fotos-molduras`. Precisa de `molduras-originais/`.
  - `npm run jogador`: um jogador comum, com o mestre no mundo e sem ele. Fotos em `dist-teste/fotos-jogador`.
- `node ferramentas/molduras.ts [nome]`: refaz as molduras prontas e as miniaturas. Amostras em `dist-teste/molduras`.
- Moldura pronta nova: imagem em `molduras-originais/`, linha em `ferramentas/molduras.json`, nome no fim de `src/visual/prontas.ts`, registro em `ORIGENS.md`.
- O zip fica em `dist/`.

## Não testado

- No Foundry do dono, com os módulos dele.
- Jogador e mestre em computadores diferentes, pela internet: no teste, os dois estavam neste computador.
- Outros sistemas além do dnd5e, e fichas de modelo antigo.
- Navegadores que não sejam da família do Chrome (Firefox, Safari).
- Mesa digitalizadora e tela de toque: os riscos só foram feitos com o mouse.
- Tokens Imensos (4 quadrados): a conta é a mesma dos Enormes, que foram testados.
