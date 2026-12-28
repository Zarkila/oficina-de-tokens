/** A janela em que o mestre escolhe a arte e a encaixa na moldura. Adaptada da janela do token do Iluminura: as contas, os gestos e o desfazer são os mesmos. */
import type { JSX } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { idioma, t } from '../idiomas/idioma.ts';
import { doComputador, doFoundry, instalarMoldura, lerArte, molduraEmUso, molduras as listar, podeProcurar, podeTirarMoldura, receber, tirarMoldura, type MolduraInstalada } from '../foundry/arquivos.ts';
import { alcanceDa, ARO_PADRAO, comZoom, ficaBorrado, ladoDoToken, noFuro, saiDaMoldura, SIMPLES, tokenNovo, ZOOM } from '../modelo/token.ts';
import type { ArquivoDeImagem, Contorno, Token } from '../modelo/tipos.ts';
import { CORES, METAIS } from '../visual/cores.ts';
import { Mascara } from '../visual/fora.ts';
import { corDoFundo, desenharToken, pintarToken, porArte, type Arte, type Moldura } from '../visual/token.ts';
import { conhecer, figuraDe, LADO_DA_MASCARA, molduraDe, saidaPequena, soAFigura } from './artes.ts';
import { ForaDaMoldura, type Comando } from './fora.tsx';
import { Botao, Chave, Deslizante, Icone } from './pecas.tsx';
import { TirarFundo } from './semfundo.tsx';

/** Quanto da janela o token ocupa: em volta dele aparece, apagado, o resto da arte. */
const noPalco = (k: Token | null, a: ArquivoDeImagem | null, m: Moldura | null): number => (k && a && saiDaMoldura(k) ? Math.min(0.8, 0.47 / alcanceDa(k, a, m?.furo ?? 0.8)) : 0.8), LOG = Math.log(ZOOM.max / ZOOM.min), doZoom = (z: number): number => (Math.log(z / ZOOM.min) / LOG) * 100, paraZoom = (v: number): number => ZOOM.min * Math.exp((v / 100) * LOG);
const dizer = (e: unknown): string => (e instanceof Error ? e.message : String(e)), nomeDoCaminho = (c: string): string => { const n = c.split('/').at(-1)!.split('?')[0]!; try { return decodeURIComponent(n); } catch { return n; } };
const IMAGENS = 'image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp,image/svg+xml';

/** O que a janela recebe do ator, e o que ela pede de volta. */
export interface Trabalho {
  nome: string; casas: number; /** a imagem da ficha, se serve de arte */ retrato: string | null; /** o ajuste da última vez */ inicio: Token | null; temAntigo: boolean;
  guardar: (k: Token, a: ArquivoDeImagem, arte: Arte, m: Moldura, trocarRetrato: boolean) => Promise<void>; voltarAoAntigo: () => Promise<void>; fechar: () => void; /** há algo que se perderia ao fechar */ aoMudar: (mudou: boolean) => void;
}

