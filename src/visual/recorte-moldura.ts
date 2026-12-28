/**
 * Tira o fundo de uma moldura. É outra conta, diferente da que acha criaturas: aqui o assunto é um aro com um furo no meio, e em volta dele pode haver brilho, fumaça ou poeira, que devem continuar transparentes.
 * O fundo é o que se alcança pela beirada da imagem e pelo meio do furo. Se ele é quase liso, a transparência sai da diferença para a cor dele, ponto a ponto: o brilho fica, e o fundo vai embora de dentro dele. Se ele é pintado, o corte vem das cores, como em contorno.ts.
 * Conta comum de imagem, sem rede neural e sem internet. Escrito para este módulo.
 */
import { afinar, separar, separarPelosRiscos } from './contorno.ts';

const preso = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
const quantil = (l: Float32Array, p: number): number => { const o = l.slice().sort(); return o[Math.min(o.length - 1, Math.floor(o.length * p))] ?? 0; };

/** A cor do fundo em cada ponto: um degradê suave, tirado da beirada e do meio. `erro`: o quanto o fundo de verdade foge dele. */
interface Fundo { cor: Float32Array; erro: number; liso: boolean }
function acharFundo(px: Uint8ClampedArray, w: number, h: number): Fundo {
  const quais: number[] = [], borda = Math.max(3, Math.round(Math.min(w, h) * 0.03)), passo = Math.max(1, Math.round(Math.min(w, h) / 340)); for (let y = 0; y < h; y += passo) for (let x = 0; x < w; x += passo) if (x < borda || y < borda || x >= w - borda || y >= h - borda || Math.hypot((x - w / 2) / w, (y - h / 2) / h) < 0.13) quais.push(y * w + x);
  const base = (i: number): number[] => { const u = ((i % w) / w - 0.5) * 2, v = (Math.floor(i / w) / h - 0.5) * 2; return [1, u, v, u * u, v * v, u * v]; }, peso = new Float32Array(quais.length).fill(1), k = [0, 1, 2].map(() => new Float64Array(6));
  for (let volta = 0; volta < 6; volta++) {
    for (let c = 0; c < 3; c++) { const M = Array.from({ length: 6 }, () => new Float64Array(7)); quais.forEach((i, j) => { const b = base(i), v = px[i * 4 + c]! / 255, p = peso[j]!; for (let a = 0; a < 6; a++) { for (let d = 0; d < 6; d++) M[a]![d]! += p * b[a]! * b[d]!; M[a]![6]! += p * b[a]! * v; } }); for (let a = 0; a < 6; a++) M[a]![a]! += 1e-6; for (let a = 0; a < 6; a++) { let q = a; for (let d = a + 1; d < 6; d++) if (Math.abs(M[d]![a]!) > Math.abs(M[q]![a]!)) q = d; [M[a], M[q]] = [M[q]!, M[a]!]; for (let d = 0; d < 6; d++) if (d !== a) { const f = M[d]![a]! / M[a]![a]!; for (let e = a; e < 7; e++) M[d]![e]! -= f * M[a]![e]!; } } for (let a = 0; a < 6; a++) k[c]![a] = M[a]![6]! / M[a]![a]!; }
    const r = Float32Array.from(quais, (i) => { const b = base(i); let d = 0; for (let c = 0; c < 3; c++) { let v = 0; for (let a = 0; a < 6; a++) v += k[c]![a]! * b[a]!; d = Math.max(d, Math.abs(px[i * 4 + c]! / 255 - v)); } return d; }), s = Math.max(0.004, quantil(r, 0.5) * 2.5); r.forEach((d, j) => { peso[j] = d < s ? (1 - (d / s) ** 2) ** 2 + 0.001 : 0.001; });
    if (volta === 5) { const cor = new Float32Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, u = (x / w - 0.5) * 2, v = (y / h - 0.5) * 2; for (let c = 0; c < 3; c++) { const q = k[c]!; cor[i * 3 + c] = preso(q[0]! + q[1]! * u + q[2]! * v + q[3]! * u * u + q[4]! * v * v + q[5]! * u * v); } } return { cor, erro: quantil(r, 0.8), liso: quantil(r, 0.8) < 0.024 }; }
  } throw new Error('fundo');
}

/** Junta os pontos ligados às sementes que servem. */
function encher(w: number, h: number, sementes: (i: number) => boolean, serve: (i: number) => boolean): Uint8Array {
  const n = w * h, r = new Uint8Array(n), fila = new Int32Array(n); let m = 0; const por = (i: number): void => { if (!r[i] && serve(i)) { r[i] = 1; fila[m++] = i; } }; for (let i = 0; i < n; i++) if (sementes(i)) por(i);
  for (let k = 0; k < m; k++) { const i = fila[k]!, x = i % w; if (x) por(i - 1); if (x < w - 1) por(i + 1); if (i >= w) por(i - w); if (i < n - w) por(i + w); } return r;
}
/** O maior (ou menor) valor num quadrado em volta de cada ponto. Conta de van Herk: o tempo não depende do tamanho do quadrado. */
function extremo(a: Float32Array, w: number, h: number, R: number, maior: boolean): Float32Array {
  const s = maior ? 1 : -1, k = 2 * R + 1, passa = (a: Float32Array, n: number, m: number, sx: number, sy: number): Float32Array => {
    const r = new Float32Array(a.length), t = n + 2 * R, v = new Float32Array(t).fill(-Infinity), ida = new Float32Array(t), volta = new Float32Array(t);
    for (let j = 0; j < m; j++) { const o = j * sy; for (let i = 0; i < n; i++) v[i + R] = s * a[o + i * sx]!; for (let i = 0; i < t; i++) { const x = v[i]!; ida[i] = i % k && ida[i - 1]! > x ? ida[i - 1]! : x; } for (let i = t - 1; i >= 0; i--) { const x = v[i]!; volta[i] = (i + 1) % k && i < t - 1 && volta[i + 1]! > x ? volta[i + 1]! : x; } for (let i = 0; i < n; i++) { const x = volta[i]!, y = ida[i + 2 * R]!; r[o + i * sx] = s * (x > y ? x : y); } } return r;
  }; return passa(passa(a, w, h, 1, w), h, w, w, 1);
}
const media3 = (a: Float32Array, w: number, h: number): Float32Array => { const r = new Float32Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) { s += a[v * w + u]!; n++; } r[y * w + x] = s / n; } return r; };

