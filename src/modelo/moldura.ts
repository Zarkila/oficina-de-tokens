/** O preparo de uma moldura: onde fica o furo, que tamanho ela tem no mapa e o que o mestre corrigiu. Vai dentro do próprio arquivo da imagem, depois do fim dela: quem só lê a imagem não nota, e um arquivo nunca se separa do seu ajuste. */
import { ARO, SAI } from './token.ts';
import type { Risco } from './tipos.ts';

/** Tudo em partes da largura da imagem. `x`, `y`, `d`: o furo. `lado`: o quadrado da criatura no mapa. `disco`: até onde a arte vai, por baixo do aro. `alcance`: do meio do furo até o enfeite mais longe. */
export interface Encaixe { x: number; y: number; d: number; lado: number; disco: number; alcance: number }
/** O que o mestre escolheu no recorte. `brilho`: `null` enquanto vale a sugestão. */
export interface Recorte { riscos: Risco[]; firmeza: number; brilho: boolean | null }
/** `original`: a imagem de antes do recorte, na pasta do módulo. `recorte` e `encaixe` valem para ela, e servem para abrir o preparo de novo. */
export interface Preparo { versao: 1; encaixe: Encaixe; de?: { original: string; recorte: Recorte; encaixe: Encaixe | null } }
export const RECORTE_NOVO: Recorte = { riscos: [], firmeza: 0.5, brilho: null };

interface Medidas { x: number; y: number; r: number; fora: number; disco: number; alcance: number }
/** Os limites do tamanho: os enfeites têm de caber na folga da imagem, que é de um quadrado em volta, e o aro não some. */
export const limitesDoLado = (a: Medidas): [number, number] => [Math.max(a.alcance / (SAI / 2), a.fora * 1.5), Math.max(a.alcance * 2.6, a.fora * 4)];
/** O aro ocupa o quadrado da criatura, como o da moldura simples, e os enfeites passam dele. Assim todas as molduras ficam do mesmo tamanho no mapa. */
export const encaixeDe = (a: Medidas): Encaixe => ({ x: a.x, y: a.y, d: a.r * 2, disco: a.disco, alcance: a.alcance, lado: Math.max((a.fora * 2) / ARO, limitesDoLado(a)[0]) });
/** O tamanho em que nada passa do quadrado. */
export const ladoInteiro = (a: Medidas): number => (a.alcance * 2) / ARO;

const FIM = 'OFICINA1';
/** Põe o preparo depois do fim da imagem. */
export function comPreparo(imagem: Blob, p: Preparo): Blob { const texto = new TextEncoder().encode(JSON.stringify(p)), rabo = new Uint8Array(12); new DataView(rabo.buffer).setUint32(0, texto.length); rabo.set(new TextEncoder().encode(FIM), 4); return new Blob([imagem, texto, rabo], { type: imagem.type }); }
/** `null`: é uma imagem comum. */
export function lerPreparo(b: Uint8Array): Preparo | null {
  const n = b.length; if (n < 20 || new TextDecoder().decode(b.subarray(n - 8)) !== FIM) return null; const t = new DataView(b.buffer, b.byteOffset + n - 12, 4).getUint32(0); if (t > n - 12) return null;
  try { const p = JSON.parse(new TextDecoder().decode(b.subarray(n - 12 - t, n - 12))) as Preparo, e = p.encaixe; return p.versao === 1 && [e.x, e.y, e.d, e.lado, e.disco, e.alcance].every((v) => Number.isFinite(v) && v > 0) ? p : null; } catch { return null; }
}
