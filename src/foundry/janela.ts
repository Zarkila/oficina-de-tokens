/** A janela do Foundry em volta da tela do módulo, e o que acontece ao guardar e ao voltar ao token antigo. */
import { h, render } from 'preact';
import { t } from '../idiomas/idioma.ts';
import { ladoDoToken, saiDaMoldura } from '../modelo/token.ts';
import type { ArquivoDeImagem, Token } from '../modelo/tipos.ts';
import { esquecerArtes, LADO_DA_MASCARA } from '../tela/artes.ts';
import folha from '../tela/tela.css';
import { JanelaDoToken, type Trabalho } from '../tela/token.tsx';
import { Mascara } from '../visual/fora.ts';
import { fecharOficina } from '../visual/oficina.ts';
import { desenharToken, type Arte, type Moldura } from '../visual/token.ts';
import { guardarArte, guardarToken, usouMoldura } from './arquivos.ts';
import { porQueNaoGuarda } from './ponte.ts';
import { ajusteDe, atualizarNoMapa, casasDe, cenasDe, comImagemNossa, comOutraImagem, imagemDaFicha, soOMestreDevolve, porNaFicha, quantos, temAntigo, voltarAoAntigo, voltarNoMapa } from './ficha.ts';

const avisar = (texto: string): void => { ui.notifications.warn(texto); };
const limpo = (s: string): string => foundry.utils.escapeHTML(s);
/** As perguntas saem na janela de confirmação do próprio Foundry. O "não" já vem marcado. */
const perguntar = (titulo: string, linhas: string[], sim: string, nao: string): Promise<boolean> => foundry.applications.api.DialogV2.confirm({ window: { title: titulo, icon: 'fa-solid fa-circle-user' }, position: { width: 460 }, content: linhas.map((l) => `<p>${limpo(l)}</p>`).join(''), yes: { label: sim, default: false }, no: { label: nao, default: true }, rejectClose: false }).then((r: unknown) => r === true);
type NaCena = ReturnType<typeof comOutraImagem>;
const perguntarDoMapa = (nome: string, l: NaCena, um: 'mapa.pergunta.um' | 'mapa.antigo.um', varios: 'mapa.pergunta' | 'mapa.antigo'): Promise<boolean> => { const n = quantos(l), cenas = cenasDe(l); return perguntar(t('mapa.titulo'), [t(n === 1 ? um : varios, { nome, n }), ...(cenas ? [t('mapa.cenas', { cenas })] : [])], t(varios === 'mapa.antigo' ? 'mapa.antigo.sim' : 'mapa.sim'), t('mapa.nao')); };

