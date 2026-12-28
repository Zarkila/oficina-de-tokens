/** Os textos do módulo, em português e inglês, no idioma em que o Foundry está. Todo texto fixo mora nos .json desta pasta. */
import en from './en.json' with { type: 'json' };
import pt from './pt.json' with { type: 'json' };

export type Idioma = 'pt' | 'en';
export type Chave = keyof typeof pt;
const TEXTOS: Record<Idioma, Record<Chave, string>> = { pt, en };
export const idioma = (): Idioma => (String(game.i18n?.lang ?? 'en').toLowerCase().startsWith('pt') ? 'pt' : 'en');
export const t = (c: Chave, dados?: Record<string, string | number>): string => { const s = TEXTOS[idioma()][c]; return dados ? s.replace(/\{([\w-]+)\}/g, (q, k: string) => String(dados[k] ?? q)) : s; };
