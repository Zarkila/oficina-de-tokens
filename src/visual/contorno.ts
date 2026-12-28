/**
 * Separa a criatura do fundo: primeiro um palpite sozinho, e depois as correções do mestre (uma volta em torno dela, ou poucos riscos). É conta clássica, sem rede neural e sem internet: cores de cada lado em misturas de gaussianas e um corte mínimo no grafo dos pontos, como no GrabCut (Rother, Kolmogorov e Blake, 2004; corte de Boykov e Kolmogorov, 2004). O palpite parte da ideia de que o fundo toca a beirada da imagem (Wei e outros, 2012). Escrito para este programa.
 * O resultado é só uma sugestão, e vira um contorno desenhado com linhas, guardado no livro.
 */

const K = 5, VIZINHOS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]] as const;

// ------------------------------------------------ cores
/** Uma mistura de gaussianas: para cada uma, peso, média e a conta pronta da distância. */
interface Mistura { n: number; peso: Float64Array; media: Float64Array; inversa: Float64Array; base: Float64Array }
function aprender(px: Float32Array, quais: Int32Array, sorteio: number): Mistura {
  const m = quais.length, medias = new Float64Array(K * 3), dono = new Uint8Array(m); let s = sorteio >>> 0; const acaso = (): number => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296), dist = (i: number, k: number): number => { const q = quais[i]! * 3; let d = 0; for (let c = 0; c < 3; c++) { const v = px[q + c]! - medias[k * 3 + c]!; d += v * v; } return d; };
  /* começos afastados uns dos outros */ { const longe = new Float64Array(m).fill(Infinity); let i = Math.floor(acaso() * m); for (let k = 0; k < K; k++) { for (let c = 0; c < 3; c++) medias[k * 3 + c] = px[quais[i]! * 3 + c]!; let soma = 0; for (let j = 0; j < m; j++) { longe[j] = Math.min(longe[j]!, dist(j, k)); soma += longe[j]!; } let alvo = acaso() * soma; for (i = 0; i < m - 1 && (alvo -= longe[i]!) > 0; i++); } }
  for (let volta = 0; volta < 8; volta++) { const som = new Float64Array(K * 3), n = new Float64Array(K); for (let i = 0; i < m; i++) { let melhor = 0, d0 = Infinity; for (let k = 0; k < K; k++) { const d = dist(i, k); if (d < d0) { d0 = d; melhor = k; } } dono[i] = melhor; n[melhor]!++; for (let c = 0; c < 3; c++) som[melhor * 3 + c]! += px[quais[i]! * 3 + c]!; } for (let k = 0; k < K; k++) if (n[k]) for (let c = 0; c < 3; c++) medias[k * 3 + c] = som[k * 3 + c]! / n[k]!; }
  const r: Mistura = { n: 0, peso: new Float64Array(K), media: new Float64Array(K * 3), inversa: new Float64Array(K * 6), base: new Float64Array(K) };
  for (let k = 0; k < K; k++) {
    let n = 0; const c = new Float64Array(6); for (let i = 0; i < m; i++) if (dono[i] === k) { n++; const q = quais[i]! * 3, a = px[q]! - medias[k * 3]!, b = px[q + 1]! - medias[k * 3 + 1]!, d = px[q + 2]! - medias[k * 3 + 2]!; c[0]! += a * a; c[1]! += a * b; c[2]! += a * d; c[3]! += b * b; c[4]! += b * d; c[5]! += d * d; } if (!n) continue;
    const folga = 0.0006, [xx, xy, xz, yy, yz, zz] = [c[0]! / n + folga, c[1]! / n, c[2]! / n, c[3]! / n + folga, c[4]! / n, c[5]! / n + folga], A = yy * zz - yz * yz, B = xz * yz - xy * zz, C = xy * yz - xz * yy, det = Math.max(1e-12, xx * A + xy * B + xz * C), j = r.n++;
    r.peso[j] = n / m; r.media.set(medias.subarray(k * 3, k * 3 + 3), j * 3); r.inversa.set([A / det, B / det, C / det, (xx * zz - xz * xz) / det, (xy * xz - xx * yz) / det, (xx * yy - xy * xy) / det], j * 6); r.base[j] = Math.log(n / m) - 0.5 * Math.log(det);
  } return r;
}
/** O quanto uma cor é estranha a uma mistura. */
function estranheza(g: Mistura, a: number, b: number, c: number): number {
  let soma = 0; for (let k = 0; k < g.n; k++) { const x = a - g.media[k * 3]!, y = b - g.media[k * 3 + 1]!, z = c - g.media[k * 3 + 2]!, i = k * 6, v = g.inversa, d = x * x * v[i]! + y * y * v[i + 3]! + z * z * v[i + 5]! + 2 * (x * y * v[i + 1]! + x * z * v[i + 2]! + y * z * v[i + 4]!); soma += Math.exp(g.base[k]! - 0.5 * d); } return -Math.log(soma + 1e-12);
}