/** Os pontos ligados a este que também servem. */
function pedacos(w: number, h: number, serve: (i: number) => boolean): number[][] {
  const n = w * h, visto = new Uint8Array(n), r: number[][] = []; for (let s = 0; s < n; s++) { if (visto[s] || !serve(s)) continue; const l = [s]; visto[s] = 1; for (let k = 0; k < l.length; k++) { const i = l[k]!, x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !visto[j] && serve(j)) { visto[j] = 1; l.push(j); } } r.push(l); } return r;
}
/** Média em volta de cada ponto. */
function borrao(a: Float32Array, w: number, h: number, R: number): Float32Array {
  const passa = (a: Float32Array, n: number, m: number, sx: number, sy: number): Float32Array => { const r = new Float32Array(a.length); for (let j = 0; j < m; j++) { let s = 0, c = 0; for (let i = 0; i < Math.min(R, n); i++) { s += a[j * sy + i * sx]!; c++; } for (let i = 0; i < n; i++) { if (i + R < n) { s += a[j * sy + (i + R) * sx]!; c++; } if (i - R - 1 >= 0) { s -= a[j * sy + (i - R - 1) * sx]!; c--; } r[j * sy + i * sx] = s / c; } } return r; };
  return passa(passa(a, w, h, 1, w), h, w, w, 1);
}

