/** Faz as contas pesadas de imagem fora da tela principal (Web Worker), para o Foundry não travar. Tirado do trabalhador do Iluminura, só com o que os tokens usam. */
import { afinar, aneisDe, contornoDe, separar, separarPelosRiscos, simplificar, sugerir } from './contorno.ts';
import { LADO_DO_RECORTE } from './medidas.ts';
import type { Risco } from '../modelo/tipos.ts';
import { lerMoldura, medirAro, pintarMoldura, separarMoldura, type Base, type Conferida, type Separada } from './recorte-moldura.ts';
import { limiarDoPapel, prepararRecorte, temFundoBranco, temTransparencia, tirarFundoBranco } from './recorte.ts';

export type Pedido =
  | { /** tira o fundo branco e devolve a arte neste tamanho */ tipo: 'branco'; chave: string; blob: Blob; w: number; h: number }
  | { /** separa a criatura do fundo: sozinho, ou com as correções do mestre */ tipo: 'separar'; chave: string; blob: Blob; riscos: Risco[]; /** só pelos riscos, sem palpite: é o de "Sair da moldura" */ soRiscos?: true }
  | { /** tira o fundo de uma moldura e acha o furo dela */ tipo: 'moldura'; chave: string; blob: Blob; riscos: Risco[]; firmeza: number; brilho: boolean | null }
  | { tipo: 'analisar'; blob: Blob };
/** `pronta`: a imagem já veio sem fundo. */
export interface MolduraSemFundo extends Conferida { bitmap: ImageBitmap; pronta: boolean; temBrilho: boolean; /** o que vale enquanto a pessoa não escolhe: num fundo pintado, a textura dele passaria por brilho */ manterBrilho: boolean }
export interface Analise { largura: number; altura: number; transparente: boolean; fundoBranco: boolean; cor: string }

const tela = (w: number, h: number): [OffscreenCanvas, OffscreenCanvasRenderingContext2D] => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; return [c, x]; };

/** As últimas artes já sem o fundo branco: a grande e a pequena saem da mesma conta. */
const limpas = new Map<string, OffscreenCanvas>();
async function semBranco(p: Extract<Pedido, { tipo: 'branco' }>): Promise<{ bitmap: ImageBitmap }> {
  let arte = limpas.get(p.chave);
  if (!arte) {
    const b = await createImageBitmap(p.blob), e = Math.min(1, LADO_DO_RECORTE / Math.max(b.width, b.height)), [c, x] = tela(Math.max(1, Math.round(b.width * e)), Math.max(1, Math.round(b.height * e)));
    x.drawImage(b, 0, 0, c.width, c.height); b.close(); const d = x.getImageData(0, 0, c.width, c.height);
    tirarFundoBranco(d.data, c.width, c.height, { vaos: true, tolerancia: 50, preparo: prepararRecorte(d.data, c.width, c.height, limiarDoPapel(50)) }); x.putImageData(d, 0, 0);
    arte = c; limpas.set(p.chave, c); if (limpas.size > 2) limpas.delete(limpas.keys().next().value!);
  }
  const w = Math.max(2, Math.round(p.w)), h = Math.max(2, Math.round(p.h)), [c, x] = tela(w, h), k = Math.max(w / arte.width, h / arte.height), aw = arte.width * k, ah = arte.height * k;
  x.drawImage(arte, -(aw - w) * 0.5, -(ah - h) * 0.5, aw, ah); return { bitmap: c.transferToImageBitmap() };
}

async function analisar(blob: Blob): Promise<Analise> {
  const b = await createImageBitmap(blob), largura = b.width, altura = b.height, e = Math.min(1, 900 / Math.max(largura, altura)), [c, x] = tela(Math.max(1, Math.round(largura * e)), Math.max(1, Math.round(altura * e)));
  x.drawImage(b, 0, 0, c.width, c.height); b.close(); const px = x.getImageData(0, 0, c.width, c.height).data;
  // cor principal: média das cores, pesada pela saturação, sem os quase brancos e os quase pretos
  let r = 0, g = 0, a = 0, s = 0;
  for (let i = 0; i < px.length; i += 16) { const m = Math.max(px[i]!, px[i + 1]!, px[i + 2]!), n = Math.min(px[i]!, px[i + 1]!, px[i + 2]!); if (px[i + 3]! < 128 || n > 225 || m < 40) continue; const q = ((m - n) / m) ** 2 * m + 0.5; r += px[i]! * q; g += px[i + 1]! * q; a += px[i + 2]! * q; s += q; }
  const hex = (v: number): string => Math.round(s ? v / s : 120).toString(16).padStart(2, '0');
  const transparente = temTransparencia(px); return { largura, altura, transparente, fundoBranco: !transparente && temFundoBranco(px, c.width, c.height), cor: '#' + hex(r) + hex(g) + hex(a) };
}

