/** Faz as contas pesadas de imagem fora da tela principal (Web Worker), para o Foundry não travar. Tirado do trabalhador do Iluminura, só com o que os tokens usam. */
import { LADO_DO_RECORTE } from './medidas.ts';
import { limiarDoPapel, prepararRecorte, temFundoBranco, temTransparencia, tirarFundoBranco } from './recorte.ts';

export type Pedido =
  | { /** tira o fundo branco e devolve a arte neste tamanho */ tipo: 'branco'; chave: string; blob: Blob; w: number; h: number }
  | { tipo: 'analisar'; blob: Blob };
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

let fila: Promise<unknown> = Promise.resolve();
self.onmessage = (ev: MessageEvent<{ n: number; pedido: Pedido }>) => {
  const { n, pedido: p } = ev.data;
  fila = fila.then(async () => {
    try { const r = p.tipo === 'branco' ? await semBranco(p) : await analisar(p.blob); (self as unknown as Worker).postMessage({ n, r }, 'bitmap' in r ? [r.bitmap] : []); }
    catch (e) { (self as unknown as Worker).postMessage({ n, erro: String(e) }); }
  });
};
