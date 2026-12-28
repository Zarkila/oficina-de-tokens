/** Com Espaço apertado, o mouse arrasta a vista. Só vale com o foco nesta janela: escrever um espaço no chat do Foundry continua funcionando. */
export function ouvirEspaco(palco: HTMLElement, aoMudar: (apertado: boolean) => void): () => void {
  const raiz = palco.getRootNode() as ShadowRoot, desce = (e: Event): void => { const v = e as KeyboardEvent, alvo = v.composedPath()[0]; if (v.code !== 'Space' || (alvo instanceof Element && alvo.closest('button,input'))) return; v.preventDefault(); aoMudar(true); }, sobe = (v: KeyboardEvent): void => { if (v.code === 'Space') aoMudar(false); };
  raiz.addEventListener('keydown', desce); addEventListener('keyup', sobe, true); return () => { raiz.removeEventListener('keydown', desce); removeEventListener('keyup', sobe, true); };
}
