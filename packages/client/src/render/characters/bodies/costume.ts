import { cloth, finely, join, loft, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import type { Body } from '../body.ts';

/** Pieces of clothing more than one person in Briarvale wears. All on the chest, hips or head bone of a person-sized body. */

/** A band run once round the torso, tilted: sashes, straps, bandoliers. `rx`, `rz` are the body's half widths; `taper` draws it in where it climbs over a shoulder. */
export function band(y: number, tilt: number, rx: number, rz: number, w: number, turn = 0.6, z = 0, taper = 0): Poly {
  const flat = 0.34, n = 12, path = Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * Math.PI * 2, up = Math.sin(a + turn), k = 1 - taper * Math.max(0, up); return [Math.sin(a) * rx * k, y + tilt * up, Math.cos(a) * rz * k + z]; });
  // The tube's flat side has to face outward: flatten each section toward the axis of the body.
  const t = finely('plain', () => tube(path, path.map(() => w), 6));
  const p: number[] = [];
  for (let i = 0; i < t.p.length; i += 3) {
    const k = Math.floor(i / 3 / 6), c = path[k]!, dx = t.p[i]! - c[0], dy = t.p[i + 1]! - c[1], dz = t.p[i + 2]! - c[2], l = Math.hypot(c[0], c[2] - z) || 1, nx = c[0] / l, nz = (c[2] - z) / l, out = dx * nx + dz * nz;
    p.push(c[0] + dx - nx * out * (1 - flat), c[1] + dy, c[2] + dz - nz * out * (1 - flat));
  }
  return { ...t, p };
}

/** Pulled-up hood with a face-sized hole. `droop` lets the tip hang down behind. */
export const hood = (k = 1, droop = 0, gape = 1): Poly => xf(loft([
  { y: -0.03, rx: 0.17, rz: 0.17, z: -0.02, open: 0.5 * gape }, { y: 0.12, rx: 0.195, rz: 0.21, z: 0, open: 0.7 * gape }, { y: 0.25, rx: 0.185, rz: 0.22, open: 0.58 * gape },
  { y: 0.35, rx: 0.135, rz: 0.2, z: -0.02, open: 0.12 }, { y: 0.41 - droop * 0.4, rx: 0.04, rz: 0.08, z: -0.15 - droop * 0.5, open: 0.03 }, ...(droop > 0 ? [{ y: 0.36 - droop, rx: 0.008, rz: 0.02, z: -0.3 - droop * 0.6, open: 0.03 }] : []),
], { n: 11, arc: [0.6, Math.PI * 2 - 0.6], thick: 0.026 }), { s: k });

/** Shoulder cape lying over a tunic: collar to upper arm. */
export const cowl = (drop: number, k = 1): Poly => xf(loft([{ y: 0.24 - drop, rx: 0.33, rz: 0.245 }, { y: 0.2, rx: 0.27, rz: 0.2 }, { y: 0.33, rx: 0.125, rz: 0.125 }], { n: 11 }), { s: k });

/** Square of other cloth sewn on by somebody in a hurry; `at` lies on the surface, `r` turns it out of the front plane. */
export function patch(b: Body, bone: string, at: V3, r: V3, size: number, c: string): void {
  b.part(bone, xf(cloth({ w0: size, w1: size * 0.9, len: size * 1.1, cols: 2, rows: 2, thick: 0.012, curl: size * 0.12 }), { p: [at[0], at[1] + size * 0.5, at[2]], r }), { c, v: 0.1, line: 0.5 });
}

/** Strip of linen round a limb between two heights, a little crooked. */
export const bandage = (y0: number, y1: number, r: number, n = 3): Poly => join(...Array.from({ length: n }, (_, i) => { const y = y0 + ((y1 - y0) * (i + 0.5)) / n, h = ((y1 - y0) / n) * 0.62, s = i % 2 ? 0.16 : -0.12; return loft([{ y: y - h, r: r * (1 + i * 0.02), tx: s }, { y: y + h, r: r * (1.03 + i * 0.02), tx: s }], { n: 7 }); }));
export const LINEN: Paint = { c: '#b9ac8f', v: 0.1, line: 0.7 };
/** Soot, mud or worse, low on the face or the apron: flat shards of a darker tone without ink. */
export const GRIME: Paint = { c: '#4d4038', v: 0.08, line: 0, top: 0 };