// ------------------------------------------------ o corte mínimo
/** Corte mínimo numa grade em que cada ponto se liga aos oito vizinhos. `ponta`: positivo puxa para a criatura, negativo para o fundo. `forca`: a ligação com cada vizinho, na ordem de VIZINHOS. Devolve 1 onde é criatura. */
export function corteMinimo(w: number, h: number, ponta: Float32Array, forca: Float32Array): Uint8Array {
  const n = w * h, CRIA = 1, FUNDO = 2, RAIZ = 8, SOLTO = 9, SEM = 10, anda = VIZINHOS.map(([x, y]) => y * w + x), arvore = new Uint8Array(n), pai = new Uint8Array(n).fill(SEM), dist = new Int32Array(n), marca = new Int32Array(n), naFila = new Uint8Array(n), resto = ponta, r = forca; let hora = 0;
  let fila = new Int32Array(n), ini = 0, fim = 0, quantos = 0; const ativar = (p: number): void => { if (naFila[p]) return; naFila[p] = 1; fila[fim] = p; fim = fim + 1 === n ? 0 : fim + 1; quantos++; }, soltos: number[] = [];
  const vale = (p: number, d: number): boolean => { const x = p % w; return !((d === 0 || d === 4 || d === 6) && x === w - 1) && !((d === 1 || d === 5 || d === 7) && x === 0) && !((d === 2 || d === 4 || d === 7) && p >= n - w) && !((d === 3 || d === 5 || d === 6) && p < w); };
  for (let p = 0; p < n; p++) if (resto[p]) { arvore[p] = resto[p]! > 0 ? CRIA : FUNDO; pai[p] = RAIZ; dist[p] = 1; ativar(p); }
  const adotar = (): void => { while (soltos.length) {
    const p = soltos.pop()!, lado = arvore[p]!; let melhor = SEM, dMin = Infinity;
    for (let d = 0; d < 8; d++) { if (!vale(p, d)) continue; const q = p + anda[d]!; if (arvore[q] !== lado || pai[q] === SEM || !(lado === CRIA ? r[q * 8 + (d ^ 1)]! : r[p * 8 + d]!)) continue; let c = 0, j = q; for (;;) { if (marca[j] === hora) { c += dist[j]!; break; } const a = pai[j]!; c++; if (a === RAIZ) { marca[j] = hora; dist[j] = 1; break; } if (a >= SOLTO) { c = Infinity; break; } j += anda[a]!; } if (c === Infinity) continue; if (c < dMin) { melhor = d; dMin = c; } for (let k = q; marca[k] !== hora; k += anda[pai[k]!]!) { marca[k] = hora; dist[k] = c--; } }
    if (melhor !== SEM) { pai[p] = melhor; marca[p] = hora; dist[p] = dMin + 1; continue; }
    for (let d = 0; d < 8; d++) { if (!vale(p, d)) continue; const q = p + anda[d]!; if (arvore[q] !== lado || pai[q] === SEM) continue; if (lado === CRIA ? r[q * 8 + (d ^ 1)]! : r[p * 8 + d]!) ativar(q); const a = pai[q]!; if (a < RAIZ && q + anda[a]! === p) { pai[q] = SOLTO; soltos.push(q); } } arvore[p] = 0; pai[p] = SEM;
  } };
  while (quantos) {
    const p = fila[ini]!; const lado = arvore[p]!; if (!lado || pai[p] === SEM) { ini = ini + 1 === n ? 0 : ini + 1; quantos--; naFila[p] = 0; continue; } let s = -1, dir = 0;
    for (let d = 0; d < 8; d++) { if (!vale(p, d)) continue; const q = p + anda[d]!; if (!(lado === CRIA ? r[p * 8 + d]! : r[q * 8 + (d ^ 1)]!)) continue; if (!arvore[q]) { arvore[q] = lado; pai[q] = d ^ 1; marca[q] = marca[p]!; dist[q] = dist[p]! + 1; ativar(q); } else if (arvore[q] !== lado) { s = lado === CRIA ? p : q; dir = lado === CRIA ? d : d ^ 1; break; } else if (marca[q]! <= marca[p]! && dist[q]! > dist[p]! && pai[q] !== RAIZ) { pai[q] = d ^ 1; marca[q] = marca[p]!; dist[q] = dist[p]! + 1; } }
    if (s < 0) { ini = ini + 1 === n ? 0 : ini + 1; quantos--; naFila[p] = 0; continue; } hora++;
    /* o caminho achado: quanto passa por ele */ const t = s + anda[dir]!; let passa = r[s * 8 + dir]!; for (let q = s; ;) { const a = pai[q]!; if (a === RAIZ) { passa = Math.min(passa, resto[q]!); break; } passa = Math.min(passa, r[(q + anda[a]!) * 8 + (a ^ 1)]!); q += anda[a]!; } for (let q = t; ;) { const a = pai[q]!; if (a === RAIZ) { passa = Math.min(passa, -resto[q]!); break; } passa = Math.min(passa, r[q * 8 + a]!); q += anda[a]!; }
    r[s * 8 + dir]! -= passa; r[t * 8 + (dir ^ 1)]! += passa; const some = (v: number): number => (v < 1e-6 ? 0 : v); r[s * 8 + dir] = some(r[s * 8 + dir]!);
    for (let q = s; ;) { const a = pai[q]!; if (a === RAIZ) { resto[q] = some(resto[q]! - passa); if (!resto[q]) { pai[q] = SOLTO; soltos.push(q); } break; } const o = q + anda[a]!; r[q * 8 + a]! += passa; r[o * 8 + (a ^ 1)] = some(r[o * 8 + (a ^ 1)]! - passa); if (!r[o * 8 + (a ^ 1)]) { pai[q] = SOLTO; soltos.push(q); } q = o; }
    for (let q = t; ;) { const a = pai[q]!; if (a === RAIZ) { resto[q] = -some(-(resto[q]! + passa)); if (!resto[q]) { pai[q] = SOLTO; soltos.push(q); } break; } const o = q + anda[a]!; r[o * 8 + (a ^ 1)]! += passa; r[q * 8 + a] = some(r[q * 8 + a]! - passa); if (!r[q * 8 + a]) { pai[q] = SOLTO; soltos.push(q); } q = o; } adotar();
  }
  const f = new Uint8Array(n); for (let p = 0; p < n; p++) f[p] = arvore[p] === CRIA ? 1 : 0; return f;
}

