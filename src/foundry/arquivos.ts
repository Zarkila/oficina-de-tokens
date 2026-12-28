/** Lê e grava nos dados do Foundry. Tudo o que o módulo grava fica numa pasta própria, fora da pasta do módulo: atualizar o módulo não apaga nada. Nunca grava por cima de uma imagem do mestre. */
import { t } from '../idiomas/idioma.ts';
import { marcaDe, nomeDeArquivo } from '../modelo/tipos.ts';
import { Moldura } from '../visual/token.ts';

export const MODULO = 'oficina-de-tokens', PASTA = 'oficina-de-tokens';
type Parte = 'tokens' | 'artes' | 'molduras';
const escolhedor = (): any => foundry.applications.apps.FilePicker.implementation;

/** Só o mestre pode criar pasta no Foundry. Por isso elas são feitas quando ele entra no mundo, e servem para todos. */
export async function prepararPastas(): Promise<void> {
  if (!game.user.isGM) return;
  for (const p of [PASTA, ...['tokens', 'artes', 'molduras'].map((x) => `${PASTA}/${x}`)]) {
    try { await escolhedor().browse('data', p); } catch { try { await escolhedor().createDirectory('data', p); } catch (e) { console.warn('oficina-de-tokens | pasta', p, e); } }
  }
}
async function enviar(parte: Parte, nome: string, blob: Blob): Promise<string> {
  await prepararPastas(); // o mestre pode ter apagado uma delas com o mundo aberto
  const r = await escolhedor().upload('data', `${PASTA}/${parte}`, new File([blob], nome, { type: blob.type }), {}, { notify: false });
  if (!r?.path) throw new Error(t('erro.enviar')); return r.path as string;
}
const bytesDe = async (b: Blob): Promise<Uint8Array> => new Uint8Array(await b.arrayBuffer());

// ------------------------------------------------ artes
/** Artes escolhidas no computador que ainda não foram para o Foundry: só vão quando o token é guardado. */
const novas = new Map<string, File>();
export const ehNova = (arquivo: string): boolean => arquivo.startsWith('novo:');
export async function receber(f: File): Promise<string> { const k = 'novo:' + marcaDe(await bytesDe(f)); novas.set(k, f); return k; }
/** SVG não abre direto numa tela de desenho: vira uma imagem comum, grande. */
async function doSvg(b: Blob): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([b], { type: 'image/svg+xml' }));
  try { const i = new Image(); i.src = url; await i.decode(); const e = 1024 / Math.max(i.naturalWidth || 1024, i.naturalHeight || 1024), c = new OffscreenCanvas(Math.round((i.naturalWidth || 1024) * e), Math.round((i.naturalHeight || 1024) * e)); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); return await c.convertToBlob(); }
  finally { URL.revokeObjectURL(url); }
}
let ultimo: { arquivo: string; blob: Promise<Blob> } | null = null;
/** O conteúdo de uma arte. A última fica à mão, porque a mesma imagem é pedida mais de uma vez seguida. */
export function lerArte(arquivo: string): Promise<Blob> {
  if (ultimo?.arquivo === arquivo) return ultimo.blob;
  const blob = (async (): Promise<Blob> => {
    let b: Blob | undefined = novas.get(arquivo);
    if (!b) { const r = await fetch(arquivo).catch(() => null); if (!r?.ok) throw new Error(t('erro.arte-sumiu')); b = await r.blob(); }
    return /svg/.test(b.type) || /\.svg(\?|$)/i.test(arquivo) ? doSvg(b) : b;
  })();
  ultimo = { arquivo, blob }; blob.catch(() => { if (ultimo?.blob === blob) ultimo = null; }); return blob;
}
/** Põe no Foundry a arte que veio do computador. Devolve o caminho dela. */
export async function guardarArte(arquivo: string): Promise<string> {
  const f = novas.get(arquivo); if (!f) return arquivo; const fim = /\.(png|jpe?g|webp|avif|gif|bmp|svg)$/i.exec(f.name)?.[1]?.toLowerCase() ?? 'png';
  const caminho = await enviar('artes', `${nomeDeArquivo(f.name.replace(/\.\w+$/, ''), 'arte')}-${arquivo.slice(5, 13)}.${fim}`, f); novas.delete(arquivo); return caminho;
}
/** O nome leva a marca do conteúdo: um token novo nunca muda, sem perguntar, a imagem de um que já está num mapa. */
export async function guardarToken(nome: string, blob: Blob): Promise<string> { return enviar('tokens', `${nomeDeArquivo(nome, 'token')}-${marcaDe(await bytesDe(blob))}.${blob.type === 'image/webp' ? 'webp' : 'png'}`, blob); }