/** A última arte aberta para separar, com o que já foi achado nela: os riscos seguintes são da mesma. */
let separando: { chave: string; pequena: ImageData; grande: ImageData; palpites: Map<string, Uint8Array>; corte: { chave: string; v: Float32Array } | null } | null = null;
/** O contorno depois do pincel exato. A conta comum joga fora os pedacinhos soltos, que são sujeira; os que o mestre pintou ficam, por menores que sejam. `tinta`: onde o pincel passou. */
function contornoExato(v: Float32Array, W: number, H: number, tinta: Uint8ClampedArray): number[][] {
  const area = (a: readonly number[]): number => { let s = 0; for (let i = 0, n = a.length; i < n; i += 2) s += a[i]! * a[(i + 3) % n]! - a[(i + 2) % n]! * a[i + 1]!; return Math.abs(s / 2); }, pintado = (a: readonly number[]): boolean => { for (let i = 0; i < a.length; i += 2) { const x = Math.max(0, Math.min(W - 1, Math.round(a[i]!))), y = Math.max(0, Math.min(H - 1, Math.round(a[i + 1]!))); if (tinta[(y * W + x) * 4 + 3]) return true; } return false; };
  let l = aneisDe(v, W, H).map((a) => ({ a, n: area(a) })).filter(({ a, n }) => n > W * H * 0.0004 || (n > 0.3 && pintado(a))); if (l.length > 600) l = l.sort((p, q) => q.n - p.n).slice(0, 600);
  return l.map(({ a, n }) => simplificar(a, n > W * H * 0.0004 ? 0.7 : 0.25)).filter((a) => a.length >= 6).map((a) => a.map((v, i) => Math.round(((v + 0.5) / (i % 2 ? H : W)) * 1e4) / 1e4));
}
/** Pinta os riscos numa tela deste tamanho: verde no que fica, vermelho no que sai. `soExatos`: só os do pincel exato; um risco comum feito depois, por cima deles, apaga o que eles pintaram ali. */
function riscar(riscos: readonly Risco[], w: number, h: number, menor: number, soExatos = false): Uint8ClampedArray {
  const x = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!; x.lineCap = x.lineJoin = 'round'; for (const r of riscos) { x.globalCompositeOperation = soExatos && !r.exato ? 'destination-out' : 'source-over'; x.strokeStyle = r.fundo ? '#f00' : '#0f0'; x.lineWidth = Math.max(menor, 2 * r.raio * w); x.beginPath(); x.moveTo(r.pontos[0]! * w, r.pontos[1]! * h); if (r.pontos.length === 2) x.lineTo(r.pontos[0]! * w + 0.01, r.pontos[1]! * h); for (let i = 2; i < r.pontos.length; i += 2) x.lineTo(r.pontos[i]! * w, r.pontos[i + 1]! * h); x.stroke(); } return x.getImageData(0, 0, w, h).data;
}
async function separacao(p: { chave: string; blob: Blob; riscos: Risco[]; soRiscos?: true }): Promise<{ aneis: number[][] }> {
  if (separando?.chave !== p.chave) { const b = await createImageBitmap(p.blob), em = (lado: number): ImageData => { const e = Math.min(1, lado / Math.max(b.width, b.height)), w = Math.max(2, Math.round(b.width * e)), h = Math.max(2, Math.round(b.height * e)), x = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, w, h); return x.getImageData(0, 0, w, h); }; separando = { chave: p.chave, pequena: em(360), grande: em(1080), palpites: new Map(), corte: null }; b.close(); }
  const s = separando!, { pequena: q, grande: g } = s, w = q.width, h = q.height, W = g.width, H = g.height, volta = p.riscos.findLast((r) => r.laco), largos = p.riscos.filter((r) => !r.laco && !r.exato), exatos = p.riscos.filter((r) => r.exato), qual = JSON.stringify(volta?.pontos ?? 0), chave = qual + JSON.stringify(largos);
  if (p.soRiscos) { const d = riscar(p.riscos, w, h, 2); return { aneis: contornoDe(afinar(separarPelosRiscos(q.data, w, h, Uint8Array.from({ length: w * h }, (_, i) => (d[i * 4 + 3]! > 128 ? (d[i * 4]! > 128 ? 2 : 1) : 0))), w, h, g.data, W, H), W, H) }; }
  if (s.corte?.chave !== chave) {
    let laco: Uint8Array | null = null; if (volta) { const x = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!; x.beginPath(); for (let i = 0; i < volta.pontos.length; i += 2) x.lineTo(volta.pontos[i]! * w, volta.pontos[i + 1]! * h); x.fill(); const d = x.getImageData(0, 0, w, h).data; laco = Uint8Array.from({ length: w * h }, (_, i) => (d[i * 4 + 3]! > 128 ? 1 : 0)); }
    let base = s.palpites.get(qual); if (!base) { base = sugerir(q.data, w, h, laco); s.palpites.set(qual, base); if (s.palpites.size > 6) s.palpites.delete(s.palpites.keys().next().value!); }
    let f = base; if (largos.length) { const d = riscar(largos, w, h, 2); f = separar(q.data, w, h, Uint8Array.from({ length: w * h }, (_, i) => (d[i * 4 + 3]! > 128 ? (d[i * 4]! > 128 ? 2 : 1) : 0)), base, laco); } s.corte = { chave, v: afinar(f, w, h, g.data, W, H) };
  }
  if (!exatos.length) return { aneis: contornoDe(s.corte.v, W, H) }; const d = riscar(p.riscos.filter((r) => !r.laco), W, H, 1, true);
  return { aneis: contornoExato(s.corte.v.map((x, i) => { const a = d[i * 4 + 3]! / 255; return a ? x * (1 - a) + (d[i * 4 + 1]! > d[i * 4]! ? a : 0) : x; }), W, H, d) };
}