// ------------------------------------------------ a separação
/** Distância de cada ponto até os riscos de um lado, andando pela imagem: atravessar uma mudança de cor custa caro. */
function caminho(px: Float32Array, w: number, h: number, sementes: Uint8Array, qual: number, custo: number): Float32Array {
  const d = new Float32Array(w * h).fill(1e9); for (let i = 0; i < d.length; i++) if (sementes[i] === qual) d[i] = 0; const de = (i: number, j: number, passo: number): number => { const a = i * 3, b = j * 3; return passo + custo * (Math.abs(px[a]! - px[b]!) + Math.abs(px[a + 1]! - px[b + 1]!) + Math.abs(px[a + 2]! - px[b + 2]!)); };
  for (let volta = 0; volta < 4; volta++) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let v = d[i]!; if (x) v = Math.min(v, d[i - 1]! + de(i, i - 1, 1)); if (y) { v = Math.min(v, d[i - w]! + de(i, i - w, 1)); if (x) v = Math.min(v, d[i - w - 1]! + de(i, i - w - 1, 1.4)); if (x < w - 1) v = Math.min(v, d[i - w + 1]! + de(i, i - w + 1, 1.4)); } d[i] = v; } for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; let v = d[i]!; if (x < w - 1) v = Math.min(v, d[i + 1]! + de(i, i + 1, 1)); if (y < h - 1) { v = Math.min(v, d[i + w]! + de(i, i + w, 1)); if (x) v = Math.min(v, d[i + w - 1]! + de(i, i + w - 1, 1.4)); if (x < w - 1) v = Math.min(v, d[i + w + 1]! + de(i, i + w + 1, 1.4)); } d[i] = v; } } return d;
}
/** Uma amostra de até 9000 pontos, espalhada por todos os que servem. */
const amostra = (n: number, serve: (i: number) => boolean, ate = 9000): Int32Array => { const l: number[] = []; for (let i = 0; i < n; i++) if (serve(i)) l.push(i); const passo = Math.max(1, l.length / ate); return Int32Array.from({ length: Math.floor(l.length / passo) }, (_, k) => l[Math.floor(k * passo)]!); };
/** Média em volta de cada ponto, duas vezes. */
function borrar(a: Float32Array, w: number, h: number, R: number): Float32Array {
  const passa = (a: Float32Array, n: number, m: number, sx: number, sy: number): Float32Array => { const r = new Float32Array(a.length); for (let j = 0; j < m; j++) { let s = 0, c = 0; for (let i = 0; i < Math.min(R, n); i++) { s += a[j * sy + i * sx]!; c++; } for (let i = 0; i < n; i++) { if (i + R < n) { s += a[j * sy + (i + R) * sx]!; c++; } if (i - R - 1 >= 0) { s -= a[j * sy + (i - R - 1) * sx]!; c--; } r[j * sy + i * sx] = s / c; } } return r; };
  for (let k = 0; k < 2; k++) a = passa(passa(a, w, h, 1, w), h, w, w, 1); return a;
}
const coresDe = (rgba: Uint8ClampedArray, n: number): Float32Array => { const px = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) px[i * 3 + c] = rgba[i * 4 + c]! / 255; return px; };
/** As cores sem a textura da pintura, para ela não contar como beirada. */
function alisar(px: Float32Array, w: number, h: number): Float32Array { const n = w * h, r = new Float32Array(n * 3); for (let c = 0; c < 3; c++) { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = px[i * 3 + c]!; const b = borrar(a, w, h, 2); for (let i = 0; i < n; i++) r[i * 3 + c] = b[i]!; } return r; }
/** O quanto cada ponto se prende aos vizinhos: muito onde a cor é a mesma, pouco onde ela muda. */
function ligacoes(px: Float32Array, w: number, h: number, liso: number, sempre = 0.8): Float32Array {
  let beta = 0, pares = 0; const dif = (i: number, j: number): number => { let d = 0; for (let c = 0; c < 3; c++) { const v = px[i * 3 + c]! - px[j * 3 + c]!; d += v * v; } return d; }; for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; beta += dif(i, i + 1) + dif(i, i + w); pares += 2; } beta = 1 / Math.max(1e-9, (2 * beta) / Math.max(1, pares));
  const forca = new Float32Array(w * h * 8); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let d = 0; d < 8; d++) { const [a, b] = VIZINHOS[d]!, u = x + a, v = y + b; if (u >= 0 && v >= 0 && u < w && v < h) { const i = y * w + x; forca[i * 8 + d] = (liso * Math.exp(-beta * dif(i, v * w + u)) + sempre) / (d > 3 ? Math.SQRT2 : 1); } } return forca;
}
/**
 * O primeiro palpite, sem risco nenhum. O fundo costuma tocar a beirada da imagem: o que tem outra cor, e fica longe dela sem um caminho liso até lá, deve ser a criatura. O meio da imagem ajuda só no começo; depois mandam as cores.
 * `laco`: 1 dentro da volta que o mestre deu na criatura. Com ela, tudo o que está fora é fundo com certeza.
 */
