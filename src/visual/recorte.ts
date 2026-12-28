/** Tira o fundo branco de uma arte e devolve cor + transparência (`fundo_transparente`). O branco de dentro da figura fica. */
import { desfocar, limitar } from './ruido.ts';

type Pixels = Uint8ClampedArray | Uint8Array;

/** A arte está pintada sobre fundo branco, ou sobre papel claro e liso? Olha só uma moldura fina em volta. */
export function temFundoBranco(px: Pixels, w: number, h: number): boolean {
  const b = Math.max(3, Math.round(Math.min(w, h) * 0.012)), q = Math.max(4, Math.round(Math.min(w, h) * 0.03)), moldura: number[] = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (x < b || x >= w - b || y < b || y >= h - b) moldura.push((y * w + x) * 4);
  const menor = (i: number): number => (px[i + 3]! > 250 ? Math.min(px[i]!, px[i + 1]!, px[i + 2]!) : 0), quantos = (f: (i: number) => boolean): number => moldura.filter(f).length / moldura.length;
  const cantos = (f: (i: number) => boolean): number => [[0, 0], [w - q, 0], [0, h - q], [w - q, h - q]].filter(([x0, y0]) => { let n = 0; for (let y = 0; y < q; y++) for (let x = 0; x < q; x++) if (f(((y0! + y) * w + x0! + x) * 4)) n++; return n / (q * q) > 0.85; }).length;
  const branco = (i: number): boolean => menor(i) > 232; if (quantos(branco) > 0.6 && cantos(branco) >= 3) return true;
  // papel claro, quase sem cor e parecido em toda a volta. Pergaminho e céu têm mais cor, ou mudam mais, e não contam
  const m = [0, 1, 2].map((c) => moldura.map((i) => px[i + c]!).sort((x, y) => x - y)[moldura.length >> 1]!), alto = Math.max(...m); if (Math.min(...m) < 200 || (alto - Math.min(...m)) / alto > 0.09) return false;
  const papel = (i: number): boolean => menor(i) > 188 && [0, 1, 2].every((c) => Math.abs(px[i + c]! - m[c]!) < alto * 0.12); return quantos(papel) > 0.88 && cantos(papel) >= 3;
}

export function temTransparencia(px: Pixels): boolean {
  let n = 0; for (let i = 3; i < px.length; i += 16) if (px[i]! < 200) n++;
  return n / (px.length / 16) > 0.02;
}

/**
 * A cor do papel em cada região da imagem. Papel pintado muda de tom de um canto para o outro, e uma cor só deixaria uma névoa.
 * Tira a média dos pontos de papel em quadradinhos e espalha para onde a figura cobre.
 */
type LinhaDePapel = (y: number, cor: Float32Array) => void;
/** Devolve quem escreve a cor do papel de uma linha inteira, ponto por ponto. */
function corDoPapel(px: Pixels, w: number, h: number, papel: Uint8Array): LinhaDePapel {
  const L = Math.max(8, Math.round(Math.max(w, h) / 64)), gw = Math.ceil(w / L) + 1, gh = Math.ceil(h / L) + 1; let s = new Float32Array(gw * gh * 4);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (papel[i]) { const k = (Math.floor(y / L) * gw + Math.floor(x / L)) * 4; for (let c = 0; c < 3; c++) s[k + c]! += px[i * 4 + c]!; s[k + 3]! += 1; }
  const minimo = L * L * 0.25, f = new Float32Array(gw * gh * 3), cheio = new Uint8Array(gw * gh); let q = 0; const total = [0, 0, 0];
  for (let k = 0; k < gw * gh; k++) if (s[k * 4 + 3]! >= minimo) { cheio[k] = 1; q++; for (let c = 0; c < 3; c++) { f[k * 3 + c] = s[k * 4 + c]! / s[k * 4 + 3]!; total[c]! += f[k * 3 + c]!; } }
  for (let k = 0; k < gw * gh; k++) if (!cheio[k]) for (let c = 0; c < 3; c++) f[k * 3 + c] = total[c]! / Math.max(1, q);
  for (let volta = 0; volta < 160; volta++) for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { // o que não é papel vira a média dos vizinhos, até assentar
    const k = y * gw + x; if (cheio[k] && volta > 2) continue;
    for (let c = 0; c < 3; c++) { const v = (f[(y * gw + Math.max(0, x - 1)) * 3 + c]! + f[(y * gw + Math.min(gw - 1, x + 1)) * 3 + c]! + f[(Math.max(0, y - 1) * gw + x) * 3 + c]! + f[(Math.min(gh - 1, y + 1) * gw + x) * 3 + c]!) / 4; f[k * 3 + c] = cheio[k] ? f[k * 3 + c]! * 0.6 + v * 0.4 : v; }
  }
  s = new Float32Array(0);
  const A = new Int32Array(w), Q = new Float64Array(w); for (let x = 0; x < w; x++) { const u = Math.max(0, x / L - 0.5); A[x] = Math.min(gw - 2, Math.floor(u)); Q[x] = Math.min(1, u - A[x]!); }
  return (y, cor) => {
    const v = Math.max(0, y / L - 0.5), b = Math.min(gh - 2, Math.floor(v)), r = Math.min(1, v - b);
    for (let x = 0, j = 0; x < w; x++) { const p = Q[x]!; let k = (b * gw + A[x]!) * 3; for (let c = 0; c < 3; c++, k++, j++) cor[j] = Math.max(1, (f[k]! * (1 - p) + f[k + 3]! * p) * (1 - r) + (f[k + gw * 3]! * (1 - p) + f[k + gw * 3 + 3]! * p) * r); }
  };
}

