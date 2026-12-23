import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { Body } from '../../body.ts';
import { horn } from '../../parts.ts';

/** Anatomy at a size where knuckles and toenails are worth modelling, and the things big folk carry off. */

/** Fist with four fingers and a thumb round whatever it holds: the grip runs along z. */
export function bigFist(b: Body, s: -1 | 1, n: 'R' | 'L', k: number, skin: Paint, nail?: Paint): void {
  const h = `hand${n}`;
  b.part(h, xf(block(k * 0.9, k * 0.92, k * 0.94, { bev: k * 0.2, n: 8, tx: 0.9, tz: 0.9 }), { p: [0, k * 0.12, 0] }), skin);
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * k * 0.25;
    b.part(h, xf(block(k * 0.96, k * 0.36, k * 0.23, { bev: k * 0.09, n: 8 }), { p: [0, -k * (0.33 - (i === 0 || i === 3 ? 0.05 : 0)), z], r: [0, 0, -s * 0.1] }), skin);
    if (nail) b.part(h, xf(block(k * 0.1, k * 0.12, k * 0.15, { bev: k * 0.03 }), { p: [-s * k * 0.46, -k * 0.3, z] }), nail);
  }
  b.part(h, tube([[-s * k * 0.28, k * 0.2, k * 0.36], [-s * k * 0.56, -k * 0.02, k * 0.42], [-s * k * 0.5, -k * 0.28, k * 0.28]], [k * 0.17, k * 0.17, k * 0.11], 6), skin);
}
/** Open hand, fingers hooked: for those who hold nothing. */
export function bigHand(b: Body, s: -1 | 1, n: 'R' | 'L', k: number, skin: Paint, nail: Paint, claw = 1): void {
  const h = `hand${n}`;
  b.part(h, xf(block(k * 0.5, k * 0.8, k * 0.84, { bev: k * 0.14, n: 8, tz: 0.8 }), { p: [0, -k * 0.12, 0] }), skin);
  for (let i = 0; i < 4; i++) { const z = (i - 1.5) * k * 0.24, l = k * (i === 0 ? 0.62 : i === 3 ? 0.52 : 0.72); b.part(h, tube([[0, -k * 0.4, z], [s * k * 0.08, -k * 0.4 - l * 0.55, z * 1.2], [-s * k * 0.1, -k * 0.4 - l, z * 1.25]], [k * 0.13, k * 0.115, k * 0.075], 5), skin); b.part(h, horn([[-s * k * 0.08, -k * 0.38 - l, z * 1.25], [-s * k * 0.16, -k * 0.44 - l * 1.1, z * 1.25], [-s * k * 0.26, -k * 0.46 - l * 1.18, z * 1.25]], k * 0.075 * claw, 4), nail); }
  b.part(h, tube([[-s * k * 0.12, -k * 0.05, k * 0.36], [-s * k * 0.22, -k * 0.32, k * 0.56], [-s * k * 0.26, -k * 0.56, k * 0.5]], [k * 0.15, k * 0.13, k * 0.08], 5), skin);
}
/** Bare foot, flat as a spade, with toes. `a` is the height of the ankle. */
export function bigFoot(b: Body, n: 'R' | 'L', a: number, w: number, len: number, skin: Paint, nail: Paint, toes = 4): void {
  const f = `foot${n}`;
  b.part(f, loft([{ y: -a, rx: w * 0.92, rz: len * 0.62, z: len * 0.24, sq: 0.5 }, { y: -a * 0.52, rx: w, rz: len * 0.58, z: len * 0.2, sq: 0.45, tz: -0.12 }, { y: a * 0.08, rx: w * 0.8, rz: len * 0.36, z: 0, sq: 0.3, tz: -0.25 }, { y: a * 0.5, rx: w * 0.7, rz: w * 0.72 }], { n: 9 }), skin);
  for (let i = 0; i < toes; i++) {
    const x = ((i + 0.5) / toes - 0.5) * w * 1.75, big = n === 'L' ? i === 0 : i === toes - 1, r = (w * 0.86) / toes * (big ? 1.3 : 1), z = len * (0.8 - Math.abs(x) * 0.28 / w);
    b.part(f, xf(rock(mulberry32(i + 3), r, { detail: 0, cuts: 0, rough: 0.05, squash: [1, 0.85, 1.35] }), { p: [x, -a + r * 0.8, z] }), skin);
    b.part(f, xf(block(r * 1.1, r * 0.5, r * 0.8, { bev: r * 0.2 }), { p: [x, -a + r * 1.3, z + r * 0.95], r: [0.35, 0, 0] }), nail);
  }
}
/** Closed ring in the xz plane. */
export const ring = (rx: number, rz: number, r: number, n = 12, sides = 5, at: V3 = [0, 0, 0]): Poly => tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * Math.PI * 2; return [at[0] + Math.sin(a) * rx, at[1], at[2] + Math.cos(a) * rz]; }), Array<number>(n + 1).fill(r), sides);
/** Cart wheel lying in the xy plane, axle along z. Some spokes have gone. */
export function wheel(r: number, gone: readonly number[] = []): { wood: Poly; iron: Poly } {
  const rim = xf(ring(r, r, r * 0.1, 12, 4), { r: [Math.PI / 2, 0, 0] }), spokes: Poly[] = [];
  for (let i = 0; i < 8; i++) if (!gone.includes(i)) { const a = (i / 8) * Math.PI * 2; spokes.push(tube([[Math.sin(a) * r * 0.12, Math.cos(a) * r * 0.12, 0.01], [Math.sin(a) * r * 0.95, Math.cos(a) * r * 0.95, 0]], [r * 0.055, r * 0.05], 4)); }
  return { wood: join(rim, ...spokes), iron: join(xf(ring(r * 1.07, r * 1.07, r * 0.045, 12, 4), { r: [Math.PI / 2, 0, 0] }), xf(loft([{ y: -r * 0.12, r: r * 0.17 }, { y: r * 0.08, r: r * 0.17 }, { y: r * 0.18, r: r * 0.1 }], { n: 7 }), { r: [Math.PI / 2, 0, 0] })) };
}
/** Rope: a tube with a twist of tone. */
export const ROPE: Paint = { c: (f) => (f.g % 2 ? '#a58f64' : '#8b7650'), v: 0.1 };
export const IRON: Paint = { c: '#5f5a5e', v: 0.12, top: 0.26 };
export const OLDWOOD: Paint = { c: (f) => (f.g % 3 ? '#7a614a' : '#665040'), v: 0.12, top: 0.18 };
export const STEEL: Paint = { c: PAL.steelDark, v: 0.08, top: 0.24 };
/** Rounded lump of flesh or stone. */
export const lump = (seed: number, r: number, sq: V3, p: V3, rot: V3 = [0, 0, 0], rough = 0.05): Poly => xf(rock(mulberry32(seed), r, { detail: 1, cuts: 0, rough, squash: sq }), { p, r: rot });
