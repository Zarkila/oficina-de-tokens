/** PNG de prova, feito ponto a ponto. */
import { crc32, deflateSync } from 'node:zlib';

const pedaco = (nome: string, d: Buffer): Buffer => { const c = Buffer.concat([Buffer.from(nome), d]), r = Buffer.alloc(8); r.writeUInt32BE(d.length, 0); r.writeUInt32BE(crc32(c), 4); return Buffer.concat([r.subarray(0, 4), c, r.subarray(4)]); };
export function figura(w: number, h: number, cor: (x: number, y: number) => readonly [number, number, number, number]): Buffer {
  const cab = Buffer.alloc(13), linhas = Buffer.alloc(h * (w * 4 + 1)); cab.writeUInt32BE(w, 0); cab.writeUInt32BE(h, 4); cab.set([8, 6, 0, 0, 0], 8);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) linhas.set(cor(x, y), y * (w * 4 + 1) + 1 + x * 4); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco('IHDR', cab), pedaco('IDAT', deflateSync(linhas)), pedaco('IEND', Buffer.alloc(0))]);
}
const CORPO = [214, 170, 60, 255] as const, CHIFRE = [240, 236, 210, 255] as const;
/** Uma figura de 800 por 1000 com dois chifres, para passar do aro. `topo`: onde eles acabam; menor que zero, batem na beirada de cima da imagem. */
export const naFigura = (x: number, y: number, topo: number): readonly [number, number, number, number] | null => { const cx = Math.abs(x - 400); if (y > topo && y < 330 && Math.abs(cx - (120 + (330 - y) * 0.45)) < 8 + (y - topo) * 0.12) return CHIFRE; return Math.hypot(cx / 210, (y - 620) / 340) < 1 ? CORPO : null; };
