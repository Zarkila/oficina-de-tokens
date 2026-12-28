/** Abre artes e molduras uma vez só, para a janela e para o arquivo do token. */
import { lerArte, lerMoldura } from '../foundry/arquivos.ts';
import { t } from '../idiomas/idioma.ts';
import { saiDaMoldura, SIMPLES } from '../modelo/token.ts';
import type { ArquivoDeImagem, Fora, Risco, Token } from '../modelo/tipos.ts';
import { figuraDoContorno, Mascara } from '../visual/fora.ts';
import { LADO_DO_RECORTE, LADO_MAXIMO } from '../visual/medidas.ts';
import { pedir } from '../visual/oficina.ts';
import { aroSimples, Moldura, type Arte } from '../visual/token.ts';

// ------------------------------------------------ molduras
const prontas = new Map<string, Promise<Moldura | null>>();
/** `null`: o arquivo dela não está mais no Foundry. */
export function molduraDe(id: string, aro: string): Promise<Moldura | null> {
  const k = id === SIMPLES ? `${id}/${aro}` : id; let p = prontas.get(k); if (p) return p;
  p = id === SIMPLES ? Promise.resolve(Moldura.de(aroSimples(aro))) : lerMoldura(id).catch(() => null).then((m) => { if (!m) prontas.delete(k); return m; });
  prontas.set(k, p); if (prontas.size > 40) prontas.delete(prontas.keys().next().value!); return p;
}

// ------------------------------------------------ artes
/** Mede a imagem e descobre se ela tem fundo branco ou transparente. */
export async function conhecer(arquivo: string, nome: string): Promise<ArquivoDeImagem> {
  const blob = await lerArte(arquivo); try { return { arquivo, nome, ...(await pedir({ tipo: 'analisar', blob })) }; } catch { throw new Error(t('erro.nao-e-imagem', { arquivo: nome })); }
}
async function abrirArte(a: ArquivoDeImagem, recorte: boolean, maximo: number): Promise<Arte> {
  const e = Math.min(1, maximo / Math.max(a.largura, a.altura)), w = Math.max(1, Math.round(a.largura * e)), h = Math.max(1, Math.round(a.altura * e)), blob = await lerArte(a.arquivo);
  const b = recorte ? (await pedir({ tipo: 'branco', chave: a.arquivo, blob, w, h })).bitmap : e < 1 ? await createImageBitmap(blob, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }) : await createImageBitmap(blob);
  return { b, largura: a.largura, altura: a.altura, cor: a.cor };
}
/** As artes abertas. Uma grande ocupa uns 30 MB: só as últimas ficam. */
const artes = new Map<string, Promise<Arte>>();
export function arteDe(a: ArquivoDeImagem, recorte = false): Promise<Arte> {
  const k = `${a.arquivo}/${recorte}`; let p = artes.get(k); if (p) { artes.delete(k); artes.set(k, p); return p; }
  p = abrirArte(a, recorte, recorte ? LADO_DO_RECORTE : LADO_MAXIMO); p.catch(() => artes.delete(k)); artes.set(k, p); while (artes.size > 4) artes.delete(artes.keys().next().value!); return p;
}
/** A mesma arte em tamanho pequeno, para as amostras. */
const pequenas = new Map<string, Promise<Arte>>();
function artePequena(a: ArquivoDeImagem, recorte = false): Promise<Arte> {
  const k = `${a.arquivo}/${recorte}`; let p = pequenas.get(k); if (p) return p;
  p = abrirArte(a, recorte, Math.min(560, (260 * Math.max(a.largura, a.altura)) / Math.min(a.largura, a.altura))); p.catch(() => pequenas.delete(k)); pequenas.set(k, p); if (pequenas.size > 20) pequenas.delete(pequenas.keys().next().value!); return p;
}
/** As artes já sem o fundo, por contorno. */
const limpas = new Map<number[][], Promise<Arte>>();
/** Solta a memória quando a última janela fecha. */
export function esquecerArtes(): void { artes.clear(); pequenas.clear(); limpas.clear(); prontas.clear(); aberta = null; }
/** A arte deste token, como ela aparece nele. */
export function figuraDe(k: Token, a: ArquivoDeImagem, pequena = false): Promise<Arte> {
  const inteira = (pequena ? artePequena : arteDe)(a, k.recorte); if (!k.semFundo) return inteira; const { aneis } = k.semFundo; if (pequena) return inteira.then((x) => soAFigura(x, aneis));
  let p = limpas.get(aneis); if (p) { limpas.delete(aneis); limpas.set(aneis, p); return p; } p = inteira.then((x) => soAFigura(x, aneis)); p.catch(() => limpas.delete(aneis)); limpas.set(aneis, p); while (limpas.size > 2) limpas.delete(limpas.keys().next().value!); return p;
}
/** A arte só com o que está dentro do contorno. */
export function soAFigura(a: Arte, aneis: number[][]): Arte { const { width: w, height: h } = a.b, c = new OffscreenCanvas(w, h), x = c.getContext('2d')!; x.drawImage(a.b, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(figuraDoContorno(aneis, w, h), 0, 0); return { ...a, b: c.transferToImageBitmap() }; }

// ------------------------------------------------ o que sai da moldura
/** O lado maior da máscara do que sai da moldura: sobra para um token de 1024. */
export const LADO_DA_MASCARA = 1400;
/** O que sai da moldura, numa máscara pequena, para as amostras. */
const miudas = new WeakMap<Fora, Mascara>();
export function saidaPequena(k: Token, a: { largura: number; altura: number }): Mascara | null { if (!k.fora || !saiDaMoldura(k)) return null; let m = miudas.get(k.fora); if (!m) { m = new Mascara(a, 420).por(k.fora); miudas.set(k.fora, m); } return m; }
/** Acha o contorno da criatura: sozinho, se não há riscos, ou com as correções do mestre. A arte aberta fica no trabalhador, para os riscos seguintes. */
let aberta: { arquivo: string; blob: Blob } | null = null;
export async function separarDoFundo(a: ArquivoDeImagem, riscos: Risco[]): Promise<number[][]> { const q = aberta?.arquivo === a.arquivo ? aberta : (aberta = { arquivo: a.arquivo, blob: await lerArte(a.arquivo) }); return (await pedir({ tipo: 'separar', chave: a.arquivo, blob: q.blob, riscos })).aneis; }
/** O contorno de "Sair da moldura", só pelos riscos do mestre. Vale a arte como está no token: o fundo que já saiu não conta. */
const riscaveis = new WeakMap<Arte, { chave: string; blob: Promise<Blob> }>(); let quantas = 0;
export async function contornoPelosRiscos(a: Arte, riscos: Risco[]): Promise<number[][]> {
  let r = riscaveis.get(a); if (!r) { const e = Math.min(1, 1080 / Math.max(a.b.width, a.b.height)), c = new OffscreenCanvas(Math.max(2, Math.round(a.b.width * e)), Math.max(2, Math.round(a.b.height * e))), x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(a.b, 0, 0, c.width, c.height); r = { chave: `riscos/${++quantas}`, blob: c.convertToBlob() }; riscaveis.set(a, r); }
  return (await pedir({ tipo: 'separar', chave: r.chave, blob: await r.blob, riscos, soRiscos: true })).aneis;
}