/** A imagem pequena em que se faz o corte. */
export const LADO_CORTE = 420;
/** O que só depende da imagem: é a parte demorada, feita uma vez por moldura. `pronta`: ela já veio sem fundo. `dif`: o quanto a cor foge do fundo. `nucleo`: 1 no que é moldura com certeza. */
export interface Base { w: number; h: number; px: Uint8ClampedArray; pronta: boolean; alfa: Uint8Array | null; fundo: Fundo; dif: Float32Array; /** o mesmo, contando também o que é mais preto que um fundo quase preto */ foge: Float32Array; lisa: Float32Array; T0: number; vazio: Uint8Array; mole: Uint8Array; nucleo: Uint8Array; salto: Float32Array; /** o quanto a cor muda de um ponto para o outro, já sem o grão */ aspero: Float32Array; /** 1 no que é mais escuro que um fundo escuro */ sombra: Uint8Array; peq: Uint8ClampedArray; l: number; a: number }
export function lerMoldura(original: Uint8ClampedArray, w: number, h: number): Base {
  const n = w * h, nada = new Float32Array(0), nenhum = new Uint8Array(0), meio = (i: number): number => { const x = i % w; return Math.hypot((x - w / 2) / w, ((i - x) / w - h / 2) / h); }, naBorda = (i: number): boolean => { const x = i % w, y = (i - x) / w; return x < 2 || y < 2 || x >= w - 2 || y >= h - 2; }; let px = original, alfa: Uint8Array | null = null, limpos = 0; for (let i = 0; i < n; i++) if (original[i * 4 + 3]! < 200) limpos++;
  if (limpos > n * 0.02) {
    // parte dela já é transparente. Com o meio e a volta vazios, está pronta; senão, o vazio ganha a cor do fundo que sobrou, e a conta segue como nas outras
    let vm = 0, nm = 0, vb = 0, nb = 0; const soma = [0, 0, 0]; let q = 0; for (let i = 0; i < n; i++) { const m = meio(i) < 0.08, b = naBorda(i); if (!m && !b) continue; const vazia = original[i * 4 + 3]! < 60; if (m) { nm++; if (vazia) vm++; } if (b) { nb++; if (vazia) vb++; } if (!vazia) { q++; for (let c = 0; c < 3; c++) soma[c]! += original[i * 4 + c]!; } }
    if ((vm > nm * 0.6 && vb > nb * 0.6) || !q) return { w, h, px, pronta: true, alfa: null, fundo: { cor: nada, erro: 0, liso: true }, dif: nada, foge: nada, lisa: nada, T0: 0, vazio: nenhum, mole: nenhum, nucleo: nenhum, salto: nada, aspero: nada, sombra: nenhum, peq: new Uint8ClampedArray(0), l: 0, a: 0 };
    alfa = Uint8Array.from({ length: n }, (_, i) => original[i * 4 + 3]!); px = new Uint8ClampedArray(n * 4); for (let i = 0; i < n; i++) { const k = alfa[i]! / 255; for (let c = 0; c < 3; c++) px[i * 4 + c] = original[i * 4 + c]! * k + (soma[c]! / q) * (1 - k); px[i * 4 + 3] = 255; }
  }
  const fundo = acharFundo(px, w, h), dif = new Float32Array(n); let luzDoFundo = 0; for (const v of fundo.cor) luzDoFundo += v; luzDoFundo /= n * 3;
  // num fundo quase preto, o que é mais preto ainda é sombra dele
  const quasePreto = luzDoFundo < 0.065, foge = new Float32Array(n); for (let i = 0; i < n; i++) { let d = 0, m = 0; for (let c = 0; c < 3; c++) { const q = px[i * 4 + c]! / 255 - fundo.cor[i * 3 + c]!; d = Math.max(d, q); m = Math.max(m, -q); } foge[i] = Math.max(d, m); dif[i] = quasePreto ? d : foge[i]!; }
  const lisa = media3(dif, w, h), T0 = preso(fundo.erro * 2.2, 0.02, 0.06), escala = w / 1024;
  // o quanto a cor muda de um ponto para o outro
  const muda = new Float32Array(n), pulo = new Float32Array(n); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; muda[i] = Math.max(Math.abs(lisa[i + 1]! - lisa[i - 1]!), Math.abs(lisa[i + w]! - lisa[i - w]!)) / 2; pulo[i] = Math.max(Math.abs(dif[i + 1]! - dif[i - 1]!), Math.abs(dif[i + w]! - dif[i - w]!)) / 2; } const aspero = extremo(muda, w, h, 1, true);
  const vazio = encher(w, h, (i) => naBorda(i) || meio(i) < 0.05, (i) => lisa[i]! < T0);
  // vãos fechados (entre os elos de uma corrente, no cabo de uma lanterna) que têm exatamente a cor do fundo
  for (const q of pedacos(w, h, (i) => !vazio[i] && lisa[i]! < T0)) { let soma = 0; for (const i of q) soma += dif[i]!; if (q.length > n * 0.00012 && soma / q.length < T0 * 0.5) for (const i of q) vazio[i] = 1; }
  // brilho clareia: num fundo escuro, o que é mais escuro do que ele só pode ser moldura (chifre, ferro, couro)
  const preto = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 0, c1 = 0; for (let c = 0; c < 3; c++) { const f = fundo.cor[i * 3 + c]!, d = f - px[i * 4 + c]! / 255; m = Math.max(m, d); c1 = Math.max(c1, -d); } preto[i] = c1 < 0.03 ? m : 0; }
  const escuro = luzDoFundo < 0.4 && !quasePreto ? media3(preto, w, h) : null, corteEscuro = Math.max(0.03, fundo.erro * 4), sombra = Uint8Array.from({ length: n }, (_, i) => (escuro && escuro[i]! > corteEscuro ? 1 : 0));
  // os degradês suaves que chegam até o fundo
  const mole = encher(w, h, (i) => vazio[i] === 1, (i) => vazio[i] === 1 || (lisa[i]! < 0.34 && aspero[i]! < 0.011 / escala && !sombra[i]));
  // o que é moldura com certeza: o corte de menor custo, com o vazio de um lado e as cores fortes do outro
  const l = Math.min(LADO_CORTE, w), a = Math.max(8, Math.round((l * h) / w)), peq = menor(px, w, h, l, a), sem = new Uint8Array(l * a), D = menorDe(dif, w, h, l, a), V = menorDe(vazio, w, h, l, a); for (let i = 0; i < l * a; i++) sem[i] = V[i]! > 0.999 ? 2 : D[i]! > 0.4 ? 1 : 0;
  const nucleo = Uint8Array.from(afinar(separarPelosRiscos(peq, l, a, sem), l, a, px, w, h), (v, i) => (v > 0.5 && !vazio[i] ? 1 : 0));
  return { w, h, px, pronta: false, alfa, fundo, dif, foge, lisa, T0, vazio, mole, nucleo, salto: extremo(pulo, w, h, 2, true), aspero, sombra, peq, l, a };
}

/** O que a moldura tem em cada ponto. `corpo`: 1 onde ela é sólida. `brilho`: a transparência do que é brilho ou fumaça em volta. `some`: de 0 a 1, o que o mestre mandou tirar. */
export interface Separada { corpo: Uint8Array; brilho: Float32Array; some: Float32Array | null; temBrilho: boolean }
/**
 * `firmeza`, de 0 a 1: o quanto o que é escuro e apagado conta como parte sólida. No meio, quem decide é a beirada de cada pedaço: couro e osso acabam de repente, e fumaça acaba aos poucos.
 * `brilhar`: a pessoa disse que há brilho em volta, mesmo que a conta não ache.
 * `riscos`: na imagem pequena, 1 onde o mestre riscou o que fica e 2 onde riscou o que sai.
 */
