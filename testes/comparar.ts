/**
 * O módulo e o Iluminura, lado a lado: a mesma arte, o mesmo ajuste e os mesmos riscos. Uso: node ferramentas/montar.ts && node testes/comparar.ts
 * O Iluminura é aberto de uma cópia (dist-teste/programa), com o livro e as configurações numa pasta de prova. Da pasta dele só se lê.
 *   1. Pelas mãos: os mesmos gestos, com o mouse, nos dois programas. A tela de cada um tem um tamanho, então os riscos caem com uma diferença de fração de ponto.
 *   2. Exata: os riscos que o módulo guardou vão para o Iluminura, que refaz o contorno e o arquivo do token com as contas dele. Aqui tem que dar o mesmo.
 * As imagens ficam em dist-teste/comparacao.
 */
process.env.PROVA = 'foundry-comparar';
const { confere, DADOS, desligar, entrar, ligar, preparar, quantasFalhas } = await import('./foundry-separado.ts');
import type { Page } from '@playwright/test';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Token } from '../src/modelo/tipos.ts';
import { figura, naFigura } from './figura.ts';
import { sumirComACasa } from './temporaria.ts';
import { bola, maos, vale, type Maos, type Ponto } from './maos.ts';

const AQUI = join(import.meta.dirname, '../dist-teste'), DELE = process.env.ILUMINURA ?? '/home/zark/Projetos/Iluminura', COPIA = join(AQUI, 'programa'), SAIDA = join(AQUI, 'comparacao'), ARTES = join(AQUI, 'comparar-artes'), relogio = Date.now();
/** O módulo abre no motor do Iluminura, e aí os tokens têm que ser iguais byte por byte. Com MOTOR=chromium, abre no navegador comum. */
const MOTOR = process.env.MOTOR === 'chromium' ? 'chromium' : 'electron';
interface Caso { nome: string; titulo: string; arte: string; w: number; h: number; propria: boolean; faz: (m: Maos) => Promise<void> }
const tirar = async (m: Maos, f: () => Promise<void> = async () => undefined): Promise<void> => { await m.botao('Tirar o fundo').click(); await m.achou(); await f(); await m.botao('Usar assim').click(); await m.ajuste(); };
const ajustar = async (m: Maos, zoom: number, giro: number): Promise<void> => { await m.deslizar('Zoom', zoom); await m.deslizar('Girar', giro); await m.ajuste(); };
const separar = async (m: Maos, riscos: ['Criatura' | 'Fundo', Ponto[]][]): Promise<void> => { await m.botao(/Separar do fundo|Riscar o contorno/).click(); await m.riscado(); await m.deslizar('Tamanho', 10); for (const [q, ps] of riscos) { await m.escolher(q); await m.riscar(ps, 'contorno'); } await m.botao('Usar este contorno').click(); await m.naFora(); };
const daFigura: ['Criatura' | 'Fundo', Ponto[]][] = [['Criatura', [[400, 400], [400, 860]]], ['Criatura', [[545, 280], [630, 90]]], ['Criatura', [[255, 280], [170, 90]]], ['Fundo', [[60, 60], [60, 900]]], ['Fundo', [[740, 60], [740, 960]]], ['Fundo', [[400, 60], [400, 200]]]];
const TODOS: Caso[] = [
  { nome: 'pintada', titulo: 'Arte pintada, “Tirar o fundo” com correções', arte: 'garca.jpg', w: 1024, h: 1024, propria: true, faz: async (m) => { await ajustar(m, 45, -12); await tirar(m, async () => { await m.escolher('Manter'); await m.deslizar('Tamanho', 14); await m.riscar([[520, 880], [600, 930]], 'fundo'); await m.escolher('Tirar'); await m.riscar([[150, 300], [150, 700]], 'fundo'); await m.riscar([[880, 200], [900, 600]], 'fundo'); await m.riscar([[360, 560], [400, 760], [500, 700]], 'fundo'); }); } },
  { nome: 'laco', titulo: 'Arte pintada, “Laço” e “Pincel exato”', arte: 'velha.jpg', w: 797, h: 1179, propria: false, faz: async (m) => { await ajustar(m, 48, 0); await tirar(m, async () => { await m.escolher('Laço'); await m.riscar([[400, 60], [640, 160], [740, 600], [760, 1120], [60, 1120], [70, 600], [190, 160], [400, 60]], 'fundo'); await m.escolher('Tirar'); await m.ligar('Pincel exato'); await m.deslizar('Tamanho', 30); await m.riscar([[100, 1060], [260, 1090]], 'fundo'); await m.ligar('Pincel exato'); }); } },
  { nome: 'sai', titulo: 'Fundo pintado, “Sair da moldura” com riscos, linha e pincel', arte: 'vale.png', w: 800, h: 1000, propria: true, faz: async (m) => { await ajustar(m, 50, 15); await m.botao('Sair da moldura').click(); await m.naFora(); await separar(m, daFigura); await m.escolher('Atrás'); await m.deslizar('Tamanho', 40); await m.deslizar('Suavidade', 30); await m.pintar([[-0.38, -0.34], [-0.3, -0.3]]); await m.botao('Pronto').click(); await m.ajuste(); } },
  { nome: 'branca', titulo: 'Fundo branco, que sai sozinho, e a parte de cima solta', arte: 'branca.png', w: 800, h: 1000, propria: false, faz: async (m) => { await ajustar(m, 52, 0); await m.botao('Sair da moldura').click(); await m.naFora(); await m.ligar('Soltar a parte de cima'); await m.botao('Pronto').click(); await m.ajuste(); } },
  { nome: 'as-duas', titulo: 'As duas ferramentas no mesmo token', arte: 'vale.png', w: 800, h: 1000, propria: false, faz: async (m) => { await ajustar(m, 52, 0); await tirar(m); await m.botao('Sair da moldura').click(); await m.naFora(); await separar(m, [['Criatura', [[560, 240], [620, 110]]], ['Fundo', [[300, 600], [500, 600]]], ['Fundo', [[240, 240], [180, 110]]]]); await m.escolher('Apagar'); await m.deslizar('Tamanho', 26); await m.pintar([[0, 0.3], [0.05, 0.32]]); await m.botao('Pronto').click(); await m.ajuste(); } },
  { nome: 'transparente', titulo: 'Arte já sem fundo, parte de cima solta', arte: 'transparente.png', w: 800, h: 1000, propria: true, faz: async (m) => { await ajustar(m, 54, -20); await m.botao('Sair da moldura').click(); await m.naFora(); await m.ligar('Soltar a parte de cima'); await m.escolher('Na frente'); await m.deslizar('Tamanho', 40); await m.pintar([[-0.55, 0.05], [-0.4, 0.1]]); await m.botao('Pronto').click(); await m.ajuste(); } },
];
/** SO=as-duas,laco roda só esses. */
const CASOS = process.env.SO ? TODOS.filter((c) => process.env.SO!.split(',').includes(c.nome)) : TODOS;
for (const p of [SAIDA, ARTES, COPIA]) rmSync(p, { recursive: true, force: true }); for (const p of [SAIDA, ARTES, COPIA]) mkdirSync(p, { recursive: true });
for (const n of ['garca.jpg', 'velha.jpg']) cpSync(join(DELE, 'src/exemplo', n), join(ARTES, n));
writeFileSync(join(ARTES, 'vale.png'), figura(800, 1000, (x, y) => naFigura(x, y, 60) ?? (bola(x, y) ? [214, 196, 150, 255] : vale(x, y)))); writeFileSync(join(ARTES, 'branca.png'), figura(800, 1000, (x, y) => naFigura(x, y, 60) ?? [255, 255, 255, 255])); writeFileSync(join(ARTES, 'transparente.png'), figura(800, 1000, (x, y) => naFigura(x, y, 60) ?? [0, 0, 0, 0]));
/** Um aro liso, com a beirada suave, fora do centro da imagem. */
const MOLDURA = join(ARTES, 'Aro Azul.png'); writeFileSync(MOLDURA, figura(512, 512, (x, y) => { const r = Math.hypot(x - 250, y - 246), a = Math.max(0, Math.min(1, 241 - r)) * Math.max(0, Math.min(1, r - 199)); return [60 + (y >> 3), 110 + (x >> 4), 190, Math.round(255 * a)]; }));

