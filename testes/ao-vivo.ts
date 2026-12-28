/**
 * O módulo de verdade, no Foundry de prova, usado com o mouse como uma pessoa usaria. Uso: node ferramentas/montar.ts && node testes/ao-vivo.ts
 * As partes que não dependem umas das outras rodam ao mesmo tempo, cada uma com o seu mestre e as suas criaturas. A do mapa vem depois, porque liga uma opção que vale para o mundo inteiro.
 * As imagens da tela ficam em dist-teste/fotos. As artes são as do livro de exemplo do Iluminura, só lidas, e figuras feitas aqui. Molduras: feitas aqui.
 */
import { confere, DADOS, desligar, entrar, ligar, preparar, quantasFalhas, type Dentro } from './foundry-separado.ts';
import { figura, naFigura } from './figura.ts';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const AQUI = join(import.meta.dirname, '../dist-teste'), FOTOS = join(AQUI, 'fotos'), PC = join(AQUI, 'do-computador'), PROVAS = join(DADOS, 'Data/provas'), EXEMPLO = process.env.ARTES ?? '/home/zark/Projetos/Iluminura/src/exemplo';
for (const p of [FOTOS, PC]) { rmSync(p, { recursive: true, force: true }); mkdirSync(p, { recursive: true }); }
const perto = (a: number, b: number, folga: number): boolean => Math.abs(a - b) <= folga, foto = (d: Dentro, nome: string): Promise<unknown> => d.pg.screenshot({ path: join(FOTOS, nome + '.png') });
const J = '.oficina-de-tokens', botao = (d: Dentro, nome: string | RegExp) => d.pg.locator(J).getByRole('button', { name: nome, exact: true }), pronto = (d: Dentro): Promise<unknown> => d.pg.locator(`${J} .encaixe canvas:not([data-pronto=""])[data-pronto]`).waitFor();
/** O token do ator, direto dos dados. */
const ficha = (d: Dentro, nome: string): Promise<any> => d.pg.evaluate((n) => { const a = (window as any).game.actors.getName(n); return { ...a.toObject().prototypeToken, img: a.img, flags: a.flags['oficina-de-tokens'] }; }, nome);
/** Mede um arquivo de imagem no próprio navegador: tamanho, cantos transparentes, e onde o aro começa e acaba na linha do meio. */
const medir = (d: Dentro, src: string): Promise<any> => d.pg.evaluate(async (s) => { const r = await fetch(s), tipo = r.headers.get('content-type'), b = await createImageBitmap(await r.blob()), c = new OffscreenCanvas(b.width, b.height), x = c.getContext('2d')!; x.drawImage(b, 0, 0); const p = x.getImageData(0, 0, b.width, b.height).data, a = (X: number, Y: number): number => p[(Y * b.width + X) * 4 + 3]!, m = b.height >> 1; let e = 0; while (a(e, m) < 128) e++; let q = b.width - 1; while (a(q, m) < 128) q--; const meio = (m * b.width + m) * 4; return { tipo, w: b.width, h: b.height, canto: a(2, 2), e, q, meio: [...p.slice(meio, meio + 4)] }; }, src);
const abrirPelaLista = async (d: Dentro, nome: string): Promise<void> => { await d.pg.evaluate(() => (window as any).ui.actors.activate()); await d.pg.locator('#actors .directory-item', { hasText: nome }).click({ button: 'right' }); await d.pg.locator('#context-menu li, .context-menu li, .context-item').filter({ hasText: /Make token|Fazer token/ }).first().click(); await d.pg.locator(J).waitFor(); };
const doPc = async (d: Dentro, nome: string | RegExp, arquivo: string): Promise<void> => { const [c] = await Promise.all([d.pg.waitForEvent('filechooser'), botao(d, nome).click()]); await c.setFiles(join(PC, arquivo)); };
/** O quanto duas fotos do palco diferem, em média, de 0 a 255. Ponto a ponto não serve: o navegador muda de placa de vídeo para processador no meio, e o último algarismo da cor muda junto. */
const difere = (d: Dentro, a: string, b: string): Promise<number> => d.pg.evaluate(async ([a, b]) => { const px = async (u: string): Promise<Uint8ClampedArray> => { const i = await createImageBitmap(await (await fetch(u)).blob()), x = new OffscreenCanvas(i.width, i.height).getContext('2d')!; x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }, p = await px(a!), q = await px(b!); let s = 0; for (let i = 0; i < p.length; i++) s += Math.abs(p[i]! - q[i]!); return s / p.length; }, [a, b]);
/** Espera o palco ficar igual a esta foto. Devolve a diferença que sobrou. */
const assenta = async (d: Dentro, alvo: string): Promise<number> => { let v = Infinity; for (let i = 0; i < 20 && v >= 0.05; i++) { v = await difere(d, alvo, await d.pg.locator(`${J} .encaixe canvas`).evaluate((c) => (c as HTMLCanvasElement).toDataURL())); if (v >= 0.05) await d.pg.waitForTimeout(100); } return v; };
const fechada = (d: Dentro): Promise<void> => d.pg.locator(J).waitFor({ state: 'detached' }), guardar = async (d: Dentro): Promise<void> => { await botao(d, /^(Save|Guardar)$/).click(); await fechada(d); };

