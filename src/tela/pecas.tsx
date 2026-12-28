/** Peças da interface: ícones, botões, deslizantes e chaves. Copiadas do Iluminura. */
import type { ComponentChildren, JSX } from 'preact';

const TRACOS: Record<string, string> = {
  pasta: 'M4 6h6l2 2.500h8V19H4z',
  imagem: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9.500a1 1 0 1 0 .01 0',
  desfazer: 'M9 7 5 11l4 4M5 11h9a5 5 0 0 1 0 10h-3',
  refazer: 'm15 7 4 4-4 4M19 11h-9a5 5 0 0 0 0 10h3',
  pincel: 'M19 4c-4 2-8 6-10 9.500l2.500 2.500C15 14 18 9 20 5zM9 13.500c-3 0-4 2-4 4 0 1-1 2-2 2 3 1.500 8 .5 8.500-3.500',
  varinha: 'M4 20 14.500 9.500M12.500 7.500l4 4M17 3v4M15 5h4M20 11v3M18.500 12.500h3M9 4v3M7.500 5.500h3',
  lixo: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5',
  certo: 'm5 12.500 4.500 4.500L19 7.500',
  mais: 'M12 5v14M5 12h14',
  alerta: 'M12 4 3 19h18zM12 10v4M12 16.500v.010',
  ficha: 'M6 4h12v16H6zM9 8h6M9 12h6M9 16h3',
  relogio: 'M12 3.500a8.500 8.500 0 1 0 .010 0M12 7.500V12l3 2',
  esquerda: 'm14 7-5 5 5 5',
};
export const Icone = ({ n, t = 20 }: { n: string; t?: number }): JSX.Element => <svg class="icone" width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={TRACOS[n]!} /></svg>;

export function Botao(p: { icone?: string; children?: ComponentChildren; aoClicar: () => void; classe?: string; dica?: string; parado?: boolean; ligado?: boolean }): JSX.Element {
  return <button type="button" class={'botao ' + (p.classe ?? '')} title={p.dica} aria-label={p.children ? undefined : p.dica} aria-pressed={p.ligado} disabled={p.parado} onMouseDown={(e) => e.preventDefault()} onClick={p.aoClicar}>{p.icone && <Icone n={p.icone} />}{p.children && <span>{p.children}</span>}</button>;
}
export function Deslizante(p: { rotulo: string; valor: number; min?: number; max?: number; passo?: number; unidade?: string; /** o que aparece no lugar do número */ mostra?: string; parado?: boolean; aoMudar: (v: number) => void }): JSX.Element {
  const { min = 0, max = 100 } = p; return <label class={'deslizante' + (p.parado ? ' parado' : '')}><span class="linha"><span>{p.rotulo}</span><output>{p.mostra ?? <>{Math.round(p.valor)}{p.unidade ?? ''}</>}</output></span><input type="range" min={min} max={max} step={p.passo ?? 1} value={p.valor} disabled={p.parado} style={{ '--p': `${((p.valor - min) / (max - min)) * 100}%` }} onInput={(e) => p.aoMudar(+e.currentTarget.value)} /></label>;
}
export function Escolha<T extends string>(p: { rotulo?: string; valor: T; opcoes: [T, string][]; aoMudar: (v: T) => void }): JSX.Element {
  return <div class="escolha">{p.rotulo && <span class="nome">{p.rotulo}</span>}<div class="trilha" role="radiogroup" aria-label={p.rotulo}>{p.opcoes.map(([v, nome]) => <button type="button" role="radio" aria-checked={v === p.valor} class={v === p.valor ? 'ligado' : ''} onClick={() => p.aoMudar(v)}>{nome}</button>)}</div></div>;
}
export const Chave = (p: { rotulo: string; ligada: boolean; ajuda?: string; aoMudar: (v: boolean) => void }): JSX.Element => <label class="chave"><span>{p.rotulo}{p.ajuda && <small>{p.ajuda}</small>}</span><input type="checkbox" role="switch" checked={p.ligada} onChange={(e) => p.aoMudar(e.currentTarget.checked)} /></label>;
