/** Do recorte até o arquivo da moldura. Serve à tela de preparo e à ferramenta que prepara as que vêm com o módulo. */
import { comPreparo, type Encaixe, type Preparo } from '../modelo/moldura.ts';

/** Só a parte da imagem em que há alguma coisa, com o preparo dentro do arquivo. `null`: não sobrou nada nela. */
export async function montarMoldura(pronta: ImageBitmap, e: Encaixe, de?: Preparo['de']): Promise<Blob | null> {
  const W = pronta.width, H = pronta.height, c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(pronta, 0, 0); const px = x.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1, alcance = 0;
  for (let i = 0; i < W * H; i++) { const a = px[i * 4 + 3]!; if (a < 6) continue; const u = i % W, v = (i - u) / W; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; if (a > 24) alcance = Math.max(alcance, Math.abs(u + 0.5 - e.x * W), Math.abs(v + 0.5 - e.y * W)); } if (x1 < 0) return null;
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); const w = Math.min(W, x1 + 3) - x0, h = Math.min(H, y1 + 3) - y0, k = W / w, s = new OffscreenCanvas(w, h); s.getContext('2d')!.drawImage(c, -x0, -y0);
  return comPreparo(await s.convertToBlob({ type: 'image/webp', quality: 0.92 }), { versao: 1, encaixe: { x: (e.x * W - x0) / w, y: (e.y * W - y0) / w, d: e.d * k, lado: e.lado * k, disco: e.disco * k, alcance: alcance / w }, ...(de && { de }) });
}
