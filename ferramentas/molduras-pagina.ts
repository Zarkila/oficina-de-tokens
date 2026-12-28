/** A parte de ferramentas/molduras.ts que roda no navegador: os mesmos passos da tela de preparo, sem a tela. */
import { encaixeDe, lerPreparo, RECORTE_NOVO, type Encaixe, type Recorte } from '../src/modelo/moldura.ts';
import type { Token } from '../src/modelo/tipos.ts';
import { montarMoldura } from '../src/visual/moldura.ts';
import type { MolduraSemFundo } from '../src/visual/trabalhador.ts';
import { desenharToken, Moldura } from '../src/visual/token.ts';
import { MINIATURA, PRONTAS } from '../src/visual/prontas.ts';

/** `areas`: contornos traçados à mão, em 1024 avos da largura. O que está dentro fica inteiro: é para as partes escuras que têm quase a cor do fundo. */
export interface Receita extends Partial<Recorte> { encaixe?: Partial<Encaixe>; areas?: number[][] }
const b64 = async (b: Blob): Promise<string> => { const v = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < v.length; i += 32768) s += String.fromCharCode(...v.subarray(i, i + 32768)); return btoa(s); };
(window as any).preparar = async (id: string, r: Receita, arte: string | null): Promise<unknown> => {
  const w = new Worker('/trabalhador.js', { type: 'module' }), blob = await (await fetch('/originais/' + id)).blob(), t0 = performance.now(), { encaixe, areas, ...recorte } = r;
  const m = await new Promise<MolduraSemFundo>((ok, nao) => { w.onmessage = (e) => (e.data.erro ? nao(new Error(e.data.erro)) : ok(e.data.r)); w.onerror = (e) => nao(new Error(e.message)); w.postMessage({ n: 1, pedido: { tipo: 'moldura', chave: id, blob, ...RECORTE_NOVO, ...recorte } }); }); w.terminate(); const ms = Math.round(performance.now() - t0);
  if (areas) { const { width: W, height: H } = m.bitmap, c = new OffscreenCanvas(W, H), x = c.getContext('2d')!; x.fillStyle = '#000'; for (const p of areas) { x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo((p[i]! / 1024) * W, (p[i + 1]! / 1024) * W); x.closePath(); x.fill(); } x.globalCompositeOperation = 'source-in'; x.drawImage(await createImageBitmap(blob), 0, 0, W, H); x.globalCompositeOperation = 'destination-over'; x.drawImage(m.bitmap, 0, 0); m.bitmap = c.transferToImageBitmap(); }
  if (!m.aro && !encaixe) return { erro: 'sem aro', ms }; const arquivo = (await montarMoldura(m.bitmap, { ...(m.aro ? encaixeDe(m.aro) : ({} as Encaixe)), ...encaixe }))!, bytes = new Uint8Array(await arquivo.arrayBuffer()), mol = Moldura.de(await createImageBitmap(arquivo), lerPreparo(bytes)!.encaixe)!;
  // as amostras: a moldura num chão claro e num escuro, e um token com ela
  const L = 520, c = new OffscreenCanvas(L * 3, L), x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; for (const [i, a, b] of [[0, '#b9ae93', '#a89d82'], [1, '#3a4636', '#2f3a2c'], [2, '#8d8672', '#858069']] as const) for (let u = 0; u < L; u += 26) for (let v = 0; v < L; v += 26) { x.fillStyle = (u / 26 + v / 26) % 2 ? a : b; x.fillRect(i * L + u, v, 26, 26); }
  const q = document.createElement('canvas'); mol.miniatura(q, L); x.drawImage(q, 0, 0); x.drawImage(q, L, 0); const img = arte ? await createImageBitmap(await (await fetch(arte)).blob()) : null, k: Token = { arte: '', moldura: id, aro: '#b8863b', x: 0, y: 0, zoom: 1, giro: 0, fundo: 'auto' }, tk = desenharToken(512, k, img && { b: img, largura: img.width, altura: img.height, cor: '#7a5a3a' }, mol), g = mol.passa ? L * 1.3 : L * 0.65; x.drawImage(tk, L * 2 + (L - g) / 2, (L - g) / 2, g, g); x.strokeStyle = '#fff'; x.setLineDash([6, 5]); x.strokeRect(L * 2 + L * 0.175, L * 0.175, L * 0.65, L * 0.65);
  // o que saiu, de rosa por cima da imagem original clareada: é por aqui que se vê se um pedaço da moldura foi junto
  const V = 660, o = new OffscreenCanvas(V, V), y = o.getContext('2d', { willReadFrequently: true })!; y.drawImage(m.bitmap, 0, 0, V, V); const fica = y.getImageData(0, 0, V, V).data; y.clearRect(0, 0, V, V); y.drawImage(await createImageBitmap(blob), 0, 0, V, V); const im = y.getImageData(0, 0, V, V), q3 = [240, 20, 160];
  for (let i = 0; i < V * V; i++) { const s = 1 - fica[i * 4 + 3]! / 255; for (let c = 0; c < 3; c++) { const v = 255 * Math.pow(im.data[i * 4 + c]! / 255, 0.55); im.data[i * 4 + c] = v * (1 - s * 0.45) + q3[c]! * s * 0.45; } } y.putImageData(im, 0, 0);
  return { revisao: await b64(await o.convertToBlob()), ms, kb: Math.round(arquivo.size / 1024), aro: m.aro, borda: m.borda, meio: m.meio, temBrilho: m.temBrilho, pronta: m.pronta, passa: mol.passa, alcance: mol.alcance, arquivo: await b64(arquivo), amostra: await b64(await c.convertToBlob()) };
};
/** Todas as da lista numa imagem só, na ordem dela: é o que a janela mostra sem baixar as molduras. */
(window as any).miniaturas = async (): Promise<string> => {
  const { porLinha, lado, linhas } = MINIATURA, c = new OffscreenCanvas(porLinha * lado, linhas * lado), x = c.getContext('2d')!, q = document.createElement('canvas');
  for (const [i, { id }] of PRONTAS.entries()) { const b = await (await fetch(`/prontas/${id}`)).blob(), m = Moldura.de(await createImageBitmap(b), lerPreparo(new Uint8Array(await b.arrayBuffer()))!.encaixe)!; m.miniatura(q, lado); x.drawImage(q, (i % porLinha) * lado, Math.floor(i / porLinha) * lado); m.soltar(); }
  return b64(await c.convertToBlob({ type: 'image/webp', quality: 0.9 }));
};
