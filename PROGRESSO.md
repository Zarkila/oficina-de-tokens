# Progresso

## Onde está

**Fases 1 e 2 prontas para o dono testar. Versão 0.2.0.** O módulo faz tudo o que foi pedido: escolha da arte, janela de ajuste, molduras, "Tirar o fundo…", "Sair da moldura…", guardar na ficha e voltar ao token antigo.

A comparação com o Iluminura está feita: em seis casos, com as mesmas artes, ajustes e riscos, o arquivo do token saiu idêntico, byte por byte.

## Próximo passo

Esperar o dono testar no Foundry dele. Depois, só o que ele pedir. Ficou para ele decidir: o nome final, a licença e se vai publicar.

## Como rodar

- `npm install` (uma vez).
- `npm run conferir`: tipos, montagem, conferência do módulo e contas.
- `npm run ao-vivo` (depois de montar): abre um Foundry de prova, separado, e usa o módulo como uma pessoa. Fotos em `dist-teste/fotos`. Pouco mais de um minuto. `PARTES=fundo,fora npm run ao-vivo` roda só essas partes; os nomes estão no fim de `testes/ao-vivo.ts`.
- `npm run comparar` (depois de montar): o módulo e o Iluminura lado a lado. Imagens em `dist-teste/comparacao`. Cerca de um minuto. `SO=laco` roda um caso só; `MOTOR=chromium` abre o módulo no navegador comum, e aí a comparação aceita pequenas diferenças (decisão 23).
- O zip fica em `dist/`.

## Não testado

- No Foundry do dono, com os módulos dele.
- Outros sistemas além do dnd5e, e fichas de modelo antigo.
- Navegadores que não sejam da família do Chrome (Firefox, Safari).
- Mesa digitalizadora e tela de toque: os riscos só foram feitos com o mouse.
- Tokens Imensos (4 quadrados): a conta é a mesma dos Enormes, que foram testados.