export function separarMoldura(b: Base, firmeza = 0.5, riscos: Uint8Array | null = null, brilhar = false): Separada {
  const { w, h, dif, lisa, T0, vazio, mole, salto } = b, n = w * h, escala = w / 1024, corpo = new Uint8Array(b.nucleo);
  const R = Math.max(2, Math.round(w / 200)), corte = 0.042 * 2 ** ((0.5 - firmeza) * 6);
  // o que é mais escuro que o fundo e acaba de repente é peça da moldura; uma sombra pintada acaba aos poucos
  for (const q of pedacos(w, h, (i) => b.sombra[i] === 1 && !corpo[i])) { if (q.length < n * 0.0002) continue; const v: number[] = []; for (const i of q) if (vazio[i + 1] || vazio[i - 1] || vazio[i + w] || vazio[i - w] || mole[i + 1] || mole[i - 1] || mole[i + w] || mole[i - w]) v.push(salto[i]!); if (!v.length || quantil(Float32Array.from(v), 0.5) * escala > corte * 0.5) for (const i of q) corpo[i] = 1; }
  const resto = Float32Array.from(mole, (m, i) => (!m && !corpo[i] ? 1 : 0)), miolo = extremo(resto, w, h, R, false);
  let luz = 0; for (let i = 0; i < n; i++) if (mole[i] && !vazio[i] && !corpo[i]) luz += preso((lisa[i]! - T0) / (0.75 - T0)); const brilha = brilhar || luz / n > 0.001;
  // o que não é nem uma coisa nem outra: pedaço por pedaço, pela beirada
  { const fica = new Float32Array(n);
    for (const q of pedacos(w, h, (i) => miolo[i]! > 0)) { const v: number[] = []; for (const i of q) for (const d of [R + 1, -R - 1, (R + 1) * w, (-R - 1) * w]) { const j = i + d; if (j >= 0 && j < n && mole[j]) v.push(salto[j]!); } if (!v.length || quantil(Float32Array.from(v), 0.5) * escala > corte * (q.length < n * 0.0003 ? (brilha ? 2.4 : 1.5) : 1)) for (const i of q) fica[i] = 1; else for (const i of q) luz += dif[i]!; }
    const volta = extremo(fica, w, h, R + 1, true); for (let i = 0; i < n; i++) if (volta[i] && resto[i]) corpo[i] = 1; }
  const temBrilho = brilhar || luz / n > 0.001, grosso = extremo(miolo, w, h, R + 1, true);
  // as partes finas (correntes, espinhos, fiapos): sem brilho em volta, ficam todas, menos a poeira, que é apagada por inteiro; com ele, vale a beirada perto delas
  if (!temBrilho) { const finas = Float32Array.from(resto, (r, i) => (r && !grosso[i] ? dif[i]! : 0)), acesa = extremo(finas, w, h, R * 2, true), beira = extremo(Float32Array.from(corpo), w, h, Math.max(1, Math.round(3 * escala)), true), apagada = 0.1 * 2 ** ((0.5 - firmeza) * 4); for (let i = 0; i < n; i++) if (finas[i] && (beira[i] || acesa[i]! > apagada)) corpo[i] = 1; }
  else { const some = new Float32Array(n), conta = new Float32Array(n); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!mole[i] && (mole[i - 1] || mole[i + 1] || mole[i - w] || mole[i + w])) { some[i] = salto[i]!; conta[i] = 1; } } const s = borrao(some, w, h, R), c = borrao(conta, w, h, R); for (let i = 0; i < n; i++) if (resto[i] && !corpo[i] && !grosso[i] && c[i]! > 0 && (s[i]! / c[i]!) * escala > corte * 1.5) corpo[i] = 1; }
  if (!temBrilho) pecasApagadas(b, corpo);
  // ciscos soltos não são corpo, e furinhos dentro dele são
  { const l = pedacos(w, h, (i) => corpo[i] === 1), certos = new Float32Array(n); for (const q of l) if (q.length >= n * 0.0004) for (const i of q) certos[i] = 1; const junto = temBrilho ? null : extremo(certos, w, h, R * 2, true); for (const q of l) if (q.length < n * 0.0004 && !(junto && q.length > n * 0.00003 && q.some((i) => junto[i]))) for (const i of q) corpo[i] = 0; } // numa moldura sem brilho, o pedacinho perto dela é um elo de corrente ou a ponta de um enfeite
  for (const q of pedacos(w, h, (i) => !corpo[i])) if (q.length < n * 0.0015 && !q.some((i) => vazio[i])) for (const i of q) corpo[i] = 1;
  fecharAro(b, corpo, temBrilho); if (!temBrilho) aparar(b, corpo);
  let some: Float32Array | null = null;
  if (riscos && (riscos.includes(1) || riscos.includes(2))) {
    // cada risco vale para o que está ligado a ele e tem a mesma cor; o resto da moldura fica como estava
    const { l, a, peq } = b, m = l * a, antes = Uint8Array.from(menorDe(corpo, w, h, l, a), (v) => (v > 0.5 ? 1 : 0)), depois = separar(peq, l, a, riscos, antes), poe = new Uint8Array(m), tira = new Uint8Array(m);
    // num fundo liso, o vazio grande é fundo com certeza: um risco de manter não o enche, só pinta onde passou
    if (b.fundo.liso) { const V = menorDe(vazio, w, h, l, a); for (const q of pedacos(l, a, (i) => V[i]! > 0.5)) if (q.length > m * 0.01) for (const i of q) if (!antes[i] && riscos[i] !== 1) depois[i] = 0; }
    for (let i = 0; i < m; i++) { if (riscos[i] === 1) poe[i] = 1; if (riscos[i] === 2) tira[i] = 1; }
    for (const [qual, vai] of [[1, poe], [2, tira]] as const) for (const q of pedacos(l, a, (i) => riscos[i] === qual || (riscos[i] === 0 && antes[i] !== depois[i] && depois[i] === (qual === 1 ? 1 : 0)))) if (q.some((i) => riscos[i] === qual)) for (const i of q) vai[i] = 1;
    const fica = afinar(poe, l, a, b.px, w, h), sai = afinar(tira, l, a, b.px, w, h); some = new Float32Array(n); for (let i = 0; i < n; i++) { if (sai[i]! > 0.5) corpo[i] = 0; else if (fica[i]! > 0.5) corpo[i] = 1; some[i] = fica[i]! > 0.5 ? 0 : preso(sai[i]! * 1.6 - 0.3); }
  }
  const brilho = new Float32Array(n); for (let i = 0; i < n; i++) if (!corpo[i] && !vazio[i]) brilho[i] = preso((lisa[i]! - T0) / (0.75 - T0)); return { corpo, brilho, some, temBrilho };
}
/**
 * Folha, couro, madeira: uma peça lisa pode ter quase a cor do fundo, e no corte ela passa por brilho. O que as separa é a beirada: o brilho se desmancha aos poucos, e a peça acaba de repente. Só num fundo bem liso, em que essa diferença pequena se enxerga, e numa moldura sem fumaça, que também pode acabar de repente.
 * Cada ponto segue o trecho de beirada mais perto dele.
 */
