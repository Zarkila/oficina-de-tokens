/** "Tirar o fundo", copiado do Iluminura: o módulo acha a criatura sozinho, e o mestre corrige onde ele errou, com uma volta em torno dela, riscos rápidos ou um pincel exato. A imagem original não muda: o que se guarda é um contorno. */
import type { JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { t } from '../idiomas/idioma.ts';
import type { ArquivoDeImagem, Contorno, Risco } from '../modelo/tipos.ts';
import { caminhoDe } from '../visual/fora.ts';
import type { Arte } from '../visual/token.ts';
import type { Comando } from './fora.tsx';
import { separarDoFundo } from './artes.ts';
import { ouvirEspaco } from './espaco.ts';
import { Botao, Chave, Deslizante, Escolha, Icone } from './pecas.tsx';

interface Vista { z: number; x: number; y: number }
type Ferramenta = 'tirar' | 'manter' | 'laco';
const VISTA: Vista = { z: 1, x: 0, y: 0 }, OURO = '#e2b45c', arredonda = (v: number): number => Math.round(v * 1e4) / 1e4, limite = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v)), COR = { tirar: 'rgba(236,72,58,', manter: 'rgba(92,214,110,' };
/** O pincel que o mestre escolheu fica para a próxima criatura. */
const pincel = { tamanho: 14, exato: 18 };

