/** Desenha tokens e molduras numa tela. As contas estão em modelo/token.ts. A mesma função desenha a janela de ajuste e o arquivo que vai para o Foundry. */
import { ARO, dentroDoAro, escalaDaArte, medirMoldura, SAI, type Medida } from '../modelo/token.ts';
import { aneisDe, simplificar } from './contorno.ts';
import { caminhoDe, type Mascara } from './fora.ts';
import type { Encaixe } from '../modelo/moldura.ts';
import type { Token } from '../modelo/tipos.ts';

type Tela = OffscreenCanvasRenderingContext2D;
const tela = (w: number, h = w): [OffscreenCanvas, Tela] => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: false })!; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; return [c, x]; };
const alfaDe = (x: Tela, w: number, h: number): Uint8Array => { const px = x.getImageData(0, 0, w, h).data, r = new Uint8Array(w * h); for (let i = 0; i < r.length; i++) r[i] = px[i * 4 + 3]!; return r; };
const rgb = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Mistura duas cores "#rrggbb". */
export const mistura = (a: string, b: string, k: number): string => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i]! - v) * k).toString(16).padStart(2, '0')).join(''); };

/** O aro simples: um anel de metal na cor que o mestre escolher, desenhado na hora. Não vem de arquivo nenhum. */
export function aroSimples(cor: string, lado = 1024): ImageBitmap {
  const [c, x] = tela(lado), m = lado / 2, fora = lado * 0.485, dentro = lado * 0.415, anel = (r0: number, r1: number, tinta: string | CanvasGradient): void => { x.beginPath(); for (const r of [r1, r0]) { x.moveTo(m + r, m); x.arc(m, m, r, 0, Math.PI * 2); } x.fillStyle = tinta; x.fill('evenodd'); };
  const g = x.createLinearGradient(lado * 0.16, lado * 0.1, lado * 0.84, lado * 0.9), claro = mistura(cor, '#ffe9bd', 0.62), escuro = mistura(cor, '#140b06', 0.62); g.addColorStop(0, claro); g.addColorStop(0.42, cor); g.addColorStop(1, escuro); anel(dentro, fora, g);
  const v = x.createLinearGradient(lado * 0.84, lado * 0.9, lado * 0.16, lado * 0.1); v.addColorStop(0, claro); v.addColorStop(0.5, cor); v.addColorStop(1, escuro); anel(dentro, dentro + lado * 0.017, v); // o chanfro de dentro pega a luz do outro lado
  const risca = mistura(cor, '#120904', 0.8); anel(fora - lado * 0.006, fora, risca); anel(dentro - lado * 0.003, dentro + lado * 0.003, risca); anel(dentro + lado * 0.0165, dentro + lado * 0.0195, risca);
  const s = x.createRadialGradient(m, m, dentro * 0.93, m, m, dentro); s.addColorStop(0, 'rgba(10,6,3,0)'); s.addColorStop(1, 'rgba(10,6,3,.62)'); anel(dentro * 0.93, dentro, s); return c.transferToImageBitmap();
}

