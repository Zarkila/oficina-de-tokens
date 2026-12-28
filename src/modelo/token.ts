/**
 * O token de uma criatura: a arte dela dentro de uma moldura. Aqui ficam só as contas, sem desenhar nada.
 * O ajuste é guardado em relação ao furo da moldura, e não em pontos: por isso trocar de moldura, ou de tamanho, não perde o que o mestre acertou.
 */
import type { ArquivoDeImagem, Token } from './tipos.ts';

/** A moldura desenhada pelo próprio programa, que está sempre lá. */
export const SIMPLES = 'simples';
/** A cor do aro simples enquanto ninguém escolhe outra. */
export const ARO_PADRAO = '#b8863b';
/** Quanto da largura do token o aro ocupa. Toda moldura fica do mesmo tamanho, tenha ela a sobra que tiver em volta. */
export const ARO = 0.97;
export const ZOOM = { min: 0.3, max: 6 } as const;
/** O lado do token pronto. Quem ocupa muitos quadrados no mapa (Enorme e Imenso) precisa de mais pontos. */
export const ladoDoToken = (casas: number): number => (casas >= 3 ? 1024 : 512);
export const tokenNovo = (arte: string, a: ArquivoDeImagem, moldura: string = SIMPLES, aro: string = ARO_PADRAO): Token => ({ arte, moldura, aro, x: 0, y: 0, zoom: 1, giro: 0, fundo: 'auto', ...(a.fundoBranco && { recorte: true as const }) });

/** Quem sai da moldura ganha uma imagem com o dobro da largura, e o aro fica no meio dela, do tamanho de sempre. No Foundry, a escala do token compensa. É sempre a mesma folga, para um token já posto num mapa continuar certo quando o mestre pinta mais. */
export const SAI = 2;
export const saiDaMoldura = (t: Token): boolean => !!t.fora && (!!t.fora.linha || t.fora.pinceladas.length > 0);
/** O que fica de um token que volta a ser comum: a folga, e mais nada. */
export const FORA_VAZIO = { pinceladas: [] };
/** Zoom 1: a arte cobre o furo inteiro, com o meio dela no meio dele. `d`: a largura do furo. */
export const escalaDaArte = (t: Token, a: { largura: number; altura: number }, d: number): number => t.zoom * Math.max(d / a.largura, d / a.altura);
/** A arte pode andar até quase sair do furo, mas nunca some de vez. */
export function noFuro(t: Token, a: { largura: number; altura: number }): Token {
  const zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, t.zoom)), raio = ((Math.hypot(a.largura, a.altura) / Math.min(a.largura, a.altura)) * zoom) / 2 + 0.3, l = (v: number): number => Math.max(-raio, Math.min(raio, Number.isFinite(v) ? v : 0)), giro = ((((t.giro + 180) % 360) + 360) % 360) - 180;
  return { ...t, zoom, x: l(t.x), y: l(t.y), giro };
}
/** Muda o zoom sem tirar do lugar o ponto da arte que está em (px, py), contado do meio do furo em larguras dele. */
export function comZoom(t: Token, zoom: number, px = 0, py = 0): Token { const z = Math.max(ZOOM.min, Math.min(ZOOM.max, zoom)), k = z / t.zoom; return { ...t, zoom: z, x: px - (px - t.x) * k, y: py - (py - t.y) * k }; }
/** A arte tem menos pontos do que o token vai mostrar. */
export const ficaBorrado = (t: Token, a: ArquivoDeImagem, lado: number, furo: number): boolean => escalaDaArte(t, a, furo * lado) > 1.2;

