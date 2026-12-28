/** A janela em que o mestre escolhe a arte e a encaixa na moldura. Adaptada da janela do token do Iluminura: as contas, os gestos e o desfazer são os mesmos. */
import type { JSX } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { idioma, t } from '../idiomas/idioma.ts';
import { doComputador, doFoundry, ehDoModulo, guardarMoldura, lerArte, lerMoldura, MINIATURAS, molduraEmUso, molduraPronta, molduras as listar, nomeDa, podeProcurar, reabrirMoldura, receber, receberMoldura, tirarMoldura, type Fonte, type MolduraInstalada } from '../foundry/arquivos.ts';
import { aoMudarQuemGuarda, porQueNaoGuarda } from '../foundry/ponte.ts';
import { alcanceDa, ARO_PADRAO, comZoom, ficaBorrado, ladoDoToken, noFuro, saiDaMoldura, SIMPLES, tokenNovo, ZOOM } from '../modelo/token.ts';
import type { ArquivoDeImagem, Contorno, Token } from '../modelo/tipos.ts';
import { CORES, METAIS } from '../visual/cores.ts';
import { Mascara } from '../visual/fora.ts';
import { MINIATURA, TEMAS, type Tema } from '../visual/prontas.ts';
import { corDoFundo, desenharToken, pintarToken, porArte, type Arte, type Moldura } from '../visual/token.ts';
import { conhecer, figuraDe, LADO_DA_MASCARA, molduraDe, saidaPequena, soAFigura } from './artes.ts';
import { ForaDaMoldura, type Comando } from './fora.tsx';
import { PrepararMoldura } from './moldura.tsx';
import { Botao, Chave, Deslizante, Icone } from './pecas.tsx';
import { TirarFundo } from './semfundo.tsx';

/** Quanto da janela o token ocupa: em volta dele aparece, apagado, o resto da arte. */
const noPalco = (k: Token | null, a: ArquivoDeImagem | null, m: Moldura | null): number => Math.min(m?.passa ? 0.47 / m.alcance : 0.8, k && a && saiDaMoldura(k) ? Math.min(0.8, 0.47 / alcanceDa(k, a, m?.furo ?? 0.8)) : 0.8), LOG = Math.log(ZOOM.max / ZOOM.min), doZoom = (z: number): number => (Math.log(z / ZOOM.min) / LOG) * 100, paraZoom = (v: number): number => ZOOM.min * Math.exp((v / 100) * LOG);
const dizer = (e: unknown): string => (e instanceof Error ? e.message : String(e)), nomeDoCaminho = (c: string): string => { const n = c.split('/').at(-1)!.split('?')[0]!; try { return decodeURIComponent(n); } catch { return n; } };
const IMAGENS = 'image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp,image/svg+xml';

/** O que a janela recebe do ator, e o que ela pede de volta. */
export interface Trabalho {
  nome: string; casas: number; /** a imagem da ficha, se serve de arte */ retrato: string | null; /** o ajuste da última vez */ inicio: Token | null; temAntigo: boolean;
  guardar: (k: Token, a: ArquivoDeImagem, arte: Arte, m: Moldura, trocarRetrato: boolean) => Promise<void>; voltarAoAntigo: () => Promise<void>; fechar: () => void; /** há algo que se perderia ao fechar */ aoMudar: (mudou: boolean) => void;
}