type W = Window & { mesa: any };
interface Lado { nome: string; token: Token; arquivo: Buffer; recorte: Buffer | null }
/** Fotografa a tela de cada recorte no caminho, para o lado a lado. */
const comFoto = (m: Maos, guarda: (b: Buffer) => void): Maos => ({ ...m, botao: (n) => { const l = m.botao(n), clica = l.click.bind(l); if (n === 'Usar assim' || n === 'Usar este contorno') l.click = async (...a) => { guarda(await m.palco.screenshot()); return clica(...a); }; return l; } });

// ------------------------------------------------ no módulo
async function noModulo(corDoAro: string, r: Map<string, Lado>): Promise<void> {
  const g = await entrar('Gamemaster', 'pt-BR', true, MOTOR), J = '.oficina-de-tokens', pg = g.pg; pg.setDefaultTimeout(15000);
  try {
    for (const c of CASOS) {
      let recorte: Buffer | null = null; const m = comFoto(maos(pg, J, c), (b) => { recorte ??= b; }); await pg.evaluate((n) => (window as any).game.actors.getName(n).sheet.render({ force: true }), c.nome); await pg.locator('.oficina-de-tokens-botao').click(); await pg.locator(`${J} .quadro`, { hasText: 'Usar a imagem da ficha' }).click(); await m.ajuste();
      if (c.propria) { if (!(await pg.locator(`${J} .aros button[title="Aro azul"]`).count())) { const [f] = await Promise.all([pg.waitForEvent('filechooser'), pg.locator(`${J} .aros .instalar`).click()]); await f.setFiles(MOLDURA); await pg.locator(`${J} .aros button[title="Aro azul"]`).waitFor(); } else await pg.locator(`${J} .aros button[title="Aro azul"]`).click(); }
      else { await pg.locator(`${J} .aros button[title="Simples"]`).click(); await pg.locator(`${J} section:has(> h3:text-is("Cor da moldura")) input[type=color]`).fill(corDoAro); }
      await m.ajuste(); await c.faz(m); await m.botao('Guardar').click(); await pg.locator(J).waitFor({ state: 'detached' });
      const f = await pg.evaluate(async (n) => { const a = (window as any).game.actors.getName(n), s = a.toObject(); await a.sheet.close({ animate: false }); return { src: s.prototypeToken.texture.src as string, token: JSON.parse(s.flags['oficina-de-tokens'].ajuste).token }; }, c.nome); r.set(c.nome, { nome: c.nome, token: f.token, arquivo: readFileSync(join(DADOS, 'Data', f.src)), recorte }); console.log(`         módulo: ${c.nome} (${Math.round((Date.now() - relogio) / 1000)} s)`);
    }
    confere('módulo: nenhum erro no console', !g.erros.length, g.erros.slice(0, 4));
  } catch (e) { await pg.screenshot({ path: join(SAIDA, 'falha-modulo.png') }); throw e; } finally { await g.b.close(); }
}