interface Desenho { arte: Arte | null; moldura: Moldura | null; semMoldura: boolean; erro: string }
/** Abre a arte e a moldura. Enquanto a nova não chega, fica a que estava. */
function useDesenho(k: Token | null, a: ArquivoDeImagem | null): Desenho {
  const [r, setR] = useState<Desenho>({ arte: null, moldura: null, semMoldura: false, erro: '' }), simples = k?.moldura === SIMPLES ? k.aro : '';
  useEffect(() => { if (!k || !a) return; let vivo = true; figuraDe(k, a).then((x) => { if (vivo) setR((q) => ({ ...q, arte: x, erro: '' })); }, (e) => { if (vivo) setR((q) => ({ ...q, arte: null, erro: dizer(e) })); }); return () => { vivo = false; }; }, [a, k?.recorte, k?.semFundo?.aneis]);
  useEffect(() => { if (!k) return; let vivo = true; void molduraDe(k.moldura, k.aro).then(async (m) => ({ m: m ?? (await molduraDe(SIMPLES, k.aro)), falta: !m })).then(({ m, falta }) => { if (vivo) setR((q) => ({ ...q, moldura: m, semMoldura: falta })); }); return () => { vivo = false; }; }, [k?.moldura, simples]);
  return r;
}
/** O token pequeno, com o chão quadriculado do mapa por baixo, na proporção do tamanho da criatura. */
function porNoMapa(c: HTMLCanvasElement, k: Token, arte: Arte | null, m: Moldura, sai: Mascara | null, lado: number, casas: number): void {
  const e = Math.max(1, devicePixelRatio), n = Math.round(lado * e), x = c.getContext('2d')!; c.width = c.height = n; const todo = desenharToken(Math.max(256, Math.round(n * (sai ? 1 : 1.5))), k, arte, m, sai, !!sai), chao = sai ? 0.6 : 0.8, t0 = n * chao * Math.min(1, casas), w = sai ? t0 * 2 : t0, p = (n - w) / 2, q = (n * chao) / Math.max(1, casas); x.imageSmoothingQuality = 'high';
  x.fillStyle = '#8d8672'; x.fillRect(0, 0, n, n); x.strokeStyle = 'rgba(30,24,16,.42)'; x.lineWidth = e; for (let v = (n * (1 - chao) / 2) % q; v < n; v += q) { x.beginPath(); x.moveTo(v, 0); x.lineTo(v, n); x.moveTo(0, v); x.lineTo(n, v); x.stroke(); } x.drawImage(todo, p, p, w, w);
}
/** A tela que tira o fundo, com a arte inteira aberta. */
function Recortar({ k, a, casas, comando, usar, cancelar, aoMexer }: { k: Token; a: ArquivoDeImagem; casas: number; comando: { current: Comando | null }; usar: (c: Contorno) => void; cancelar: () => void; aoMexer: (v: boolean) => void }): JSX.Element {
  const { semFundo, ...inteiro } = k, { arte, moldura } = useDesenho(inteiro, a), vez = useRef(0);
  const mostrar = (c: HTMLCanvasElement, aneis: number[][]): void => { if (!moldura) return; const esta = ++vez.current; void figuraDe(inteiro, a, true).then((q) => { if (esta !== vez.current || !c.isConnected) return; const s = soAFigura(q, aneis); porNoMapa(c, k, s, moldura, saidaPequena(k, a), 104, casas); s.b.close(); }, () => undefined); };
  return <TirarFundo a={a} arte={arte} inicio={semFundo} comando={comando} mostrar={mostrar} usar={usar} cancelar={cancelar} aoMexer={aoMexer} />;
}
function Aro({ id, cor }: { id: string; cor: string }): JSX.Element { const r = useRef<HTMLCanvasElement>(null); useEffect(() => { let vivo = true; void molduraDe(id, cor).then((m) => { if (vivo && m) { const c = r.current!; c.width = c.height = 128; c.getContext('2d')!.drawImage(m.em(256).aro, 0, 0, 128, 128); } }); return () => { vivo = false; }; }, [id, id === SIMPLES ? cor : '']); return <canvas ref={r} aria-hidden="true" />; }
/** A imagem da ficha, para a pessoa reconhecer antes de escolher. */
function Foto({ arquivo }: { arquivo: string }): JSX.Element {
  const r = useRef<HTMLCanvasElement>(null); useEffect(() => { let vivo = true; lerArte(arquivo).then((b) => createImageBitmap(b)).then((b) => { const c = r.current; if (vivo && c) { const e = Math.min(1, 460 / Math.max(b.width, b.height)), x = c.getContext('2d')!; c.width = Math.max(1, b.width * e); c.height = Math.max(1, b.height * e); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); } b.close(); }, () => undefined); return () => { vivo = false; }; }, [arquivo]); return <canvas ref={r} aria-hidden="true" />;
}
/** A primeira pergunta: de onde vem a arte. Sem imagem na ficha, só aparece o segundo quadro. */
function DeOnde({ retrato, atual, daFicha, computador, foundry }: { retrato: string | null; atual: string | undefined; daFicha: () => void; computador: () => void; foundry: () => void }): JSX.Element {
  return <div class="de-onde"><p>{t(retrato ? 'arte.pergunta' : 'arte.sem-retrato')}</p><div class="quadros">
    {retrato && <button type="button" class={'quadro' + (atual === retrato ? ' ligado' : '')} onClick={daFicha}><Foto arquivo={retrato} /><b>{t('arte.ficha')}</b><small>{t('arte.ficha.ajuda')}</small></button>}
    <div class="quadro"><span class="vaga"><Icone n="imagem" t={64} /></span><b>{t('arte.outra')}</b><small>{t('arte.outra.ajuda')}</small><Botao classe="cheio borda" icone="pasta" aoClicar={computador}>{t('arte.computador')}</Botao>{podeProcurar() ? <Botao classe="cheio borda" icone="imagem" aoClicar={foundry}>{t('arte.foundry')}</Botao> : <small>{t('arte.sem-procurar')}</small>}</div>
  </div></div>;
}