/** Uma moldura pronta para usar em qualquer tamanho. */
export class Moldura {
  readonly medida: Medida; private b: ImageBitmap; private feitas = new Map<number, { aro: OffscreenCanvas; mascara: OffscreenCanvas }>();
  /** Só nas que passaram pelo preparo: até onde a arte vai por baixo do aro, em partes do lado do token, e até onde os enfeites chegam, contando do meio dele. */
  private disco: number | null = null; readonly alcance: number;
  private constructor(b: ImageBitmap, medida: Medida, disco: number | null = null, alcance = 0.5) { this.b = b; this.medida = medida; this.disco = disco; this.alcance = alcance; }
  /** `null`: a imagem não tem um furo fechado no meio. Com `e`, o furo e o tamanho são os do preparo, e não se mede nada. */
  static de(b: ImageBitmap, e: Encaixe | null = null): Moldura | null {
    if (e) { const W = b.width; return new Moldura(b, { furo: { x: e.x * W, y: e.y * W, d: e.d * W }, alcance: (e.lado * W * ARO) / 2, limiar: 128 }, e.disco / e.lado, Math.min(SAI / 2, e.alcance / e.lado)); }
    const e1 = Math.min(1, 1024 / Math.max(b.width, b.height)), w = Math.max(1, Math.round(b.width * e1)), h = Math.max(1, Math.round(b.height * e1)), [, x] = tela(w, h); x.drawImage(b, 0, 0, w, h); const m = medirMoldura(alfaDe(x, w, h), w, h); return m && new Moldura(b, { furo: { x: m.furo.x / e1, y: m.furo.y / e1, d: m.furo.d / e1 }, alcance: m.alcance / e1, limiar: m.limiar });
  }
  /** A largura do furo, em partes do lado do token. O meio dele é sempre o meio do token. */
  get furo(): number { return (this.medida.furo.d * ARO) / 2 / this.medida.alcance; }
  /** Os enfeites passam do quadrado: o token precisa da imagem maior, a mesma de quem sai da moldura. */
  get passa(): boolean { return this.alcance > 0.503; }
  /** A volta de fora do aro, em partes do lado do token, contada do meio dele. */
  private volta: Path2D | null = null;
  get contorno(): Path2D { if (!this.volta) { const n = 256, q = this.passa ? SAI : 1, [, x] = tela(n); x.drawImage(this.em(512).mascara, 0, 0, n, n); this.volta = caminhoDe(aneisDe(Float32Array.from(alfaDe(x, n, n), (v) => v / 255), n, n).map((a) => simplificar(a, 0.35).map((v) => ((v + 0.5) / n - 0.5) * q)), 1, 1); } return this.volta; }
  /** A moldura inteira numa imagem pequena, com os enfeites, para a lista. */
  miniatura(c: HTMLCanvasElement, n: number): void { const x = c.getContext('2d')!, s = (n * ARO) / 2 / this.medida.alcance / Math.max(1, this.alcance * 2); c.width = c.height = n; x.imageSmoothingQuality = 'high'; x.drawImage(this.b, n / 2 - this.medida.furo.x * s, n / 2 - this.medida.furo.y * s, this.b.width * s, this.b.height * s); }
  /** Solta a memória da imagem. Depois disto ela não desenha mais. */
  soltar(): void { this.b.close(); this.feitas.clear(); }
  /** O aro e o lugar da arte num token deste lado. Se os enfeites passam do quadrado, as duas imagens têm a folga em volta. */
  em(lado: number): { aro: OffscreenCanvas; mascara: OffscreenCanvas } {
    let r = this.feitas.get(lado); if (r) return r; const s = (lado * ARO) / 2 / this.medida.alcance, n = this.passa ? lado * SAI : lado, [aro, x] = tela(n); x.drawImage(this.b, n / 2 - this.medida.furo.x * s, n / 2 - this.medida.furo.y * s, this.b.width * s, this.b.height * s);
    let mascara: OffscreenCanvas; if (this.disco !== null) mascara = this.lugarDaArte(aro, n, lado);
    else { const d = dentroDoAro(alfaDe(x, lado, lado), lado, lado, this.medida.limiar), [c, y] = tela(lado), px = new ImageData(lado, lado); for (let i = 0; i < d.length; i++) px.data[i * 4 + 3] = d[i]!; y.putImageData(px, 0, 0); mascara = c; }
    r = { aro, mascara }; if (this.feitas.size > 3) this.feitas.delete(this.feitas.keys().next().value!); this.feitas.set(lado, r); return r;
  }
  /** Numa moldura preparada, a arte vai até o meio do aro, e não até a volta de fora: por trás de uma alça de lanterna, ou de um laço de fumaça, aparece o mapa. Num aro com falha, ela acaba no furo. */
  private lugarDaArte(aro: OffscreenCanvas, n: number, lado: number): OffscreenCanvas {
    const p = Math.min(n, 1024), k = p / n, [c, y] = tela(p); y.drawImage(aro, 0, 0, p, p); const a = alfaDe(y, p, p), m = Math.floor(p / 2) * p + Math.floor(p / 2); let d: Uint8Array | null = null; for (const limiar of [200, 140, 80, 30]) { const q = dentroDoAro(a, p, p, limiar); if (q[m]) { d = q; break; } }
    const R = (d ? this.disco! : Math.min(this.disco!, (this.furo / 2) * 1.01)) * lado * k, px = new ImageData(p, p); for (let i = 0; i < p * p; i++) { const u = i % p, v = Math.max(0, Math.min(1, R - Math.hypot(u + 0.5 - p / 2, (i - u) / p + 0.5 - p / 2) + 0.5)); px.data[i * 4 + 3] = d ? v * d[i]! : v * 255; } y.putImageData(px, 0, 0); if (p === n) return c; const [g, z] = tela(n); z.drawImage(c, 0, 0, n, n); return g;
  }
}
/** Uma arte aberta. `largura` e `altura` são as do arquivo, e a imagem pode ter sido aberta menor. */
export interface Arte { b: ImageBitmap; largura: number; altura: number; cor: string }
export const corDoFundo = (t: Token, cor: string): string => (t.fundo === 'auto' ? mistura(cor, '#1a120c', 0.45) : t.fundo);