function pecasApagadas(b: Base, corpo: Uint8Array): void {
  if (b.fundo.erro > 0.012) return; const { w, h, lisa, dif, aspero } = b, n = w * h, escala = w / 1024, t = preso(b.fundo.erro * 3, 0.011, 0.02), corte = 0.008 / escala, serve = (i: number): boolean => !corpo[i] && lisa[i]! >= t;
  const forca = new Float32Array(n), conta = new Float32Array(n), beira: number[] = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!serve(i)) continue; for (const j of [i - 1, i + 1, i - w, i + w]) if (!corpo[j] && lisa[j]! < t) { forca[i] = Math.max(aspero[i]!, aspero[2 * i - j] ?? 0); conta[i] = 1; beira.push(i); break; } }
  const R = Math.max(3, Math.round(7 * escala)), F = borrao(forca, w, h, R), C = borrao(conta, w, h, R), visto = new Uint8Array(n), fila = new Int32Array(n), fica = new Uint8Array(n); let m = 0; for (const i of beira) { visto[i] = 1; fica[i] = F[i]! / C[i]! > corte ? 1 : 0; fila[m++] = i; }
  for (let k = 0; k < m; k++) { const i = fila[k]!, x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !visto[j] && serve(j)) { visto[j] = 1; fica[j] = fica[i]!; fila[m++] = j; } }
  // o que nenhuma beirada alcança está cercado de moldura; e a peça tem de encostar nela: a poeira solta não volta
  for (let i = 0; i < n; i++) if (serve(i) && !visto[i]) fica[i] = 1; const perto = extremo(Float32Array.from(corpo), w, h, 2, true);
  const novo = new Float32Array(n); for (const q of pedacos(w, h, (i) => fica[i] === 1)) { let toca = 0, soma = 0; for (const i of q) { if (perto[i]) toca++; soma += dif[i]!; } if (toca && q.length > 30 * escala * escala && soma / q.length > 0.024) for (const i of q) novo[i] = 1; }
  // o grão do fundo deixa ciscos na beirada, e as dobras escuras, rachaduras: sai o que está quase sozinho, e fecha-se o que está quase cercado
  const r = Math.max(2, Math.round(3 * escala)), cheio = borrao(Float32Array.from(corpo, (c, i) => c || novo[i]!), w, h, r), aqui = extremo(novo, w, h, r * 2, true); for (let i = 0; i < n; i++) if (aqui[i] && !corpo[i]) novo[i] = cheio[i]! > (novo[i] ? 0.45 : 0.62) ? 1 : 0; else novo[i] = 0;
  const todo = Float32Array.from(corpo, (c, i) => c || novo[i]!), f = Math.max(1, Math.round(1.5 * escala)), fechado = extremo(extremo(todo, w, h, f, true), w, h, f, false); for (let i = 0; i < n; i++) if (novo[i] || (fechado[i] && aqui[i])) corpo[i] = 1;
}
/**
 * O corte por contorno passa um pouco por fora da peça, e o que sobra ali é um fiapo da cor do fundo: num mapa claro, uma beirada preta e roída. Sai, de fora para dentro e só por uns poucos pontos, o que não se distingue do fundo e tem peça de verdade logo ao lado. Perto de uma peça clara, o clarão fraco pintado em volta dela sai também. Uma peça escura, sem nada mais forte por perto, fica como está.
 */
function aparar(b: Base, corpo: Uint8Array): void {
  const { w, h, dif, lisa, fundo } = b, n = w * h, escala = w / 1024, N = Math.max(3, Math.round(7 * escala)), t = preso(fundo.erro * 2.5, 0.014, 0.03), forte = extremo(Float32Array.from(dif, (d, i) => (corpo[i] ? d : 0)), w, h, N + 1, true); let beira: number[] = []; for (let i = 0; i < n; i++) if (!corpo[i]) beira.push(i);
  for (let k = 0; k < N && beira.length; k++) { const nova: number[] = []; for (const i of beira) { const x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && corpo[j] && (lisa[j]! < t || dif[j]! < t ? forte[j]! > Math.max(0.1, t * 4) : dif[j]! < Math.min(0.055, forte[j]! * 0.17))) { corpo[j] = 0; nova.push(j); } } beira = nova; }
  // as migalhas que se soltaram da beirada, quase da cor do fundo
  for (const p of pedacos(w, h, (i) => !!corpo[i])) if (p.length < 60 * escala * escala && p.every((i) => dif[i]! < 0.12)) for (const i of p) corpo[i] = 0;
}
/**
 * Um trecho do aro pode ter quase a cor do fundo, e aí ele some no corte. Onde o aro existe antes e depois da falha, e ali há mais pintura do que no fundo liso, o trecho volta, com a largura que o aro tem dos dois lados.
 * Uma abertura de verdade, em que só se vê o fundo, continua aberta.
 */
