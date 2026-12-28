/** O que o módulo guarda. As formas são as do Iluminura, para o mesmo ajuste dar o mesmo token. */

/** O ajuste de um token. `arte`: o caminho da imagem nos dados do Foundry. `aro`: a cor da moldura simples. `x`, `y`: em larguras do furo da moldura. `recorte`: tira o fundo branco. */
export interface Token { arte: string; moldura: string; aro: string; x: number; y: number; zoom: number; giro: number; fundo: string; recorte?: true; semFundo?: Contorno; fora?: Fora }
/** O que o mestre faz com o pincel: pôr na frente do aro, devolver para trás ou apagar. Os pontos são partes da largura e da altura da arte, e `raio` é parte da largura. `suave`: de 0 a 100. `dentro`: só vale dentro do contorno da criatura. */
export interface Pincelada { faz: 'frente' | 'atras' | 'apaga'; raio: number; suave: number; pontos: number[]; dentro?: true }
/** Um risco rápido de exemplo: isto é criatura, ou isto é fundo. `exato`: vale só onde passou. `laco`: a volta em torno da criatura, e o que está fora dela é fundo; vale o último. */
export interface Risco { fundo: boolean; raio: number; pontos: number[]; exato?: true; laco?: true }
/** A criatura separada do fundo: `aneis` são as beiradas, em partes da largura e da altura da arte, com os buracos; `riscos` é o que o mestre corrigiu para chegar nelas. */
export interface Contorno { riscos: Risco[]; aneis: number[][] }
/** O que sai da moldura, tudo preso à arte. `linha`: o que está acima dela fica na frente. `contorno`: a criatura separada do fundo. */
export interface Fora { linha?: { x: number; y: number; giro: number }; contorno?: Contorno; pinceladas: Pincelada[] }
/** Uma imagem que serve de arte. `arquivo`: o caminho dela no Foundry ou, se ainda está só no computador, "novo:" e a marca do conteúdo. */
export interface ArquivoDeImagem { arquivo: string; nome: string; largura: number; altura: number; transparente: boolean; fundoBranco: boolean; cor: string }

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
/** Dezesseis letras ou números tirados do conteúdo de um arquivo: conteúdo igual, marca igual. Vai no nome do arquivo, e por isso nenhum arquivo já usado é trocado por outro. (O `crypto.subtle` do navegador não existe quando se entra no Foundry por um endereço de rede comum.) */
export function marcaDe(bytes: Uint8Array): string {
  let a = 2166136261, b = 5381; for (const v of bytes) { a = Math.imul(a ^ v, 16777619); b = (Math.imul(b, 33) + v) | 0; }
  let s = ''; for (let k = 0; k < 16; k++) { a = Math.imul(a ^ (a >>> 15) ^ k, 2246822519); b = Math.imul(b ^ (b >>> 13) ^ k, 3266489917); s += LETRAS[((a ^ b) >>> 0) % 62]; } return s;
}
/** Um nome que serve para arquivo em qualquer sistema: sem acento, sem espaço. */
export const nomeDeArquivo = (nome: string, vazio: string): string => nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || vazio;
