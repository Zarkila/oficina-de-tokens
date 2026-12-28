/** Um zip simples, só com o que a biblioteca do Node já traz. */
import { crc32, deflateRawSync } from 'node:zlib';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export function zipar(pasta: string, destino: string, dentro: string): void {
  const partes: Buffer[] = [], indice: Buffer[] = []; let onde = 0;
  const arquivos = readdirSync(pasta, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)).sort();
  for (const f of arquivos) {
    const nome = Buffer.from(`${dentro}/${relative(pasta, f).replaceAll('\\', '/')}`), d = readFileSync(f), z = deflateRawSync(d, { level: 9 }), c = Buffer.alloc(26);
    c.writeUInt16LE(20, 0); c.writeUInt16LE(0x0800, 2); c.writeUInt16LE(8, 4); c.writeUInt16LE(0, 6); c.writeUInt16LE(0x5c21, 8); c.writeUInt32LE(crc32(d), 10); c.writeUInt32LE(z.length, 14); c.writeUInt32LE(d.length, 18); c.writeUInt16LE(nome.length, 22);
    const i = Buffer.alloc(46); i.writeUInt32LE(0x02014b50, 0); i.writeUInt16LE(20, 4); c.copy(i, 6, 0, 26); i.writeUInt32LE(onde, 42); indice.push(i, nome);
    const cab = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), c, nome, z]); partes.push(cab); onde += cab.length;
  }
  const meio = Buffer.concat(indice), fim = Buffer.alloc(22); fim.writeUInt32LE(0x06054b50, 0); fim.writeUInt16LE(arquivos.length, 8); fim.writeUInt16LE(arquivos.length, 10); fim.writeUInt32LE(meio.length, 12); fim.writeUInt32LE(onde, 16); writeFileSync(destino, Buffer.concat([...partes, meio, fim]));
}