/** `mostrar`: desenha como o token fica com este contorno. */
export function TirarFundo({ a, arte, inicio, comando, mostrar, usar, cancelar, aoMexer }: { a: ArquivoDeImagem; arte: Arte | null; inicio: Contorno | undefined; comando: { current: Comando | null }; mostrar: (c: HTMLCanvasElement, aneis: number[][]) => void; usar: (c: Contorno) => void; cancelar: () => void; /** há correção que se perderia ao fechar */ aoMexer: (v: boolean) => void }): JSX.Element {
  const [riscos, setRiscos] = useState<Risco[]>(inicio?.riscos ?? []), [saiu, setSaiu] = useState<Risco[]>([]), [aneis, setAneis] = useState<number[][] | null>(inicio?.aneis ?? null), [faz, setFaz] = useState<Ferramenta>('tirar'), [exato, setExato] = useState(false), [doRisco, setDoRisco] = useState(pincel.tamanho), [doExato, setDoExato] = useState(pincel.exato), [vista, setVista] = useState(VISTA), [pensando, setPensando] = useState(false), [lado, setLado] = useState(0);
  const palco = useRef<HTMLCanvasElement>(null), previa = useRef<HTMLCanvasElement>(null), gesto = useRef<{ tipo: 'risca'; pontos: number[] } | { tipo: 'vista'; x: number; y: number; de: Vista } | null>(null), ponta = useRef<{ x: number; y: number } | null>(null), espaco = useRef(false), quadro = useRef(0), conta = useRef({ vai: false, quer: riscos, feito: inicio ? riscos : null as Risco[] | null });
  const pinta = faz !== 'laco', fino = pinta && exato, tamanho = fino ? doExato : doRisco, setTamanho = fino ? setDoExato : setDoRisco; pincel.tamanho = doRisco; pincel.exato = doExato;
  const e = Math.max(1, devicePixelRatio), n = Math.round(lado * e), S = (n * 0.96 * vista.z) / Math.max(a.largura, a.altura), w = a.largura * S, h = a.altura * S, x0 = n / 2 + vista.x * e - w / 2, y0 = n / 2 + vista.y * e - h / 2, raio = (): number => (tamanho * e) / 2 / w;
  const naTela = (v: { clientX: number; clientY: number }): { x: number; y: number } => { const r = palco.current!.getBoundingClientRect(); return { x: (v.clientX - r.x) * e, y: (v.clientY - r.y) * e }; }, daArte = (p: { x: number; y: number }): [number, number] => [arredonda(limite((p.x - x0) / w, -0.5, 1.5)), arredonda(limite((p.y - y0) / h, -0.5, 1.5))];
  const pintar = (): void => {
    const c = palco.current; if (!c || !n || !arte) return; const x = c.getContext('2d')!, g = gesto.current, q = ponta.current; if (c.width !== n) c.width = c.height = n; x.clearRect(0, 0, n, n); x.imageSmoothingQuality = 'high';
    if (aneis?.length) {
      // o que some aparece apagado sobre um xadrez
      const p = caminhoDe(aneis, w, h); x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip(); x.fillStyle = '#1b1612'; x.fillRect(0, 0, n, n); x.fillStyle = '#2a231c'; const k = 11 * e; for (let i = 0; i * k < n; i++) for (let j = i % 2; j * k < n; j += 2) x.fillRect(i * k, j * k, k, k); x.globalAlpha = 0.26; x.drawImage(arte.b, x0, y0, w, h); x.restore();
      x.save(); x.translate(x0, y0); x.save(); x.clip(p, 'evenodd'); x.drawImage(arte.b, 0, 0, w, h); x.restore(); x.lineJoin = 'round'; x.lineWidth = 3.2 * e; x.strokeStyle = 'rgba(20,12,6,.6)'; x.stroke(p); x.lineWidth = 1.4 * e; x.strokeStyle = OURO; x.stroke(p); x.restore();
    } else x.drawImage(arte.b, x0, y0, w, h);
    const traco = (r: Risco, forca: number): void => { x.lineCap = x.lineJoin = 'round'; x.strokeStyle = COR[r.fundo ? 'tirar' : 'manter'] + forca + ')'; x.lineWidth = Math.max(2, 2 * r.raio * w); x.beginPath(); for (let i = 0; i < r.pontos.length; i += 2) x.lineTo(x0 + r.pontos[i]! * w, y0 + r.pontos[i + 1]! * h); if (r.pontos.length === 2) x.lineTo(x0 + r.pontos[0]! * w + 0.1, y0 + r.pontos[1]! * h); x.stroke(); }, volta = (ps: readonly number[], fecha: boolean): void => { x.beginPath(); for (let i = 0; i < ps.length; i += 2) x.lineTo(x0 + ps[i]! * w, y0 + ps[i + 1]! * h); if (fecha) x.closePath(); x.setLineDash([]); x.lineWidth = 3.4 * e; x.strokeStyle = 'rgba(18,11,7,.6)'; x.stroke(); x.setLineDash([7 * e, 5 * e]); x.lineWidth = 1.7 * e; x.strokeStyle = '#fff4dd'; x.stroke(); x.setLineDash([]); };
    // o que ainda não entrou na conta aparece forte; o resto, de leve, para não esconder a figura
    riscos.forEach((r) => { const novo = !conta.current.feito?.includes(r); if (r.laco) { if (novo || faz === 'laco') { x.globalAlpha = novo ? 1 : 0.5; volta(r.pontos, true); x.globalAlpha = 1; } } else if (novo) traco(r, 0.8); else if (!r.exato) traco(r, 0.3); });
    if (g?.tipo === 'risca') { if (pinta) traco({ fundo: faz === 'tirar', raio: raio(), pontos: g.pontos }, 0.8); else volta(g.pontos, false); }
    if (q && g?.tipo !== 'vista' && pinta) { x.beginPath(); x.arc(q.x, q.y, Math.max(1.5, (tamanho * e) / 2), 0, 7); x.lineWidth = 3 * e; x.strokeStyle = 'rgba(18,11,7,.55)'; x.stroke(); x.lineWidth = 1.4 * e; x.strokeStyle = COR[faz === 'tirar' ? 'tirar' : 'manter'] + '1)'; x.stroke(); } c.dataset.pronto = aneis && !pensando ? 'sem-fundo' : '';
  }, ultimo = useRef(pintar), refaz = (): void => { cancelAnimationFrame(quadro.current); quadro.current = requestAnimationFrame(() => ultimo.current()); }; ultimo.current = pintar;
  useLayoutEffect(() => { const c = palco.current!, o = new ResizeObserver(() => setLado(Math.round(c.getBoundingClientRect().width))); o.observe(c); return () => o.disconnect(); }, []); useEffect(() => { refaz(); return () => cancelAnimationFrame(quadro.current); });
  useEffect(() => { if (previa.current && aneis) mostrar(previa.current, aneis); }, [aneis, arte]);
  const mexeu = riscos !== (inicio?.riscos ?? riscos) || (!inicio && riscos.length > 0); useEffect(() => aoMexer(mexeu), [mexeu]); useEffect(() => () => aoMexer(false), []);
  const viva = useRef(true); useEffect(() => { viva.current = true; return () => { viva.current = false; }; }, []);
  /** Cada correção pede o contorno de novo. Enquanto uma conta anda, só o pedido mais novo espera a vez. */
  useEffect(() => {
    const q = conta.current; q.quer = riscos; if (q.vai || q.feito === riscos) return;
    const pedir = (): void => { const agora = q.quer; q.vai = true; setPensando(true); void separarDoFundo(a, agora).catch(() => []).then((r) => { q.vai = false; if (!viva.current) return; if (q.quer !== agora) return pedir(); q.feito = agora; setAneis(r); setPensando(false); }); }; pedir();
  }, [riscos]);
  const descer = (v: PointerEvent): void => { if (gesto.current) return; v.preventDefault(); palco.current!.focus({ preventScroll: true }); palco.current!.setPointerCapture(v.pointerId); gesto.current = v.button === 1 || v.button === 2 || espaco.current ? { tipo: 'vista', x: v.clientX, y: v.clientY, de: vista } : { tipo: 'risca', pontos: daArte(naTela(v)) }; refaz(); };
  const andar = (v: PointerEvent): void => {
    const g = gesto.current; ponta.current = naTela(v); palco.current!.style.cursor = g?.tipo === 'vista' ? 'grabbing' : espaco.current ? 'grab' : pinta ? 'none' : 'crosshair'; if (g?.tipo === 'vista') { setVista({ ...g.de, x: g.de.x + v.clientX - g.x, y: g.de.y + v.clientY - g.y }); return; }
    if (g) { const passo = pinta ? raio() * 0.15 : 0.002; for (const o of v.getCoalescedEvents?.().length ? v.getCoalescedEvents() : [v]) { const [px, py] = daArte(naTela(o)), m = g.pontos.length; if (Math.hypot(px - g.pontos[m - 2]!, ((py - g.pontos[m - 1]!) * a.altura) / a.largura) >= passo && m < 7000) g.pontos.push(px, py); } } refaz();
  };
  const soltar = (): void => { const g = gesto.current; gesto.current = null; if (g?.tipo === 'risca') { const p = g.pontos; if (pinta) por({ fundo: faz === 'tirar', raio: Math.round(raio() * 1e5) / 1e5, pontos: p, ...(exato && { exato: true as const }) }); else { let s = 0; for (let i = 0; i < p.length; i += 2) s += p[i]! * p[(i + 3) % p.length]! - p[(i + 2) % p.length]! * p[i + 1]!; if (p.length >= 8 && Math.abs(s / 2) > 0.01) por({ fundo: true, raio: 0.001, pontos: p, laco: true }); } } refaz(); }, por = (r: Risco): void => { setSaiu([]); setRiscos([...riscos, r]); };
  const aproximar = (z: number, x = 0, y = 0): void => setVista((v) => { const novo = limite(z, 1, 14), f = novo / v.z, m = lado * 0.5 * novo; return novo === 1 ? VISTA : { z: novo, x: limite(x - (x - v.x) * f, -m, m), y: limite(y - (y - v.y) * f, -m, m) }; }), rodar = (v: WheelEvent): void => { v.preventDefault(); const r = palco.current!.getBoundingClientRect(); aproximar(vista.z * Math.exp(-v.deltaY * 0.0016), v.clientX - r.x - r.width / 2, v.clientY - r.y - r.height / 2); };
  useEffect(() => ouvirEspaco(palco.current!, (v) => { espaco.current = v; palco.current!.style.cursor = v ? 'grab' : pinta ? 'none' : 'crosshair'; }), [pinta]);
  comando.current = { sair: cancelar, desfazer: () => { if (gesto.current || !riscos.length) return; setSaiu([...saiu, riscos.at(-1)!]); setRiscos(riscos.slice(0, -1)); }, refazer: () => { if (gesto.current || !saiu.length) return; setRiscos([...riscos, saiu.at(-1)!]); setSaiu(saiu.slice(0, -1)); } }; useEffect(() => () => { comando.current = null; }, []);
  return <><div class="mesa-do-token fora sem-fundo"><div class="encaixe"><div><canvas ref={palco} tabIndex={0} aria-label={t('semfundo.palco')} onPointerDown={descer} onPointerMove={andar} onPointerUp={soltar} onPointerCancel={soltar} onPointerLeave={() => { ponta.current = null; refaz(); }} onWheel={rodar} onContextMenu={(v) => v.preventDefault()} />{(pensando || !aneis) && <p class="achando" role="status">{t('semfundo.pensando')}</p>}</div><p class="ajuda">{t('fora.vista.ajuda')}</p></div>
    <div class="ajustes"><section><h3>{t('semfundo.titulo')}</h3><p class="ajuda">{t('semfundo.ajuda')}</p></section>
      {aneis?.length === 0 && !pensando && <p class="conferencia ruim" role="alert"><Icone n="alerta" t={19} /><span>{t('semfundo.nao-achei')}</span></p>}
      <section><Escolha valor={faz} opcoes={[['tirar', t('semfundo.tirar')], ['manter', t('semfundo.manter')], ['laco', t('semfundo.laco')]]} aoMudar={setFaz} /><p class="ajuda">{t(fino ? 'semfundo.exato.ajuda' : `semfundo.${faz}.ajuda`)}</p></section>
      {pinta && <><Chave rotulo={t('semfundo.exato')} ligada={exato} aoMudar={setExato} /><Deslizante rotulo={t('fora.tamanho')} valor={tamanho} min={3} max={120} aoMudar={setTamanho} /></>}
      <Deslizante rotulo={t('fora.vista')} valor={Math.log2(vista.z)} max={Math.log2(14)} passo={0.05} mostra={Math.round(vista.z * 100) + '%'} aoMudar={(v) => aproximar(2 ** v)} />
      <div class="pares"><Botao classe="borda" parado={!riscos.length} dica={t('semfundo.de-novo.dica')} aoClicar={() => { setSaiu([]); setRiscos([]); }}>{t('semfundo.de-novo')}</Botao><i /><Botao icone="desfazer" dica={t('desfazer')} parado={!riscos.length} aoClicar={() => comando.current!.desfazer()} /><Botao icone="refazer" dica={t('refazer')} parado={!saiu.length} aoClicar={() => comando.current!.refazer()} /></div>
      <section class="no-mapa"><canvas ref={previa} aria-hidden="true" /><div><h3>{t('semfundo.previa')}</h3></div></section></div></div>
    <div class="pe"><i /><Botao aoClicar={cancelar}>{t('cancelar')}</Botao><Botao classe="principal" icone="certo" parado={!aneis?.length || pensando} aoClicar={() => usar({ riscos, aneis: aneis! })}>{t('semfundo.usar')}</Botao></div></>;
}
