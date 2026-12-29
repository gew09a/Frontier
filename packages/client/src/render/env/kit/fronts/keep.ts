import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, merlons, moved, timber, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/**
 * Deserters' Keep, the gate: two square towers and a wall that ends where the money did. Swept, whitewashed up to the height a
 * man can reach, and mended with whatever there was. Beside the road a drum nobody may touch, and across from it the gallows.
 * Stands on the walls of shared/src/dungeons/fronts.ts; the gate is at the origin and looks along +z.
 */
const wall: Paint = { c: (f) => (f.g % 5 === 0 ? '#5f5c54' : f.g % 3 ? '#77746a' : '#6b685f'), v: 0.06, top: 0.14, surf: 'brick', fade: [-0.6, 3, 0.7] };
const lime: Paint = { c: '#b9b7ab', v: 0.05, top: 0.05, surf: 'plaster', fade: [-0.2, 1.4, 0.7] };
const DARK: Paint = { c: '#0b0b0a', v: 0, top: 0, surf: 'none' }, blue = '#3d4e68';

/** Letters out of laths, for a board over a gate: `k` high, the middle of the line at `p`. Only those somebody has needed. */
const LATHS: Readonly<Record<string, readonly (readonly [x: number, y: number, w: number, h: number])[]>> = {
  A: [[-0.26, 0, 0.13, 1], [0.26, 0, 0.13, 1], [0, 0.44, 0.6, 0.13], [0, -0.06, 0.5, 0.12]], T: [[0, 0.44, 0.66, 0.13], [0, 0, 0.13, 1]], E: [[-0.24, 0, 0.13, 1], [0.02, 0.44, 0.52, 0.13], [0, 0, 0.42, 0.12], [0.02, -0.44, 0.52, 0.13]], S: [[0, 0.44, 0.58, 0.13], [-0.24, 0.22, 0.13, 0.4], [0, 0, 0.58, 0.12], [0.24, -0.22, 0.13, 0.4], [0, -0.44, 0.58, 0.13]],
};
const lettering = (text: string, k: number, p: V3): Poly => join(...[...text].flatMap((c, i) => (LATHS[c] ?? []).map(([x, y, w, h]) => xf(block(w * k, h * k, 0.05), { p: [p[0] + ((i - (text.length - 1) / 2) * 0.86 + x) * k, p[1] + y * k, p[2]] }))));