function fecharAro(b: Base, corpo: Uint8Array, temBrilho: boolean): void {
  const { w, h, foge: dif, vazio } = b, l = Math.min(512, w), a = Math.max(8, Math.round((h * l) / w)), k = w / l, { aro, raios } = medirAlfa(menorDe(corpo, w, h, l, a), l, a); if (!aro || !raios) return;
  const N = raios.length, r = aro.r * l, largura = quantil(Float32Array.from(raios.filter((q) => q && Math.abs(q.d - r) < r * 0.14), (q) => q!.g - q!.d), 0.5), bom = raios.map((q, i) => !!q && Math.abs(q.d - r) < r * 0.14 && q.g - q.d > largura * 0.6 && q.g - q.d < largura * 1.5 && aro.cheio[i]! > aro.tipico * 0.6); if (bom.filter(Boolean).length < N * 0.35) return;
  // a pintura do fundo liso, dentro do furo: é com ela que se compara o que há na falha
  const cx = aro.x * w, cy = aro.y * w, ref = { s: 0, n: 0 }, polar = (x: number, y: number): [number, number] => { const u = x + 0.5 - cx, v = y + 0.5 - cy; return [Math.hypot(u, v) / k, ((Math.atan2(v, u) * 180) / Math.PI + 360) % 360]; }; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const [d] = polar(x, y); if (d < r * 0.82 && vazio[y * w + x]) { ref.s += dif[y * w + x]!; ref.n++; } } const liso = ref.n ? ref.s / ref.n : 0;
  const de = new Float32Array(N), ate = new Float32Array(N), qual = new Int16Array(N).fill(-1), arcos: { vazios: number; soma: number; curto: boolean }[] = [], ini = bom.indexOf(true);
  for (let i = 0; i < N; i++) { const j = (ini + i) % N; if (bom[j]) continue; let q = 0; while (!bom[(j + q) % N]) q++; let menos = N; for (let e = 0; e < q; e++) menos = Math.min(menos, aro.cheio[(j + e) % N]!); const lado = (s: number, ponta: 'd' | 'g'): number => { const v: number[] = []; for (let e = 0; v.length < 5 && e < 20; e++) { const o = (j + (s < 0 ? -1 - e : q + e) + 2 * N) % N; if (bom[o]) v.push(raios[o]![ponta]); } return quantil(Float32Array.from(v), 0.5); }, d0 = lado(-1, 'd'), d1 = lado(1, 'd'), g0 = lado(-1, 'g'), g1 = lado(1, 'g');
    // com brilho em volta, o aro ondula à vontade: só conta o trecho que sumiu de verdade
    if (q <= 120 && menos < aro.tipico * (temBrilho ? 0.3 : 0.6)) { for (let e = 0; e < q; e++) { const f = (e + 1) / (q + 1), o = (j + e) % N; de[o] = d0 + (d1 - d0) * f; ate[o] = g0 + (g1 - g0) * f; qual[o] = arcos.length; } arcos.push({ vazios: 0, soma: 0, curto: q <= 2 }); } i += q; }
  if (!arcos.length) return; const faixa: number[] = [], dono: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (corpo[i]) continue; const [d, g] = polar(x, y), o = Math.floor(g) % N, q = qual[o]!; if (q < 0 || d < de[o]! || d > ate[o]!) continue; faixa.push(i); dono.push(q); if (vazio[i]) { arcos[q]!.vazios++; arcos[q]!.soma += dif[i]!; } }
  faixa.forEach((i, j) => { const q = arcos[dono[j]!]!; if (!vazio[i] ? !temBrilho || !b.mole[i] || q.soma / (q.vazios || 1) > liso * 2 + 0.003 : q.soma / q.vazios > liso * 2 + 0.003) corpo[i] = 1; });
}
/** A imagem num tamanho menor, pela média. */
function menor(px: Uint8ClampedArray, w: number, h: number, l: number, a: number): Uint8ClampedArray { const r = new Uint8ClampedArray(l * a * 4), v = new Float32Array(w * h); for (let c = 0; c < 4; c++) { for (let i = 0; i < v.length; i++) v[i] = px[i * 4 + c]!; const m = menorDe(v, w, h, l, a); for (let i = 0; i < l * a; i++) r[i * 4 + c] = m[i]!; } return r; }
export function menorDe(v: ArrayLike<number>, w: number, h: number, l: number, a: number): Float32Array { const r = new Float32Array(l * a); for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) { const x0 = Math.floor((x * w) / l), y0 = Math.floor((y * h) / a), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * w) / l)), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * h) / a)); let s = 0; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) s += v[j * w + i]!; r[y * l + x] = s / ((x1 - x0) * (y1 - y0)); } return r; }