export function sugerir(rgba: Uint8ClampedArray, w: number, h: number, laco: Uint8Array | null = null): Uint8Array {
  const n = w * h, px = coresDe(rgba, n), lisa = alisar(px, w, h);
  const m = Math.max(2, Math.round(Math.min(w, h) * 0.03)), certo = Uint8Array.from({ length: n }, (_, i) => (rgba[i * 4 + 3]! < 40 || (laco && !laco[i]) ? 1 : 0)), beira = new Uint8Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (certo[i] || (!laco && (x < m || y < m || x >= w - m || y >= h - m))) beira[i] = 2; } if (!beira.includes(2) || !beira.includes(0)) return new Uint8Array(n);
  const dentro = amostra(n, (i) => !certo[i], 40000), quanto = (a: Float32Array, p: number): number => { const o = Float32Array.from(dentro, (i) => a[i]!).sort(); return o[Math.min(o.length - 1, Math.floor(o.length * p))] ?? 0; }, norma = (a: Float32Array): Float32Array => { const lo = quanto(a, 0.05), hi = quanto(a, 0.95); return Float32Array.from(a, (v) => Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1)))); };
  const g0 = aprender(px, amostra(n, (i) => beira[i] === 2), 11), cor = new Float32Array(n); for (let i = 0; i < n; i++) cor[i] = Math.min(16, Math.max(-4, estranheza(g0, px[i * 3]!, px[i * 3 + 1]!, px[i * 3 + 2]!)));
  const longe = norma(caminho(lisa, w, h, beira, 2, 40)), outra = norma(borrar(cor, w, h, 3)), meio = laco ? norma(caminho(lisa, w, h, beira, 2, 0)) : Float32Array.from({ length: n }, (_, i) => { const x = i % w, u = (x + 0.5) / w - 0.5, v = ((i - x) / w + 0.5) / h - 0.52; return Math.exp(-(u * u + v * v) / 0.146); });
  const t = norma(Float32Array.from(longe, (v, i) => (0.45 * v + 0.55 * outra[i]!) * 0.7 + 0.3 * meio[i]!)), alto = quanto(t, laco ? 0.5 : 0.72), baixo = quanto(t, laco ? 0.08 : 0.42), corte = quanto(t, laco ? 0.22 : 0.58), forca = ligacoes(px, w, h, 34);
  let cria = aprender(px, amostra(n, (i) => !certo[i] && t[i]! > alto), 7), fundo = aprender(px, amostra(n, (i) => !!certo[i] || t[i]! < baixo), 11), f: Uint8Array = new Uint8Array(n);
  for (const peso of [6.5, 3.5, 2, 1.5, 1]) {
    const ponta = new Float32Array(n); for (let i = 0; i < n; i++) { if (certo[i]) { ponta[i] = -1e6; continue; } const a = px[i * 3]!, b = px[i * 3 + 1]!, c = px[i * 3 + 2]!; ponta[i] = Math.max(-6.5, Math.min(6.5, estranheza(fundo, a, b, c) - estranheza(cria, a, b, c))) + (peso * (t[i]! - corte)) / 0.5 - (beira[i] ? 2.5 : 0); }
    f = corteMinimo(w, h, ponta, forca.slice()); const g = f; if (!g.includes(1) || !g.includes(0)) break; cria = aprender(px, amostra(n, (i) => g[i] === 1), 7); fundo = aprender(px, amostra(n, (i) => g[i] === 0), 11);
  }
  /* fica o maior pedaço, contando mais o que está onde a criatura devia estar */ const visto = new Uint8Array(n); let melhor = 0, dele = -1; for (let i = 0; i < n; i++) if (f[i] && !visto[i]) { const q = pedaco(i, w, h, (j) => f[j] === 1, visto); let soma = 0; for (const j of q) soma += t[j]!; if (soma > melhor) { melhor = soma; dele = i; } }
  const s = new Uint8Array(n); if (dele < 0) return s; s[dele] = 1; return limpar(f, w, h, s);
}
/** Corrige o palpite pelos riscos do mestre. `sementes`: 1 onde ele riscou o que fica, 2 onde riscou o que sai. Um risco vale muito em volta dele, até a cor mudar, e pouco longe dali: o que já estava certo do outro lado da imagem não muda. Devolve 1 onde é criatura. */
export function separar(rgba: Uint8ClampedArray, w: number, h: number, sementes: Uint8Array, base: Uint8Array = sugerir(rgba, w, h), laco: Uint8Array | null = null): Uint8Array {
  const n = w * h, s = new Uint8Array(sementes); for (let i = 0; i < n; i++) if (rgba[i * 4 + 3]! < 40 || (laco && !laco[i] && !s[i])) s[i] = 2; if (!sementes.includes(1) && !sementes.includes(2)) return base;
  const px = coresDe(rgba, n), lisa = alisar(px, w, h), alcance = Math.max(w, h) * 0.14, forca = ligacoes(px, w, h, 28); let f = base;
  /** De 0 a 1: perto de um risco deste lado, e da mesma cor que ele. */
  const vale = (qual: number): Float32Array => { const r = new Float32Array(n); if (!sementes.includes(qual)) return r; const d = caminho(lisa, w, h, sementes, qual, 45), delas = amostra(n, (i) => sementes[i] === qual), g = aprender(lisa, delas, 5), estranho = (i: number): number => estranheza(g, lisa[i * 3]!, lisa[i * 3 + 1]!, lisa[i * 3 + 2]!), comum = Float32Array.from(delas, estranho).sort()[Math.floor(delas.length * 0.9)]!; for (let i = 0; i < n; i++) r[i] = Math.exp(-d[i]! / alcance - Math.max(0, estranho(i) - comum) / 2.5); return r; }, pc = vale(1), pf = vale(2);
  for (let volta = 0; volta < 2; volta++) {
    const antes = f, cria = aprender(px, amostra(n, (i) => s[i] === 1 || (antes[i] === 1 && s[i] !== 2)), 7), fundo = aprender(px, amostra(n, (i) => s[i] === 2 || (!antes[i] && s[i] !== 1)), 11), ponta = new Float32Array(n);
    for (let i = 0; i < n; i++) { if (s[i]) { ponta[i] = s[i] === 1 ? 1e6 : -1e6; continue; } const a = px[i * 3]!, b = px[i * 3 + 1]!, c = px[i * 3 + 2]!, vc = pc[i]!, vf = pf[i]!, v = Math.max(vc, vf), cor = Math.max(-6, Math.min(6, estranheza(fundo, a, b, c) - estranheza(cria, a, b, c))); ponta[i] = cor * (0.35 + 0.65 * v) + 4 * (base[i] ? 1 : -1) * (1 - v) ** 2 + 9 * (vc - vf); }
    f = corteMinimo(w, h, ponta, forca.slice());
  }
  /* fica o que está ligado a um risco, e o maior pedaço do palpite */ const visto = new Uint8Array(n); let maior: number[] = []; for (let i = 0; i < n; i++) if (f[i] && base[i] && !visto[i]) { const q = pedaco(i, w, h, (j) => f[j] === 1, visto); if (q.length > maior.length) maior = q; } if (maior.length) s[maior[0]!] = 1; return limpar(f, w, h, s);
}
/** O contorno de "Sair da moldura": só pelos riscos do mestre, sem palpite antes. `rgba`: a imagem pequena. `sementes`: 1 onde o mestre riscou a criatura, 2 onde riscou o fundo. Devolve 1 onde é criatura. Sem risco de fundo, a beirada da imagem serve de exemplo dele. */
export function separarPelosRiscos(rgba: Uint8ClampedArray, w: number, h: number, sementes: Uint8Array): Uint8Array {
  const n = w * h, px = coresDe(rgba, n), s = new Uint8Array(sementes);
  if (!s.includes(1)) return new Uint8Array(n); const semFundo = !s.includes(2), m = Math.max(2, Math.round(Math.min(w, h) * 0.02)); if (semFundo) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x < m || y < m || x >= w - m) && !s[y * w + x]) s[y * w + x] = 2;
  for (let i = 0; i < n; i++) if (rgba[i * 4 + 3]! < 40) s[i] = 2; // o transparente é fundo
  const forca = ligacoes(px, w, h, 28, 0.6);
  const custo = 26, dc = caminho(px, w, h, s, 1, custo), df = caminho(px, w, h, s, 2, custo); let fica: Uint8Array | null = null, cria = aprender(px, amostra(n, (i) => s[i] === 1), 7), fundo = aprender(px, amostra(n, (i) => s[i] === 2), 11);
  for (let volta = 0; volta < 3; volta++) {
    const ponta = new Float32Array(n); for (let i = 0; i < n; i++) { if (s[i]) { ponta[i] = s[i] === 1 ? 1e6 : -1e6; continue; } const a = px[i * 3]!, b = px[i * 3 + 1]!, c = px[i * 3 + 2]!, cor = Math.max(-7, Math.min(7, estranheza(fundo, a, b, c) - estranheza(cria, a, b, c))), perto = (df[i]! - dc[i]!) / (df[i]! + dc[i]! + 1e-3); ponta[i] = cor + 6 * perto; }
    fica = corteMinimo(w, h, ponta, forca.slice()); if (volta < 2) { const f = fica; cria = aprender(px, amostra(n, (i) => f[i] === 1), 7); fundo = aprender(px, amostra(n, (i) => f[i] === 0), 11); }
  } return limpar(fica!, w, h, s);
}
/** Todos os pontos ligados a este que também servem. */
function pedaco(i0: number, w: number, h: number, serve: (i: number) => boolean, visto: Uint8Array): number[] { const fila: number[] = [], por = (i: number): void => { if (!visto[i] && serve(i)) { visto[i] = 1; fila.push(i); } }; por(i0); for (let k = 0; k < fila.length; k++) { const i = fila[k]!, x = i % w; if (x) por(i - 1); if (x < w - 1) por(i + 1); if (i >= w) por(i - w); if (i < w * (h - 1)) por(i + w); } return fila; }
/** Fica só o que está ligado a um risco da criatura, e os buracos muito pequenos se fecham. */
function limpar(f: Uint8Array, w: number, h: number, s: Uint8Array): Uint8Array {
  const n = w * h, r = new Uint8Array(n); for (let i = 0; i < n; i++) if (s[i] === 1 && f[i] && !r[i]) pedaco(i, w, h, (j) => f[j] === 1, r);
  const visto = new Uint8Array(n); for (let i = 0; i < n; i++) if (!r[i] && !visto[i]) { const q = pedaco(i, w, h, (j) => !r[j], visto); if (q.length < n * 0.0009 && !q.some((j) => s[j] === 2)) for (const j of q) r[j] = 1; } return r;
}
/** Leva a separação pequena para a imagem maior, encostando a beirada nas mudanças de cor de verdade (o filtro guiado de He, Sun e Tang, 2010). `grande`: a imagem maior. Devolve de 0 a 1. */
export function afinar(f: Uint8Array, w: number, h: number, grande: Uint8ClampedArray, W: number, H: number): Float32Array {
  const n = W * H, g = new Float32Array(n), p = new Float32Array(n), kx = w / W, ky = h / H; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; g[i] = (grande[i * 4]! * 0.299 + grande[i * 4 + 1]! * 0.587 + grande[i * 4 + 2]! * 0.114) / 255; const u = Math.max(0, Math.min(w - 1.001, (x + 0.5) * kx - 0.5)), v = Math.max(0, Math.min(h - 1.001, (y + 0.5) * ky - 0.5)), a = Math.floor(u), b = Math.floor(v), c = u - a, d = v - b, o = b * w + a; p[i] = (f[o]! * (1 - c) + f[o + 1]! * c) * (1 - d) + (f[o + w]! * (1 - c) + f[o + w + 1]! * c) * d; }
  const R = Math.max(2, Math.round((1.6 * W) / w)), media = (a: Float32Array): Float32Array => { const t = new Float32Array(n), r = new Float32Array(n); for (let y = 0; y < H; y++) { let s = 0, c = 0; for (let x = 0; x < Math.min(R, W); x++) { s += a[y * W + x]!; c++; } for (let x = 0; x < W; x++) { if (x + R < W) { s += a[y * W + x + R]!; c++; } if (x - R - 1 >= 0) { s -= a[y * W + x - R - 1]!; c--; } t[y * W + x] = s / c; } } for (let x = 0; x < W; x++) { let s = 0, c = 0; for (let y = 0; y < Math.min(R, H); y++) { s += t[y * W + x]!; c++; } for (let y = 0; y < H; y++) { if (y + R < H) { s += t[(y + R) * W + x]!; c++; } if (y - R - 1 >= 0) { s -= t[(y - R - 1) * W + x]!; c--; } r[y * W + x] = s / c; } } return r; };
  const vezes = (a: Float32Array, b: Float32Array): Float32Array => { const r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = a[i]! * b[i]!; return r; }, mg = media(g), mp = media(p), gg = media(vezes(g, g)), gp = media(vezes(g, p)), a = new Float32Array(n), b = new Float32Array(n); for (let i = 0; i < n; i++) { a[i] = (gp[i]! - mg[i]! * mp[i]!) / (gg[i]! - mg[i]! * mg[i]! + 4e-4); b[i] = mp[i]! - a[i]! * mg[i]!; }
  const ma = media(a), mb = media(b), r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = Math.max(0, Math.min(1, ma[i]! * g[i]! + mb[i]!)); return r;
}