export function JanelaDoToken({ d }: { d: Trabalho }): JSX.Element {
  const [k, setK] = useState<Token | null>(null), [a, setA] = useState<ArquivoDeImagem | null>(null), [escolhe, setEscolhe] = useState(!d.inicio), [abrindo, setAbrindo] = useState(!!d.inicio), [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false), [molduras, setMolduras] = useState<MolduraInstalada[]>([]), [retrato, setRetrato] = useState(false), [tamanho, setTamanho] = useState(0), [pega, setPega] = useState(false), /** a ferramenta aberta no lugar do ajuste */ [tela, setTela] = useState<'recorta' | 'fora' | null>(null), [riscando, setRiscando] = useState(false);
  const casa = useRef<HTMLDivElement>(null), palco = useRef<HTMLCanvasElement>(null), mapa = useRef<HTMLCanvasElement>(null), passos = useRef({ antes: [] as Passo[], depois: [] as Passo[], junta: '', quando: 0 }), mao = useRef<{ x: number; y: number; de: Token } | null>(null), pedido = useRef(0);
  /** Trocar a arte também se desfaz: por isso cada passo leva a arte junto. */
  interface Passo { k: Token; a: ArquivoDeImagem }
  const { arte, moldura, semMoldura, erro: erroDaArte } = useDesenho(k, a), mascara = useMemo(() => (a ? new Mascara(a, LADO_DA_MASCARA) : null), [a?.arquivo]), comando = useRef<Comando>(null), mexeu = k ? riscando || retrato || JSON.stringify(k) !== JSON.stringify(d.inicio) : false; useEffect(() => d.aoMudar(mexeu), [mexeu]);
  const focar = (): void => casa.current?.querySelector<HTMLElement>('.encaixe canvas,button')?.focus({ preventScroll: true });
  const atualizarLista = (): Promise<void> => listar().then(setMolduras, () => undefined); useEffect(() => { void atualizarLista(); }, []); useLayoutEffect(focar, [escolhe, !k, tela]);
  useLayoutEffect(() => { const c = palco.current; if (!c) return; const o = new ResizeObserver(() => setTamanho(Math.round(c.getBoundingClientRect().width))); o.observe(c); return () => o.disconnect(); }, [escolhe, !k, tela]);
  useEffect(() => { if (!d.inicio) return; const i = d.inicio; conhecer(i.arte, nomeDoCaminho(i.arte)).then((q) => { setA(q); setK(noFuro(i, q)); }, (e) => { setErro(dizer(e)); setEscolhe(true); }).finally(() => setAbrindo(false)); }, []);
  useEffect(() => {
    const c = palco.current; if (!c || !k || !moldura || !tamanho || tela) return; const q = requestAnimationFrame(() => {
      const n = Math.round(tamanho * Math.max(1, devicePixelRatio)), lado = Math.round(n * noPalco(mao.current?.de ?? k, a, moldura)), sai = saiDaMoldura(k) ? mascara?.por(k.fora) ?? null : null, x = c.getContext('2d')!; if (c.width !== n) c.width = c.height = n; x.clearRect(0, 0, n, n);
      if (arte) { x.save(); x.globalAlpha = 0.2; x.translate(n / 2, n / 2); porArte(x, k, arte, moldura.furo * lado); x.restore(); } pintarToken(x, n, n, Math.round(n / 2), Math.round(n / 2), lado, k, arte, moldura, sai, true); if (mapa.current) porNoMapa(mapa.current, k, arte, moldura, sai, 104, d.casas); c.dataset.pronto = arte ? k.arte : '';
    }); return () => cancelAnimationFrame(q);
  }, [k, arte, moldura, tamanho, escolhe, tela]);

  /** `junta`: o que vem seguido, como a roda do mouse, desfaz de uma vez só. */
  const muda = (n: Token, junta = ''): void => { const p = passos.current, agora = Date.now(); if (!k || !a) return; if (!(junta && junta === p.junta && agora - p.quando < 900)) p.antes.push({ k, a }); p.depois = []; p.junta = junta; p.quando = agora; setK(noFuro(n, a)); };
  const volta = (de: Passo[], para: Passo[]): void => { const n = de.pop(); if (!n || !k || !a) return; para.push({ k, a }); passos.current.junta = ''; setK(n.k); setA(n.a); };
  const desfazer = (): void => volta(passos.current.antes, passos.current.depois), refazer = (): void => volta(passos.current.depois, passos.current.antes);
  /** Uma arte nova mantém a moldura e a cor do fundo, e o encaixe recomeça do meio. */
  const usar = async (arquivo: string, nome: string): Promise<void> => {
    if (k?.arte === arquivo) { setEscolhe(false); return; } const vez = ++pedido.current; setErro(''); setAbrindo(true);
    try { const q = await conhecer(arquivo, nome); if (vez !== pedido.current) return; const u = molduraEmUso(), n: Token = { ...tokenNovo(arquivo, q, k?.moldura ?? u.moldura ?? SIMPLES, k?.aro ?? u.aro ?? ARO_PADRAO), ...(k && { fundo: k.fundo }) }, p = passos.current; if (k && a) p.antes.push({ k, a }); p.depois = []; p.junta = ''; setA(q); setK(n); setEscolhe(false); }
    catch (e) { if (vez === pedido.current) setErro(dizer(e)); } finally { if (vez === pedido.current) setAbrindo(false); }
  };
  const doPc = async (): Promise<void> => { const f = await doComputador(IMAGENS); if (f) await usar(await receber(f), f.name); };
  const instalar = async (): Promise<void> => { setErro(''); const f = await doComputador('image/png,image/webp'); if (!f) return; try { const id = await instalarMoldura(f); await atualizarLista(); if (k && k.moldura !== id) muda({ ...k, moldura: id }); } catch (e) { setErro(dizer(e)); } };
  const desinstalar = async (id: string): Promise<void> => { setErro(''); try { await tirarMoldura(id); await atualizarLista(); if (k?.moldura === id) muda({ ...k, moldura: SIMPLES }); } catch (e) { setErro(dizer(e)); } };
  const fazer = async (f: () => Promise<void>): Promise<void> => { setErro(''); setOcupado(true); try { await f(); } catch (e) { console.error('oficina-de-tokens |', e); setErro(dizer(e)); } finally { setOcupado(false); } };

  /** Onde o mouse está, contado do meio do furo, em larguras dele. */
  const noAro = (e: MouseEvent): { x: number; y: number } => { const r = palco.current!.getBoundingClientRect(), l = r.width * noPalco(mao.current?.de ?? k, a, moldura) * (moldura?.furo ?? 0.8); return { x: (e.clientX - r.x - r.width / 2) / l, y: (e.clientY - r.y - r.height / 2) / l }; };
  const descer = (e: PointerEvent): void => { if (e.button || !k) return; palco.current!.focus({ preventScroll: true }); palco.current!.setPointerCapture(e.pointerId); const p = noAro(e); mao.current = { x: p.x - k.x, y: p.y - k.y, de: k }; setPega(true); };
  const andar = (e: PointerEvent): void => { const g = mao.current; if (!g || !k || !a) return; const p = noAro(e); setK(noFuro({ ...k, x: p.x - g.x, y: p.y - g.y }, a)); };
  const soltar = (): void => { const g = mao.current; mao.current = null; setPega(false); if (g && k && a && (g.de.x !== k.x || g.de.y !== k.y)) { const p = passos.current; p.antes.push({ k: g.de, a }); p.depois = []; p.junta = ''; } };
  const rodar = (e: WheelEvent): void => { e.preventDefault(); if (!k || mao.current) return; const p = noAro(e); muda(comZoom(k, k.zoom * Math.exp(-e.deltaY * 0.0014), p.x, p.y), 'roda'); };
  /** As teclas só valem com o foco aqui dentro, e não chegam ao Foundry. */
  const tecla = (e: KeyboardEvent): void => {
    const c = e.ctrlKey || e.metaKey, q = e.key.toLowerCase(), faz = (f: () => void): void => { e.preventDefault(); e.stopPropagation(); f(); };
    if (tela && !escolhe && comando.current) { const m = comando.current; if (e.key === 'Escape') return faz(m.sair); if (c && (q === 'z' || q === 'y')) return faz(q === 'y' || e.shiftKey ? m.refazer : m.desfazer); return; }
    if (e.key === 'Escape') return faz(() => { if (escolhe && k) setEscolhe(false); else d.fechar(); }); if (c && (q === 'z' || q === 'y') && !escolhe && !mao.current) return faz(q === 'y' || e.shiftKey ? refazer : desfazer);
  };
  /** Um botão que some leva o foco embora: ele volta para o palco. */
  const devolver = (): void => { requestAnimationFrame(() => { const r = casa.current?.getRootNode() as ShadowRoot | undefined; if (r && !r.activeElement) focar(); }); };

  const inteira = a ? Math.min(a.largura, a.altura) / Math.max(a.largura, a.altura) : 1, auto = corDoFundo({ fundo: 'auto' } as Token, a?.cor ?? '#5a4636'), queixas = [erro || (escolhe ? '' : erroDaArte), k && semMoldura && !escolhe && !tela ? t('token.moldura.falta') : ''].filter(Boolean), emUso = molduras.find((m) => m.id === k?.moldura), p = passos.current;
  const tinta = (valor: string, c: string, nome: string, campo: 'fundo' | 'aro', cor = c): JSX.Element => <button type="button" key={c} class={'cor' + (valor === c ? ' ligado' : '')} style={{ '--cor': cor }} title={nome} aria-label={nome} aria-pressed={valor === c} onClick={() => muda({ ...k!, [campo]: c })} />;
  const outra = (valor: string, pronta: boolean, campo: 'fundo' | 'aro', cor: string): JSX.Element => <label class={'cor outra' + (pronta ? '' : ' ligado')} title={t('cor.outra')} style={{ '--cor': pronta ? 'transparent' : valor }}><input type="color" aria-label={t('cor.outra')} value={cor} onInput={(e) => muda({ ...k!, [campo]: e.currentTarget.value }, campo)} /></label>;
  return <div class="token" ref={casa} onKeyDown={tecla} onPointerUp={devolver} tabIndex={-1} aria-busy={ocupado || abrindo}>
    {escolhe || !k || !a ? (abrindo && !escolhe ? <p class="esperando" role="status">{t('arte.abrindo')}</p> : <DeOnde retrato={d.retrato} atual={k?.arte} daFicha={() => void usar(d.retrato!, nomeDoCaminho(d.retrato!))} computador={() => void doPc()} foundry={() => doFoundry(k?.arte ?? d.retrato ?? '', (c) => void usar(c, nomeDoCaminho(c)))} />) : tela === 'recorta' ? <Recortar key={k.arte} k={k} a={a} casas={d.casas} comando={comando} usar={(c) => { muda({ ...k, semFundo: c }); setTela(null); }} cancelar={() => setTela(null)} aoMexer={setRiscando} />
      : tela === 'fora' && mascara ? <ForaDaMoldura k={k} a={a} arte={arte} moldura={moldura} mascara={mascara} comando={comando} pode={[passos.current.antes.length > 0, passos.current.depois.length > 0]} muda={muda} desfazer={desfazer} refazer={refazer} fechar={() => setTela(null)} aoMexer={setRiscando} /> : <div class="mesa-do-token">
      <div class="encaixe"><div><canvas ref={palco} tabIndex={0} class={pega ? 'pega' : ''} aria-label={t('token.palco')} onPointerDown={descer} onPointerMove={andar} onPointerUp={soltar} onPointerCancel={soltar} onWheel={rodar} />{!arte && !erroDaArte && <p class="achando" role="status">{t('arte.abrindo')}</p>}</div><p class="ajuda">{t('token.palco.ajuda')}</p></div>
      <div class="ajustes">
        <Deslizante rotulo={t('token.zoom')} valor={doZoom(k.zoom)} passo={0.5} mostra={Math.round(k.zoom * 100) + '%'} aoMudar={(v) => muda(comZoom(k, paraZoom(v)), 'zoom')} />
        <Deslizante rotulo={t('token.giro')} valor={k.giro} min={-180} max={180} unidade="°" aoMudar={(v) => muda({ ...k, giro: v }, 'giro')} />
        <div class="pares"><Botao classe="borda" aoClicar={() => muda({ ...k, x: 0, y: 0 })}>{t('token.centralizar')}</Botao><Botao classe="borda" dica={t('token.inteira.dica')} aoClicar={() => muda({ ...k, x: 0, y: 0, zoom: inteira })}>{t('token.inteira')}</Botao><i /><Botao icone="desfazer" dica={t('desfazer')} parado={!p.antes.length} aoClicar={desfazer} /><Botao icone="refazer" dica={t('refazer')} parado={!p.depois.length} aoClicar={refazer} /></div>
        {!a.transparente && (k.semFundo ? <div class="qual-moldura"><Icone n="certo" t={18} /><span>{t('semfundo.feito')}</span><Botao icone="pincel" dica={t('semfundo.corrigir')} aoClicar={() => setTela('recorta')} /><Botao icone="lixo" dica={t('semfundo.devolver')} aoClicar={() => { const { semFundo: _, ...r } = k; muda(r); }} /></div> : <Botao classe="cheio borda" icone="varinha" dica={t('semfundo.dica')} aoClicar={() => setTela('recorta')}>{t('semfundo.abrir')}</Botao>)}
        <Botao classe="cheio borda" icone="pincel" dica={t('fora.dica')} aoClicar={() => setTela('fora')}>{t(saiDaMoldura(k) ? 'fora.ajustar' : 'fora.abrir')}</Botao>
        {ficaBorrado(k, a, ladoDoToken(d.casas), moldura?.furo ?? 0.8) && <p class="conferencia ruim borrado"><Icone n="alerta" t={19} /><span>{t('token.borrado')}</span></p>}
        <section><h3>{t('token.moldura')}</h3><div class="aros">{[{ id: SIMPLES, nome: t('token.moldura.simples') }, ...molduras].map((m) => <button type="button" key={m.id} class={m.id === k.moldura ? 'ligado' : ''} aria-pressed={m.id === k.moldura} title={m.nome} aria-label={m.nome} onClick={() => muda({ ...k, moldura: m.id })}><Aro id={m.id} cor={k.aro} /></button>)}<button type="button" class="instalar" title={t('token.moldura.instalar.dica')} onClick={() => void instalar()}><Icone n="mais" /><small>{t('token.moldura.instalar')}</small></button></div>
          {emUso && <div class="qual-moldura"><span>{emUso.nome}</span>{podeTirarMoldura() && <Botao icone="lixo" dica={t('token.moldura.tirar', { nome: emUso.nome })} aoClicar={() => void desinstalar(emUso.id)} />}</div>}</section>
        {(k.moldura === SIMPLES || semMoldura) && <section><h3>{t('token.aro')}</h3><div class="cores">{METAIS.map((c) => tinta(k.aro, c.cor, c.nome[idioma()], 'aro'))}{outra(k.aro, METAIS.some((c) => c.cor === k.aro), 'aro', k.aro)}</div></section>}
        <section><h3>{t('token.fundo')}</h3><div class="cores">{tinta(k.fundo, 'auto', t('token.fundo.auto'), 'fundo', auto)}{CORES.map((c) => tinta(k.fundo, c.cor, c.nome[idioma()], 'fundo'))}{outra(k.fundo, k.fundo === 'auto' || CORES.some((c) => c.cor === k.fundo), 'fundo', k.fundo === 'auto' ? auto : k.fundo)}</div>
          {a.fundoBranco && <Chave rotulo={t('token.recorte')} ligada={!!k.recorte} aoMudar={(v) => { const { recorte: _, ...r } = k; muda(v ? { ...r, recorte: true } : r); }} />}</section>
        <section class="no-mapa"><canvas ref={mapa} aria-hidden="true" /><div><h3>{t('token.mapa')}</h3><p class="ajuda">{t(d.casas < 1 ? 'token.mapa.meio' : d.casas === 1 ? 'token.mapa.um' : 'token.mapa.varios', { n: d.casas })}</p></div></section>
        {k.arte !== d.retrato && <Chave rotulo={t('retrato.trocar')} ajuda={t('retrato.trocar.ajuda')} ligada={retrato} aoMudar={setRetrato} />}
      </div></div>}
    {queixas.map((q) => <p class="conferencia ruim" role="alert"><Icone n="alerta" t={19} /><span>{q}</span></p>)}
    {!(tela && k && !escolhe) && <div class="pe">{k && !escolhe && <Botao classe="borda" icone="imagem" parado={ocupado} aoClicar={() => setEscolhe(true)}>{t('arte.trocar')}</Botao>}{d.temAntigo && <Botao classe="borda" icone="relogio" dica={t('antigo.dica')} parado={ocupado} aoClicar={() => void fazer(d.voltarAoAntigo)}>{t('antigo.voltar')}</Botao>}<i />{abrindo && escolhe && <span class="ajuda" role="status">{t('arte.abrindo')}</span>}
      {escolhe && k ? <Botao aoClicar={() => setEscolhe(false)}>{t('arte.voltar')}</Botao> : <Botao parado={ocupado} aoClicar={d.fechar}>{t('cancelar')}</Botao>}{k && a && !escolhe && <Botao classe="principal" icone="certo" parado={ocupado || !arte || !moldura} aoClicar={() => void fazer(async () => { /* pede de novo: a arte da tela pode ser a de um instante atrás */ const n = semMoldura ? { ...k, moldura: SIMPLES } : k; await d.guardar(n, a, await figuraDe(n, a), (await molduraDe(n.moldura, n.aro)) ?? moldura!, retrato && k.arte !== d.retrato); })}>{t(ocupado ? 'guardando' : 'token.guardar')}</Botao>}</div>}
  </div>;
}
