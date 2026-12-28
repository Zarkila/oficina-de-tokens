/** Entrega os pedidos pesados ao trabalhador, que roda fora da tela principal. Ele só é aberto no primeiro pedido, e fecha quando a última janela fecha. */
import { t } from '../idiomas/idioma.ts';
import type { Analise, MolduraSemFundo, Pedido } from './trabalhador.ts';

type Resposta<P extends Pedido> = P extends { tipo: 'analisar' } ? Analise : P extends { tipo: 'separar' } ? { aneis: number[][] } : P extends { tipo: 'moldura' } ? MolduraSemFundo : { bitmap: ImageBitmap };
interface Espera { ok: (r: never) => void; nao: (e: Error) => void; relogio: number }
let w: Worker | null = null, n = 0; const espera = new Map<number, Espera>();
/** Uma conta que passa disto é dada como perdida: melhor avisar do que deixar o mestre esperando para sempre. */
const DEMAIS = 90000;

/** Fecha o trabalhador e avisa quem ainda esperava por ele. */
export function fecharOficina(): void { w?.terminate(); w = null; for (const e of espera.values()) { clearTimeout(e.relogio); e.nao(new Error(t('erro.desenho-parado'))); } espera.clear(); }
function abrir(): Worker {
  const p = new Worker(new URL('./trabalhador.js', import.meta.url), { type: 'module' });
  p.onmessage = (ev: MessageEvent<{ n: number; r?: never; erro?: string }>) => { const e = espera.get(ev.data.n); if (!e) return; espera.delete(ev.data.n); clearTimeout(e.relogio); if (ev.data.erro) e.nao(new Error(ev.data.erro)); else e.ok(ev.data.r as never); };
  p.onerror = (ev) => { console.error('oficina-de-tokens | trabalhador', ev.message); fecharOficina(); }; return p;
}
export function pedir<P extends Pedido>(pedido: P): Promise<Resposta<P>> {
  w ??= abrir(); const k = ++n, este = w;
  return new Promise((ok, nao) => { espera.set(k, { ok, nao, relogio: window.setTimeout(fecharOficina, DEMAIS) }); este.postMessage({ n: k, pedido }); });
}