/** Quanto falta, de 0 a 1. As contas são demoradas numa imagem grande, e quem espera precisa ver que está andando. */
export type AoAndar = (parte: number) => void;
/** O que se sabe do papel antes de decidir o que tirar. De 50 para cima não depende da tolerância: mexer nela aproveita esta metade da conta. */
export interface Preparo { d: Float32Array; lisa: Float32Array; papel: LinhaDePapel; chao: number; meio: number }
export interface OpcoesDoRecorte { /** tira também o papel preso dentro da figura, entre pernas, braços e galhos */ vaos?: boolean; /** 0 a 100. 50 é o normal; mais tira mais, menos protege as partes claras da figura */ tolerancia?: number; preparo?: Preparo; aoAndar?: AoAndar }

/** Enche `marca` a partir das sementes, por onde a imagem é clara. */
function encherDe(marca: Uint8Array, fila: Int32Array, w: number, lisa: Float32Array, lim: number, sementes: (entra: (i: number) => void) => void): void {
  const N = marca.length; let ini = 0, fim = 0; const entra = (i: number): void => { if (!marca[i] && lisa[i]! < lim) { marca[i] = 1; fila[fim++] = i; } }; sementes(entra);
  while (ini < fim) { const i = fila[ini++]!, x = i % w; if (x > 0) entra(i - 1); if (x < w - 1) entra(i + 1); if (i >= w) entra(i - w); if (i < N - w) entra(i + w); }
}
const daBeirada = (w: number, h: number) => (entra: (i: number) => void): void => { for (let x = 0; x < w; x += 40) { entra(2 * w + x); entra((h - 3) * w + x); } for (let y = 0; y < h; y += 40) { entra(y * w + 2); entra(y * w + w - 3); } };

/** A tolerância multiplica todas as medidas de "parecido com o papel": de 0,4 vez até 2,5 vezes. */
const fator = (tolerancia: number): number => 2.5 ** ((limitar(tolerancia, 0, 100) - 50) / 50);
/** Até onde um claro conta como papel ao conhecer a cor dele. Só muda abaixo de 50: aí um chão claro encostado no papel já conta como figura. */
export const limiarDoPapel = (tolerancia: number): number => 0.235 * Math.min(1, fator(tolerancia));