/** Do token comum para o ponto da arte, em partes da largura e da altura dela. `d`: a largura do furo. (px, py) conta do meio do furo. */
export function naArte(t: Token, a: { largura: number; altura: number }, d: number, px: number, py: number): { x: number; y: number } { const k = escalaDaArte(t, a, d), g = (-t.giro * Math.PI) / 180, u = px - t.x * d, v = py - t.y * d; return { x: (u * Math.cos(g) - v * Math.sin(g)) / k / a.largura + 0.5, y: (u * Math.sin(g) + v * Math.cos(g)) / k / a.altura + 0.5 }; }
/** Até onde a arte chega, contando do meio do aro, em larguras dele: serve para a tela mostrar tudo no maior tamanho que der. Fica entre o aro e o limite do que pode sair. */
export function alcanceDa(t: Token, a: { largura: number; altura: number }, furo: number): number { const q = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => noToken(t, a, furo, x!, y!)); return Math.max(0.56, Math.min(SAI / 2, ...[Math.max(...q.flatMap((p) => [Math.abs(p.x), Math.abs(p.y)]))])); }
/** E de volta. */
export function noToken(t: Token, a: { largura: number; altura: number }, d: number, x: number, y: number): { x: number; y: number } { const k = escalaDaArte(t, a, d), g = (t.giro * Math.PI) / 180, u = (x - 0.5) * a.largura * k, v = (y - 0.5) * a.altura * k; return { x: u * Math.cos(g) - v * Math.sin(g) + t.x * d, y: u * Math.sin(g) + v * Math.cos(g) + t.y * d }; }

/** Onde está o furo de uma moldura, em pontos dela. `alcance`: do meio do furo até a beirada mais longe do aro. `limiar`: a partir de quanto um ponto conta como aro. */
export interface Medida { furo: { x: number; y: number; d: number }; alcance: number; limiar: number }
/** Tudo o que dá para alcançar pelas beiradas da imagem sem atravessar o aro. */
export function deFora(alfa: ArrayLike<number>, w: number, h: number, limiar: number): Uint8Array {
  const r = new Uint8Array(w * h), fila = new Int32Array(w * h); let n = 0; const por = (i: number): void => { if (!r[i] && alfa[i]! < limiar) { r[i] = 1; fila[n++] = i; } };
  for (let x = 0; x < w; x++) { por(x); por((h - 1) * w + x); } for (let y = 0; y < h; y++) { por(y * w); por(y * w + w - 1); }
  for (let k = 0; k < n; k++) { const i = fila[k]!, x = i % w; if (x) por(i - 1); if (x < w - 1) por(i + 1); if (i >= w) por(i - w); if (i < w * (h - 1)) por(i + w); } return r;
}
/** O furo é medido pela transparência: a maior parte vazia cercada pelo aro, esteja ela no centro ou não. `null`: não há furo fechado, e a imagem não serve de moldura. */
export function medirMoldura(alfa: ArrayLike<number>, w: number, h: number): Medida | null {
  for (const limiar of [250, 200, 140, 80, 30]) {
    const fora = deFora(alfa, w, h, limiar), visto = new Uint8Array(w * h), fila = new Int32Array(w * h); let melhor: { n: number; x0: number; x1: number; y0: number; y1: number } | null = null;
    for (let s = 0; s < w * h; s++) {
      if (fora[s] || visto[s] || alfa[s]! >= limiar) continue; let n = 0; const c = { n: 0, x0: w, x1: 0, y0: h, y1: 0 }, por = (i: number): void => { if (!visto[i] && !fora[i] && alfa[i]! < limiar) { visto[i] = 1; fila[n++] = i; } }; por(s);
      for (let k = 0; k < n; k++) { const i = fila[k]!, x = i % w, y = (i - x) / w; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y; if (x) por(i - 1); if (x < w - 1) por(i + 1); if (y) por(i - w); if (y < h - 1) por(i + w); } c.n = n; if (!melhor || n > melhor.n) melhor = c;
    }
    if (!melhor || melhor.n < w * h * 0.08) continue; const x = (melhor.x0 + melhor.x1 + 1) / 2, y = (melhor.y0 + melhor.y1 + 1) / 2; let alcance = 0;
    for (let i = 0; i < w * h; i++) if (alfa[i]! >= limiar) { const px = i % w, py = (i - px) / w; alcance = Math.max(alcance, Math.abs(px + 0.5 - x), Math.abs(py + 0.5 - y)); }
    return { furo: { x, y, d: Math.max(melhor.x1 - melhor.x0, melhor.y1 - melhor.y0) + 1 }, alcance: alcance + 0.5, limiar };
  } return null;
}
/** Onde a arte pode aparecer: dentro do aro e por baixo dele. Um ponto a menos em volta, para nada vazar pela beirada de fora. */
export function dentroDoAro(alfa: ArrayLike<number>, w: number, h: number, limiar: number): Uint8Array { const f = deFora(alfa, w, h, limiar), r = new Uint8Array(w * h); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!f[i] && !f[i - 1] && !f[i + 1] && !f[i - w] && !f[i + w]) r[i] = 255; } return r; }