const PERGUNTA = 'dialog.application, .application.dialog';
const abertos: Dentro[] = [], entra = async (nome: string, local: string, semMapa: boolean): Promise<Dentro> => { const d = await entrar(nome, local, semMapa); abertos.push(d); return d; };
const sai = async (d: Dentro, quem: string): Promise<void> => { confere('nenhum erro no console: ' + quem, !d.erros.length, d.erros.slice(0, 4)); abertos.splice(abertos.indexOf(d), 1); await d.b.close(); };

/** A garça: da imagem da ficha até voltar ao token antigo. */
async function daFicha(): Promise<void> {
  const g = await entra('Gamemaster', 'pt-BR', true);
  confere('o módulo está ligado', await g.pg.evaluate(() => (window as any).game.modules.get('oficina-de-tokens')?.active === true));
  confere('as pastas próprias existem, fora da pasta do módulo', ['tokens', 'artes', 'molduras'].every((p) => statSync(join(DADOS, 'Data/oficina-de-tokens', p), { throwIfNoEntry: false })?.isDirectory()));

  // a ficha e a imagem dela
  await g.pg.evaluate(() => (window as any).game.actors.getName('Garça').sheet.render({ force: true })); const naFicha = g.pg.locator('.oficina-de-tokens-botao'); await naFicha.waitFor(); await g.pg.waitForTimeout(700); await foto(g, '01-ficha');
  await naFicha.click(); await g.pg.locator(J).waitFor(); await g.pg.waitForTimeout(900); await foto(g, '02-de-onde'); confere('pergunta de onde vem a arte', await botao(g, /Usar a imagem da ficha/).isVisible() && await botao(g, 'Do computador…').isVisible() && await botao(g, 'Dos arquivos do Foundry…').isVisible());
  await botao(g, /Usar a imagem da ficha/).click(); await pronto(g); await g.pg.waitForTimeout(400); await foto(g, '03-ajuste');
  const palco = g.pg.locator(`${J} .encaixe canvas`), caixa = (await palco.boundingBox())!, mx = caixa.x + caixa.width / 2, my = caixa.y + caixa.height / 2, zoom = (): Promise<string> => g.pg.locator(`${J} .deslizante output`).first().innerText();
  const retratoDoPalco = (): Promise<string> => palco.evaluate((c) => (c as HTMLCanvasElement).toDataURL()); const p0 = await retratoDoPalco();
  await g.pg.mouse.move(mx, my); await g.pg.mouse.down(); await g.pg.mouse.move(mx + 60, my + 30, { steps: 6 }); await g.pg.mouse.up(); await g.pg.waitForTimeout(500); const p1 = await retratoDoPalco(); const andou = await difere(g, p0, p1); confere('arrastar move a arte', andou > 2, andou);
  await g.pg.mouse.wheel(0, -300); await g.pg.waitForTimeout(150); confere('a roda aproxima', parseInt(await zoom()) > 100, await zoom());
  const pausa = await g.pg.evaluate(() => (window as any).game.paused); await g.pg.keyboard.press('Space'); await g.pg.waitForTimeout(200); confere('a barra de espaço não pausa o jogo com a janela em uso', pausa === await g.pg.evaluate(() => (window as any).game.paused));
  await g.pg.keyboard.press('Control+z'); await g.pg.waitForTimeout(150); confere('desfazer volta o zoom', await zoom() === '100%', await zoom()); await g.pg.keyboard.press('Control+z'); await g.pg.waitForTimeout(150); const d0 = await assenta(g, p0); confere('e volta o lugar', d0 < 0.05, d0);
  await g.pg.keyboard.press('Control+Shift+z'); await g.pg.waitForTimeout(150); const d1 = await assenta(g, p1); confere('refazer põe de novo', d1 < 0.05, d1);
  await g.pg.locator(`${J} input[type=range]`).nth(1).fill('25'); await botao(g, 'Azul').click(); await botao(g, 'Noite').click(); await g.pg.waitForTimeout(300); await foto(g, '04-ajustado');
  const borrado = g.pg.locator(`${J} .borrado`); confere('sem aviso de borrado no tamanho normal', await borrado.count() === 0); await g.pg.waitForTimeout(300); const antesDoZoom = await retratoDoPalco(); await g.pg.locator(`${J} input[type=range]`).first().fill('100'); await borrado.waitFor(); confere('com zoom demais, avisa que vai borrar', await borrado.isVisible()); await g.pg.waitForTimeout(400); const cresceu = await difere(g, antesDoZoom, await retratoDoPalco()); confere('e a arte cresce na tela', cresceu > 5, cresceu); await foto(g, '18-borrado'); await g.pg.keyboard.press('Control+z'); await borrado.waitFor({ state: 'detached' });

  // antes de guardar: trocar não perde o ajuste
  const giro = (): Promise<string> => g.pg.locator(`${J} .deslizante output`).nth(1).innerText();
  await doPc(g, 'Instalar', 'tampada.png'); await g.pg.locator(`${J} [role=alert]`).waitFor(); confere('moldura sem furo é recusada, com o motivo', /buraco transparente/.test(await g.pg.locator(`${J} [role=alert]`).innerText())); await foto(g, '05-moldura-recusada');
  confere('e nada foi gravado', readdirSync(join(DADOS, 'Data/oficina-de-tokens/molduras')).every((n) => !n.startsWith('tampada')));
  await doPc(g, 'Instalar', 'Aro de Safira.png'); await botao(g, 'Aro de safira').waitFor(); await g.pg.waitForTimeout(500); confere('a moldura boa entra e já fica em uso', await botao(g, 'Aro de safira').getAttribute('aria-pressed') === 'true'); confere('o ajuste continua', await giro() === '25°', await giro()); await foto(g, '06-moldura-minha');
  await botao(g, 'Simples').click(); confere('voltar à simples também não perde', await giro() === '25°');

  await g.pg.keyboard.press('Escape'); await g.pg.locator(PERGUNTA).getByRole('button', { name: 'Fechar sem guardar' }).click(); await fechada(g);
  await sai(g, 'mestre, ficha');
}
/** A coruja: guardar, reabrir, atualizar o mapa e voltar ao token antigo. */
async function guardarEVoltar(): Promise<void> {
  const g = await entra('Mestre 3', 'pt-BR', true), naFicha = g.pg.locator('.oficina-de-tokens-botao'), giro = (): Promise<string> => g.pg.locator(`${J} .deslizante output`).nth(1).innerText();
  // duas corujas no mapa, com o token antigo, para a pergunta do fim
  await g.pg.evaluate(async () => { const w = window as any, a = w.game.actors.getName('Coruja'); for (const x of [100, 300]) await w.game.scenes.active.createEmbeddedDocuments('Token', [(await a.getTokenDocument({ x, y: 100 })).toObject()]); });
  await g.pg.evaluate(() => (window as any).game.actors.getName('Coruja').sheet.render({ force: true })); await naFicha.click(); await botao(g, /Usar a imagem da ficha/).click(); await pronto(g); await g.pg.locator(`${J} input[type=range]`).nth(1).fill('25'); await botao(g, 'Azul').click();
  // guardar, com a pergunta do mapa
  const antes = await ficha(g, 'Coruja');
  await guardar(g); const pergunta = g.pg.locator('dialog.application, .application.dialog'); await pergunta.waitFor(); await g.pg.waitForTimeout(500); await foto(g, '07-pergunta-do-mapa'); confere('pergunta pelos 2 que já estão no mapa', /2 tokens no mapa/.test(await pergunta.innerText()), await pergunta.innerText());
  const noMapa = (): Promise<any[]> => g.pg.evaluate(() => { const w = window as any; return w.game.scenes.active.tokens.filter((t: any) => t.actor?.name === 'Coruja').map((t: any) => ({ src: t.texture.src, e: t.texture.scaleX, anel: t.ring.enabled, trava: t.lockRotation })); });
  confere('sem resposta, o mapa não mudou', (await noMapa()).every((t) => t.src === 'provas/pintada.jpg')); await pergunta.getByRole('button', { name: 'Deixar como estão' }).click(); await g.pg.waitForTimeout(400); confere('"deixar como estão" não mexe no mapa', (await noMapa()).every((t) => t.src === 'provas/pintada.jpg' && t.e === 1.3 && t.anel));
  let f = await ficha(g, 'Coruja'); const primeiro = f.texture.src; confere('o token está na pasta própria', /^oficina-de-tokens\/tokens\/coruja-\w+\.webp$/.test(primeiro), primeiro); confere('sem girar e sem anel dinâmico', f.lockRotation === true && f.ring.enabled === false); confere('a imagem da ficha não mudou', f.img === 'provas/pintada.jpg');
  let m = await medir(g, primeiro); confere('WebP de 512, transparente em volta, com o aro inteiro', m.tipo === 'image/webp' && m.w === 512 && m.h === 512 && m.canto === 0 && perto(m.e, 8, 2) && perto(m.q, 503, 2), m);

  // reabrir, corrigir e atualizar o mapa
  await naFicha.click(); await pronto(g); await g.pg.waitForTimeout(300); confere('reabre com o ajuste guardado', await giro() === '25°' && await botao(g, 'Azul').getAttribute('aria-pressed') === 'true'); await foto(g, '08-reaberto');
  await botao(g, 'Centralizar').click(); await g.pg.locator(`${J} input[type=range]`).nth(1).fill('0'); await guardar(g); await pergunta.waitFor(); await pergunta.getByRole('button', { name: 'Atualizar também' }).click(); await g.pg.waitForTimeout(900); f = await ficha(g, 'Coruja');
  confere('os do mapa receberam o token novo, sem anel', (await noMapa()).every((t) => t.src === f.texture.src && t.e === 1 && !t.anel && t.trava), await noMapa()); confere('o token anterior continua no disco', f.texture.src !== primeiro && !!statSync(join(DADOS, 'Data', primeiro), { throwIfNoEntry: false }));

  // voltar ao token antigo
  await naFicha.click(); await pronto(g); await botao(g, 'Voltar ao token antigo').click(); await fechada(g); await pergunta.waitFor(); await g.pg.waitForTimeout(400); await foto(g, '09-voltar'); await pergunta.getByRole('button', { name: 'Voltar também' }).click(); await g.pg.waitForTimeout(900); f = await ficha(g, 'Coruja');
  confere('a ficha voltou ao que era', JSON.stringify([f.texture, f.ring, f.lockRotation, f.randomImg]) === JSON.stringify([antes.texture, antes.ring, antes.lockRotation, antes.randomImg]), [f.texture, antes.texture]); confere('o mapa também', (await noMapa()).every((t) => t.src === 'provas/pintada.jpg' && t.e === 1.3 && t.anel && !t.trava), await noMapa());
  await naFicha.click(); await pronto(g); confere('o ajuste não se perdeu', await botao(g, 'Azul').getAttribute('aria-pressed') === 'true'); await botao(g, 'Cancelar').click(); await fechada(g); await g.pg.evaluate(() => (window as any).game.actors.getName('Coruja').sheet.close());

  await sai(g, 'mestre, guardar e voltar');
}
/** Ator sem imagem, arte do computador e do Foundry, tamanhos. */
async function outrasArtes(): Promise<void> {
  const g = await entra('Mestre 2', 'pt-BR', true), palco = g.pg.locator(`${J} .encaixe canvas`), pergunta = g.pg.locator(PERGUNTA); let f: any, m: any;
  // ator sem imagem, arte do computador, fundo branco
  await abrirPelaLista(g, 'Vulto'); await g.pg.waitForTimeout(700); confere('sem imagem na ficha, vai direto a "outra imagem"', await botao(g, /Usar a imagem da ficha/).count() === 0 && await botao(g, 'Do computador…').isVisible()); await foto(g, '10-sem-imagem');
  await doPc(g, 'Do computador…', 'nota.txt'); await g.pg.locator(`${J} [role=alert]`).waitFor(); confere('arquivo que não é imagem ganha um aviso claro', /não é uma imagem/.test(await g.pg.locator(`${J} [role=alert]`).innerText()));
  await doPc(g, 'Do computador…', 'branca.png'); await pronto(g); await g.pg.waitForTimeout(500); const branco = g.pg.locator(J).getByRole('switch', { name: 'Tirar o fundo branco' }); confere('fundo branco já sai sozinho', await branco.isChecked()); await foto(g, '11-fundo-branco'); confere('nada foi enviado antes de guardar', readdirSync(join(DADOS, 'Data/oficina-de-tokens/artes')).length === 0);
  const trocar = g.pg.locator(J).getByRole('switch', { name: /Trocar também a imagem/ }); confere('trocar a imagem da ficha vem desligado', !await trocar.isChecked());
  await g.pg.keyboard.press('Escape'); await pergunta.waitFor(); await g.pg.waitForTimeout(300); confere('fechar sem guardar pergunta antes', /vai se perder/.test(await pergunta.innerText())); await pergunta.getByRole('button', { name: 'Continuar ajustando' }).click(); confere('e dá para continuar', await palco.isVisible());
  const padrao = (await ficha(g, 'Vulto')).img; await guardar(g); f = await ficha(g, 'Vulto'); confere('a arte do computador foi para a pasta própria', readdirSync(join(DADOS, 'Data/oficina-de-tokens/artes')).length === 1); confere('a ficha continua com a imagem dela', f.img === padrao, f.img);
  m = await medir(g, f.texture.src); confere('o branco não aparece no token', !(m.meio[0] > 240 && m.meio[1] > 240 && m.meio[2] > 240), m);
  await abrirPelaLista(g, 'Vulto'); await pronto(g); confere('reabre a arte que veio do computador', await branco.isChecked()); await trocar.locator('..').click(); await guardar(g); f = await ficha(g, 'Vulto'); confere('com a chave ligada, a ficha ganha a arte', /oficina-de-tokens\/artes\/branca-/.test(f.img), f.img);
  await abrirPelaLista(g, 'Vulto'); await pronto(g); await botao(g, 'Voltar ao token antigo').click(); await fechada(g); await g.pg.waitForTimeout(400); f = await ficha(g, 'Vulto'); confere('voltar devolve a imagem da ficha também', f.img === padrao, f.img);

  // Grande e Enorme, arte dos arquivos do Foundry
  await abrirPelaLista(g, 'Ogro'); await botao(g, /Usar a imagem da ficha/).click(); await pronto(g); await doPc(g, 'Instalar', 'Cobre.png'); await botao(g, 'Cobre').waitFor(); await botao(g, 'Arte inteira').click(); await g.pg.waitForTimeout(400); await foto(g, '12-transparente'); await guardar(g);
  await abrirPelaLista(g, 'Gigante'); await botao(g, 'Dos arquivos do Foundry…').click(); const fp = g.pg.locator('.application').filter({ has: g.pg.locator('[data-path$="pintada.jpg"]') }).last(); await fp.waitFor(); await g.pg.waitForTimeout(700); await foto(g, '13-arquivos'); await fp.locator('[data-path="provas/pintada.jpg"], [data-path$="pintada.jpg"]').first().click(); await fp.locator('button[type=submit]').click(); await pronto(g); await g.pg.waitForTimeout(400); await foto(g, '14-enorme'); await guardar(g);
  const og = await ficha(g, 'Ogro'), gi = await ficha(g, 'Gigante'); confere('Grande sai em 512', (await medir(g, og.texture.src)).w === 512); m = await medir(g, gi.texture.src); confere('Enorme sai em 1024', m.w === 1024 && perto(m.e, 15, 3) && perto(m.q, 1008, 3), m);

  await sai(g, 'mestre, outras artes');
}
async function semPermissao(): Promise<void> {
  // quem não pode
  const j = await entra('Jogador', 'pt-BR', true), tentar = (n: string): Promise<string> => j.pg.evaluate(async (n) => { const w = window as any, ate = async (f: () => unknown): Promise<void> => { for (let i = 0; i < 80 && !f(); i++) await new Promise((r) => setTimeout(r, 100)); }, avisos = (): string => (document.querySelector('#notifications') as HTMLElement)?.innerText ?? '', botao = (): HTMLElement | null => document.querySelector('.oficina-de-tokens-botao'); w.ui.notifications.clear(); await ate(() => !/permissão/.test(avisos())); w.game.actors.getName(n).sheet.render({ force: true }); await ate(botao); botao()?.click(); await ate(() => /permissão/.test(avisos())); const s = avisos(); await w.game.actors.getName(n).sheet.close(); await ate(() => !botao()); return s; }, n);
  const s1 = await tentar('Cópia'); await foto(j, '16-jogador'); confere('dono sem direito de enviar: aviso claro', /permissão para enviar arquivos/.test(s1), s1); const s2 = await tentar('Alheio'); confere('quem só olha a ficha: aviso claro', /permissão para editar Alheio/.test(s2), s2); confere('e a janela não abre', await j.pg.locator(J).count() === 0); await sai(j, 'jogador');
}
async function emIngles(): Promise<void> {
  const h = await entra('Ajudante', 'en', true); await abrirPelaLista(h, 'Cópia'); await botao(h, 'Use the sheet’s image The one already on the actor.').click(); await pronto(h); await h.pg.waitForTimeout(400); await foto(h, '17-ingles'); confere('com o Foundry em inglês, tudo em inglês', await botao(h, 'Whole art').isVisible() && await botao(h, 'Save').isVisible()); await botao(h, 'Center').click(); await h.pg.locator(`${J} input[type=range]`).first().fill('70'); await guardar(h); confere('quem não é o mestre, mas pode enviar, consegue guardar', /copia-/.test((await ficha(h, 'Cópia')).texture.src)); await sai(h, 'ajudante');
}
/** Sozinha, para a medida valer: quanto tempo seguido a tela do Foundry fica parada, com uma arte bem grande e o token de 1024. */
async function semTravar(): Promise<void> {
  const g = await entra('Gamemaster', 'pt-BR', true); await abrirPelaLista(g, 'Gigante'); await botao(g, 'Trocar a arte…').click();
  await g.pg.evaluate(() => { const w = window as any; w.__paradas = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__paradas.push(Math.round(e.duration)); }).observe({ type: 'longtask' }); });
  const parte = async (nome: string, f: () => Promise<unknown>): Promise<void> => { await g.pg.evaluate(() => { (window as any).__paradas = []; }); await f(); await g.pg.waitForTimeout(300); const maior = await g.pg.evaluate(() => Math.max(0, ...(window as any).__paradas)); console.log(`         maior parada ao ${nome}: ${maior} ms`); confere(`não trava ao ${nome}`, maior < 400, maior); };
  await parte('abrir uma arte de 3000 pontos', async () => { await doPc(g, 'Do computador…', 'grande.png'); await g.pg.locator(`${J} .encaixe canvas[data-pronto^="novo:"]`).waitFor({ timeout: 20000 }); });
  await parte('usar a roda do mouse', async () => { await g.pg.locator(`${J} .encaixe canvas`).hover(); for (let i = 0; i < 12; i++) await g.pg.mouse.wheel(0, -60); });
  await parte('trocar de moldura', async () => { await botao(g, 'Simples').click(); await botao(g, 'Cobre').click(); });
  await parte('guardar', () => botao(g, 'Guardar').click().then(() => fechada(g)));
  await sai(g, 'mestre, sem travar');
}
/** Com a opção do mundo que liga o anel em todos. */
async function noMapaDeVerdade(): Promise<void> {
  const g = await entra('Gamemaster', 'pt-BR', false), pergunta = g.pg.locator(PERGUNTA); await g.pg.waitForFunction(() => (window as any).canvas?.ready, undefined, { timeout: 60000 });
  // no mapa, com a opção do mundo que liga o anel em todos
  await g.pg.evaluate(() => { const w = window as any; return w.game.settings.set('core', 'prototypeTokenOverrides', { base: { ring: { enabled: true }, lockRotation: false } }); }); await abrirPelaLista(g, 'Coruja'); await pronto(g); await guardar(g); await pergunta.waitFor(); await pergunta.getByRole('button', { name: 'Atualizar também' }).click(); await g.pg.waitForTimeout(500);
  const postos = await g.pg.evaluate(async () => { const w = window as any, l: any[] = []; for (const [n, x, y] of [['Coruja', 600, 100], ['Ogro', 800, 100], ['Gigante', 100, 400]] as const) { const a = w.game.actors.getName(n), [t] = await w.canvas.scene.createEmbeddedDocuments('Token', [(await a.getTokenDocument({ x, y })).toObject()]); l.push({ n, anel: t.ring.enabled, trava: t.lockRotation, w: t.width }); } await new Promise((r) => setTimeout(r, 1500)); return l.map((q) => { const t = w.canvas.tokens.placeables.find((p: any) => p.document.actor.name === q.n && !p.document.ring.enabled); return { ...q, temAnel: t?.hasDynamicRing, larg: t && Math.round(t.mesh.width) }; }); });
  confere('nenhum anel dinâmico por cima, e nenhum gira', postos.every((t: any) => t.anel === false && t.trava === true && t.temAnel === false), postos); confere('cada um ocupa os quadrados do seu tamanho', JSON.stringify(postos.map((t: any) => [t.w, t.larg])) === '[[1,100],[2,200],[3,300]]', postos);
  await g.pg.evaluate(async () => { const w = window as any; w.ui.sidebar.collapse?.(); await w.canvas.animatePan({ x: 520, y: 400, scale: 1.05, duration: 0 }); }); await g.pg.waitForTimeout(1500); await foto(g, '15-mapa');

  await sai(g, 'mestre, mapa');
}

