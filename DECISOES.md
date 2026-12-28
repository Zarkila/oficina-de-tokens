# Decisões

Os números citados como "Iluminura N" são das decisões daquele projeto.

1. **Pasta própria.** O projeto fica em `~/Projetos/Oficina-de-Tokens`, separado do Iluminura, a pedido do dono.
2. **Mesmas contas.** `fora.ts`, `contorno.ts`, `recorte.ts` e `medidas.ts` são cópias exatas do Iluminura. `modelo/token.ts` e `visual/token.ts` são adaptadas. `testes/contas.ts` compara as duas quando a pasta do Iluminura está no computador.
3. **Ferramentas:** TypeScript, Preact e esbuild, como no Iluminura. O módulo montado são dois arquivos de código, um estilo e as letras.
4. **Janela isolada.** A tela fica numa raiz separada (shadow root): o visual do Foundry e o de outros módulos não a estragam. Com o foco nela, os atalhos do Foundry esperam. Ela não se solta para outra janela do navegador.
5. **Onde o botão aparece:** na barra de título da ficha, no menu dos três pontinhos dela e no botão direito da lista de atores.
6. **Pasta de gravação:** `Data/oficina-de-tokens`, com `tokens`, `artes` e `molduras`. Só o mestre cria pastas no Foundry; por isso elas são feitas quando ele entra no mundo.
7. **Nome do arquivo com a marca do conteúdo.** Um token corrigido vira outro arquivo. Sem isso, os tokens do mapa mudariam sem pergunta. Os antigos ficam no disco.
8. **Tirar uma moldura só a esconde.** O Foundry não deixa um módulo apagar arquivos. O arquivo continua na pasta.
9. **A arte do computador só é enviada ao guardar.** Cancelar não deixa nada para trás.
10. **Ajuste guardado no ator**, com o token antigo dele. Cada token do mapa atualizado guarda também o seu próprio antigo. Voltar ao antigo não apaga o ajuste.
11. **Anel dinâmico e giro.** O Foundry tem uma opção do mundo que liga o anel em todos os tokens novos. Nos tokens feitos aqui, o módulo a desfaz na hora de pôr no mapa.
12. **Criatura Pequena:** o dnd5e já a encolhe sozinho. O módulo não mexe (Iluminura 210).
13. **Cor da moldura simples:** oito metais prontos e uma cor livre. O próximo token começa com a última moldura usada.
14. **Quem pode usar:** quem pode editar o ator e enviar arquivos. No padrão do Foundry, isso é o mestre e o assistente. Os outros recebem um aviso que diz onde o mestre libera.
15. **Token solto do mapa** (sem ligação com a ficha): o botão trabalha no ator da lista, que é onde o token fica guardado.
16. **Sem licença no `module.json`** até o dono escolher.
17. **Fundo branco:** sai sozinho, como no Iluminura, com uma chave para desligar.
18. **As duas ferramentas são as telas do Iluminura**, copiadas: `semfundo.tsx`, `fora.tsx` e o pedido `separar` do trabalhador. Mudou só o que o Foundry exige: de onde vem a arte, o teclado e a pergunta antes de perder riscos. Nos textos, "o programa" virou "o módulo".
19. **Barra de espaço:** arrasta a vista só quando a janela do token está em uso. Fora dela, o Espaço continua sendo do Foundry e do chat.
20. **Voltar ao token comum** devolve a imagem de 512 (ou 1024) e a escala 1. O Iluminura mantém a imagem grande (Iluminura 205) porque lá os tokens já postos não recebem a escala nova; aqui cada token leva a sua imagem e a sua escala juntas.
21. **Tamanho da janela:** até 1100 por 870, para caberem os dois botões e a amostra "No mapa". Em tela menor ela encolhe, e a coluna da direita rola. O teste usa 1366 por 768, a menor tela que o Foundry aceita.
22. **Como se compara com o programa** (`testes/comparar.ts`): o módulo e uma cópia do Iluminura recebem os mesmos gestos do mouse; depois, os riscos que o módulo guardou vão para o Iluminura, que refaz tudo. O arquivo do token tem que ser idêntico, byte por byte. Para isso o módulo abre no Electron do Iluminura, porque cada navegador arredonda cores e beiradas do seu jeito.
23. **Navegador diferente, diferença pequena.** No Chromium comum, a cor muda em média 1,5 ou menos em 255. Num dos seis casos (as duas ferramentas juntas, com poucos riscos), o contorno achado saiu 7% diferente, na ponta de um chifre. Não é erro de conta: no mesmo motor sai idêntico.
