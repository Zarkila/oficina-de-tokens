/** As contas do token, sem abrir navegador. Uso: node testes/contas.ts. Quando a pasta do Iluminura está no computador, confere também que as contas de cá dão o mesmo que as de lá. De lá só se lê. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as nosso from '../src/modelo/token.ts';
import { marcaDe, nomeDeArquivo, type ArquivoDeImagem, type Token } from '../src/modelo/tipos.ts';

let falhas = 0; const confere = (nome: string, ok: boolean, extra: unknown = ''): void => { if (!ok) falhas++; console.log(`${ok ? '  ok   ' : ' FALHA '} ${nome}${ok ? '' : ' — ' + JSON.stringify(extra)}`); };
const perto = (a: number, b: number, folga = 1e-9): boolean => Math.abs(a - b) <= folga;
const arte: ArquivoDeImagem = { arquivo: 'a', nome: 'a', largura: 800, altura: 1000, transparente: false, fundoBranco: false, cor: '#806040' }, base: Token = { ...nosso.tokenNovo('a', arte), x: 0.12, y: -0.2, zoom: 1.7, giro: 33 };
/** Um aro num quadro de n pontos, com o meio em (cx, cy). */
const aro = (n: number, cx: number, cy: number, r0: number, r1: number): Uint8Array => Uint8Array.from({ length: n * n }, (_, i) => { const r = Math.hypot((i % n) + 0.5 - cx, Math.floor(i / n) + 0.5 - cy); return r >= r0 && r <= r1 ? 255 : 0; });

const m = nosso.medirMoldura(aro(300, 140, 160, 100, 130), 300, 300);
confere('acha o furo fora do centro', !!m && perto(m.furo.x, 140, 1) && perto(m.furo.y, 160, 1) && perto(m.furo.d, 200, 2) && perto(m.alcance, 130, 1.5), m);
confere('recusa imagem sem furo', nosso.medirMoldura(aro(300, 150, 150, 0, 130), 300, 300) === null); confere('recusa imagem vazia', nosso.medirMoldura(new Uint8Array(90000), 300, 300) === null);
const cortado = aro(300, 150, 150, 100, 130); for (let y = 140; y < 160; y++) for (let x = 0; x < 150; x++) cortado[y * 300 + x] = 0; confere('recusa aro aberto', nosso.medirMoldura(cortado, 300, 300) === null);
const p = nosso.naArte(base, arte, 300, 40, -25), z = nosso.comZoom(base, 3, 40 / 300, -25 / 300), q = nosso.naArte(z, arte, 300, 40, -25); confere('o zoom não tira do lugar o ponto debaixo do mouse', perto(p.x, q.x) && perto(p.y, q.y), [p, q]);
const v = nosso.noToken(base, arte, 300, p.x, p.y); confere('do token para a arte e de volta', perto(v.x, 40, 1e-6) && perto(v.y, -25, 1e-6), v);
const longe = nosso.noFuro({ ...base, x: 99, y: Number.NaN, giro: 190, zoom: 50 }, arte); confere('a arte nunca some de vez', longe.x < 10 && longe.y === 0 && longe.giro === -170 && longe.zoom === nosso.ZOOM.max, longe);
confere('512 até Grande, 1024 de Enorme em diante', [0.5, 1, 2, 3, 4].map(nosso.ladoDoToken).join() === '512,512,512,1024,1024');
confere('avisa quando falta ponto', nosso.ficaBorrado({ ...base, zoom: 6 }, arte, 512, 0.8) && !nosso.ficaBorrado({ ...base, zoom: 1 }, arte, 512, 0.8));
confere('nome de arquivo sem acento nem espaço', nomeDeArquivo('Garça do Pântano!', 'x') === 'garca-do-pantano' && nomeDeArquivo('東京', 'token') === 'token'); const a1 = marcaDe(Uint8Array.of(1, 2, 3)); confere('conteúdo igual, marca igual; diferente, diferente', a1 === marcaDe(Uint8Array.of(1, 2, 3)) && a1 !== marcaDe(Uint8Array.of(1, 2, 4)) && /^[A-Za-z0-9]{16}$/.test(a1));

const DELE = process.env.ILUMINURA ?? join(import.meta.dirname, '../../Iluminura');
if (existsSync(join(DELE, 'src/modelo/token.ts'))) {
  for (const f of ['fora', 'contorno', 'recorte', 'medidas']) confere(`${f}.ts é igual ao do Iluminura`, readFileSync(join(DELE, `src/visual/${f}.ts`), 'utf8') === readFileSync(join(import.meta.dirname, `../src/visual/${f}.ts`), 'utf8'));
  const dele = await import(join(DELE, 'src/modelo/token.ts')) as unknown as typeof nosso, iguais = (nome: string, f: (n: typeof nosso) => unknown): void => { const [a, b] = [f(nosso), f(dele)].map((r) => JSON.stringify(r)); confere(`mesma conta do Iluminura: ${nome}`, a === b, [a, b]); };
  const muitos = Array.from({ length: 200 }, (_, i): Token => ({ ...base, x: Math.sin(i) * 0.8, y: Math.cos(i * 1.7) * 0.8, zoom: 0.3 + ((i * 37) % 57) / 10, giro: ((i * 53) % 360) - 180 }));
  iguais('encaixe', (n) => muitos.map((t) => n.noFuro(t, arte))); iguais('zoom', (n) => muitos.map((t, i) => n.comZoom(t, 1 + (i % 5), 0.2, -0.1))); iguais('escala', (n) => muitos.map((t) => n.escalaDaArte(t, arte, 411))); iguais('lugar na arte', (n) => muitos.map((t) => [n.naArte(t, arte, 411, 30, 60), n.noToken(t, arte, 411, 0.3, 0.8), n.alcanceDa(t, arte, 0.83)]));
  const anel = aro(300, 140, 160, 100, 130); iguais('medida da moldura', (n) => n.medirMoldura(anel, 300, 300)); iguais('parte de dentro do aro', (n) => [...n.dentroDoAro(anel, 300, 300, 250)].join('')); iguais('tamanhos', (n) => [n.ARO, n.SAI, n.ZOOM]);
} else console.log('         (a pasta do Iluminura não está aqui: a comparação com ele não foi feita)');
console.log(falhas ? `${falhas} falha(s)` : 'contas certas'); if (falhas) process.exitCode = 1;
