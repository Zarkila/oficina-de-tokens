/** O desfoque que o recorte do fundo branco usa. Copiado do Iluminura sem mudar a conta. */
export type Campo = Float32Array;
export const limitar = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

function nucleo(sigma: number): Float32Array {
  const n = Math.round(sigma * 8 + 1) | 1, k = new Float32Array(n), c = (n - 1) / 2; let s = 0;
  for (let i = 0; i < n; i++) { k[i] = Math.exp(-((i - c) ** 2) / (2 * sigma * sigma)); s += k[i]!; }
  for (let i = 0; i < n; i++) k[i]! /= s;
  return k;
}
const refletir = (i: number, n: number): number => { if (n === 1) return 0; const p = 2 * (n - 1); i = ((i % p) + p) % p; return i < n ? i : p - i; };

/** Desfoque gaussiano separável, com borda espelhada. */
export function desfocar(f: Campo, w: number, h: number, sx: number, sy = sx): Campo {
  const kx = nucleo(sx), ky = nucleo(sy), rx = kx.length >> 1, ry = ky.length >> 1, t = new Float32Array(w * h), s = new Float32Array(w * h), l = new Float32Array(w + 2 * rx);
  for (let y = 0; y < h; y++) {
    const o = y * w;
    for (let x = -rx; x < 0; x++) l[x + rx] = f[o + refletir(x, w)]!;
    l.set(f.subarray(o, o + w), rx);
    for (let x = w; x < w + rx; x++) l[x + rx] = f[o + refletir(x, w)]!;
    for (let x = 0; x < w; x++) { let v = 0; for (let k = 0; k < kx.length; k++) v += l[x + k]! * kx[k]!; t[o + x] = v; }
  }
  for (let y = 0; y < h; y++) {
    const o = y * w;
    for (let k = 0; k < ky.length; k++) { const p = refletir(y - ry + k, h) * w, q = ky[k]!; for (let x = 0; x < w; x++) s[o + x]! += t[p + x]! * q; }
  }
  return s;
}