/** Descobre a cor do papel em cada lugar e quanto cada ponto se afasta dela. */
export function prepararRecorte(px: Pixels, w: number, h: number, limiar: number, aoAndar?: AoAndar): Preparo {
  const N = w * h, B = corDaMoldura(px, w, h), d = new Float32Array(N), marca = new Uint8Array(N); aoAndar?.(0.12);
  for (let i = 0; i < N; i++) d[i] = limitar(Math.max((B[0] - px[i * 4]!) / B[0], (B[1] - px[i * 4 + 1]!) / B[1], (B[2] - px[i * 4 + 2]!) / B[2]), 0, 1);
  // primeira passada, folgada, só para conhecer o papel
  encherDe(marca, new Int32Array(N), w, desfocar(d, w, h, 1.2), limiar, daBeirada(w, h)); aoAndar?.(0.28);
  const papel = corDoPapel(px, w, h, marca), cor = new Float32Array(w * 3);
  for (let y = 0, i = 0; y < h; y++) { papel(y, cor); for (let x = 0; x < w; x++, i++) {
    let v = 0; for (let c = 0; c < 3; c++) { const b = cor[x * 3 + c]!, e = (b - px[i * 4 + c]!) / b; v = Math.max(v, e > 0 ? e : -e * 1.6); } // mais claro que o papel também é figura
    d[i] = Math.min(1, v);
  } }
  const lisa = desfocar(d, w, h, 1.2);
  // quanto o próprio papel varia: abaixo disso é textura, não é desenho
  const hist = new Uint32Array(1001); let n = 0; for (let i = 0; i < N; i++) if (marca[i]) { hist[Math.floor(d[i]! * 1000)]!++; n++; }
  const pct = (p: number): number => { let s = 0; for (let k = 0; k < 1001; k++) { s += hist[k]!; if (s >= p * n) return k / 1000; } return 1; };
  aoAndar?.(0.5); return { d, lisa, papel, chao: limitar(pct(0.93) * 1.15, 0.035, 0.12), meio: pct(0.5) };
}

/**
 * Trabalha no próprio `px` (RGBA). O branco que é da figura fica: um vão só sai se tiver a mesma cor e a mesma lisura do papel de fora.
 */
export function tirarFundoBranco(px: Pixels, w: number, h: number, { vaos = true, tolerancia = 50, preparo, aoAndar }: OpcoesDoRecorte = {}): void {
  const N = w * h, { d, lisa, papel, chao: chao0, meio } = preparo ?? prepararRecorte(px, w, h, limiarDoPapel(tolerancia), aoAndar), fila = new Int32Array(N), marca = new Uint8Array(N), cresce = 9;
  const k = fator(tolerancia), chao = Math.min(0.25, chao0 * k), lim = Math.min(0.55, limitar(chao0 * 2.2, 0.16, 0.235) * k), alto = Math.min(0.9, (150 / 255) * Math.sqrt(k));
  const encher = (campo: Float32Array, l: number, sementes: (entra: (i: number) => void) => void): void => encherDe(marca, fila, w, campo, l, sementes); encher(lisa, lim, daBeirada(w, h)); aoAndar?.(0.56);

  if (vaos) {
    /** Junta os pontos vizinhos que passam em `serve` e entrega cada grupo, com a fração igual ao papel e a diferença média. */
    const grupos = (serve: (i: number) => boolean, faz: (grupo: Int32Array, iguais: number, media: number) => void): void => {
      const visto = new Uint8Array(N), pilha = new Int32Array(N);
      for (let s = 0; s < N; s++) {
        if (visto[s] || marca[s] || !serve(s)) continue;
        let ini = 0, fim = 0, soma = 0, iguais = 0; pilha[fim++] = s; visto[s] = 1; const vai = (j: number): void => { if (!visto[j] && !marca[j] && serve(j)) { visto[j] = 1; pilha[fim++] = j; } };
        while (ini < fim) { const i = pilha[ini++]!, x = i % w; soma += d[i]!; if (d[i]! < chao) iguais++; if (x > 0) vai(i - 1); if (x < w - 1) vai(i + 1); if (i >= w) vai(i - w); if (i < N - w) vai(i + w); }
        faz(pilha.subarray(0, fim), iguais / fim, soma / fim);
      }
    };
    // vão grande: precisa ter a cor e a lisura do papel de fora
    const fina = desfocar(d, w, h, 0.6), perto = Math.max(0.012, Math.min(chao, (meio * 2.2 + 0.01) * k)), achados: Int32Array[] = [];
    grupos((i) => fina[i]! < chao, (g, iguais, media) => { if (g.length >= N * 0.0003 && iguais >= 0.85 && media <= perto) achados.push(g.slice()); });
    for (const g of achados) encher(lisa, lim, (entra) => { for (const i of g) entra(i); });
    // vão pequeno, entre galhos e pontas de pelo: só vale colado no papel já reconhecido. Um pontinho claro no meio do corpo é brilho
    const raio = Math.max(w, h) * 0.015, firme = marca.slice(); // só papel de verdade puxa outro vão: brilhos miúdos não podem abrir caminho pelo pelo adentro
    for (let volta = 0; volta < 3; volta++) {
      const longe = distancia(firme, w, h), novos: Int32Array[] = []; let mudou = false;
      grupos((i) => d[i]! < 0.11 * k, (g, iguais) => { if (g.length < 3 || iguais < 0.1) return; let q = Infinity; for (const i of g) if (longe[i]! < q) q = longe[i]!; if (q <= raio || (q <= raio * 3 && iguais > 0.4 && g.length > N * 0.00014)) novos.push(g.slice()); });
      for (const g of novos) for (const i of g) { marca[i] = 1; if (g.length > N * 4e-5) { firme[i] = 1; mudou = true; } }
      if (!mudou) break;
    }
  }

  aoAndar?.(0.76);
  // cresce a região do papel para dentro da figura, só o bastante para comer o halo
  const larg: number[] = []; for (let k = -cresce; k <= cresce; k++) larg.push(Math.round(cresce * Math.sqrt((cresce * cresce - k * k) / (cresce * cresce))));
  const R = new Float32Array(N); for (let i = 0; i < N; i++) R[i] = marca[i]!;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    if (!marca[i]) continue;
    if (x > 0 && x < w - 1 && y > 0 && y < h - 1 && marca[i - 1] && marca[i + 1] && marca[i - w] && marca[i + w]) continue;
    for (let k = -cresce; k <= cresce; k++) { const yy = y + k; if (yy < 0 || yy >= h) continue; const l = larg[k + cresce]!; R.fill(1, yy * w + Math.max(0, x - l), yy * w + Math.min(w, x + l + 1)); }
  }
  const r = borrar(R, w, h, 3), a = new Float32Array(N); aoAndar?.(0.84);
  const cheio = cercado(d, marca, w, h, fila); aoAndar?.(0.92);
  for (let i = 0; i < N; i++) { const bruto = cheio[i]! <= chao ? 0 : Math.min(1, ((cheio[i]! - chao) / (alto - chao)) * 1.02); a[i] = limitar(bruto * r[i]! + (1 - r[i]!), 0, 1); }
  tirarPoeira(a, w, h, fila, chao0 > 0.037 ? 0.45 : 0.1); // em papel liso, uma aguada fraca é desenho; em papel pintado, é o próprio papel
  const cor = new Float32Array(w * 3);
  for (let y = 0, i = 0; y < h; y++) { papel(y, cor); for (let x = 0; x < w; x++, i++) {
    const v = a[i]!, j = i * 4; if (v <= 0.985 && v > 0) { const q = Math.max(v, 1e-3); for (let c = 0; c < 3; c++) px[j + c] = limitar((px[j + c]! - (1 - v) * cor[x * 3 + c]!) / q, 0, 255); }
    px[j + 3] = v * 255;
  } }
}

