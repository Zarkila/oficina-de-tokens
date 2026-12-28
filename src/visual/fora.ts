/** A parte da arte que passa por cima do aro. O mestre pinta duas máscaras, presas à arte: `frente` (o que cobre a moldura) e `some` (o que ele apagou). A imagem original nunca muda. */
import { escalaDaArte, SAI } from '../modelo/token.ts';
import type { Fora, Pincelada, Token } from '../modelo/tipos.ts';

type Tela = OffscreenCanvasRenderingContext2D;
const nova = (w: number, h: number): [OffscreenCanvas, Tela] => { const c = new OffscreenCanvas(w, h); return [c, c.getContext('2d')!]; };
/** O traço de um pincel. Só mexe no pedaço tocado: com muitas pinceladas, é o que mantém tudo rápido. */
function traco(x: Tela, p: Pincelada, w: number, h: number, como: GlobalCompositeOperation): void {
  const r = Math.max(0.4, p.raio * w), borrao = Math.max(0.5, (r * p.suave) / 180), larga = 2 * r * (1 - p.suave / 260), sobra = larga / 2 + borrao * 3 + 2, X = (i: number): number => p.pontos[i]! * w, Y = (i: number): number => p.pontos[i + 1]! * h; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < p.pontos.length; i += 2) { x0 = Math.min(x0, X(i)); x1 = Math.max(x1, X(i)); y0 = Math.min(y0, Y(i)); y1 = Math.max(y1, Y(i)); }
  x.save(); x.beginPath(); x.rect(Math.floor(x0 - sobra), Math.floor(y0 - sobra), Math.ceil(x1 - x0 + 2 * sobra) + 1, Math.ceil(y1 - y0 + 2 * sobra) + 1); x.clip(); x.globalCompositeOperation = como; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#000'; x.filter = `blur(${borrao}px)`; x.lineWidth = larga; x.beginPath(); x.moveTo(X(0), Y(0)); if (p.pontos.length === 2) x.lineTo(X(0) + 0.01, Y(0)); for (let i = 2; i < p.pontos.length; i += 2) x.lineTo(X(i), Y(i)); x.stroke(); x.restore();
}
/** Os anéis do contorno, prontos para pintar. */
export function caminhoDe(aneis: readonly (readonly number[])[], w: number, h: number): Path2D { const c = new Path2D(); for (const a of aneis) { a.forEach((_, i) => { if (i % 2) return; if (i) c.lineTo(a[i]! * w, a[i + 1]! * h); else c.moveTo(a[0]! * w, a[1]! * h); }); c.closePath(); } return c; }

/** A criatura cheia, sem o fundo. Um fio para dentro da beirada: a cor do fundo que ficou nela não vem junto. */
export function figuraDoContorno(aneis: readonly (readonly number[])[], w: number, h: number): OffscreenCanvas { const [c, x] = nova(w, h), p = caminhoDe(aneis, w, h), e = Math.max(0.4, Math.max(w, h) / 1400); x.filter = `blur(${0.7 * e}px)`; x.fill(p, 'evenodd'); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 2.4 * e; x.stroke(p); return c; }

