# Progresso

## Onde está

**Fase 1 pronta para o dono testar.** Escolha da arte, janela de ajuste, molduras, guardar na ficha e voltar ao token antigo.

**Fase 2: não começada.** Espera o dono mandar. Os botões "Tirar o fundo…" e "Sair da moldura…" ainda não aparecem na janela.

## Próximo passo (fase 2)

1. `src/visual/trabalhador.ts`: acrescentar o pedido `separar`, que existe no trabalhador do Iluminura.
2. `src/visual/pincel.ts`, `src/tela/semfundo.tsx` e `src/tela/fora.tsx`: trazer do Iluminura, com os textos `semfundo.` e `fora.` nas duas línguas.
3. `src/tela/artes.ts` (`figuraDe`) e a janela: usar `semFundo` e `fora` do ajuste, que o modelo já guarda. Ao guardar, o que sai usa a folga (`SAI`); o código de `janela.ts` já prevê isso, mas nunca foi usado.
4. Comparar com o programa: mesma arte, ajuste e riscos, lado a lado.
5. No mapa: um token comum e um que sai, em Média, Grande e Enorme.
6. Ler o resto de `testes/tokens.ts` do Iluminura, que ainda não foi lido inteiro.

## Como rodar

- `npm install` (uma vez).
- `npm run conferir`: tipos, montagem, conferência do módulo e contas.
- `npm run montar && npm run ao-vivo`: abre um Foundry de prova, separado, e usa o módulo como uma pessoa. Fotos em `dist-teste/fotos`. Leva cerca de um minuto.
- O zip fica em `dist/`.

## Não testado

- No Foundry do dono, com os módulos dele.
- Outros sistemas além do dnd5e, e fichas de modelo antigo.
- Navegadores que não sejam da família do Chrome.
- Tokens Imensos (4 quadrados): a conta é a mesma dos Enormes, que foram testados.