/**
 * Quanto cada ponto está separado do papel: para sair dele até o papel, qual é o traço mais escuro que se é obrigado a cruzar?
 * Pelo claro atrás de um contorno escuro é figura, e fica opaco. Aguada que vai sumindo no papel não tem contorno, e continua translúcida.
 */
function cercado(d: Float32Array, papel: Uint8Array, w: number, h: number, prox: Int32Array): Float32Array {
  const N = w * h, NIVEIS = 256, topo = new Int32Array(NIVEIS).fill(-1), s = new Float32Array(N).fill(-1); // uma pilha por nível de escuro, da mais clara para a mais escura
  const poe = (i: number, v: number): void => { s[i] = v; const k = Math.min(NIVEIS - 1, (v * (NIVEIS - 1)) | 0); prox[i] = topo[k]!; topo[k] = i; };
  for (let i = 0; i < N; i++) if (papel[i]) poe(i, d[i]!);
  for (let k = 0; k < NIVEIS; k++) while (topo[k]! >= 0) {
    const i = topo[k]!, x = i % w, v = s[i]!; topo[k] = prox[i]!;
    if (x > 0 && s[i - 1]! < 0) poe(i - 1, Math.max(v, d[i - 1]!)); if (x < w - 1 && s[i + 1]! < 0) poe(i + 1, Math.max(v, d[i + 1]!));
    if (i >= w && s[i - w]! < 0) poe(i - w, Math.max(v, d[i - w]!)); if (i < N - w && s[i + w]! < 0) poe(i + w, Math.max(v, d[i + w]!));
  }
  for (let i = 0; i < N; i++) if (s[i]! < 0) s[i] = 1; return s;
}