const abertas = new Set<unknown>();
function criarClasse(): any {
  return class OficinaDeTokens extends foundry.applications.api.ApplicationV2 {
    static DEFAULT_OPTIONS = { classes: ['oficina-de-tokens'], window: { icon: 'fa-solid fa-circle-user', resizable: true, contentClasses: ['oficina-de-tokens-miolo'] } };
    ator: any; mudou = false; perguntando = false; raiz: ShadowRoot | null = null;
    constructor(ator: any) { super({ id: 'oficina-de-tokens-' + ator.uuid.replaceAll('.', '-'), position: { width: Math.min(1100, innerWidth - 40), height: Math.min(870, innerHeight - 40) } }); this.ator = ator; }
    get title(): string { return t('janela.titulo', { nome: this.ator.name }); }
    /** Os desenhos e as letras são desta janela do navegador: ela não se solta para outra. */
    _canDetach(): boolean { return false; }
    async _renderHTML(): Promise<null> { return null; }
    /** A tela mora numa raiz à parte (shadow root): o visual do Foundry e de outros módulos não entra nela, nem o dela sai. */
    _replaceHTML(_: null, miolo: HTMLElement): void {
      if (this.raiz) return; const casa = document.createElement('div'); casa.className = 'oficina-de-tokens-casa'; casa.dataset.keyboardFocus = 'true'; /* com o foco aqui, os atalhos do Foundry esperam */ miolo.append(casa); this.raiz = casa.attachShadow({ mode: 'open' });
      const estilo = document.createElement('style'); estilo.textContent = folha; const lugar = document.createElement('div'); lugar.className = 'lugar'; this.raiz.append(estilo, lugar); abertas.add(this); render(h(JanelaDoToken, { d: this.trabalho() }), lugar);
    }
    trabalho(): Trabalho { const { ator } = this; return { nome: ator.name, casas: casasDe(ator), retrato: imagemDaFicha(ator), inicio: ajusteDe(ator), temAntigo: temAntigo(ator), guardar: (k, a, arte, m, r) => this.guardar(k, a, arte, m, r), voltarAoAntigo: () => this.voltar(), fechar: () => void this.close(), aoMudar: (v) => { this.mudou = v; } }; }

    async guardar(k: Token, a: ArquivoDeImagem, arte: Arte, m: Moldura, trocarRetrato: boolean): Promise<void> {
      const { ator } = this, impede = impedimento(ator) ?? porQueNaoGuarda(); if (impede) throw new Error(impede); // a permissão pode ter mudado com a janela aberta
      const sai = saiDaMoldura(k), maior = sai || m.passa, lado = ladoDoToken(casasDe(ator)), imagem = await desenharToken(lado, k, arte, m, sai ? new Mascara(a, LADO_DA_MASCARA).por(k.fora) : null, maior).convertToBlob({ type: 'image/webp', quality: 0.93 });
      const caminho = await guardarArte(a.arquivo), src = await guardarToken(ator.name, imagem); await porNaFicha(ator, { ...k, arte: caminho }, src, maior, trocarRetrato ? caminho : null);
      usouMoldura(k.moldura, k.aro); this.mudou = false; ui.notifications.info(t('feito.guardado', { nome: ator.name })); await this.close(); const l = comOutraImagem(ator, src);
      if (l.length && await perguntarDoMapa(ator.name, l, 'mapa.pergunta.um', 'mapa.pergunta')) { await atualizarNoMapa(l, src, maior); ui.notifications.info(t('feito.mapa', { n: quantos(l) })); }
    }
    async voltar(): Promise<void> {
      const { ator } = this; if (soOMestreDevolve(ator)) throw new Error(t('antigo.sorteio')); const l = comImagemNossa(ator); await voltarAoAntigo(ator); this.mudou = false; ui.notifications.info(t('feito.antigo', { nome: ator.name })); await this.close();
      if (l.length && await perguntarDoMapa(ator.name, l, 'mapa.antigo.um', 'mapa.antigo')) { await voltarNoMapa(ator, l); ui.notifications.info(t('feito.mapa', { n: quantos(l) })); }
    }
    /** Depois da pergunta, o teclado volta para cá: solto no Foundry, um Espaço pausaria o jogo. A pergunta leva um instante para sair da frente. */
    focar(): void { const faz = (): void => this.raiz?.querySelector<HTMLElement>('.encaixe canvas,button')?.focus({ preventScroll: true }); faz(); setTimeout(() => { if (document.activeElement === document.body) faz(); }, 400); }
    /** Fechar com algo por guardar pergunta antes, venha do botão, do X ou do Esc. */
    async close(o: Record<string, unknown> = {}): Promise<any> {
      if (this.mudou && !o.semPerguntar) { if (this.perguntando) return this; this.perguntando = true; const vai = await perguntar(t('sair.titulo'), [t('sair.pergunta')], t('sair.sim'), t('sair.nao')); this.perguntando = false; if (!vai) { this.focar(); return this; } this.mudou = false; }
      return super.close(o);
    }
    _onClose(o: unknown): void { super._onClose(o); const lugar = this.raiz?.querySelector('.lugar'); if (lugar) render(null, lugar); this.raiz = null; abertas.delete(this); if (!abertas.size) { fecharOficina(); esquecerArtes(); } }
  };
}
let Classe: any = null;

/** Por que esta pessoa não pode mexer neste ator, em palavras dela. `null`: pode. Se ela consegue gravar agora, quem diz é a tela: dá para ajustar tudo enquanto se espera o mestre. */
function impedimento(ator: any): string | null {
  const nome = ator.name; if (ator.pack && game.packs.get(ator.pack)?.locked) return t('sem.compendio', { nome }); return ator.canUserModify(game.user, 'update') ? null : t('sem.editar', { nome });
}
/** Abre a janela para um ator. A ficha aberta por um token solto do mapa leva ao ator do mundo, que é onde o token fica guardado. */
export function abrirOficina(quem: any): void {
  const ator = quem?.isToken ? game.actors.get(quem.id) : quem; if (!ator) return avisar(t('sem.ator')); const impede = impedimento(ator); if (impede) return avisar(impede);
  Classe ??= criarClasse(); const j = foundry.applications.instances.get('oficina-de-tokens-' + ator.uuid.replaceAll('.', '-')); if (j) { j.bringToFront(); return; } void new Classe(ator).render({ force: true });
}