/** A moldura pronta: a cor e a transparência de cada ponto. A cor do fundo sai de dentro do que é meio transparente. `exatos`: o que o pincel exato pintou, na cor de riscar(): verde fica, vermelho sai. */
export function pintarMoldura(b: Base, s: Separada | null, comBrilho: boolean, exatos: Uint8ClampedArray | null = null): Uint8ClampedArray {
  const { w, h, px, dif, vazio, fundo } = b, n = w * h; let r = new Uint8ClampedArray(n * 4);
  if (!s) r = new Uint8ClampedArray(px);
  else {
    const { corpo, brilho } = s, C = Float32Array.from(corpo), dele = Float32Array.from(dif, (d, i) => (corpo[i] ? d : 0)), forte = extremo(dele, w, h, 2, true), dentro = extremo(C, w, h, 1, false), perto = extremo(C, w, h, 1, true); let luz = 0; for (let i = 0; i < n; i += 97) luz += (fundo.cor[i * 3]! + fundo.cor[i * 3 + 1]! + fundo.cor[i * 3 + 2]!) / 3; const claro = luz / (n / 97) > 0.4;
    // onde há brilho em volta, o corpo acaba aos poucos, para dentro, e o escuro da beirada vira transparência
    const passo = Math.max(1, Math.round(w / 420)), suave = s.temBrilho, macio = suave ? borrao(borrao(extremo(C, w, h, passo * 2, false), w, h, passo), w, h, passo) : C, longe = suave || claro ? borrao(extremo(dele, w, h, passo * 3, true), w, h, passo) : forte;
    for (let i = 0; i < n; i++) {
      let a = dentro[i] ? 1 : corpo[i] ? preso(dif[i]! / (forte[i]! * 0.8 || 1), claro ? 0 : 0.55 * preso((0.16 - forte[i]!) / 0.08)) : perto[i] ? preso(dif[i]! / (forte[i]! || 1)) : 0;
      if (suave) { const m = macio[i]!, v = preso((dif[i]! - 0.02) / Math.max(0.12, longe[i]! * 0.85)); if (corpo[i]) a = v + (1 - v) * m; else a = perto[i] ? v * 0.7 : 0; }
      else if (claro && !dentro[i] && (corpo[i] || perto[i])) a = preso((dif[i]! / Math.max(0.12, longe[i]!) - 0.12) / 0.8); // num fundo claro, a sobra dele na beirada faria um contorno branco
      if (comBrilho && !corpo[i] && !vazio[i]) a = Math.max(a, brilho[i]!); if (s.some) a *= 1 - s.some[i]!; if (a <= 0.004) continue;
      for (let c = 0; c < 3; c++) { const f = fundo.cor[i * 3 + c]!; r[i * 4 + c] = (f + (px[i * 4 + c]! / 255 - f) / a) * 255; } r[i * 4 + 3] = a * 255 * (b.alfa ? b.alfa[i]! / 255 : 1);
    }
  }
  if (exatos) for (let i = 0; i < n; i++) { const e = exatos[i * 4 + 3]! / 255; if (!e) continue; const fica = exatos[i * 4 + 1]! > exatos[i * 4]!, era = r[i * 4 + 3]! / 255, inteira = b.alfa ? b.alfa[i]! / 255 : b.pronta ? px[i * 4 + 3]! / 255 : 1; if (!fica) { r[i * 4 + 3] = era * (1 - e) * 255; continue; } const a = era + (inteira - era) * e; if (a > era) for (let c = 0; c < 3; c++) r[i * 4 + c] = r[i * 4 + c]! * (1 - e) + px[i * 4 + c]! * e; r[i * 4 + 3] = Math.max(era, a) * 255; } return r;
}

