# Oficina de Tokens

Módulo gratuito e independente do Foundry VTT, só para fazer tokens. Copia as ferramentas de token do Iluminura (`/home/zark/Projetos/Iluminura`) e funciona sem ele. "Oficina de Tokens" é um nome provisório. Leia `PROGRESSO.md` no começo de cada sessão e `DECISOES.md` antes de mudar algo.

## Com quem você fala

O dono é mestre de RPG e não programa. Português do Brasil, simples. Decida as questões técnicas, anote em `DECISOES.md` e pergunte só o que muda o que ele vê ou usa.

## Limites

- **Iluminura: só leia.** Não altere, não rode git e não crie nada lá. Trabalhe só nesta pasta.
- **Não copie nada da pasta `referencia` do Iluminura**: molduras e artes de lá são particulares. Nada de arte de livro oficial.
- **Nunca escreva nos mundos nem nos módulos do dono.** Teste no Foundry separado de `testes/foundry-separado.ts`. A licença pode ser copiada para esse teste, e a cópia é apagada no fim.
- **Não publique nada**, não crie repositório na internet e não escolha a licença do módulo sem ele pedir.
- Commits pequenos, em português, só no nome dele, sem `Co-Authored-By` e sem link de sessão. O gancho `commit-msg` confere.
- Apague os arquivos temporários no fim, só os seus. `/tmp` fica na RAM.

## Regras do módulo

- Foundry 14 (14.371) com dnd5e 6.1.2; outros sistemas se for simples. Confira a documentação e o código instalado antes de usar uma função do Foundry.
- Sem IA, sem internet, sem conta e sem envio de dados.
- Tudo em português e inglês, seguindo o idioma do Foundry. Textos em `src/idiomas/`, nas duas línguas.
- O resultado tem que ser igual ao do Iluminura: não refaça as contas do zero.
- Não pode travar o Foundry: conta pesada vai para `src/visual/trabalhador.ts`.
- Nunca altere nem apague a imagem original. Nunca atualize tokens do mapa sem perguntar.
- Token: WebP transparente, aro em 512, ou 1024 para Enormes e Imensas. O que sai da moldura usa imagem com o dobro do aro e escala 2. Nenhum gira sozinho, e o anel dinâmico fica desligado.
- Gravar só em `Data/oficina-de-tokens`. Quem não tem permissão recebe um aviso claro, não um erro.
- O que vem de fora entra em `ORIGENS.md`, com a licença.

## As duas ferramentas

Exatamente como no Iluminura, independentes, cada uma com os seus riscos. A parte pintada acompanha a arte ao mover, girar ou dar zoom. Nas duas: desfazer e refazer.

- **Tirar o fundo:** acha a criatura sozinho assim que abre. Correção com riscos curtos "Tirar" e "Manter", "Laço" e "Pincel exato"; "Como fica", "Voltar à sugestão". Depois dá para corrigir o recorte ou pôr o fundo de volta.
- **Sair da moldura:** "Soltar a parte de cima" (linha com bolinhas). Para separar do fundo, a tela começa vazia, com riscos "Criatura" e "Fundo"; o contorno sai só desses riscos e funciona também em arte sem fundo. Pincel "Na frente", "Atrás" e "Apagar", com tamanho, suavidade e "Só dentro do contorno". Aproximar a vista, linha tracejada do limite, avisos de parte cortada ou que passou do limite, "Voltar ao token comum".

## Trabalho

As duas fases do pedido estão prontas; daqui em diante, só o que o dono pedir. Se mexer nas contas, no recorte ou no que sai da moldura, rode `npm run comparar`: o token tem que sair idêntico ao do Iluminura. Nunca diga que funciona sem ter aberto, usado e olhado as imagens da tela. Comandos em `PROGRESSO.md`.
