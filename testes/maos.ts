/** As mãos do teste: usam "Tirar o fundo" e "Sair da moldura" com o mouse. Servem para o módulo e para o Iluminura, porque a tela é a mesma. */
import type { Locator, Page } from '@playwright/test';

export type Ponto = readonly [number, number];
export interface Maos { palco: Locator; botao: (n: string | RegExp) => Locator; dica: (n: string) => Locator; ajuste: () => Promise<void>; achou: () => Promise<void>; naFora: () => Promise<void>; riscado: () => Promise<void>; escolher: (n: string) => Promise<void>; deslizar: (nome: string, v: number) => Promise<void>; ligar: (nome: string) => Promise<void>; riscar: (pontos: Ponto[], onde: 'fundo' | 'contorno', passos?: number) => Promise<void>; cor: (x: number, y: number, onde: 'fundo' | 'contorno') => Promise<number[]>; vista: () => Promise<{ x: number; y: number; w: number; L: number }>; noAro: (x: number, y: number) => Promise<number[]>; pintar: (pontos: Ponto[]) => Promise<void>; gesto: (pontos: Ponto[], passos?: number) => Promise<void> }

/** `J`: onde está a janela do token. `arte`: a largura e a altura da imagem; os riscos são ditos em pontos dela. */
export function maos(pg: Page, J: string, arte: { w: number; h: number }): Maos {
  const palco = pg.locator(`${J} .encaixe canvas`), espera = async (serve: () => Promise<boolean>, que: string): Promise<void> => { for (let i = 0; i < 400; i++) { if (await serve().catch(() => false)) return; await pg.waitForTimeout(50); } throw new Error('demorou demais: ' + que); };
  const estado = (): Promise<string | undefined> => palco.evaluate((c) => (c as HTMLElement).dataset.pronto), quantos = (s: string): Promise<number> => pg.locator(`${J} ${s}`).count();
  const ajuste = async (): Promise<void> => { await espera(async () => !!(await estado()) && !(await quantos('.mesa-do-token.fora')) && !(await quantos('.achando')), 'a janela de ajuste'); await pg.waitForTimeout(300); };
  const achou = async (): Promise<void> => { await pg.waitForTimeout(100); await espera(async () => await estado() === 'sem-fundo' && !(await quantos('.achando')), 'achar a criatura'); await pg.waitForTimeout(100); };
  const naFora = async (): Promise<void> => { await espera(async () => await estado() === 'fora', 'a tela de sair da moldura'); await pg.waitForTimeout(250); }, riscado = async (): Promise<void> => { await pg.waitForTimeout(130); await espera(async () => await estado() === 'separar' && !(await quantos('.pensando')), 'achar o contorno'); await pg.waitForTimeout(130); };
  const caixa = async (): Promise<{ x: number; y: number; width: number }> => (await palco.boundingBox())!, daArte = async (x: number, y: number, onde: 'fundo' | 'contorno'): Promise<Ponto> => { const r = await caixa(), S = (r.width * (onde === 'fundo' ? 0.96 : 0.94)) / Math.max(arte.w, arte.h); return [r.x + r.width / 2 + (x - arte.w / 2) * S, r.y + r.width / 2 + (y - arte.h / 2) * S]; };
  const gesto = async (ps: Ponto[], passos = 8): Promise<void> => { await pg.mouse.move(...ps[0]!); await pg.mouse.down(); for (const p of ps.slice(1)) await pg.mouse.move(...p, { steps: passos }); await pg.mouse.up(); };
  const pixel = async ([u, v]: Ponto): Promise<number[]> => palco.evaluate((c, [u, v]) => { const t = c as HTMLCanvasElement, r = t.getBoundingClientRect(), e = t.width / r.width; return [...t.getContext('2d')!.getImageData(Math.round((u! - r.x) * e), Math.round((v! - r.y) * e), 1, 1).data]; }, [u, v]);
  const vista = async (): Promise<{ x: number; y: number; w: number; L: number }> => { const r = await caixa(), z = 2 ** +(await pg.locator(`${J} .deslizante input`).last().inputValue()); return { x: r.x + r.width / 2, y: r.y + r.width / 2, w: r.width, L: r.width * 0.47 * z }; };
  const longe = (): Promise<void> => pg.mouse.move(5, 5);
  return {
    palco, ajuste, achou, naFora, riscado, gesto, vista, botao: (n) => pg.locator(`${J} .botao`, { hasText: n }), dica: (n) => pg.locator(`${J} [title="${n}"]`),
    escolher: (n) => pg.locator(`${J} .escolha button`, { hasText: n }).click(), deslizar: (nome, v) => pg.locator(`${J} .deslizante`, { hasText: nome }).locator('input').fill(String(v)), ligar: (nome) => pg.locator(`${J} .chave`, { hasText: nome }).locator('input').click(),
    riscar: async (ps, onde, passos = 6) => { const q: Ponto[] = []; for (const [x, y] of ps) q.push(await daArte(x, y, onde)); await gesto(q, passos); await longe(); await (onde === 'fundo' ? achou() : riscado()); },
    cor: async (x, y, onde) => pixel(await daArte(x, y, onde)), noAro: async (x, y) => { const v = await vista(); return pixel([v.x + x * v.L, v.y + y * v.L]); },
    pintar: async (ps) => { const v = await vista(); await gesto(ps.map(([x, y]) => [v.x + x * v.L, v.y + y * v.L] as const)); await longe(); await pg.waitForTimeout(160); },
  };
}
/** O fundo pintado de prova: um vale meio granulado. */
export const vale = (x: number, y: number): [number, number, number, number] => { const r = ((x * 7919 + y * 104729) % 29) - 14; return [48 + r + (x >> 4), 74 + r, 96 + (y >> 4), 255]; };
/** Uma bola da cor da figura, solta no canto: é o que a sugestão não tem como adivinhar. */
export const bola = (x: number, y: number): boolean => Math.hypot(x - 690, y - 850) < 60;
