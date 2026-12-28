/** Lê e grava nos dados do Foundry. Tudo o que o módulo grava fica numa pasta própria, fora da pasta do módulo: atualizar o módulo não apaga nada. Nunca grava por cima de uma imagem do mestre. */
import { idioma, t } from '../idiomas/idioma.ts';
import { lerPreparo, RECORTE_NOVO, type Encaixe, type Recorte } from '../modelo/moldura.ts';
import { marcaDe } from '../modelo/tipos.ts';
import { montarMoldura } from '../visual/moldura.ts';
import { pedir } from '../visual/oficina.ts';
import { PRONTAS, type Tema } from '../visual/prontas.ts';
import { Moldura } from '../visual/token.ts';
import { arquivosDeMoldura, enviar, escolhedor, MODULO, registrarOpcao } from './ponte.ts';

const DELES = 'molduras-tiradas', MINHAS = 'molduras-que-tirei';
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
  const f = novas.get(arquivo); if (!f) return arquivo; const svg = /svg/.test(f.type) || /\.svg$/i.test(f.name); // um SVG pode trazer código: o mestre só grava por outra pessoa a imagem já desenhada
  const caminho = await enviar('artes', f.name.replace(/\.\w+$/, ''), svg ? game.user.can('FILES_UPLOAD') ? new Blob([f], { type: 'image/svg+xml' }) : await doSvg(f) : f); novas.delete(arquivo); return caminho;
}
/** O nome leva a marca do conteúdo: um token novo nunca muda, sem perguntar, a imagem de um que já está num mapa. */
export const guardarToken = (nome: string, blob: Blob): Promise<string> => enviar('tokens', nome, blob);

// ------------------------------------------------ molduras
export interface MolduraInstalada { id: string; nome: string; /** só nas que vêm com o módulo: o lugar dela na imagem das miniaturas, e o tema */ vez?: number; tema?: Tema }
/** O Foundry não deixa um módulo apagar arquivo. "Tirar" só esconde a moldura da lista; o arquivo continua na pasta. O mestre tira da lista de todos; um jogador, só da dele. */
const tiradas = (): string[] => [...(game.settings.get(MODULO, DELES) ?? []), ...(game.settings.get(MODULO, MINHAS) ?? [])], minhas = (): string => (game.user.isGM ? DELES : MINHAS);
export const registrar = (): void => { for (const [qual, scope] of [[DELES, 'world'], [MINHAS, 'user']]) game.settings.register(MODULO, qual, { scope, config: false, type: Array, default: [] }); game.settings.register(MODULO, 'ultima', { scope: 'client', config: false, type: Object, default: {} }); registrarOpcao(); };
export const nomeDa = (id: string): string => { const n = decodeURIComponent(id.split('/').at(-1)!).replace(/\.\w+$/, '').replace(/-[A-Za-z0-9]{8}$/, '').replace(/-/g, ' '); return n.charAt(0).toUpperCase() + n.slice(1); };
/** As que vêm com o módulo ficam na pasta dele: não se tiram da lista, e ajustar uma cria uma cópia. */
const DO_MODULO = `modules/${MODULO}/molduras/`;
export const ehDoModulo = (id: string): boolean => id.startsWith(DO_MODULO);
export const molduraPronta = (): MolduraInstalada[] => PRONTAS.map((p, vez) => ({ id: `${DO_MODULO}${p.id}.webp`, nome: p.nome[idioma()], vez, tema: p.tema })).sort((a, b) => a.nome.localeCompare(b.nome));
/** Todas elas numa imagem só, para a lista abrir sem baixar as molduras inteiras. A ordem é a de `PRONTAS`. */
export const MINIATURAS = `${DO_MODULO}miniaturas.webp`;
/** As que alguém instalou neste mundo, menos as que saíram da lista. */
export async function molduras(): Promise<MolduraInstalada[]> { const todas = await arquivosDeMoldura(), fora = new Set(tiradas()); return todas.filter((f) => /\.(png|webp|jpg)$/i.test(f) && !fora.has(f)).map((id) => ({ id, nome: nomeDa(id) })).sort((a, b) => a.nome.localeCompare(b.nome)); }
const baixar = async (id: string): Promise<Blob | null> => { const r = await fetch(id).catch(() => null); return r?.ok ? r.blob() : null; };
export async function lerMoldura(id: string): Promise<Moldura | null> { const b = await baixar(id); return b && Moldura.de(await createImageBitmap(b), lerPreparo(await bytesDe(b))?.encaixe); }