// ------------------------------------------------ o contorno em linhas
/** Dá a volta em tudo o que passa de meio. Cada anel é uma lista de x, y em pontos da imagem; por fora e por dentro, os buracos também. */
export function aneisDe(v: Float32Array, W: number, H: number, corte = 0.5): number[][] {
  const em = (x: number, y: number): number => (x < 0 || y < 0 || x >= W || y >= H ? 0 : v[y * W + x]!), liga = new Map<number, number>(), pontos = new Map<number, [number, number]>(), L = (W + 3) * 2, horizontal = (x: number, y: number): number => (y + 1) * L + (x + 1) * 2, vertical = (x: number, y: number): number => (y + 1) * L + (x + 1) * 2 + 1, meio = (a: number, b: number): number => (corte - a) / (b - a);
  for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
    const a = em(x, y), b = em(x + 1, y), c = em(x + 1, y + 1), d = em(x, y + 1), q = (a > corte ? 1 : 0) | (b > corte ? 2 : 0) | (c > corte ? 4 : 0) | (d > corte ? 8 : 0); if (!q || q === 15) continue;
    const cima = (): number => { const k = horizontal(x, y); pontos.set(k, [x + meio(a, b), y]); return k; }, baixo = (): number => { const k = horizontal(x, y + 1); pontos.set(k, [x + meio(d, c), y + 1]); return k; }, esq = (): number => { const k = vertical(x, y); pontos.set(k, [x, y + meio(a, d)]); return k; }, dir = (): number => { const k = vertical(x + 1, y); pontos.set(k, [x + 1, y + meio(b, c)]); return k; }, une = (p: number, r: number): void => { liga.set(p, r); };
    if (q === 1) une(esq(), cima()); else if (q === 2) une(cima(), dir()); else if (q === 3) une(esq(), dir()); else if (q === 4) une(dir(), baixo()); else if (q === 6) une(cima(), baixo()); else if (q === 7) une(esq(), baixo()); else if (q === 8) une(baixo(), esq()); else if (q === 9) une(baixo(), cima()); else if (q === 11) une(baixo(), dir()); else if (q === 12) une(dir(), esq()); else if (q === 13) une(dir(), cima()); else if (q === 14) une(cima(), esq()); else if (q === 5) { une(esq(), cima()); une(dir(), baixo()); } else { une(cima(), dir()); une(baixo(), esq()); }
  }
  const r: number[][] = []; for (const [k0] of liga) { if (!liga.has(k0)) continue; const anel: number[] = []; let k: number | undefined = k0; while (k !== undefined && liga.has(k)) { anel.push(...pontos.get(k)!); const p: number = liga.get(k)!; liga.delete(k); k = p; } if (anel.length >= 6) r.push(anel); } return r;
}
/** Tira os pontos que não fazem falta (Douglas e Peucker). */
export function simplificar(anel: readonly number[], folga: number): number[] {
  const n = anel.length / 2; if (n < 5) return [...anel]; const fica = new Uint8Array(n), X = (i: number): number => anel[(i % n) * 2]!, Y = (i: number): number => anel[(i % n) * 2 + 1]!; let longe = 0, dm = -1; for (let i = 1; i < n; i++) { const d = (X(i) - X(0)) ** 2 + (Y(i) - Y(0)) ** 2; if (d > dm) { dm = d; longe = i; } } fica[0] = fica[longe] = 1; const pilha: [number, number][] = [[0, longe], [longe, n]];
  while (pilha.length) { const [a, b] = pilha.pop()!, x = X(b) - X(a), y = Y(b) - Y(a), t = Math.hypot(x, y) || 1; let pior = folga, k = -1; for (let i = a + 1; i < b; i++) { const d = Math.abs((X(i) - X(a)) * y - (Y(i) - Y(a)) * x) / t; if (d > pior) { pior = d; k = i; } } if (k > 0) { fica[k] = 1; pilha.push([a, k], [k, b]); } }
  return Array.from({ length: n }, (_, i) => i).filter((i) => fica[i]).flatMap((i) => [X(i), Y(i)]);
}
/** Da separação já no tamanho maior (de 0 a 1) até o contorno, em partes da largura e da altura da arte, com os pedacinhos soltos fora. */
export function contornoDe(v: Float32Array, W: number, H: number): number[][] {
  const area = (a: readonly number[]): number => { let s = 0; for (let i = 0, n = a.length; i < n; i += 2) s += a[i]! * a[(i + 3) % n]! - a[(i + 2) % n]! * a[i + 1]!; return Math.abs(s / 2); }, arredonda = (v: number): number => Math.round(v * 1e4) / 1e4;
  return aneisDe(v, W, H).filter((a) => area(a) > W * H * 0.0004).map((a) => simplificar(a, 0.7)).filter((a) => a.length >= 6).slice(0, 200).map((a) => a.map((v, i) => arredonda((v + 0.5) / (i % 2 ? H : W))));
}