/** `v` 1: borrowed by a hall of the second world, whose people never stood waiting for those two words. The board hangs there without them. */
export function keepFront(v = 0, d: Detail = 0): Prop {
  const q = mulberry32(9), out: Prop = [], tower = (x: number, h: number): Poly[] => [xf(block(3.9, h + 1, 4.6, { y0: -1, bev: 0.08, tx: 0.95, tz: 0.95 }), { p: [x, 0, -1.9] }), xf(block(4.1, 0.4, 4.8, { bev: 0.06 }), { p: [x, h, -1.9] })];
  out.push(part(join(...tower(-3.85, 9.6), ...tower(3.85, 8.2), xf(block(4.2, 3.2, 3.2, { y0: 0, bev: 0.06 }), { p: [0, 4.3, -1.9] }), ...[-1, 1].map((s) => xf(block(0.5, 4.5, 3.4, { y0: -0.3, bev: 0.05 }), { p: [s * 1.8, 0, -1.9] })), xf(block(6, 5.2, 1.5, { y0: -1, bev: 0.06 }), { p: [-8.6, 0, -2.4] }), xf(block(4.2, 3.4, 1.5, { y0: -1, bev: 0.06 }), { p: [7.8, 0, -2.4], r: [0, 0, -0.03] })), wall));
  // The teeth, as far as they have been kept up.
  out.push(part(join(...[[-3.85, 10, 0.2], [-3.85, 10, -4.0], [3.85, 8.6, 0.2]].map(([x, y, z]) => xf(merlons(3.9, y!, z!, d), { p: [x!, 0, 0] })), xf(merlons(4, 7.6, -0.5, d), {}), xf(merlons(6, 4.3, -1.8, d), { p: [-8.6, 0, 0] })), wall));
  // Whitewash as high as a man can reach, and not a drop on the ground.
  out.push(part(join(...[-3.85, 3.85].map((x) => xf(block(3.96, 1.9, 0.06, { y0: 0 }), { p: [x, 0, 0.42], r: [-0.012, 0, 0] })), xf(block(5.9, 1.9, 0.06, { y0: 0 }), { p: [-8.6, 0, -1.62] }), xf(block(4, 1.7, 0.06, { y0: 0 }), { p: [7.8, 0, -1.62] })), lime));
  // The way in, the grille drawn up as the book says for daytime, and over it what they had stood waiting to hear for eleven years, in good letters.
  out.push(part(xf(block(3.2, 4.4, 0.1, { y0: -0.1 }), { p: [0, 0, -2.7] }), DARK), part(join(...[-1.2, -0.6, 0, 0.6, 1.2].map((x) => xf(loft([{ y: 0, r: 0.01 }, { y: 0.22, r: 0.07 }, { y: 1.3, r: 0.07 }], { n: 5 }), { p: [x, 3.1, -0.9] })), xf(block(3, 0.12, 0.12), { p: [0, 3.75, -0.9] })), iron));
  out.push(part(join(xf(block(2.9, 0.78, 0.1, { bev: 0.03 }), { p: [0, 5.4, -0.26] })), lime));
  if (!v) out.push(part(lettering('AT EASE', 0.44, [0, 5.4, -0.2]), { c: '#2a2a2c', v: 0, surf: 'none' }));
  // Two colours, both darned. Slits, and a light behind one of them.
  if (!d) for (const [x, y] of [[-3.85, 8.6], [3.85, 7.3]] as const) out.push(part(xf(cloth({ w0: 1.3, w1: 1.24, len: 3.1, cols: 5, rows: 6, pleat: 0.05, belly: 0.12, hem: (u) => (Math.abs(u) < 0.2 ? -0.35 : 0) }), { p: [x, y, 0.62] }), { c: (f) => (f.g % 11 === 0 ? '#59687e' : f.g % 23 === 0 ? '#7a6d58' : blue), v: 0.04, surf: 'cloth' }), part(xf(block(1.6, 0.1, 0.1), { p: [x, y, 0.58] }), timber));
  out.push(part(join(...[[-3.85, 3.4], [3.85, 3.0], [-8.6, 2.6]].map(([x, y], i) => xf(block(0.2, 1.1, 0.08, { y0: 0 }), { p: [x!, y!, i === 2 ? -1.62 : 0.45] }))), DARK), part(xf(block(0.12, 0.8, 0.06, { y0: 0 }), { p: [-3.85, 3.55, 0.47] }), { c: '#ffb75e', glow: 0.8, v: 0, top: 0, surf: 'none' }));
  if (d) return out;
  // The road is edged with stones, all of one size, all white, a pace apart.
  const stones: Poly[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) stones.push(xf(rock(q, 0.21, { cuts: 3, squash: [1.1, 0.8, 1] }), { p: [s * 2.2, 0.08, 1.4 + i * 0.95], r: [0, i, 0] }));
  out.push(part(join(...stones), { ...lime, fade: undefined }));
  // The drum, under its cover, on its stand.
  out.push(...moved([part(join(...[-1, 1].map((s) => xf(block(0.09, 1.25, 0.09), { p: [0, 0.5, 0], r: [s * 0.6, 0, 0] })), ...[-1, 1].map((s) => xf(block(0.09, 1.25, 0.09), { p: [s * 0.36, 0.5, 0], r: [s * 0.6, 0, 0] }))), timber), part(xf(loft([{ y: -0.34, r: 0.46 }, { y: 0.34, r: 0.46 }], { n: 14 }), { p: [0, 1.24, 0] }), { c: blue, v: 0.03, top: 0.02, surf: 'timber' }), part(xf(loft([{ y: 0, r: 0.45 }, { y: 0.03, r: 0.44 }], { n: 14 }), { p: [0, 1.58, 0] }), { c: '#cfc5aa', v: 0.03, surf: 'none' }), part(join(...[-0.34, 0.34].map((y) => xf(loft([{ y: -0.04, r: 0.49 }, { y: 0.04, r: 0.49 }], { n: 14 }), { p: [0, 1.24 + y, 0] }))), { c: '#8a713e', v: 0.04, top: 0.2, surf: 'metal' })], { p: [3.5, 0, 2.7] }));
  // One gallows, regulation height, the rope coiled and hung on its nail.
  const coil: V3[] = Array.from({ length: 19 }, (_, i): V3 => [Math.sin(i * 0.7) * (0.2 + (i % 3) * 0.012), 1.7 + Math.cos(i * 0.7) * 0.24, 0.16 + (i % 4) * 0.02]);
  out.push(...moved([part(join(xf(block(0.26, 4.6, 0.26, { y0: -0.4, bev: 0.03 }), {}), xf(block(2.3, 0.24, 0.24, { bev: 0.03 }), { p: [0.9, 4.1, 0] }), xf(block(1.3, 0.16, 0.16), { p: [0.5, 3.6, 0], r: [0, 0, 0.78] }), xf(block(2.2, 0.12, 1.8, { bev: 0.02 }), { p: [0.9, 0.9, 0] }), ...[[0, 0.75], [0, -0.75], [1.85, 0.75], [1.85, -0.75]].map(([x, z]) => xf(block(0.14, 0.95, 0.14, { y0: 0 }), { p: [x!, 0, z!] })), ...[0, 1, 2].map((i) => xf(block(0.3, 0.08, 0.9), { p: [2.2 + i * 0.32, 0.68 - i * 0.24, 0] }))), timber), part(tube(coil, coil.map(() => 0.03), 5), { c: '#9b8a66', v: 0.06, surf: 'cloth' })], { p: [-6.4, 0, 2.6], r: [0, 0.35, 0] }));
  return out;
}