/** Uma moldura aberta no preparo. `original`: o caminho dela, se já está no Foundry. `troca`: a que sai da lista quando esta entra. */
export interface Fonte { chave: string; nome: string; blob: Blob; figura: ImageBitmap; original: string | null; recorte: Recorte; encaixe: Encaixe | null; troca: string | null }
const mostrar = (id: string): Promise<unknown> | null => { const l: string[] = game.settings.get(MODULO, minhas()) ?? []; return l.includes(id) ? game.settings.set(MODULO, minhas(), l.filter((x) => x !== id)) : null; };
/** A que já vem sem fundo, com o furo aberto e o aro ocupando a imagem, entra direto. As outras voltam como `Fonte`, para o preparo. */
export async function receberMoldura(f: File): Promise<string | Fonte> {
  const b = await bytesDe(f), marca = marcaDe(b), png = b[0] === 0x89 && b[1] === 0x50, webp = b[0] === 0x52 && b[8] === 0x57 && b[9] === 0x45, nome = f.name.replace(/\.\w+$/, ''); let figura = await createImageBitmap(f).catch(() => null), blob: Blob = f; if (!figura || figura.width < 64 || figura.height < 64) throw new Error(t('erro.moldura'));
  const jaFeita = lerPreparo(b), direto = async (): Promise<string> => { const id = await enviar('molduras', nome, f); await mostrar(id); return id; }; if (jaFeita && (png || webp)) return direto(); // veio de outro mundo, já preparada
  const comum = png || webp ? Moldura.de(figura) : null; if (b.length > 4e6 || !(png || webp || f.type === 'image/jpeg')) { const e = Math.min(1, 1400 / Math.max(figura.width, figura.height)), c = new OffscreenCanvas(Math.round(figura.width * e), Math.round(figura.height * e)), x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(figura, 0, 0, c.width, c.height); blob = await c.convertToBlob({ type: 'image/webp', quality: 0.95 }); figura.close(); figura = await createImageBitmap(blob); }
  if (comum) { const r = await pedir({ tipo: 'moldura', chave: marca, blob, ...RECORTE_NOVO }); r.bitmap.close(); if (r.pronta && r.aro && r.aro.fora > r.aro.alcance * 0.88) return direto(); }
  return { chave: marca, nome: nome.replace(/[-_]+/g, ' ').trim(), blob, figura, original: null, recorte: RECORTE_NOVO, encaixe: null, troca: null };
}
/** Abre de novo uma moldura da lista: com a imagem de antes do recorte e tudo o que foi corrigido, ou só ela mesma, se veio pronta. */
export async function reabrirMoldura(id: string, nome: string): Promise<Fonte> {
  const b = await baixar(id); if (!b) throw new Error(t('erro.moldura-sumiu')); const p = lerPreparo(await bytesDe(b)), antes = p?.de ? await baixar(p.de.original) : null, blob = antes ?? b, troca = ehDoModulo(id) ? null : id;
  return { chave: marcaDe(await bytesDe(blob)), nome, blob, figura: await createImageBitmap(blob), original: antes ? p!.de!.original : id, recorte: antes ? p!.de!.recorte : RECORTE_NOVO, encaixe: antes ? p!.de!.encaixe : p?.encaixe ?? null, troca };
}
/** Guarda a moldura preparada: só a parte da imagem em que há alguma coisa, com o preparo dentro do arquivo. A imagem de antes vai junto, para dar para corrigir depois. */
export async function guardarMoldura(f: Fonte, nome: string, pronta: ImageBitmap, encaixe: Encaixe, recorte: Recorte, aMao: boolean): Promise<string> {
  let { original } = f; if (!original) original = await enviar('molduras/originais', nome, f.blob).catch(() => null); // sem ela a moldura funciona igual; só não reabre com o fundo
  const inteira = await montarMoldura(pronta, encaixe, original ? { original, recorte, encaixe: aMao ? encaixe : null } : undefined); if (!inteira) throw new Error(t('erro.moldura-vazia'));
  const id = await enviar('molduras', nome, inteira); await mostrar(id); if (f.troca && f.troca !== id) await tirarMoldura(f.troca); return id;
}
export const tirarMoldura = async (id: string): Promise<void> => { await game.settings.set(MODULO, minhas(), [...new Set([...(game.settings.get(MODULO, minhas()) ?? []), id])]); };

/** A moldura do último token guardado neste navegador: os próximos começam com ela. */
export const molduraEmUso = (): { moldura?: string; aro?: string } => game.settings.get(MODULO, 'ultima') ?? {};
export const usouMoldura = (moldura: string, aro: string): void => { void game.settings.set(MODULO, 'ultima', { moldura, aro }); };

// ------------------------------------------------ escolher
/** Abre a janela de arquivos do computador. `null`: a pessoa desistiu. */
export function doComputador(tipos: string): Promise<File | null> { return new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.accept = tipos; i.onchange = () => ok(i.files?.[0] ?? null); i.oncancel = () => ok(null); i.click(); }); }
/** Abre a janela de arquivos do Foundry, na pasta da imagem atual. */
export function doFoundry(atual: string, escolheu: (caminho: string) => void): void { const F = escolhedor(); void new F({ type: 'image', current: /^(https?:|data:|novo:)/.test(atual) ? '' : atual, callback: escolheu }).render({ force: true }); }
export const podeProcurar = (): boolean => game.user.can('FILES_BROWSE');
