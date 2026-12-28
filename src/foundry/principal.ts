/** Por onde o módulo entra no Foundry: os botões, as pastas e a guarda contra o anel dinâmico. */
import { t } from '../idiomas/idioma.ts';
import { registrar } from './arquivos.ts';
import { ehNosso } from './ficha.ts';
import { abrirOficina } from './janela.ts';
import { atender, prepararPastas } from './ponte.ts';

const ICONE = 'fa-solid fa-circle-user';
Hooks.once('init', atender); Hooks.once('setup', registrar);
Hooks.once('ready', () => void prepararPastas());

// a lista de atores e os compêndios de atores: botão direito
Hooks.on('getActorContextOptions', (app: any, itens: any[]) => {
  itens.push({ label: t('botao'), icon: ICONE, onClick: async (_: Event, li: HTMLElement) => { const id = li.closest<HTMLElement>('[data-entry-id]')?.dataset.entryId, c = app.collection; abrirOficina(c?.getDocument && !c.get(id)?.update ? await c.getDocument(id) : c?.get(id)); } });
});
// a ficha: um botão à vista na barra de título, e o mesmo com nome no menu dos três pontinhos
Hooks.on('getHeaderControlsActorSheetV2', (app: any, itens: any[]) => { itens.push({ label: t('botao'), icon: ICONE, onClick: () => abrirOficina(app.actor) }); });
Hooks.on('renderActorSheetV2', (app: any) => {
  const barra = app.window?.header as HTMLElement | undefined; if (!barra || barra.querySelector('.oficina-de-tokens-botao')) return; const b = document.createElement('button'); b.type = 'button'; b.className = `header-control icon ${ICONE} oficina-de-tokens-botao`; b.dataset.tooltip = t('botao'); b.setAttribute('aria-label', t('botao'));
  b.addEventListener('click', (e) => { e.stopPropagation(); abrirOficina(app.actor); }); b.addEventListener('pointerdown', (e) => e.stopPropagation()); b.addEventListener('dblclick', (e) => e.stopPropagation()); (app.window.controls ?? app.window.close)?.before(b);
});
// fichas do modelo antigo, de outros sistemas
Hooks.on('getActorSheetHeaderButtons', (app: any, itens: any[]) => { itens.unshift({ label: t('botao'), class: 'oficina-de-tokens-botao', icon: ICONE, onclick: () => abrirOficina(app.actor) }); });

/** O Foundry tem uma opção do mundo que liga o anel dinâmico, ou solta o giro, em todos os tokens novos. Nos nossos ela não vale: o anel cobriria a moldura. */
Hooks.on('preCreateToken', (d: any) => { if (ehNosso(d.texture?.src)) d.updateSource({ lockRotation: true, 'ring.enabled': false }); });