/** As medidas do aro, em partes da largura da imagem. `x`, `y`, `r`: o círculo do furo. `fora`: a volta de fora do aro, sem contar os enfeites. `disco`: até onde a arte vai, por baixo do aro. `alcance`: do meio até o enfeite mais longe. `falhas`: os pedaços da volta em que não há aro, em graus. */
export interface Aro { x: number; y: number; r: number; fora: number; disco: number; alcance: number; falhas: [number, number][]; /** quanto há de aro em cada grau, e o comum */ cheio: Float32Array; tipico: number }
/** O que ainda parece sobra de fundo: `borda` e `meio` são a parte coberta da beirada da imagem e do meio do furo. */
export interface Conferida { aro: Aro | null; borda: number; meio: number }
export function medirAro(rgba: Uint8ClampedArray, W: number, H: number): Conferida {
  const w = Math.min(512, W), h = Math.max(8, Math.round((w * H) / W)), inteira = new Float32Array(W * H); for (let i = 0; i < inteira.length; i++) inteira[i] = rgba[i * 4 + 3]! / 255; const { aro, borda, meio } = medirAlfa(menorDe(inteira, W, H, w, h), w, h); return { aro, borda, meio };
}
/** `raios`: em cada grau, contado do meio, onde o aro começa e onde acaba. */
function medirAlfa(A: Float32Array, w: number, h: number): Conferida & { raios?: ({ d: number; g: number } | null)[] } {
  const em = (x: number, y: number): number => { const i = Math.round(x), j = Math.round(y); return i < 0 || j < 0 || i >= w || j >= h ? 0 : A[j * w + i]!; };
  const m = Math.max(2, Math.round(w * 0.015)); let borda = 0, nb = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < m || y < m || x >= w - m || y >= h - m) { nb++; if (A[y * w + x]! > 0.12) borda++; }
  const N = 360, firme = Math.max(2, Math.round(w * 0.008)), raio = (cx: number, cy: number, k: number): { d: number; g: number } | null => { const c = Math.cos((k * Math.PI) / 180), s = Math.sin((k * Math.PI) / 180), ate = Math.hypot(w, h); for (let d = 2, dentro = 0; d < ate; d++) { const x = cx + c * d, y = cy + s * d; if (x < 0 || y < 0 || x >= w || y >= h) return null; if (em(x, y) >= 0.6) { if (++dentro === firme) { const d0 = d - firme + 1; let g = d0, vao = 0; for (let q = d + 1; vao < firme; q++) { if (em(cx + c * q, cy + s * q) >= 0.5) { g = q; vao = 0; } else vao++; } return { d: d0, g: g + 1 }; } } else dentro = 0; } return null; };
  let cx = w / 2, cy = h / 2, r = 0;
  for (let volta = 0; volta < 6; volta++) {
    const p: [number, number, number][] = []; for (let k = 0; k < N; k++) { const q = raio(cx, cy, k); if (q) p.push([Math.cos((k * Math.PI) / 180) * q.d, Math.sin((k * Math.PI) / 180) * q.d, q.d]); } if (p.length < N * 0.4) return { aro: null, borda: borda / nb, meio: 0 };
    let x = 0, y = 0; r = quantil(Float32Array.from(p, (q) => q[2]), 0.6); // o círculo que passa pela maior parte dos pontos; o que entra no furo e o que falta no aro não contam
    for (let k = 0; k < 24; k++) { const larga = r * (k < 8 ? 0.35 : k < 16 ? 0.18 : 0.1), M = [0, 0, 0, 0, 0, 0], v = [0, 0, 0]; for (const [px, py] of p) { const u = px - x, t = py - y, d = Math.hypot(u, t) || 1, e = d - r, q = Math.abs(e) < larga ? (1 - (e / larga) ** 2) ** 2 : 0, g = [-u / d, -t / d, -1]; M[0]! += q * g[0]! * g[0]!; M[1]! += q * g[0]! * g[1]!; M[2]! += q * g[0]! * g[2]!; M[3]! += q * g[1]! * g[1]!; M[4]! += q * g[1]! * g[2]!; M[5]! += q; for (let c = 0; c < 3; c++) v[c]! -= q * g[c]! * e; }
      const [a, b, c, d, e, f] = [M[0]! + 1e-3, M[1]!, M[2]!, M[3]! + 1e-3, M[4]!, M[5]! + 1e-3], D = a * (d * f - e * e) - b * (b * f - e * c) + c * (b * e - d * c); if (Math.abs(D) < 1e-6) break; x += (v[0]! * (d * f - e * e) - b * (v[1]! * f - e * v[2]!) + c * (v[1]! * e - d * v[2]!)) / D; y += (a * (v[1]! * f - e * v[2]!) - v[0]! * (b * f - e * c) + c * (b * v[2]! - v[1]! * c)) / D; r += (a * (d * v[2]! - v[1]! * e) - b * (b * v[2]! - v[1]! * c) + v[0]! * (b * e - d * c)) / D; if (!(r > w * 0.08)) return { aro: null, borda: borda / nb, meio: 0 }; }
    cx = Math.max(w * 0.2, Math.min(w * 0.8, cx + x)); cy = Math.max(h * 0.2, Math.min(h * 0.8, cy + y)); if (Math.hypot(x, y) < 0.3) break;
  }
  const bons = Array.from({ length: N }, (_, k) => raio(cx, cy, k)), noAro = bons.filter((q): q is { d: number; g: number } => !!q && Math.abs(q.d - r) < r * 0.14); if (noAro.length < N * 0.35) return { aro: null, borda: borda / nb, meio: 0 };
  const furo = quantil(Float32Array.from(noAro, (q) => q.d), 0.85), fora = Math.max(furo * 1.02, quantil(Float32Array.from(noAro, (q) => q.g), 0.5));
  // a arte acaba no raio em que o aro cobre melhor a beirada dela
  let disco = furo * 1.01, melhor = -1; const cobre = (R: number): number => { let s = 0; for (let k = 0; k < N; k++) s += em(cx + Math.cos((k * Math.PI) / 180) * R, cy + Math.sin((k * Math.PI) / 180) * R) > 0.85 ? 1 : 0; return s / N; }; for (let R = furo * 1.01; R <= Math.max(fora, furo * 1.03); R += 0.5) { const c = cobre(R); if (c > melhor + 0.012) { melhor = c; disco = R; } }
  const cheio = Float32Array.from({ length: N }, (_, k) => { let s = 0; for (let R = furo * 0.9; R <= fora * 1.04; R += 0.5) if (em(cx + Math.cos((k * Math.PI) / 180) * R, cy + Math.sin((k * Math.PI) / 180) * R) >= 0.5) s++; return s; }), tipico = quantil(cheio, 0.5), pouco = Math.min(tipico * 0.3, w * 0.016), falta = Array.from(cheio, (c) => c < pouco), falhas: [number, number][] = [], ini = falta.indexOf(false); if (ini < 0) return { aro: null, borda: borda / nb, meio: 0 };
  for (let k = 0; k < N; k++) { const j = (ini + k) % N; if (!falta[j]) continue; let q = 0; while (q < N && falta[(j + q) % N]) q++; if (q >= 3) falhas.push([j, j + q]); k += q; }
  let alcance = 0, sm = 0, nm = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = A[y * w + x]!; if (v > 0.1) alcance = Math.max(alcance, Math.abs(x + 0.5 - cx), Math.abs(y + 0.5 - cy)); if (Math.hypot(x - cx, y - cy) < furo * 0.7) { nm++; if (v > 0.4) sm++; } }
  return { aro: { x: (cx + 0.5) / w, y: (cy + 0.5) / w, r: furo / w, fora: fora / w, disco: disco / w, alcance: Math.max(alcance, fora) / w, falhas, cheio, tipico }, borda: borda / nb, meio: sm / nm, raios: bons };
}