// ------------------------------------------------ no Iluminura
function copiarPrograma(): void {
  for (const n of ['src', 'testes', 'dist', 'package.json', 'tsconfig.json']) cpSync(join(DELE, n), join(COPIA, n), { recursive: true }); mkdirSync(join(COPIA, 'node_modules')); for (const n of readdirSync(join(DELE, 'node_modules'))) symlinkSync(join(/playwright/.test(n) ? join(import.meta.dirname, '..') : DELE, 'node_modules', n), join(COPIA, 'node_modules', n)); // atalhos, só para ler; o Playwright tem que ser um só
}
interface Programa { a: any; pg: Page; casa: string; id: string; corDoAro: string }
async function abrirPrograma(): Promise<Programa> {
  const { abrir } = await import(join(COPIA, 'testes/abrir.ts')), { gravarProva, ID, livroDeProva } = await import(join(COPIA, 'testes/foundry-livro.ts')), { pastaTemporaria } = await import(join(COPIA, 'testes/temporaria.ts')), pasta = pastaTemporaria() as string, p = livroDeProva(), casa = join(pasta, 'livro'), id = ID('guardia') as string; await gravarProva(casa, p);
  const estilo = JSON.parse(readFileSync(join(COPIA, 'src/estilos', p.livro.estilo, 'estilo.json'), 'utf8')), a = await abrir({ projeto: casa, pasta, env: { ILUMINURA_IMAGEM: join(ARTES, 'vale.png'), ILUMINURA_MOLDURA: MOLDURA } }), pg = a.pg as Page; pg.setDefaultTimeout(15000); await a.pronto();
  await pg.evaluate((id) => { const { mesa } = window as unknown as W; for (const b of mesa.doc.capitulo.blocos) if (b.tipo === 'criatura' && b.id !== id) mesa.mudarBloco(b.id, 'foundry', (x: any) => ({ ...x, foundry: { ...x.foundry, exportar: true, semToken: true } })); }, id); return { a, pg, casa, id, corDoAro: estilo.paletas[estilo.paletaPadrao].aquarela };
}
const P = '.janela.token', doPrograma = (q: Programa): Promise<Token> => q.pg.evaluate((id) => (window as unknown as W).mesa.doc.capitulo.blocos.find((b: any) => b.id === id).foundry.token, q.id), sumiu = (q: Programa): Promise<void> => q.pg.locator(P).waitFor({ state: 'detached' });
async function arquivoDoPrograma(q: Programa, sai: boolean): Promise<Buffer> {
  const pasta = join(q.casa, 'imagens/tokens'), ha = (): string[] => { try { return readdirSync(pasta); } catch { return []; } }, antes = new Set(ha()); await q.pg.locator('.barra .do-foundry').click(); await q.pg.locator('.janela.foundry .botao.borda').click(); await q.pg.waitForSelector('.janela.foundry .conferencia.certo', { timeout: 30000 }); await q.pg.keyboard.press('Escape'); await q.pg.waitForSelector('.janela.foundry', { state: 'detached' });
  const novos = ha().filter((n) => !antes.has(n) && n.endsWith('-fora.webp') === sai); if (novos.length !== 1) throw new Error('arquivo do token no Iluminura: ' + novos.join() + ' / ' + ha().join()); return readFileSync(join(pasta, novos[0]!));
}
/** A arte e a moldura do caso, do jeito que o mestre faz. */
async function comecarNoPrograma(q: Programa, c: Caso): Promise<void> {
  const { pg } = q, m = maos(pg, P, c); await q.a.app.evaluate((_: unknown, f: string) => { process.env.ILUMINURA_IMAGEM = f; }, join(ARTES, c.arte)); await pg.evaluate((id) => { const { mesa } = window as unknown as W; mesa.mudarBloco(id, 'foundry', (x: any) => ({ ...x, foundry: { exportar: true } })); mesa.aoMontar('arte', id); }, q.id); await pg.waitForSelector(P); await m.botao('Do computador').click(); await sumiu(q); await pg.evaluate((id) => (window as unknown as W).mesa.aoMontar('token', id), q.id); await m.ajuste();
  if (c.propria) { if (!(await pg.locator(`${P} .aros button`, { hasNot: pg.locator('small') }).nth(1).count())) await pg.locator(`${P} .aros .instalar`).click(); else await pg.locator(`${P} .aros button`).nth(1).click(); } else await pg.locator(`${P} .aros button`).first().click(); await m.ajuste();
}
async function pelasMaos(q: Programa): Promise<Map<string, Lado>> {
  const r = new Map<string, Lado>(); for (const c of CASOS) { let recorte: Buffer | null = null; await comecarNoPrograma(q, c); const m = comFoto(maos(q.pg, P, c), (b) => { recorte ??= b; }); await c.faz(m); await m.botao('Guardar').click(); await sumiu(q); const token = await doPrograma(q); r.set(c.nome, { nome: c.nome, token, arquivo: await arquivoDoPrograma(q, !!token.fora), recorte }); console.log(`         Iluminura: ${c.nome} (${Math.round((Date.now() - relogio) / 1000)} s)`); } return r;
}
/** Os riscos do módulo, com os contornos em branco: desfazer e refazer o último risco faz o Iluminura achar tudo de novo, com as contas dele. */
let parou = false;
async function exata(q: Programa, meus: Map<string, Lado>): Promise<Map<string, Lado>> {
  const r = new Map<string, Lado>(), { pg } = q;
  for (const c of CASOS) {
    for (let i = 0; !meus.has(c.nome); i++) { if (i > 600 || parou) throw new Error('o módulo não chegou a este caso: ' + c.nome); await new Promise((ok) => setTimeout(ok, 100)); } // o módulo faz primeiro
    await comecarNoPrograma(q, c); const m = maos(pg, P, c); await m.botao('Guardar').click(); await sumiu(q); const base = await doPrograma(q), k = meus.get(c.nome)!.token, { aro: _, ...resto } = k, refazer = async (espera: () => Promise<void>, tem: number): Promise<void> => { if (tem) { await pg.keyboard.press('Control+z'); await espera(); await pg.keyboard.press('Control+y'); } await espera(); };
    // sem riscos (só a sugestão), o próprio abrir já calcula: aí o contorno nem vai
    const semFundo = k.semFundo && (k.semFundo.riscos.length ? { riscos: k.semFundo.riscos, aneis: [[0.1, 0.1, 0.9, 0.1, 0.5, 0.9]] } : undefined), fora = k.fora && { ...k.fora, ...(k.fora.contorno && { contorno: { riscos: k.fora.contorno.riscos, aneis: [[0.1, 0.1, 0.9, 0.1, 0.5, 0.9]] } }) }; const { semFundo: _s, fora: _f, ...simples } = resto;
    await pg.evaluate(([id, t]) => (window as unknown as W).mesa.mudarBloco(id, 'token', (x: any) => ({ ...x, foundry: { ...x.foundry, token: t } })), [q.id, { ...simples, arte: base.arte, moldura: base.moldura, pronto: true, ...(semFundo && { semFundo }), ...(fora && { fora }) }] as const); await pg.evaluate((id) => (window as unknown as W).mesa.aoMontar('token', id), q.id); await m.ajuste();
    if (k.semFundo) { if (semFundo) await m.dica('Corrigir o recorte').click(); else await m.botao('Tirar o fundo').click(); await m.achou(); await refazer(m.achou, k.semFundo.riscos.length); await m.botao('Usar assim').click(); await m.ajuste(); }
    if (k.fora?.contorno) { await m.botao(/Sair da moldura|Ajustar o que sai/).click(); await m.naFora(); await m.dica('Corrigir o contorno').click(); await m.riscado(); await refazer(m.riscado, 1); await m.botao('Usar este contorno').click(); await m.naFora(); await m.botao('Pronto').click(); await m.ajuste(); }
    await m.botao('Guardar').click(); await sumiu(q); const token = await doPrograma(q); r.set(c.nome, { nome: c.nome, token, arquivo: await arquivoDoPrograma(q, !!token.fora), recorte: null }); console.log(`         exata: ${c.nome} (${Math.round((Date.now() - relogio) / 1000)} s)`);
  } return r;
}

