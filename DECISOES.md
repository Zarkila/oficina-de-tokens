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
14. **Quem pode usar:** quem pode editar o ator, seja mestre ou jogador. (Até a 0.2.0, só quem podia enviar arquivos. Mudou a pedido do dono: ver 24.)
15. **Token solto do mapa** (sem ligação com a ficha): o botão trabalha no ator da lista, que é onde o token fica guardado.
16. **Sem licença no `module.json`** até o dono escolher.
17. **Fundo branco:** sai sozinho, como no Iluminura, com uma chave para desligar.
18. **As duas ferramentas são as telas do Iluminura**, copiadas: `semfundo.tsx`, `fora.tsx` e o pedido `separar` do trabalhador. Mudou só o que o Foundry exige: de onde vem a arte, o teclado e a pergunta antes de perder riscos. Nos textos, "o programa" virou "o módulo".
19. **Barra de espaço:** arrasta a vista só quando a janela do token está em uso. Fora dela, o Espaço continua sendo do Foundry e do chat.
20. **Voltar ao token comum** devolve a imagem de 512 (ou 1024) e a escala 1. O Iluminura mantém a imagem grande (Iluminura 205) porque lá os tokens já postos não recebem a escala nova; aqui cada token leva a sua imagem e a sua escala juntas.
21. **Tamanho da janela:** até 1100 por 870, para caberem os dois botões e a amostra "No mapa". Em tela menor ela encolhe, e a coluna da direita rola. O teste usa 1366 por 768, a menor tela que o Foundry aceita.
22. **Como se compara com o programa** (`testes/comparar.ts`): o módulo e uma cópia do Iluminura recebem os mesmos gestos do mouse; depois, os riscos que o módulo guardou vão para o Iluminura, que refaz tudo. O arquivo do token tem que ser idêntico, byte por byte. Para isso o módulo abre no Electron do Iluminura, porque cada navegador arredonda cores e beiradas do seu jeito.
23. **Navegador diferente, diferença pequena.** No Chromium comum, a cor muda em média 1,5 ou menos em 255. Num dos seis casos (as duas ferramentas juntas, com poucos riscos), o contorno achado saiu 7% diferente, na ponta de um chifre. Não é erro de conta: no mesmo motor sai idêntico.
24. **Jogador e mestre usam igual.** O Foundry, de fábrica, não deixa jogador enviar arquivo. Quando falta essa permissão, o pedido vai ao computador de um mestre que esteja no mundo, que grava por ele (`src/foundry/ponte.ts`, pelo sistema de pedidos entre usuários do próprio Foundry). O computador do mestre não confia no pedido: só aceita imagem de verdade, até um tamanho, só nas quatro pastas do módulo, escolhe o nome e nunca troca um arquivo que já existe. SVG de jogador vira PNG antes, porque um SVG pode trazer código.
25. **Sem mestre no mundo, o jogador ajusta mas não guarda.** A janela diz por quê, e o botão Guardar acende sozinho quando um mestre entra. Uma opção do mundo, ligada de fábrica, deixa o mestre desligar isso.
26. **O que continua diferente para o jogador,** porque é regra do Foundry: os arquivos do Foundry só aparecem se o mestre liberar (do computador funciona sempre); e só o mestre volta a um token antigo que sorteava imagens. Os nomes das cenas que o jogador não pode ver não aparecem na pergunta do mapa.
27. **Tirar uma moldura da lista:** o mestre tira para todos, o jogador só para ele. A moldura em uso no token aberto continua à vista.
28. **Preparar a moldura.** Toda moldura instalada que não esteja pronta abre uma tela de dois passos: recorte e encaixe. O módulo tira o fundo, acha o aro e o tamanho sozinho; uma lista curta diz o que está certo e o que falta, e os pincéis são os mesmos de "Tirar o fundo". A que já vem sem fundo, com o furo aberto e ocupando a imagem, entra direto. O preparo fica guardado no fim do próprio arquivo da moldura, e a imagem de antes vai para `molduras/originais`, para dar para corrigir depois.
29. **Na dúvida, o recorte guarda.** Sobra de fundo se vê e se tira; um pedaço de aro que some estraga a moldura sem ninguém notar. Se faltar um trecho do aro, ele aparece em laranja, e "Fechar o aro" o traz de volta da imagem original.
30. **Enfeites que passam do quadrado:** o token usa a imagem dobrada e a escala 2, a mesma saída de quem sai da moldura.
31. **As prontas** são preparadas por `ferramentas/molduras.ts`, pelos mesmos passos da tela, com os acertos de cada uma em `ferramentas/molduras.json`. Em duas ("Gelo e fogo" e "Sóis e luas") as partes escuras têm quase a cor do fundo, e o contorno delas foi traçado à mão. Ajustar uma pronta cria uma cópia.
32. **A lista de molduras** rola sozinha e usa uma imagem só com todas as miniaturas: abrir a janela não baixa os 7 MB.
33. **Molduras por tema.** As 83 prontas têm nome, em português e inglês, e um de dez temas (`src/visual/prontas.ts`). A lista da janela mostra os temas com títulos, tem uma escolha de tema ao lado do título "Moldura" e escreve o nome embaixo de cada uma. As que a pessoa instala ficam em "Suas molduras". O tema mora no código, não no caminho do arquivo: o token guarda o caminho da moldura, e mudar uma de tema não pode quebrar tokens feitos.
34. **Nomes e temas pela aparência.** O dono pediu um documento só se houvesse dúvida; não houve. Para ele conferir e trocar o que quiser, há o catálogo `catalogo-de-molduras.webp`, na raiz do projeto, feito junto com as molduras.
35. **Nem todo escuro é fundo, nem todo resto é aro.** O recorte ganhou três regras: a franja escura e lisa colada na beirada sai (`aparar`); um pedaço quase preto do aro não some com o fundo preto (`quasePreto`); peça apagada que encosta no aro volta (`pecasApagadas`). A receita de cada moldura (`ferramentas/molduras.json`) ganhou `fecha`, `brando`, `firme`, `apara`, `tira`, `sobras`, `guarda`, `soltos` e `areas`, explicados no começo de `ferramentas/molduras-pagina.ts`.
36. **A conferência de cada moldura olha três coisas:** a imagem original clareada, o recorte e a solidez (branco é inteiro, preto é vazio). Foi a solidez que mostrou pontas e lâminas meio transparentes que não apareciam no recorte sozinho.