/** Só a arte, no lugar em que ela fica num token deste lado, com o meio em (0, 0). */
export function porArte(x: Tela | CanvasRenderingContext2D, t: Token, a: Arte, d: number, no: CanvasImageSource = a.b): void { const k = escalaDaArte(t, a, d); x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.translate(t.x * d, t.y * d); x.rotate((t.giro * Math.PI) / 180); x.drawImage(no, (-a.largura * k) / 2, (-a.altura * k) / 2, a.largura * k, a.altura * k); x.restore(); }
/** O token inteiro numa tela, com o meio em (cx, cy) e o aro ocupando `lado`: o fundo, a arte cortada pelo aro, o aro e, por cima dele, o que o mestre soltou. `rapido`: serve para a tela, em qualquer zoom, sem refazer a moldura. */
export function pintarToken(z: Tela | CanvasRenderingContext2D, w: number, h: number, cx: number, cy: number, lado: number, t: Token, a: Arte | null, m: Moldura, sai: Mascara | null = null, rapido = false): void {
  const { aro, mascara } = m.em(rapido ? (lado > 520 ? 1024 : 512) : lado), d = m.furo * lado, L = m.passa ? lado * SAI : lado, x0 = cx - L / 2, y0 = cy - L / 2, cor = corDoFundo(t, a?.cor ?? '#5a4636'), [c, x] = tela(w, h), arte = (y: Tela, no?: CanvasImageSource): void => { y.save(); y.translate(cx, cy); porArte(y, t, a!, d, no); y.restore(); };
  if (a) { arte(x); if (sai) { x.globalCompositeOperation = 'destination-out'; arte(x, sai.some); } } const g = x.createRadialGradient(cx, cy - lado / 2 + lado * 0.42, 0, cx, cy, lado / 2); g.addColorStop(0, mistura(cor, '#fff3dc', 0.16)); g.addColorStop(1, mistura(cor, '#0d0805', 0.42)); x.globalCompositeOperation = 'destination-over'; x.fillStyle = g; x.fillRect(x0, y0, L, L);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(mascara, x0, y0, L, L); z.drawImage(c, 0, 0); z.drawImage(aro, x0, y0, L, L); if (!a || !sai) return; const [f, y] = tela(w, h); arte(y); y.globalCompositeOperation = 'destination-in'; arte(y, sai.frente); z.drawImage(f, 0, 0);
}
/** O token pronto para virar arquivo. `folga`: com o espaço em volta de quem sai da moldura; quando são os enfeites dela que passam do quadrado, ele vem sempre. */
export function desenharToken(lado: number, t: Token, a: Arte | null, m: Moldura, sai: Mascara | null = null, folga = false): OffscreenCanvas { const n = folga || m.passa ? lado * SAI : lado, [c, x] = tela(n); pintarToken(x, n, n, n / 2, n / 2, lado, t, a, m, sai); return c; }