// ------------------------------------------------ molduras
export interface MolduraInstalada { id: string; nome: string }
/** O Foundry não deixa um módulo apagar arquivo. "Tirar" só esconde a moldura da lista; o arquivo continua na pasta. */
const TIRADAS = 'molduras-tiradas', tiradas = (): string[] => game.settings.get(MODULO, TIRADAS) ?? [];
export const registrar = (): void => { game.settings.register(MODULO, TIRADAS, { scope: 'world', config: false, type: Array, default: [] }); game.settings.register(MODULO, 'ultima', { scope: 'client', config: false, type: Object, default: {} }); };
export const podeTirarMoldura = (): boolean => game.user.isGM;
const nomeDa = (id: string): string => { const n = decodeURIComponent(id.split('/').at(-1)!).replace(/\.\w+$/, '').replace(/-[A-Za-z0-9]{8}$/, '').replace(/-/g, ' '); return n.charAt(0).toUpperCase() + n.slice(1); };
export async function molduras(): Promise<MolduraInstalada[]> {
  if (!game.user.can('FILES_BROWSE')) return []; const r = await escolhedor().browse('data', `${PASTA}/molduras`).catch(() => null), fora = new Set(tiradas());
  return ((r?.files ?? []) as string[]).filter((f) => /\.(png|webp)$/i.test(f) && !fora.has(f)).map((id) => ({ id, nome: nomeDa(id) })).sort((a, b) => a.nome.localeCompare(b.nome));
}
export async function lerMoldura(id: string): Promise<Moldura | null> { const r = await fetch(id).catch(() => null); return r?.ok ? Moldura.de(await createImageBitmap(await r.blob())) : null; }
/** Confere se a imagem tem um furo fechado antes de guardar. */
export async function instalarMoldura(f: File): Promise<string> {
  const b = await bytesDe(f), png = b[0] === 0x89 && b[1] === 0x50, webp = b[0] === 0x52 && b[8] === 0x57 && b[9] === 0x45; if (!png && !webp) throw new Error(t('erro.moldura'));
  const figura = await createImageBitmap(f).catch(() => null); if (!figura) throw new Error(t('erro.moldura')); if (!Moldura.de(figura)) throw new Error(t('token.moldura.sem-furo'));
  const id = await enviar('molduras', `${nomeDeArquivo(f.name.replace(/\.\w+$/, ''), 'moldura')}-${marcaDe(b).slice(0, 8)}.${png ? 'png' : 'webp'}`, f);
  if (tiradas().includes(id) && podeTirarMoldura()) await game.settings.set(MODULO, TIRADAS, tiradas().filter((x) => x !== id)); return id;
}
export const tirarMoldura = async (id: string): Promise<void> => { await game.settings.set(MODULO, TIRADAS, [...new Set([...tiradas(), id])]); };

/** A moldura do último token guardado neste navegador: os próximos começam com ela. */
export const molduraEmUso = (): { moldura?: string; aro?: string } => game.settings.get(MODULO, 'ultima') ?? {};
export const usouMoldura = (moldura: string, aro: string): void => { void game.settings.set(MODULO, 'ultima', { moldura, aro }); };

// ------------------------------------------------ escolher
/** Abre a janela de arquivos do computador. `null`: a pessoa desistiu. */
export function doComputador(tipos: string): Promise<File | null> { return new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.accept = tipos; i.onchange = () => ok(i.files?.[0] ?? null); i.oncancel = () => ok(null); i.click(); }); }
/** Abre a janela de arquivos do Foundry, na pasta da imagem atual. */
export function doFoundry(atual: string, escolheu: (caminho: string) => void): void { const F = escolhedor(); void new F({ type: 'image', current: /^(https?:|data:|novo:)/.test(atual) ? '' : atual, callback: escolheu }).render({ force: true }); }
export const podeProcurar = (): boolean => game.user.can('FILES_BROWSE');