/** A última moldura aberta no preparo. A parte demorada é feita uma vez só: os riscos seguintes partem dela. */
let preparando: { chave: string; base: Base; corte: { chave: string; s: Separada } | null } | null = null;
/** O lado maior com que uma moldura é preparada: sobra para um token de 1024. */
const LADO_DA_MOLDURA = 1280;
async function semFundoDaMoldura(p: Extract<Pedido, { tipo: 'moldura' }>): Promise<MolduraSemFundo> {
  if (preparando?.chave !== p.chave) { const b = await createImageBitmap(p.blob), e = Math.min(1, LADO_DA_MOLDURA / Math.max(b.width, b.height)), w = Math.max(8, Math.round(b.width * e)), h = Math.max(8, Math.round(b.height * e)), [, x] = tela(w, h); x.drawImage(b, 0, 0, w, h); b.close(); preparando = { chave: p.chave, base: lerMoldura(x.getImageData(0, 0, w, h).data, w, h), corte: null }; }
  const q = preparando!, { base } = q, { w, h } = base, largos = base.pronta ? [] : p.riscos.filter((r) => !r.exato), exatos = p.riscos.some((r) => base.pronta || r.exato), chave = p.firmeza + JSON.stringify([largos, p.brilho]);
  if (!base.pronta && q.corte?.chave !== chave) { const { l, a } = base, d = largos.length ? riscar(largos, l, a, 2) : null; q.corte = { chave, s: separarMoldura(base, p.firmeza, d && Uint8Array.from({ length: l * a }, (_, i) => (d[i * 4 + 3]! > 128 ? (d[i * 4]! > 128 ? 2 : 1) : 0)), p.brilho === true) }; }
  const s = base.pronta ? null : q.corte!.s, manterBrilho = !!s?.temBrilho && base.fundo.erro < 0.01, px = pintarMoldura(base, s, p.brilho ?? manterBrilho, exatos ? riscar(base.pronta ? p.riscos.map((r) => ({ ...r, exato: true as const })) : p.riscos, w, h, 1, true) : null), [c, x] = tela(w, h); x.putImageData(new ImageData(px as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
  return { ...medirAro(px, w, h), bitmap: c.transferToImageBitmap(), pronta: base.pronta, temBrilho: !!s?.temBrilho, manterBrilho };
}

let fila: Promise<unknown> = Promise.resolve();
self.onmessage = (ev: MessageEvent<{ n: number; pedido: Pedido }>) => {
  const { n, pedido: p } = ev.data;
  fila = fila.then(async () => {
    try { const r = p.tipo === 'branco' ? await semBranco(p) : p.tipo === 'separar' ? await separacao(p) : p.tipo === 'moldura' ? await semFundoDaMoldura(p) : await analisar(p.blob); (self as unknown as Worker).postMessage({ n, r }, 'bitmap' in r ? [r.bitmap] : []); }
    catch (e) { (self as unknown as Worker).postMessage({ n, erro: String(e) }); }
  });
};
