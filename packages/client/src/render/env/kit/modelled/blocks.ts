/**
 * Pictures as a graphics card reads them without unpacking: every four by four points are a few bytes. Pure numbers and nothing else, so that a helper
 * thread can do it, too.
 */
export type Page = { w: number; h: number; d: Uint8ClampedArray | Uint8Array };
/** Half as wide. `linear`: numbers, not colours. */
export const half = ({ w, h, d }: Page, linear: boolean): Page => {
  const W = Math.max(4, w >> 1), H = Math.max(4, h >> 1), o = new Uint8Array(W * H * 4); if (w < 8 || h < 8) return { w: W, h: H, d: o };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (y * 2 * w + x * 2) * 4, b = a + w * 4, i = (y * W + x) * 4; for (let c = 0; c < 3; c++) { const p = d[a + c]!, q = d[a + 4 + c]!, r = d[b + c]!, s = d[b + 4 + c]!; o[i + c] = linear ? (p + q + r + s + 2) >> 2 : Math.sqrt((p * p + q * q + r * r + s * s) / 4); } o[i + 3] = linear ? (d[a + 3]! + d[a + 7]! + d[b + 3]! + d[b + 7]! + 2) >> 2 : 255; }
  return { w: W, h: H, d: o };
};
/** 4 bits a point, three colours. */
export function bc1({ w, h, d }: Page): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array((w >> 2) * (h >> 2) * 8), v = new DataView(out.buffer); let at = 0; const px = new Int32Array(48);
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4, at += 8) {
    let mr = 0, mg = 0, mb = 0; for (let j = 0, k = 0; j < 4; j++) for (let i = 0; i < 4; i++, k += 3) { const o = ((y + j) * w + x + i) * 4; mr += px[k] = d[o]!; mg += px[k + 1] = d[o + 1]!; mb += px[k + 2] = d[o + 2]!; } mr /= 16; mg /= 16; mb /= 16;
    // The line through its colours along which they differ most.
    let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0; for (let k = 0; k < 48; k += 3) { const r = px[k]! - mr, g = px[k + 1]! - mg, b = px[k + 2]! - mb; rr += r * r; rg += r * g; rb += r * b; gg += g * g; gb += g * b; bb += b * b; } let ax = rr + rg + rb + 1e-3, ay = rg + gg + gb + 1e-3, az = rb + gb + bb + 1e-3; for (let i = 0; i < 3; i++) { const X = rr * ax + rg * ay + rb * az, Y = rg * ax + gg * ay + gb * az, Z = rb * ax + gb * ay + bb * az, l = Math.max(Math.abs(X), Math.abs(Y), Math.abs(Z)) || 1; ax = X / l; ay = Y / l; az = Z / l; } const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
    let lo = 1e9, hi = -1e9; for (let k = 0; k < 48; k += 3) { const t = (px[k]! - mr) * ax + (px[k + 1]! - mg) * ay + (px[k + 2]! - mb) * az; if (t < lo) lo = t; if (t > hi) hi = t; } const inset = (hi - lo) / 20; lo += inset; hi -= inset;
    const q = (t: number): number => { const c = (m: number, a: number, n: number): number => Math.max(0, Math.min(n, Math.round(((m + a * t) * n) / 255))); return (c(mr, ax, 31) << 11) | (c(mg, ay, 63) << 5) | c(mb, az, 31); }; let c0 = q(hi), c1 = q(lo); if (c0 < c1) { const s = c0; c0 = c1; c1 = s; } v.setUint16(at, c0, true); v.setUint16(at + 2, c1, true); if (c0 === c1) continue;
    const r0 = (c0 >> 11) * 8.226, g0 = ((c0 >> 5) & 63) * 4.048, b0 = (c0 & 31) * 8.226, r1 = (c1 >> 11) * 8.226, g1 = ((c1 >> 5) & 63) * 4.048, b1 = (c1 & 31) * 8.226, dr = r1 - r0, dg = g1 - g0, db = b1 - b0, dd = 3 / (dr * dr + dg * dg + db * db); let bits = 0;
    for (let k = 45, n = 15; n >= 0; n--, k -= 3) { const t = ((px[k]! - r0) * dr + (px[k + 1]! - g0) * dg + (px[k + 2]! - b0) * db) * dd; bits = (bits << 2) | (t < 0.5 ? 0 : t < 1.5 ? 2 : t < 2.5 ? 3 : 1); } v.setUint32(at + 4, bits >>> 0, true);
  }
  return out;
}
/** 8 bits a point, two numbers that have nothing to do with each other. */
export const bc5 = (p: Page): Uint8Array<ArrayBuffer> => ramps(p, [0, 1], 16, [0, 8]);
/** 8 bits a point, three colours and a fourth of its own. */
export function bc3(p: Page): Uint8Array<ArrayBuffer> {
  const out = ramps(p, [3], 16, [0]), c = bc1(p); for (let i = 0; i < c.length; i += 8) out.set(c.subarray(i, i + 8), i * 2 + 8);
  return out;
}
/** For every four by four points the least and the most of one channel, and for each point where between them it lies. `each`: bytes from one block to the next. */
function ramps({ w, h, d }: Page, channels: readonly number[], each: number, at0: readonly number[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array((w >> 2) * (h >> 2) * each);
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) for (let m = 0; m < channels.length; m++) {
    const c = channels[m]!, at = ((y >> 2) * (w >> 2) + (x >> 2)) * each + at0[m]!;
    let lo = 255, hi = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const p = d[((y + j) * w + x + i) * 4 + c]!; if (p < lo) lo = p; if (p > hi) hi = p; } out[at] = hi; out[at + 1] = lo; if (hi === lo) continue;
    const k = 7 / (hi - lo); let a = 0, b = 0; for (let n = 0; n < 16; n++) { const p = d[((y + (n >> 2)) * w + x + (n & 3)) * 4 + c]!, t = Math.round((hi - p) * k), i = t === 0 ? 0 : t === 7 ? 1 : t + 1; if (n < 8) a |= i << (n * 3); else b |= i << ((n - 8) * 3); }
    out[at + 2] = a & 255; out[at + 3] = (a >> 8) & 255; out[at + 4] = (a >> 16) & 255; out[at + 5] = b & 255; out[at + 6] = (b >> 8) & 255; out[at + 7] = (b >> 16) & 255;
  }
  return out;
}