// ------------------------------------------------ as medidas e o lado a lado
const url = (b: Buffer, tipo = 'image/webp'): string => `data:${tipo};base64,${b.toString('base64')}`;
/** Diferença média (0 a 255) e a maior, com a cor já pesada pela transparência; e os pontos que mudam a olho. */
const diferenca = (pg: Page, a: Buffer, b: Buffer): Promise<{ lado: number[]; media: number; maior: number; visiveis: number }> => pg.evaluate(async ([a, b]) => { const abre = async (u: string): Promise<ImageData> => { const i = await createImageBitmap(await (await fetch(u)).blob()), x = new OffscreenCanvas(i.width, i.height).getContext('2d')!; x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height); }, p = await abre(a!), q = await abre(b!); if (p.width !== q.width) return { lado: [p.width, q.width], media: 255, maior: 255, visiveis: 1 }; let s = 0, M = 0, v = 0; for (let i = 0; i < p.data.length; i += 4) { let d = Math.abs(p.data[i + 3]! - q.data[i + 3]!); for (let k = 0; k < 3; k++) d = Math.max(d, Math.abs(p.data[i + k]! * p.data[i + 3]! - q.data[i + k]! * q.data[i + 3]!) / 255); s += d; M = Math.max(M, d); if (d > 24) v++; } return { lado: [p.width, q.width], media: s / (p.data.length / 4), maior: M, visiveis: v / (p.data.length / 4) }; }, [url(a), url(b)]);
/** Quanto de dois contornos coincide: 1 é igual. */
const coincide = (pg: Page, a: number[][], b: number[][]): Promise<number> => pg.evaluate(([a, b]) => { const n = 1000, faz = (r: number[][]): Uint8ClampedArray => { const x = new OffscreenCanvas(n, n).getContext('2d')!, p = new Path2D(); for (const q of r) { for (let i = 0; i < q.length; i += 2) p.lineTo(q[i]! * n, q[i + 1]! * n); p.closePath(); } x.fill(p, 'evenodd'); return x.getImageData(0, 0, n, n).data; }, p = faz(a!), q = faz(b!); let e = 0, ou = 0; for (let i = 3; i < p.length; i += 4) { const u = p[i]! > 127, v = q[i]! > 127; if (u && v) e++; if (u || v) ou++; } return ou ? e / ou : 1; }, [a, b] as [number[][], number[][]]);