/** O tema que a lista mostra: vazio é a lista inteira. Vale até o Foundry fechar. */
type Grupo = Tema | 'suas'; let ultimoTema: Grupo | '' = '';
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
  const e = Math.max(1, devicePixelRatio), n = Math.round(lado * e), x = c.getContext('2d')!, folga = !!sai || m.passa; c.width = c.height = n; const todo = desenharToken(Math.max(256, Math.round(n * (folga ? 1 : 1.5))), k, arte, m, sai, folga), chao = folga ? 0.6 : 0.8, t0 = n * chao * Math.min(1, casas), w = folga ? t0 * 2 : t0, p = (n - w) / 2, q = (n * chao) / Math.max(1, casas); x.imageSmoothingQuality = 'high';
  x.fillStyle = '#8d8672'; x.fillRect(0, 0, n, n); x.strokeStyle = 'rgba(30,24,16,.42)'; x.lineWidth = e; for (let v = (n * (1 - chao) / 2) % q; v < n; v += q) { x.beginPath(); x.moveTo(v, 0); x.lineTo(v, n); x.moveTo(0, v); x.lineTo(n, v); x.stroke(); } x.drawImage(todo, p, p, w, w);
}
/** A tela que tira o fundo, com a arte inteira aberta. */
function Recortar({ k, a, casas, comando, usar, cancelar, aoMexer }: { k: Token; a: ArquivoDeImagem; casas: number; comando: { current: Comando | null }; usar: (c: Contorno) => void; cancelar: () => void; aoMexer: (v: boolean) => void }): JSX.Element {
  const { semFundo, ...inteiro } = k, { arte, moldura } = useDesenho(inteiro, a), vez = useRef(0);
  const mostrar = (c: HTMLCanvasElement, aneis: number[][]): void => { if (!moldura) return; const esta = ++vez.current; void figuraDe(inteiro, a, true).then((q) => { if (esta !== vez.current || !c.isConnected) return; const s = soAFigura(q, aneis); porNoMapa(c, k, s, moldura, saidaPequena(k, a), 104, casas); s.b.close(); }, () => undefined); };
  return <TirarFundo a={a} arte={arte} inicio={semFundo} comando={comando} mostrar={mostrar} usar={usar} cancelar={cancelar} aoMexer={aoMexer} />;
}
/** Uma moldura da lista. As instaladas só se abrem quando aparecem, e só a miniatura fica na memória. */
const vistas = new Map<string, HTMLCanvasElement>();
function Aro({ id, cor }: { id: string; cor: string }): JSX.Element {
  const r = useRef<HTMLCanvasElement>(null), simples = id === SIMPLES; useEffect(() => {
    const c = r.current!, por = (de: HTMLCanvasElement): void => { c.width = de.width; c.height = de.height; c.getContext('2d')!.drawImage(de, 0, 0); }, ja = vistas.get(id); if (simples) { let vivo = true; void molduraDe(id, cor).then((m) => { if (vivo) m?.miniatura(c, 128); }); return () => { vivo = false; }; } if (ja) return por(ja);
    let vivo = true; const o = new IntersectionObserver((v) => { if (!v.some((x) => x.isIntersecting)) return; o.disconnect(); void lerMoldura(id).then((m) => { if (!m) return; const g = document.createElement('canvas'); m.miniatura(g, 128); m.soltar(); if (vistas.size > 300) vistas.clear(); vistas.set(id, g); if (vivo) por(g); }, () => undefined); }); o.observe(c); return () => { vivo = false; o.disconnect(); };
  }, [id, simples ? cor : '']); return <canvas ref={r} aria-hidden="true" />;
}
/** Uma das que vêm com o módulo, tirada da imagem em que estão todas. */
const Pronta = ({ vez }: { vez: number }): JSX.Element => { const { porLinha, linhas } = MINIATURA; return <span class="miniatura" style={{ backgroundImage: `url("${MINIATURAS}")`, backgroundSize: `${porLinha * 100}% ${linhas * 100}%`, backgroundPosition: `${((vez % porLinha) / (porLinha - 1)) * 100}% ${(Math.floor(vez / porLinha) / (linhas - 1)) * 100}%` }} />; };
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
  const [k, setK] = useState<Token | null>(null), [a, setA] = useState<ArquivoDeImagem | null>(null), [escolhe, setEscolhe] = useState(!d.inicio), [abrindo, setAbrindo] = useState(!!d.inicio), [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false), [molduras, setMolduras] = useState<MolduraInstalada[]>([]), prontas = useMemo(molduraPronta, []), [tema, setTema] = useState(ultimoTema), [naoGuarda, setNaoGuarda] = useState(porQueNaoGuarda), [retrato, setRetrato] = useState(false), [tamanho, setTamanho] = useState(0), [pega, setPega] = useState(false), /** a ferramenta aberta no lugar do ajuste */ [tela, setTela] = useState<'recorta' | 'fora' | 'moldura' | null>(null), [fonte, setFonte] = useState<Fonte | null>(null), [riscando, setRiscando] = useState(false);
  const casa = useRef<HTMLDivElement>(null), palco = useRef<HTMLCanvasElement>(null), mapa = useRef<HTMLCanvasElement>(null), passos = useRef({ antes: [] as Passo[], depois: [] as Passo[], junta: '', quando: 0 }), mao = useRef<{ x: number; y: number; de: Token } | null>(null), pedido = useRef(0);
  /** Trocar a arte também se desfaz: por isso cada passo leva a arte junto. */
  interface Passo { k: Token; a: ArquivoDeImagem }
  const { arte, moldura, semMoldura, erro: erroDaArte } = useDesenho(k, a), mascara = useMemo(() => (a ? new Mascara(a, LADO_DA_MASCARA) : null), [a?.arquivo]), comando = useRef<Comando>(null), mexeu = k ? riscando || retrato || JSON.stringify(k) !== JSON.stringify(d.inicio) : false; useEffect(() => d.aoMudar(mexeu), [mexeu]);
  const focar = (): void => casa.current?.querySelector<HTMLElement>('.encaixe canvas,button')?.focus({ preventScroll: true });
  const atualizarLista = (): Promise<void> => listar().then(setMolduras, () => undefined); useEffect(() => { void atualizarLista(); let antes = porQueNaoGuarda(); return aoMudarQuemGuarda(() => { const agora = porQueNaoGuarda(); setNaoGuarda(agora); if (antes && !agora) void atualizarLista(); antes = agora; }); }, []); useLayoutEffect(focar, [escolhe, !k, tela]);
  useLayoutEffect(() => { const c = palco.current; if (!c) return; const o = new ResizeObserver(() => setTamanho(Math.round(c.getBoundingClientRect().width))); o.observe(c); return () => o.disconnect(); }, [escolhe, !k, tela]);
  useEffect(() => { if (!d.inicio) return; const i = d.inicio; conhecer(i.arte, nomeDoCaminho(i.arte)).then((q) => { setA(q); setK(noFuro(i, q)); }, (e) => { setErro(dizer(e)); setEscolhe(true); }).finally(() => setAbrindo(false)); }, []);
  useEffect(() => {
    const c = palco.current; if (!c || !k || !moldura || !tamanho || tela) return; const q = requestAnimationFrame(() => {
      const n = Math.round(tamanho * Math.max(1, devicePixelRatio)), lado = Math.round(n * noPalco(mao.current?.de ?? k, a, moldura)), sai = saiDaMoldura(k) ? mascara?.por(k.fora) ?? null : null, x = c.getContext('2d')!; if (c.width !== n) c.width = c.height = n; x.clearRect(0, 0, n, n);
      if (arte) { x.save(); x.globalAlpha = 0.2; x.translate(n / 2, n / 2); porArte(x, k, arte, moldura.furo * lado); x.restore(); } pintarToken(x, n, n, Math.round(n / 2), Math.round(n / 2), lado, k, arte, moldura, sai, true); if (mapa.current) porNoMapa(mapa.current, k, arte, moldura, sai, 104, d.casas); c.dataset.pronto = arte ? k.arte : '';
    }); return () => cancelAnimationFrame(q);
  }, [k, arte, moldura, tamanho, escolhe, tela]);

  /** A moldura em uso fica à vista na lista, que é comprida e rola sozinha. */
  const aros = useRef<HTMLDivElement>(null), naLista = molduras.length; useLayoutEffect(() => { const l = aros.current, b = l?.querySelector<HTMLElement>('.ligado'); if (!l || !b) return; const y = b.offsetTop; if (y < l.scrollTop + 26 || y + b.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = y - (l.clientHeight - b.offsetHeight) / 2; }, [k?.moldura, naLista, !k, escolhe, tela, tema]);
  const verTema = (q: Grupo | ''): void => { ultimoTema = q; setTema(q); };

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
  const porMoldura = async (id: string): Promise<void> => { await atualizarLista(); if (tema) verTema('suas'); if (k && k.moldura !== id) muda({ ...k, moldura: id }); }, preparar = (f: Fonte): void => { setFonte(f); setTela('moldura'); };
  /** A que já está pronta entra na lista; a que precisa de algum acerto abre o preparo. */
  const instalar = async (): Promise<void> => { const f = await doComputador('image/png,image/webp,image/jpeg,image/avif'); if (f) await fazer(async () => { const r = await receberMoldura(f); if (typeof r === 'string') await porMoldura(r); else preparar(r); }); };
  const desinstalar = async (id: string): Promise<void> => { setErro(''); try { await tirarMoldura(id); await atualizarLista(); if (k?.moldura === id) muda({ ...k, moldura: SIMPLES }); } catch (e) { setErro(dizer(e)); } };
  const fazer = async (f: () => Promise<void>): Promise<void> => { setErro(''); setOcupado(true); try { await f(); } catch (e) { console.warn('oficina-de-tokens |', e); setErro(dizer(e)); } finally { setOcupado(false); } };

  /** Onde o mouse está, contado do meio do furo, em larguras dele. */
  const noAro = (e: MouseEvent): { x: number; y: number } => { const r = palco.current!.getBoundingClientRect(), l = r.width * noPalco(mao.current?.de ?? k, a, moldura) * (moldura?.furo ?? 0.8); return { x: (e.clientX - r.x - r.width / 2) / l, y: (e.clientY - r.y - r.height / 2) / l }; };
  const descer = (e: PointerEvent): void => { if (e.button || !k) return; palco.current!.focus({ preventScroll: true }); palco.current!.setPointerCapture(e.pointerId); const p = noAro(e); mao.current = { x: p.x - k.x, y: p.y - k.y, de: k }; setPega(true); };
  const andar = (e: PointerEvent): void => { const g = mao.current; if (!g || !k || !a) return; const p = noAro(e); setK(noFuro({ ...k, x: p.x - g.x, y: p.y - g.y }, a)); };
  const soltar = (): void => { const g = mao.current; mao.current = null; setPega(false); if (g && k && a && (g.de.x !== k.x || g.de.y !== k.y)) { const p = passos.current; p.antes.push({ k: g.de, a }); p.depois = []; p.junta = ''; } };
  const rodar = (e: WheelEvent): void => { e.preventDefault(); if (!k || mao.current) return; const p = noAro(e); muda(comZoom(k, k.zoom * Math.exp(-e.deltaY * 0.0014), p.x, p.y), 'roda'); };
  /** As teclas só valem com o foco aqui dentro, e não chegam ao Foundry. */
  const tecla = (e: KeyboardEvent): void => {
    const c = e.ctrlKey || e.metaKey, q = e.key.toLowerCase(), faz = (f: () => void): void => { e.preventDefault(); e.stopPropagation(); f(); }, noTexto = (e.composedPath()[0] as HTMLInputElement).type === 'text'; if (noTexto && e.key !== 'Escape') return;
    if (tela && !escolhe && comando.current) { const m = comando.current; if (e.key === 'Escape') return faz(m.sair); if (c && (q === 'z' || q === 'y')) return faz(q === 'y' || e.shiftKey ? m.refazer : m.desfazer); return; }
    if (e.key === 'Escape') return faz(() => { if (escolhe && k) setEscolhe(false); else d.fechar(); }); if (c && (q === 'z' || q === 'y') && !escolhe && !mao.current) return faz(q === 'y' || e.shiftKey ? refazer : desfazer);
  };
  /** Um botão que some leva o foco embora: ele volta para o palco. */
  const devolver = (): void => { requestAnimationFrame(() => { const r = casa.current?.getRootNode() as ShadowRoot | undefined; if (r && !r.activeElement) focar(); }); };

  const inteira = a ? Math.min(a.largura, a.altura) / Math.max(a.largura, a.altura) : 1, auto = corDoFundo({ fundo: 'auto' } as Token, a?.cor ?? '#5a4636'), queixas = [erro || (escolhe ? '' : erroDaArte), k && semMoldura && !escolhe && !tela ? t('token.moldura.falta') : ''].filter(Boolean), deFora = k && k.moldura !== SIMPLES && !semMoldura && !ehDoModulo(k.moldura) && !molduras.some((m) => m.id === k.moldura) ? [{ id: k.moldura, nome: nomeDa(k.moldura) }] : [], /* a que saiu da lista continua à vista enquanto este token a usa */ suas: MolduraInstalada[] = [...deFora, ...molduras], grupos = ([['suas', suas], ...TEMAS.map((q) => [q, prontas.filter((m) => m.tema === q)])] as [Grupo, MolduraInstalada[]][]).filter(([, l]) => l.length), so = grupos.find(([q]) => q === tema), emUso = [...suas, ...prontas].find((m) => m.id === k?.moldura), p = passos.current;
  const umAro = (m: MolduraInstalada): JSX.Element => <button type="button" key={m.id} class={m.id === k!.moldura ? 'ligado' : ''} aria-pressed={m.id === k!.moldura} title={m.nome} aria-label={m.nome} onClick={() => muda({ ...k!, moldura: m.id })}>{m.vez === undefined ? <Aro id={m.id} cor={k!.aro} /> : <Pronta vez={m.vez} />}<small>{m.nome}</small></button>;
  const tinta = (valor: string, c: string, nome: string, campo: 'fundo' | 'aro', cor = c): JSX.Element => <button type="button" key={c} class={'cor' + (valor === c ? ' ligado' : '')} style={{ '--cor': cor }} title={nome} aria-label={nome} aria-pressed={valor === c} onClick={() => muda({ ...k!, [campo]: c })} />;
  const outra = (valor: string, pronta: boolean, campo: 'fundo' | 'aro', cor: string): JSX.Element => <label class={'cor outra' + (pronta ? '' : ' ligado')} title={t('cor.outra')} style={{ '--cor': pronta ? 'transparent' : valor }}><input type="color" aria-label={t('cor.outra')} value={cor} onInput={(e) => muda({ ...k!, [campo]: e.currentTarget.value }, campo)} /></label>;
  return <div class="token" ref={casa} onKeyDown={tecla} onPointerUp={devolver} tabIndex={-1} aria-busy={ocupado || abrindo}>
    {escolhe || !k || !a ? (abrindo && !escolhe ? <p class="esperando" role="status">{t('arte.abrindo')}</p> : <DeOnde retrato={d.retrato} atual={k?.arte} daFicha={() => void usar(d.retrato!, nomeDoCaminho(d.retrato!))} computador={() => void doPc()} foundry={() => doFoundry(k?.arte ?? d.retrato ?? '', (c) => void usar(c, nomeDoCaminho(c)))} />) : tela === 'recorta' ? <Recortar key={k.arte} k={k} a={a} casas={d.casas} comando={comando} usar={(c) => { muda({ ...k, semFundo: c }); setTela(null); }} cancelar={() => setTela(null)} aoMexer={setRiscando} />
      : tela === 'fora' && mascara ? <ForaDaMoldura k={k} a={a} arte={arte} moldura={moldura} mascara={mascara} comando={comando} pode={[passos.current.antes.length > 0, passos.current.depois.length > 0]} muda={muda} desfazer={desfazer} refazer={refazer} fechar={() => setTela(null)} aoMexer={setRiscando} />
      : tela === 'moldura' && fonte ? <PrepararMoldura key={fonte.chave} fonte={fonte} k={k} arte={arte} comando={comando} ocupado={ocupado} semGravar={!!naoGuarda} mostrar={(c, m) => porNoMapa(c, k, arte, m, null, 104, d.casas)} cancelar={() => setTela(null)} aoMexer={setRiscando} usar={(...r) => void fazer(async () => { await porMoldura(await guardarMoldura(fonte, ...r)); setTela(null); })} /> : <div class="mesa-do-token">
      <div class="encaixe"><div><canvas ref={palco} tabIndex={0} class={pega ? 'pega' : ''} aria-label={t('token.palco')} onPointerDown={descer} onPointerMove={andar} onPointerUp={soltar} onPointerCancel={soltar} onWheel={rodar} />{!arte && !erroDaArte && <p class="achando" role="status">{t('arte.abrindo')}</p>}</div><p class="ajuda">{t('token.palco.ajuda')}</p></div>
      <div class="ajustes">
        <Deslizante rotulo={t('token.zoom')} valor={doZoom(k.zoom)} passo={0.5} mostra={Math.round(k.zoom * 100) + '%'} aoMudar={(v) => muda(comZoom(k, paraZoom(v)), 'zoom')} />
        <Deslizante rotulo={t('token.giro')} valor={k.giro} min={-180} max={180} unidade="°" aoMudar={(v) => muda({ ...k, giro: v }, 'giro')} />
        <div class="pares"><Botao classe="borda" aoClicar={() => muda({ ...k, x: 0, y: 0 })}>{t('token.centralizar')}</Botao><Botao classe="borda" dica={t('token.inteira.dica')} aoClicar={() => muda({ ...k, x: 0, y: 0, zoom: inteira })}>{t('token.inteira')}</Botao><i /><Botao icone="desfazer" dica={t('desfazer')} parado={!p.antes.length} aoClicar={desfazer} /><Botao icone="refazer" dica={t('refazer')} parado={!p.depois.length} aoClicar={refazer} /></div>
        {!a.transparente && (k.semFundo ? <div class="qual-moldura"><Icone n="certo" t={18} /><span>{t('semfundo.feito')}</span><Botao icone="pincel" dica={t('semfundo.corrigir')} aoClicar={() => setTela('recorta')} /><Botao icone="lixo" dica={t('semfundo.devolver')} aoClicar={() => { const { semFundo: _, ...r } = k; muda(r); }} /></div> : <Botao classe="cheio borda" icone="varinha" dica={t('semfundo.dica')} aoClicar={() => setTela('recorta')}>{t('semfundo.abrir')}</Botao>)}
        <Botao classe="cheio borda" icone="pincel" dica={t('fora.dica')} aoClicar={() => setTela('fora')}>{t(saiDaMoldura(k) ? 'fora.ajustar' : 'fora.abrir')}</Botao>
        {ficaBorrado(k, a, ladoDoToken(d.casas), moldura?.furo ?? 0.8) && <p class="conferencia ruim borrado"><Icone n="alerta" t={19} /><span>{t('token.borrado')}</span></p>}
        <section><div class="titulo"><h3>{t('token.moldura')}</h3><select aria-label={t('token.moldura.tema')} value={so ? tema : ''} onChange={(e) => verTema(e.currentTarget.value as Grupo | '')}><option value="">{t('token.moldura.todas', { n: suas.length + prontas.length })}</option>{grupos.map(([q, l]) => <option key={q} value={q}>{`${t(`tema.${q}`)} (${l.length})`}</option>)}</select></div>
          <div class="aros" ref={aros}><div class="grade">{umAro({ id: SIMPLES, nome: t('token.moldura.simples') })}<button type="button" key="instalar" class="instalar" title={t('token.moldura.instalar.dica')} disabled={ocupado} onClick={() => void instalar()}><span><Icone n="mais" t={24} /></span><small>{t('token.moldura.instalar')}</small></button>{so?.[1].map(umAro)}</div>
            {!so && grupos.map(([q, l]) => <div key={q} class="tema"><h4>{t(`tema.${q}`)}</h4><div class="grade">{l.map(umAro)}</div></div>)}</div>
          {emUso && <div class="qual-moldura"><span>{emUso.nome}</span><Botao icone="pincel" dica={t('moldura.ajustar', { nome: emUso.nome })} parado={ocupado} aoClicar={() => void fazer(async () => preparar(await reabrirMoldura(emUso.id, emUso.nome)))} />{!ehDoModulo(emUso.id) && !deFora.length && <Botao icone="lixo" dica={t('token.moldura.tirar', { nome: emUso.nome })} aoClicar={() => void desinstalar(emUso.id)} />}</div>}</section>
        {(k.moldura === SIMPLES || semMoldura) && <section><h3>{t('token.aro')}</h3><div class="cores">{METAIS.map((c) => tinta(k.aro, c.cor, c.nome[idioma()], 'aro'))}{outra(k.aro, METAIS.some((c) => c.cor === k.aro), 'aro', k.aro)}</div></section>}
        <section><h3>{t('token.fundo')}</h3><div class="cores">{tinta(k.fundo, 'auto', t('token.fundo.auto'), 'fundo', auto)}{CORES.map((c) => tinta(k.fundo, c.cor, c.nome[idioma()], 'fundo'))}{outra(k.fundo, k.fundo === 'auto' || CORES.some((c) => c.cor === k.fundo), 'fundo', k.fundo === 'auto' ? auto : k.fundo)}</div>
          {a.fundoBranco && <Chave rotulo={t('token.recorte')} ligada={!!k.recorte} aoMudar={(v) => { const { recorte: _, ...r } = k; muda(v ? { ...r, recorte: true } : r); }} />}</section>
        <section class="no-mapa"><canvas ref={mapa} aria-hidden="true" /><div><h3>{t('token.mapa')}</h3><p class="ajuda">{t(d.casas < 1 ? 'token.mapa.meio' : d.casas === 1 ? 'token.mapa.um' : 'token.mapa.varios', { n: d.casas })}</p></div></section>
        {k.arte !== d.retrato && <Chave rotulo={t('retrato.trocar')} ajuda={t('retrato.trocar.ajuda')} ligada={retrato} aoMudar={setRetrato} />}
      </div></div>}
    {naoGuarda && k && !escolhe && <p class="conferencia espera" role="status"><Icone n="relogio" t={19} /><span>{naoGuarda}</span></p>}
    {queixas.map((q) => <p class="conferencia ruim" role="alert"><Icone n="alerta" t={19} /><span>{q}</span></p>)}
    {!(tela && k && !escolhe) && <div class="pe">{k && !escolhe && <Botao classe="borda" icone="imagem" parado={ocupado} aoClicar={() => setEscolhe(true)}>{t('arte.trocar')}</Botao>}{d.temAntigo && <Botao classe="borda" icone="relogio" dica={t('antigo.dica')} parado={ocupado} aoClicar={() => void fazer(d.voltarAoAntigo)}>{t('antigo.voltar')}</Botao>}<i />{abrindo && escolhe && <span class="ajuda" role="status">{t('arte.abrindo')}</span>}
      {escolhe && k ? <Botao aoClicar={() => setEscolhe(false)}>{t('arte.voltar')}</Botao> : <Botao parado={ocupado} aoClicar={d.fechar}>{t('cancelar')}</Botao>}{k && a && !escolhe && <Botao classe="principal" icone="certo" parado={ocupado || !arte || !moldura || !!naoGuarda} aoClicar={() => void fazer(async () => { /* pede de novo: a arte da tela pode ser a de um instante atrás */ const n = semMoldura ? { ...k, moldura: SIMPLES } : k; await d.guardar(n, a, await figuraDe(n, a), (await molduraDe(n.moldura, n.aro)) ?? moldura!, retrato && k.arte !== d.retrato); })}>{t(ocupado ? 'guardando' : 'token.guardar')}</Botao>}</div>}
  </div>;
}
