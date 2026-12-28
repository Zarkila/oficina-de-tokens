/**
 * O módulo serve igual para o mestre e para os jogadores. O Foundry, de fábrica, só deixa o mestre enviar arquivos; por isso, quando um jogador guarda, o pedido vai ao computador de um mestre que esteja no mundo.
 * Ele confere tudo (o tipo, o tamanho e a pasta), escolhe o nome e grava. O jogador nunca escolhe onde, e nada que já existe é trocado.
 */
import { t } from '../idiomas/idioma.ts';
import { marcaDe, nomeDeArquivo } from '../modelo/tipos.ts';

export const MODULO = 'oficina-de-tokens', PASTA = 'oficina-de-tokens';
export type Parte = 'tokens' | 'artes' | 'molduras' | 'molduras/originais';
/** O maior arquivo que o mestre aceita gravar por um jogador, em MB, e o nome de quem não tem nome. */
const PARTES: Record<Parte, { mb: number; vazio: string }> = { tokens: { mb: 10, vazio: 'token' }, artes: { mb: 30, vazio: 'arte' }, molduras: { mb: 15, vazio: 'moldura' }, 'molduras/originais': { mb: 15, vazio: 'moldura' } };
const GUARDAR = MODULO + '.guardar', LISTAR = MODULO + '.molduras', JOGADORES = 'jogadores', TIPOS: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml' };
export const escolhedor = (): any => foundry.applications.apps.FilePicker.implementation;

/** O formato, pelo começo do arquivo: a extensão do nome pode mentir. */
export function formatoDe(b: Uint8Array): string | null {
  const s = String.fromCharCode(...b.subarray(0, 12)); if (s.startsWith('\x89PNG')) return 'png'; if (s.startsWith('\xff\xd8\xff')) return 'jpg'; if (s.startsWith('RIFF') && s.endsWith('WEBP')) return 'webp'; if (/^....ftypavi[fs]/s.test(s)) return 'avif'; if (s.startsWith('GIF8')) return 'gif'; return s.startsWith('BM') ? 'bmp' : null;
}

/** Só o mestre pode criar pasta no Foundry. Por isso elas são feitas quando ele entra no mundo, e servem para todos. */
export async function prepararPastas(): Promise<void> {
  if (!game.user.isGM) return;
  for (const p of [PASTA, ...Object.keys(PARTES).map((x) => `${PASTA}/${x}`)]) { try { await escolhedor().browse('data', p); } catch { try { await escolhedor().createDirectory('data', p); } catch (e) { console.warn('oficina-de-tokens | pasta', p, e); } } }
}
async function gravar(parte: Parte, nome: string, blob: Blob): Promise<string> {
  await prepararPastas(); // o mestre pode ter apagado uma delas com o mundo aberto
  const r = await escolhedor().upload('data', `${PASTA}/${parte}`, new File([blob], nome, { type: blob.type }), {}, { notify: false }); if (!r?.path) throw new Error(t('erro.enviar')); return r.path as string;
}

