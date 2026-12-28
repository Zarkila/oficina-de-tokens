/** Abre artes e molduras uma vez só, para a janela e para o arquivo do token. */
import { lerArte, lerMoldura } from '../foundry/arquivos.ts';
import { t } from '../idiomas/idioma.ts';
import { SIMPLES } from '../modelo/token.ts';
import type { ArquivoDeImagem, Token } from '../modelo/tipos.ts';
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
/** Solta a memória quando a última janela fecha. */
export function esquecerArtes(): void { artes.clear(); prontas.clear(); }
/** A arte deste token, como ela aparece nele. */
export const figuraDe = (k: Token, a: ArquivoDeImagem): Promise<Arte> => arteDe(a, k.recorte);