/** Quantos pontos, mais ou menos, cada lugar está longe do papel. */
function distancia(papel: Uint8Array, w: number, h: number): Float32Array {
  const N = w * h, m = new Float32Array(N); for (let i = 0; i < N; i++) m[i] = papel[i] ? 0 : 1e6;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { let v = m[i]!; if (x > 0) v = Math.min(v, m[i - 1]! + 1); if (y > 0) { v = Math.min(v, m[i - w]! + 1); if (x > 0) v = Math.min(v, m[i - w - 1]! + 1.4); if (x < w - 1) v = Math.min(v, m[i - w + 1]! + 1.4); } m[i] = v; }
  for (let y = h - 1, i = N - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--, i--) { let v = m[i]!; if (x < w - 1) v = Math.min(v, m[i + 1]! + 1); if (y < h - 1) { v = Math.min(v, m[i + w]! + 1); if (x < w - 1) v = Math.min(v, m[i + w + 1]! + 1.4); if (x > 0) v = Math.min(v, m[i + w - 1]! + 1.4); } m[i] = v; }
  return m;
}

/** Desfoque largo e rápido: três médias seguidas, com a soma andando junto. */
function borrar(f: Float32Array, w: number, h: number, raio: number): Float32Array {
  const q = 1 / (2 * raio + 1), t = new Float32Array(w * h), s = f.slice(), col = new Float32Array(w);
  for (let v = 0; v < 3; v++) {
    for (let y = 0; y < h; y++) { const o = y * w, u = o + w - 1; let m = s[o]! * (raio + 1); for (let k = 1; k <= raio; k++) m += s[Math.min(u, o + k)]!; for (let i = o; i <= u; i++) { t[i] = m * q; m += s[Math.min(u, i + raio + 1)]! - s[Math.max(o, i - raio)]!; } }
    for (let x = 0; x < w; x++) { let m = t[x]! * (raio + 1); for (let k = 1; k <= raio; k++) m += t[Math.min(h - 1, k) * w + x]!; col[x] = m; }
    for (let y = 0; y < h; y++) { const o = y * w, e = Math.min(h - 1, y + raio + 1) * w, d = Math.max(0, y - raio) * w; for (let x = 0; x < w; x++) { s[o + x] = col[x]! * q; col[x]! += t[e + x]! - t[d + x]!; } }
  }
  return s;
}

/** Some com as manchinhas fracas do papel que ficaram soltas, longe da figura. */
function tirarPoeira(a: Float32Array, w: number, h: number, fila: Int32Array, fraco: number): void {
  const N = w * h, visto = new Uint8Array(N);
  for (let s = 0; s < N; s++) {
    if (visto[s] || a[s]! <= 0.01) continue; let ini = 0, fim = 0, forte = 0; fila[fim++] = s; visto[s] = 1;
    while (ini < fim) { const i = fila[ini++]!, x = i % w; if (a[i]! > forte) forte = a[i]!; const vai = (j: number): void => { if (!visto[j] && a[j]! > 0.01) { visto[j] = 1; fila[fim++] = j; } }; if (x > 0) vai(i - 1); if (x < w - 1) vai(i + 1); if (i >= w) vai(i - w); if (i < N - w) vai(i + w); }
    if (forte < fraco || fim < 12) for (let k = 0; k < fim; k++) a[fila[k]!] = 0;
  }
}

/** Mediana dos pontos mais claros da moldura. */
function corDaMoldura(px: Pixels, w: number, h: number): [number, number, number] {
  const soma: number[] = [], pos: number[] = [];
  const pega = (x: number, y: number): void => { const i = (y * w + x) * 4; pos.push(i); soma.push(px[i]! + px[i + 1]! + px[i + 2]!); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (y < 12 || y >= h - 12) pega(x, y); if (x < 12 || x >= w - 12) pega(x, y); }
  const corte = [...soma].sort((a, b) => a - b)[Math.floor(soma.length * 0.6)]!;
  return [0, 1, 2].map((c) => { const v = pos.filter((_, k) => soma[k]! >= corte).map((i) => px[i + c]!).sort((a, b) => a - b); return Math.max(1, v[v.length >> 1]!); }) as [number, number, number];
}