const relogio = Date.now();
try {
  await preparar();
  copyFileSync(join(EXEMPLO, 'garca.jpg'), join(PROVAS, 'pintada.jpg')); copyFileSync(join(EXEMPLO, 'caranguejo.jpg'), join(PC, 'caranguejo.jpg')); copyFileSync(join(EXEMPLO, 'velha.jpg'), join(PC, 'velha.jpg'));
  writeFileSync(join(PROVAS, 'transparente.png'), figura(800, 1000, (x, y) => naFigura(x, y, 60) ?? [0, 0, 0, 0])); writeFileSync(join(PC, 'branca.png'), figura(800, 1000, (x, y) => naFigura(x, y, 60) ?? [255, 255, 255, 255]));
  const aro = (n: number, cx: number, cy: number, r0: number, r1: number, furo = true) => figura(n, n, (x, y) => { const r = Math.hypot(x - cx, y - cy); return r <= r1 && (r >= r0 || !furo) ? [60, 130, 210, 255] : [0, 0, 0, 0]; });
  writeFileSync(join(PC, 'Aro de Safira.png'), aro(400, 190, 205, 140, 180)); writeFileSync(join(PC, 'tampada.png'), aro(400, 200, 200, 140, 180, false)); writeFileSync(join(PC, 'Cobre.png'), aro(300, 150, 150, 110, 145)); writeFileSync(join(PC, 'grande.png'), figura(3000, 3000, (x, y) => naFigura(x / 3.75, y / 3, 60) ?? [255, 255, 255, 255])); writeFileSync(join(PC, 'nota.txt'), 'não sou imagem');
  const originais = new Map(readdirSync(PROVAS).map((f) => [f, readFileSync(join(PROVAS, f))]));
  await ligar();

  const d = await entra('Gamemaster', 'en', true);
  await d.pg.evaluate(async () => {
    const w = window as any; await w.game.settings.set('core', 'moduleConfiguration', { 'oficina-de-tokens': true });
    await w.User.create([{ name: 'Mestre 2', role: 4 }, { name: 'Mestre 3', role: 4 }]); const jogador = await w.User.create({ name: 'Jogador', role: 1 }), confiavel = await w.User.create({ name: 'Ajudante', role: 3 });
    const faz = (name: string, size: string, mais: object = {}): object => ({ name, type: 'npc', system: { traits: { size } }, ...mais });
    await w.Actor.create([faz('Garça', 'med', { img: 'provas/pintada.jpg', ownership: { [jogador.id]: 3, [confiavel.id]: 3 }, prototypeToken: { ring: { enabled: true }, lockRotation: false, texture: { src: 'provas/pintada.jpg', scaleX: 1.3, scaleY: 1.3 } } }), faz('Ogro', 'lg', { img: 'provas/transparente.png' }), faz('Gigante', 'huge', { img: 'provas/pintada.jpg' }), faz('Vulto', 'med'), faz('Coruja', 'med', { img: 'provas/pintada.jpg', prototypeToken: { ring: { enabled: true }, lockRotation: false, texture: { src: 'provas/pintada.jpg', scaleX: 1.3, scaleY: 1.3 } } }), faz('Cópia', 'med', { img: 'provas/pintada.jpg', ownership: { [jogador.id]: 3, [confiavel.id]: 3 } }), faz('Alheio', 'med', { img: 'provas/pintada.jpg', ownership: { default: 2 } })]);
    const s = await w.Scene.create({ name: 'Prova', width: 1400, height: 900, padding: 0, grid: { size: 100 }, tokenVision: false }); await s.activate(); 
  });
  await sai(d, 'preparo');
  const r = await Promise.allSettled([daFicha(), guardarEVoltar(), outrasArtes(), semPermissao(), emIngles()]), ruins = r.filter((x) => x.status === 'rejected'); for (const x of ruins) console.error((x as PromiseRejectedResult).reason); if (ruins.length) throw new Error('uma parte parou no meio');
  await semTravar();
  await noMapaDeVerdade();
  confere('nenhuma imagem original mudou', [...originais].every(([n, b]) => b.equals(readFileSync(join(PROVAS, n)))));
} catch (e) { for (const [i, d] of abertos.entries()) { await foto(d, 'falha-' + i).catch(() => undefined); console.error(d.erros.slice(-5)); } console.error(e); process.exitCode = 1; }
finally { for (const d of abertos) await d.b.close().catch(() => undefined); await desligar(); }
console.log(`${quantasFalhas() ? `${quantasFalhas()} falha(s)` : process.exitCode ? 'parou no meio' : 'tudo certo'}, em ${Math.round((Date.now() - relogio) / 1000)} s`); if (quantasFalhas()) process.exitCode = 1;