// ------------------------------------------------ do lado de quem guarda
const mestre = (): any => game.users.getDesignatedUser((u: any) => u.active && u.isGM && u.can('FILES_UPLOAD'));
/** Por que esta pessoa não consegue guardar agora, em palavras dela. `null`: consegue. */
export function porQueNaoGuarda(): string | null {
  if (game.user.can('FILES_UPLOAD')) return null; if (!game.settings.get(MODULO, JOGADORES)) return t('guardar.desligado');
  if (!game.user.can('QUERY_USER')) return t('guardar.sem-pedido', { menu: game.i18n.localize('PERMISSION.ConfigureLabel'), linha: game.i18n.localize('PERMISSION.QueryUser') }); return mestre() ? null : t('guardar.sem-mestre');
}
/** Avisa quando a resposta acima pode ter mudado: um mestre entrou ou saiu, ou mudou uma opção. Devolve o que para de avisar. */
export function aoMudarQuemGuarda(f: () => void): () => void { const nomes = ['userConnected', 'createSetting', 'updateSetting', 'updateUser'], ids = nomes.map((n) => Hooks.on(n, () => setTimeout(f, 0))); return () => nomes.forEach((n, i) => Hooks.off(n, ids[i]!)); }
/** Põe um arquivo na pasta do módulo e devolve o caminho. O nome leva a marca do conteúdo: um arquivo nunca toma o lugar de outro. */
export async function enviar(parte: Parte, base: string, blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer()), formato = formatoDe(bytes) ?? (blob.type === TIPOS.svg ? 'svg' : null); if (!formato) throw new Error(t('erro.enviar'));
  if (game.user.can('FILES_UPLOAD')) return gravar(parte, nomeDe(parte, base, bytes, formato), blob);
  const nao = porQueNaoGuarda(); if (nao) throw new Error(nao); if (bytes.length > PARTES[parte].mb * 1e6) throw new Error(t('erro.grande', { mb: PARTES[parte].mb }));
  try { return await mestre().query(GUARDAR, { parte, base, bytes }, { timeout: 90000 }); } catch (e) { console.error('oficina-de-tokens |', e); throw new Error(t('erro.mestre')); }
}
const nomeDe = (parte: Parte, base: string, bytes: Uint8Array, formato: string): string => `${nomeDeArquivo(base, PARTES[parte].vazio)}-${marcaDe(bytes).slice(0, parte === 'tokens' ? 16 : 8)}.${formato}`;
/** Os arquivos da pasta de molduras. Quem não pode olhar as pastas do Foundry pergunta ao mestre. */
export async function arquivosDeMoldura(): Promise<string[]> {
  if (game.user.can('FILES_BROWSE')) return ((await escolhedor().browse('data', `${PASTA}/molduras`).catch(() => null))?.files ?? []) as string[];
  return game.user.can('QUERY_USER') ? await (mestre()?.query(LISTAR, {}, { timeout: 15000 }) as Promise<string[]> | undefined)?.catch(() => []) ?? [] : [];
}

// ------------------------------------------------ do lado do mestre
/** Um pedido vem de outro computador: nada nele é dado como certo. */
async function guardarPara(d: any): Promise<string> {
  if (!game.user.can('FILES_UPLOAD') || !game.settings.get(MODULO, JOGADORES)) throw new Error('desligado'); if (!Object.hasOwn(PARTES, d?.parte) || typeof d.base !== 'string' || !(d.bytes instanceof ArrayBuffer || ArrayBuffer.isView(d.bytes))) throw new Error('pedido estranho');
  const parte = d.parte as Parte, bytes = d.bytes instanceof ArrayBuffer ? new Uint8Array(d.bytes) : new Uint8Array(d.bytes.buffer, d.bytes.byteOffset, d.bytes.byteLength), formato = formatoDe(bytes); if (!formato || bytes.length > PARTES[parte].mb * 1e6) throw new Error('arquivo recusado');
  const blob = new Blob([bytes as Uint8Array<ArrayBuffer>], { type: TIPOS[formato]! }); const nome = nomeDe(parte, d.base.slice(0, 200), bytes, formato), ja = (((await escolhedor().browse('data', `${PASTA}/${parte}`).catch(() => null))?.files ?? []) as string[]).find((f) => f.endsWith('/' + nome));
  if (ja) { const era = new Uint8Array(await (await fetch(ja, { cache: 'no-store' })).arrayBuffer()); if (era.length !== bytes.length || era.some((v, i) => v !== bytes[i])) throw new Error('nome ocupado'); return ja; } return gravar(parte, nome, blob);
}
/** No começo de tudo: o que o mestre responde aos outros. */
export function atender(): void { CONFIG.queries[GUARDAR] = guardarPara; CONFIG.queries[LISTAR] = (): Promise<string[]> => (game.user.isGM ? arquivosDeMoldura() : Promise.resolve([])); }
/** A opção do mundo. Só depois que o Foundry abre os idiomas, porque ela tem nome e explicação. */
export const registrarOpcao = (): void => { game.settings.register(MODULO, JOGADORES, { name: t('opcao.jogadores'), hint: t('opcao.jogadores.ajuda'), scope: 'world', config: true, type: Boolean, default: true }); };