export class Mascara {
  readonly w: number; readonly h: number; readonly frente: OffscreenCanvas; readonly some: OffscreenCanvas; private f: Tela; private s: Tela; private figura: OffscreenCanvas | null = null; private feito: Fora = { pinceladas: [] }; private antes: [OffscreenCanvas, OffscreenCanvas] | null = null; private rascunho: [OffscreenCanvas, Tela] | null = null;
  /** `lado`: o lado maior da máscara, em pontos. */
  constructor(a: { largura: number; altura: number }, lado = 1400) { const e = lado / Math.max(a.largura, a.altura); this.w = Math.max(1, Math.round(a.largura * e)); this.h = Math.max(1, Math.round(a.altura * e)); [this.frente, this.f] = nova(this.w, this.h); [this.some, this.s] = nova(this.w, this.h); }
  private pincelar(p: Pincelada): void {
    if (p.faz === 'frente') { if (p.dentro && this.figura) { const [c, x] = (this.rascunho ??= nova(this.w, this.h)); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, this.w, this.h); traco(x, p, this.w, this.h, 'source-over'); x.globalCompositeOperation = 'destination-in'; x.drawImage(this.figura, 0, 0); this.f.drawImage(c, 0, 0); } else traco(this.f, p, this.w, this.h, 'source-over'); traco(this.s, p, this.w, this.h, 'destination-out'); return; }
    traco(this.f, p, this.w, this.h, 'destination-out'); traco(this.s, p, this.w, this.h, p.faz === 'apaga' ? 'source-over' : 'destination-out');
  }
  private volta(): void { if (!this.antes) return; for (const [x, c] of [[this.f, this.antes[0]], [this.s, this.antes[1]]] as const) { x.clearRect(0, 0, this.w, this.h); x.drawImage(c, 0, 0); } }
  /** Deixa a máscara igual ao que está guardado. Se só entraram pinceladas novas, pinta só elas. */
  por(q: Fora | undefined): this {
    const n = q ?? { pinceladas: [] }, v = this.feito; this.volta(); this.antes = null; if (n === v) return this;
    if (n.contorno !== v.contorno) { this.figura = null; if (n.contorno) { this.figura = figuraDoContorno(n.contorno.aneis, this.w, this.h); } }
    const soma = n.linha === v.linha && n.contorno === v.contorno && v.pinceladas.length <= n.pinceladas.length && v.pinceladas.every((p, i) => p === n.pinceladas[i]);
    if (!soma) { this.f.clearRect(0, 0, this.w, this.h); this.s.clearRect(0, 0, this.w, this.h); if (n.linha) { const x = this.f, g = n.linha, folga = this.w * 0.006, muito = this.w + this.h; x.save(); x.translate(g.x * this.w, g.y * this.h); x.rotate((g.giro * Math.PI) / 180); const t = x.createLinearGradient(0, -folga, 0, folga); t.addColorStop(0, '#000'); t.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = t; x.fillRect(-muito, -2 * muito, 2 * muito, 2 * muito + folga); x.restore(); if (this.figura) { x.globalCompositeOperation = 'destination-in'; x.drawImage(this.figura, 0, 0); x.globalCompositeOperation = 'source-over'; } } }
    for (const p of soma ? n.pinceladas.slice(v.pinceladas.length) : n.pinceladas) this.pincelar(p); this.feito = n; return this;
  }
  /** A pincelada que ainda está sendo feita: aparece na hora, e a próxima chamada a refaz inteira. */
  viva(p: Pincelada): void { if (this.antes) this.volta(); else this.antes = [this.frente, this.some].map((c) => { const [d, x] = nova(this.w, this.h); x.drawImage(c, 0, 0); return d; }) as [OffscreenCanvas, OffscreenCanvas]; this.pincelar(p); }
}

/** `cortada`: o que sai da moldura está cortado pela beirada da imagem original. `passou`: vai além de até onde o token pode ir. `nada`: nada passa por cima do aro. */
export function avisosDe(t: Token, a: { b: ImageBitmap; largura: number; altura: number }, m: Mascara, furo: number): { cortada: boolean; passou: boolean; nada: boolean } {
  const e = 260 / Math.max(a.largura, a.altura), w = Math.max(2, Math.round(a.largura * e)), h = Math.max(2, Math.round(a.altura * e)), x = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; x.drawImage(a.b, 0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(m.frente, 0, 0, w, h);
  const px = x.getImageData(0, 0, w, h).data, k = escalaDaArte(t, a, furo), g = (t.giro * Math.PI) / 180, c = Math.cos(g), s = Math.sin(g), r = furo * 0.5; let beira = 0, alem = 0, sai = 0;
  for (let i = 0; i < w * h; i++) { if (px[i * 4 + 3]! < 120) continue; const X = i % w, Y = (i - X) / w, u = ((X + 0.5) / w - 0.5) * a.largura * k, v = ((Y + 0.5) / h - 0.5) * a.altura * k, p = u * c - v * s + t.x * furo, q = u * s + v * c + t.y * furo; if (Math.hypot(p, q) < r) continue; sai++; if (!X || !Y || X === w - 1 || Y === h - 1) beira++; if (Math.abs(p) > SAI / 2 || Math.abs(q) > SAI / 2) alem++; } return { cortada: beira >= 4, passou: alem >= 8, nada: sai < 6 };
}
