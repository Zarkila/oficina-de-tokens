/** O que se lê e se grava no ator. A imagem original nunca é tocada: o token é sempre um arquivo novo. */
import { SAI } from '../modelo/token.ts';
import type { Token } from '../modelo/tipos.ts';
import { MODULO, PASTA } from './ponte.ts';

/** Como era o token antes: a imagem com a escala e o encaixe dela, a trava de giro, o anel dinâmico e o sorteio de imagens. */
interface Aparencia { texture: Record<string, unknown>; lockRotation: boolean; ring: Record<string, unknown>; randomImg?: boolean }
interface Antigo extends Aparencia { /** a imagem da ficha, só se foi trocada junto */ retrato?: { era: string; ficou: string } }
/** Guardado como texto: assim o Foundry troca tudo de uma vez, e não mistura o ajuste novo com sobras do anterior. */
const ler = <T>(doc: any, qual: string): T | null => { const s = doc.getFlag(MODULO, qual); if (typeof s !== 'string') return null; try { return JSON.parse(s) as T; } catch { return null; } };
const guarda = (qual: string, v: unknown): Record<string, unknown> => ({ [`flags.${MODULO}.${qual}`]: v === null ? null : JSON.stringify(v) });
const aparenciaDe = (d: any): Aparencia => { const { texture, lockRotation, ring, randomImg } = d; return { texture, lockRotation, ring, ...(randomImg !== undefined && { randomImg }) }; };

export const ajusteDe = (ator: any): Token | null => { const a = ler<{ versao: number; token: Token }>(ator, 'ajuste'); return a?.versao === 1 ? a.token : null; };
export const temAntigo = (ator: any): boolean => ator.getFlag(MODULO, 'antigo') != null && ator.getFlag(MODULO, 'feito') != null;
/** Só os arquivos de token deste módulo. Uma arte do mestre nesta pasta não conta. */
export const ehNosso = (src: unknown): boolean => typeof src === 'string' && src.includes(`${PASTA}/tokens/`);

/** A imagem da ficha. `null`: não há, é o ícone padrão, ou é um vídeo. */
export function imagemDaFicha(ator: any): string | null {
  const padrao = new Set([CONST.DEFAULT_TOKEN, ator.constructor.DEFAULT_ICON, ator.constructor.getDefaultArtwork?.(ator._source)?.img, ator.constructor.getDefaultArtwork?.(ator._source)?.texture?.src]);
  return !ator.img || padrao.has(ator.img) || foundry.helpers.media.VideoHelper.hasVideoExtension(ator.img) ? null : ator.img;
}
/** Quantos quadrados a criatura ocupa. No dnd5e vale o tamanho dela na ficha; em outros sistemas, o do token. */
export function casasDe(ator: any): number {
  const t = CONFIG.DND5E?.actorSizes?.[ator.system?.traits?.size]; if (game.system.id === 'dnd5e' && t) return t.token ?? 1;
  return Math.max(ator.prototypeToken?.width ?? 1, ator.prototypeToken?.height ?? 1) || 1;
}

/** O que muda no token: a imagem nova, a trava de giro, e nada de anel por cima da moldura. */
const nova = (src: string, maior: boolean): Record<string, unknown> => ({ texture: { src, scaleX: maior ? SAI : 1, scaleY: maior ? SAI : 1, anchorX: 0.5, anchorY: 0.5, fit: 'contain' }, lockRotation: true, ring: { enabled: false } });
export async function porNaFicha(ator: any, k: Token, src: string, maior: boolean, retrato: string | null): Promise<void> {
  const atual = ator.prototypeToken.toObject(), feito = ator.getFlag(MODULO, 'feito'), segue = temAntigo(ator) && atual.texture.src === feito; // trocado à mão desde a última vez: o antigo passa a ser esse
  const antigo: Antigo = segue ? ler<Antigo>(ator, 'antigo')! : aparenciaDe(atual); if (retrato && retrato !== ator.img) antigo.retrato = { era: antigo.retrato?.era ?? ator.img, ficou: retrato };
  await ator.update({ prototypeToken: { ...nova(src, maior), randomImg: false }, ...(retrato && { img: retrato }), ...guarda('ajuste', { versao: 1, token: k }), ...guarda('antigo', antigo), [`flags.${MODULO}.feito`]: src });
}
/** O Foundry só deixa ligar o sorteio de imagens, ou um caminho com *, quem pode olhar as pastas dele. */
export const soOMestreDevolve = (ator: any): boolean => { const a = ler<Antigo>(ator, 'antigo'); return !!a && !game.user.can('FILES_BROWSE') && (!!a.randomImg || String(a.texture?.src).includes('*')); };
/** O ajuste continua guardado: dá para abrir de novo e refazer. */
export async function voltarAoAntigo(ator: any): Promise<void> {
  const a = ler<Antigo>(ator, 'antigo'); if (!a) return; const { retrato, ...token } = a;
  await ator.update({ prototypeToken: token, ...(retrato && ator.img === retrato.ficou && { img: retrato.era }), ...guarda('antigo', null), [`flags.${MODULO}.feito`]: null });
}

// ------------------------------------------------ os que já estão no mapa
interface NaCena { cena: any; tokens: any[] }
const achar = (ator: any, serve: (d: any) => boolean): NaCena[] => (ator.pack ? [] : game.scenes.contents).map((cena: any) => ({ cena, tokens: cena.tokens.filter((d: any) => d.actorId === ator.id && d.canUserModify(game.user, 'update') && serve(d)) })).filter((x: NaCena) => x.tokens.length);
export const comOutraImagem = (ator: any, src: string): NaCena[] => achar(ator, (d) => d.texture.src !== src);
export const comImagemNossa = (ator: any): NaCena[] => achar(ator, (d) => ehNosso(d.texture.src));
/** Os nomes das cenas, só das que esta pessoa pode ver: o nome de uma cena que o jogador não conhece estragaria a surpresa. */
export const cenasDe = (l: NaCena[]): string => l.filter(({ cena }) => cena.visible).map(({ cena }) => (game.user.isGM ? cena.name : cena.navName || cena.name)).join(', ');
export const quantos = (l: NaCena[]): number => l.reduce((n, x) => n + x.tokens.length, 0);
/** Cada um guarda como era: criaturas iguais podem estar com imagens diferentes no mapa. */
export async function atualizarNoMapa(l: NaCena[], src: string, maior: boolean): Promise<void> {
  for (const { cena, tokens } of l) await cena.updateEmbeddedDocuments('Token', tokens.map((d) => ({ _id: d.id, ...nova(src, maior), ...(!ehNosso(d.texture.src) && guarda('antigo', aparenciaDe(d.toObject()))) })), { animate: false });
}
/** Volta cada um ao que era; quem nasceu já com o token novo fica igual ao da ficha. */
export async function voltarNoMapa(ator: any, l: NaCena[]): Promise<void> {
  const { randomImg: _, ...daFicha } = aparenciaDe(ator.prototypeToken.toObject());
  for (const { cena, tokens } of l) await cena.updateEmbeddedDocuments('Token', tokens.map((d) => ({ _id: d.id, ...(ler<Aparencia>(d, 'antigo') ?? daFicha), ...guarda('antigo', null) })), { animate: false });
}