try {
  await preparar(); mkdirSync(join(DADOS, 'Data/provas'), { recursive: true }); for (const n of new Set(CASOS.map((c) => c.arte))) cpSync(join(ARTES, n), join(DADOS, 'Data/provas', n)); copiarPrograma(); const programas = Promise.all([abrirPrograma(), abrirPrograma()]); await ligar();
  programas.then(() => process.on('exit', () => sumirComACasa()), () => undefined); // depois da limpeza do Iluminura, que para os programas dele
  { const d = await entrar('Gamemaster', 'en', true); await d.pg.evaluate(async (l) => { const w = window as any; await w.game.settings.set('core', 'moduleConfiguration', { 'oficina-de-tokens': true }); await w.Actor.create(l.map(([name, img]) => ({ name, type: 'npc', img, system: { traits: { size: 'lg' } } }))); }, CASOS.map((c) => [c.nome, 'provas/' + c.arte])); await d.b.close(); }
  const [q, q2] = await programas, falha = (x: Programa, n: string) => async (e: unknown): Promise<never> => { parou = true; await x.a.foto(join(SAIDA, `falha-${n}.png`)).catch(() => undefined); throw e; }, meus = new Map<string, Lado>();
  // três ao mesmo tempo: o módulo, o Iluminura pelas mãos e o Iluminura com os riscos que o módulo vai guardando
  const feitos = await Promise.allSettled([noModulo(q.corDoAro, meus).catch((e) => { parou = true; throw e; }), pelasMaos(q).catch(falha(q, 'maos')), exata(q2, meus).catch(falha(q2, 'exata'))]); for (const x of feitos) if (x.status === 'rejected') { console.error(x.reason); } if (feitos.some((x) => x.status === 'rejected')) throw new Error('uma parte parou no meio');
  const dele = (feitos[1] as PromiseFulfilledResult<Map<string, Lado>>).value, refeito = (feitos[2] as PromiseFulfilledResult<Map<string, Lado>>).value, linhas: string[] = [], f = await entrar('Gamemaster', 'en', true);
  for (const c of CASOS) {
    const a = meus.get(c.nome)!, b = dele.get(c.nome)!, x = refeito.get(c.nome)!, aneis = (l: Lado): number[][][] => [l.token.semFundo?.aneis ?? [], l.token.fora?.contorno?.aneis ?? []];
    if (MOTOR === 'electron') confere(`${c.nome}: com os mesmos riscos, o Iluminura acha o mesmo contorno, ponto por ponto`, JSON.stringify(aneis(a)) === JSON.stringify(aneis(x)), await Promise.all([0, 1].map((i) => coincide(f.pg, aneis(a)[i]!, aneis(x)[i]!)))); const d = await diferenca(f.pg, a.arquivo, x.arquivo); confere(`${c.nome}: e faz o mesmo token${MOTOR === 'electron' ? ', byte por byte' : ', a não ser pelo arredondamento do navegador'}`, MOTOR === 'electron' ? a.arquivo.equals(x.arquivo) : d.lado[0] === d.lado[1] && d.media < 2 && d.visiveis < 0.001, d);
    const i = await Promise.all([0, 1].map((i) => coincide(f.pg, aneis(a)[i]!, aneis(b)[i]!))), e = await diferenca(f.pg, a.arquivo, b.arquivo); confere(`${c.nome}: pelas mãos, com o mouse, os dois também combinam`, i.every((v) => v > 0.97) && e.media < 4, [i, e]);
    console.log(`         ${c.nome}: ${a.arquivo.equals(x.arquivo) ? 'ARQUIVO IDÊNTICO' : 'arquivo diferente'}; exata, diferença média ${d.media.toFixed(3)} de 255, a maior ${d.maior.toFixed(0)}, ${(d.visiveis * 100).toFixed(3)}% dos pontos à vista; pelas mãos, contornos ${i.map((v) => (v * 100).toFixed(1) + '%').join(' e ')}, diferença média ${e.media.toFixed(2)}`);
    for (const [n, l] of [['modulo', a], ['iluminura', b], ['iluminura-exata', x]] as const) writeFileSync(join(SAIDA, `${c.nome}-${n}.webp`), l.arquivo);
    const cel = (l: Lado): string => `<td>${l.recorte ? `<img class="r" src="${url(l.recorte, 'image/png')}">` : ''}<img class="t" src="${url(l.arquivo)}"></td>`; linhas.push(`<tr><th>${c.titulo}</th></tr><tr>${cel(b)}${cel(a)}</tr>`);
  }
  confere('Iluminura: nenhum erro', !q.a.erros.length && !q2.a.erros.length, [q.a.erros, q2.a.erros]); await Promise.all([q.a.fechar(), q2.a.fechar()]);
  for (let i = 0; i < linhas.length; i += 3) { await f.pg.setViewportSize({ width: 1500, height: 1400 }); await f.pg.setContent(`<style>body{margin:0;background:#8d8672;font:20px sans-serif;color:#1a130c}table{width:100%}th{text-align:center;padding:10px 0 2px;font-size:20px}tr:first-child th{padding-top:14px}td{width:50%;text-align:center}img{height:350px;vertical-align:middle;margin:0 3px}td{white-space:nowrap}.r{border-radius:8px}h1{display:flex;margin:0;font-size:24px}h1 span{flex:1;text-align:center;padding-top:12px}</style><h1><span>Iluminura</span><span>Módulo</span></h1><table>${linhas.slice(i, i + 3).map((l) => l.replace('<th>', '<th colspan="2">')).join('')}</table>`); await f.pg.waitForTimeout(400); await f.pg.screenshot({ path: join(SAIDA, `lado-a-lado-${i / 3 + 1}.png`), fullPage: true }); } await f.b.close();
} catch (e) { console.error(e); process.exitCode = 1; } finally { await desligar(); rmSync(COPIA, { recursive: true, force: true }); rmSync(ARTES, { recursive: true, force: true }); }
console.log(`${quantasFalhas() ? quantasFalhas() + ' falha(s)' : process.exitCode ? 'parou no meio' : 'tudo certo'}, em ${Math.round((Date.now() - relogio) / 1000)} s`); process.exit(quantasFalhas() ? 1 : process.exitCode);
