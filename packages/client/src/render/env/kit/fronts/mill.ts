import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { extrude, gableRoof, iron, moved, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/**
 * The Sunken Mill, as far as it still looks out of the fen: the roof, the gable under it, and the loft door, which was forty
 * feet up when it was hung. The water has come up a plank a year, and every year has left its line on the boards. It leans.
 * Stands on the walls of shared/src/dungeons/fronts.ts; the doorway is at the origin and looks along +z.
 */
const HALF = 6.8, EAVE = 3.5, RISE = 11.6, LONG = 18;
/** Where the water has stood, the youngest year the highest; and the wheel, which has gone down as far as its axle. */
const TIDE = 2.05, WHEEL = { x: HALF + 4.7, y: 0.35, z: -1.9, r: 4.7 } as const;
const edge = (x: number): number => EAVE + RISE * (1 - Math.abs(x) / HALF);
const board: Paint = { c: (f) => (f.g % 5 === 0 ? '#4a4236' : f.g % 3 ? '#5d5444' : '#6a604c'), v: 0.08, top: 0.1, surf: 'timber', fade: [-0.4, 2.6, 0.5] };
const beam: Paint = { c: '#3c3227', v: 0.08, top: 0.14, surf: 'timber' };
const sacking: Paint = { c: '#94835f', v: 0.12, top: 0.14, surf: 'cloth' };
const DARK: Paint = { c: '#0a0a08', v: 0, top: 0, surf: 'none' };

/** One sack, tied at the neck. */
const sack = (q: () => number, p: V3, lean: number, turn: number, k = 1): Poly => xf(warp(loft([{ y: 0, rx: 0.3, rz: 0.24 }, { y: 0.12, rx: 0.4, rz: 0.32 }, { y: 0.55, rx: 0.38, rz: 0.3 }, { y: 0.86, rx: 0.24, rz: 0.2 }, { y: 0.95, r: 0.08 }, { y: 1.06, r: 0.15 }], { n: 9 }), (x, y, z) => [x + 0.05 * Math.sin(y * 7 + turn), y, z + 0.04 * Math.cos(y * 6)]), { s: k * (0.92 + q() * 0.16), r: [lean, turn, 0], p });

export function millFront(_v = 0, d: Detail = 0): Prop {
  const r = mulberry32(77), out: Prop = [];
  // The gable: boards from the mud to the roof, none as long as it was, round the door and round the hole for the hoist.
  const planks: Poly[] = [], step = d ? 0.84 : 0.42;
  // Each is sawn off along the roof.
  for (let x = -HALF + 0.1; x < HALF - 0.1; x += step) {
    const m = x + step / 2, top = edge(m) - 0.12, z = -0.32 + (r() - 0.5) * 0.05;
    const from = Math.abs(m) < 1.5 ? 3.62 : -0.9 - r() * 0.3;
    if (top - from < 0.2) continue;
    // Here and there one has gone, and one looks into the dark.
    if (Math.abs(m) > 2.4 && r() < 0.07) continue;
    planks.push(xf(warp(block(step - 0.03, top - from, 0.09, { y0: 0, bev: 0.012 }), (px, y, pz) => [px, y > (top - from) / 2 ? y + edge(m + px) - edge(m) : y, pz]), { p: [m, from, z], r: [0, 0, (r() - 0.5) * 0.012] }));
  }
  out.push(part(join(...planks), board));
  out.push(part(join(xf(block(HALF * 2 - 1.2, 3.6, 0.1, { y0: 0 }), { p: [0, -0.6, -0.52] }), xf(extrude([[-HALF + 0.5, EAVE - 0.4], [HALF - 0.5, EAVE - 0.4], [0, EAVE + RISE - 0.7]], -0.05, 0.05), { r: [0, Math.PI / 2, 0], p: [0, 0, -0.52] }), xf(block(2.8, 3.7, 0.1, { y0: 0 }), { p: [0, -0.3, -1.5] })), DARK));
  // A line for every year: silt, dried where the water stood that winter. The youngest is the highest.
  if (!d) out.push(part(join(...[0.5, 0.92, 1.26, 1.6, 1.88].flatMap((y, i) => [-1, 1].map((s) => xf(block(HALF - 2.1, 0.085, 0.03), { p: [s * (HALF / 2 + 0.88), y, -0.235], r: [0, 0, 0.006 * (i - 1.5)] })))), { c: '#a0957a', v: 0.05, top: 0, surf: 'none' }));
  // What holds it: two posts beside the door, a head over it, and the beam the roof sits on.
  out.push(part(join(...[-1, 1].flatMap((s) => [xf(block(0.34, 4.9, 0.36, { y0: 0, bev: 0.04 }), { p: [s * 1.62, -0.9, -0.2] }), xf(block(0.34, 4.4, 0.36, { y0: 0, bev: 0.04 }), { p: [s * (HALF - 0.35), -1.2, -0.2] }), xf(block(0.2, 3.2, 0.2, { bev: 0.03 }), { p: [s * 3.55, 3.2, -0.2], r: [0, 0, s * 0.95] })]), xf(block(3.9, 0.4, 0.42, { bev: 0.04 }), { p: [0, 3.76, -0.18] }), xf(block(HALF * 2 * (1 - (4.4 - EAVE) / RISE) - 0.1, 0.32, 0.34, { bev: 0.04 }), { p: [0, 4.35, -0.2] })), beam));
  // Both leaves of the door, folded back against the boards, and the way in: planks on mud.
  const leaf = (s: number): Poly => join(...[0, 1, 2, 3].map((i) => xf(block(0.35, 3.3 - (i % 2) * 0.06, 0.08, { y0: 0, bev: 0.012 }), { p: [s * (0.2 + i * 0.37), 0, 0] })));
  out.push(part(join(...[-1, 1].map((s) => xf(leaf(s), { p: [s * 1.86, 0.12, 0.05], r: [0, s * -0.28, s * (s > 0 ? 0.03 : 0.01)] }))), { ...board, c: (f) => (f.g % 2 ? '#54402f' : '#614a35') }));
  out.push(part(join(...[-1, 1].flatMap((s) => [0.6, 2.7].map((y) => xf(block(1.4, 0.1, 0.12), { p: [s * 2.55, y, 0.1 + 0.19], r: [0, s * -0.28, 0] })))), iron));
  out.push(part(join(...Array.from({ length: 9 }, (_, i) => xf(block(2.7 + r() * 0.5, 0.09, 0.5, { bev: 0.02 }), { p: [(r() - 0.5) * 0.2, 0.05 + 0.02 * (i % 2) - i * 0.012, 0.4 + i * 0.62], r: [0, (r() - 0.5) * 0.08, (r() - 0.5) * 0.03] }))), { c: (f) => (f.g % 3 ? '#5b4e3c' : '#6b5d47'), v: 0.1, top: 0.12, surf: 'timber' }));
  // Behind the dark a lamp, and nobody who has lit it.
  out.push(part(xf(loft([{ y: 0, r: 0.05 }, { y: 0.1, r: 0.1 }, { y: 0.24, r: 0.09 }, { y: 0.3, r: 0.02 }], { n: 8 }), { p: [0.66, 2.35, -1.36] }), { c: '#ffb552', glow: 0.95, v: 0, top: 0, surf: 'none' }));
  // The hoist looks out over the door in a house of its own, and its rope still has something on it.
  const cab: Prop = [part(join(...[-1.05, -0.63, 0.63, 1.05].map((x) => xf(block(0.4, 2.2 - Math.abs(x) * 0.1, 0.08, { y0: 0, bev: 0.012 }), { p: [x, 0, 2.1] })), ...[-1, 1].flatMap((s) => [0.3, 0.78, 1.26, 1.74].map((z) => xf(block(0.08, 2.0, 0.46, { y0: 0, bev: 0.012 }), { p: [s * 1.24, 0, z + 0.1] })))), board), part(join(xf(block(2.7, 0.16, 0.3), { p: [0, 0, 2.08] }), xf(block(2.7, 0.16, 0.3), { p: [0, 2.0, 2.08] }), ...[-1, 1].flatMap((s) => [xf(block(0.2, 0.22, 2.4), { p: [s * 1.2, 0, 1] }), xf(block(0.18, 1.9, 0.2, { bev: 0.03 }), { p: [s * 1.2, -0.75, 0.75], r: [0.82, 0, 0] })]), xf(block(0.26, 0.3, 2.9), { p: [0, 1.86, 1.4] })), beam), part(xf(block(2.3, 2, 0.06, { y0: 0 }), { p: [0, 0.06, 0.4] }), DARK),
    ...moved(gableRoof({ len: 2.3, span: 2.7, eave: 2.05, rise: 1.5, over: 0.25, ends: 0.25, kind: 'slate', color: '#4b4a46' }, d), { r: [0, Math.PI / 2, 0], p: [0, 0, 1.05] })];
  out.push(...moved(cab, { p: [0, 7.6, -0.25] }));
  out.push(part(xf(loft([{ y: -0.12, r: 0.26 }, { y: 0, r: 0.2 }, { y: 0.12, r: 0.26 }], { n: 12 }), { r: [0, 0, Math.PI / 2], p: [0.8, 9.2, 1.95] }), iron), part(tube([[0.8, 9.2, 2.16], [0.86, 6.4, 2.2], [0.94, 4.0, 2.18]], [0.035, 0.035, 0.035], 5), { c: '#8d7a55', v: 0.08, surf: 'cloth' }), part(sack(r, [0.94, 2.95, 2.18], 0.06, 0.6, 1.05), sacking));
  // The roof, long as a nave.
  out.push(...moved(gableRoof({ len: LONG, span: HALF * 2, eave: EAVE, rise: RISE, over: 0.55, ends: 0.42, kind: 'slate', color: '#4f4e49' }, d), { r: [0, Math.PI / 2, 0], p: [0, 0, -LONG / 2 - 0.1] }));
  // What still stands of the walls under it, down to the mud.
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.5, 3.6, LONG - 0.6, { y0: 0, bev: 0.04 }), { p: [s * (HALF - 0.2), -1.25, -LONG / 2 - 0.1] })), xf(block(HALF * 2 - 0.6, 3.4, 0.5, { y0: 0 }), { p: [0, -1.2, -LONG + 0.2] }), xf(loft([{ y: 0, r: HALF }, { y: RISE - 0.3, r: 0.1 }], { n: 4, phase: Math.PI / 4 }), { s: [1, 1, 0.02], p: [0, EAVE, -LONG + 0.2] })), { ...board, c: '#4d4538' }));
  // Up to here it has been under, year by year: the boards are black and green, and every winter has left a line of silt on them.
  const skirt: Poly[] = [];
  for (let x = -HALF + 0.1; x < HALF - 0.1; x += step) { const m = x + step / 2, y = Math.min(TIDE - 0.1 + r() * 0.22, edge(m) - 0.2); if (Math.abs(m) > 1.85) skirt.push(xf(block(step - 0.02, y + 0.9, 0.05, { y0: -0.9 }), { p: [m, 0, -0.27] })); }
  out.push(part(join(...skirt, ...[-1, 1].map((s) => xf(block(0.06, TIDE + 1.1, LONG - 0.8, { y0: -1.1 }), { p: [s * (HALF + 0.08), 0, -LONG / 2 - 0.1] }))), { c: (f) => (f.g % 4 === 0 ? '#2f3729' : f.g % 3 ? '#343428' : '#3b4030'), v: 0.09, top: 0.05, surf: 'timber' }));
  // The wheel stands beside the gable in its pit, as tall as a house, and has not gone round for ninety years. The sluice is still shut.
  const turn = (p: Poly, a: number): Poly => xf(xf(p, { r: [a, 0, 0] }), { r: [0, Math.PI / 2, 0], p: [WHEEL.x, WHEEL.y, WHEEL.z] }), n = d ? 12 : 24, up = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + 0.1).filter((a) => Math.cos(a) > -0.3);
  const rim = (r0: number, s: number): Poly[] => up.map((a) => turn(xf(block(0.12, 0.34, (r0 * Math.PI * 2) / n + 0.1), { p: [s * 0.86, r0, 0] }), a));
  out.push(part(join(...rim(WHEEL.r, -1), ...rim(WHEEL.r, 1), ...[0, 1, 2, 3, 4, 5].flatMap((i) => [-0.86, 0.86].map((s) => turn(xf(block(0.14, WHEEL.r * 2, 0.2), { p: [s, 0, 0] }), (i / 6) * Math.PI + 0.1))), xf(loft([{ y: -4.4, r: 0.3 }, { y: 1.5, r: 0.3 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [WHEEL.x, WHEEL.y, WHEEL.z] })), { ...beam, c: (f) => (f.g % 4 ? '#453a2c' : '#3a3d2c') }));
  // Every third paddle has gone to somebody's fire.
  out.push(part(join(...up.filter((_, i) => i % 3 !== 1).map((a) => turn(xf(block(1.6, 0.86, 0.07, { bev: 0.01 }), { p: [0, WHEEL.r + 0.08, 0] }), a))), { ...board, fade: [-0.5, 4, 0.4] }));
  // The house its axle runs into, no higher than a man, and the sluice beyond.
  out.push(...moved(gableRoof({ len: 5.4, span: 3.6, eave: 1.7, rise: 1.5, over: 0.3, ends: 0.3, kind: 'slate', color: '#4b4a45' }, d), { p: [WHEEL.x - 0.2, 0, -5.6] }), part(xf(block(5.2, 2.8, 3.4, { y0: -1.1, bev: 0.04 }), { p: [WHEEL.x - 0.2, 0, -5.6] }), { ...board, c: '#4a4538' }));
  const SZ = -1.2, SX = WHEEL.x + 6.7;
  out.push(part(join(...[-1.25, 1.25].flatMap((s) => [xf(block(0.32, 5.2, 0.34, { y0: -0.8, bev: 0.03 }), { p: [SX + s, 0, SZ] }), xf(block(0.12, 1.7, 4.4, { y0: -0.7 }), { p: [SX + s, 0, SZ + 2.4] })]), xf(block(3.3, 0.34, 0.4, { bev: 0.03 }), { p: [SX, 4.2, SZ] }), xf(block(3.0, 0.16, 0.3), { p: [SX, 1.95, SZ] })), beam), part(join(...[0, 1, 2, 3].map((i) => xf(block(2.2, 0.48, 0.1, { bev: 0.012 }), { p: [SX, -0.25 + i * 0.5, SZ + 0.02 * (i % 2)] }))), { ...board, c: '#3f4232' }), part(join(xf(block(0.14, 3.0, 0.1), { p: [SX, 3.2, SZ + 0.12] }), ...Array.from({ length: d ? 0 : 8 }, (_, i) => xf(block(0.2, 0.06, 0.12), { p: [SX, 2.3 + i * 0.27, SZ + 0.14] }))), iron));
  const mill = moved(out, { r: [0.018, 0, -0.042], p: [0, -0.02, 0] });
  if (d) return mill;
  // Before the door: what nobody has claimed, in sacks, and the post on which somebody has kept count of the planks.
  const q = mulberry32(5), heap = [[-3.1, 1.5], [-3.9, 1.2], [-3.5, 2.1], [-4.6, 1.9], [3.5, 1.3], [4.2, 1.7]] as const;
  mill.push(part(join(...heap.map(([x, z], i) => sack(q, [x, 0, z], 0.12 * (i % 2), i * 1.9)), sack(q, [-3.6, 0.62, 1.7], 1.46, 0.4), sack(q, [3.0, 0.1, 2.0], 1.5, 2.2)), sacking));
  mill.push(part(join(xf(block(0.22, 3.4, 0.22, { y0: -0.3, bev: 0.03 }), { p: [4.9, 0, 3.2], r: [0.03, 0.2, 0.05] }), ...Array.from({ length: 9 }, (_, i) => xf(block(0.3, 0.03, 0.3), { p: [4.9 - 0.05 * (0.4 + i * 0.27), 0.4 + i * 0.27, 3.2], r: [0, 0.2, 0.05] }))), beam));
  mill.push(part(join(...Array.from({ length: 11 }, (_, i) => { const s = i % 2 ? 1 : -1, k = 0.3 + q() * 0.4; return xf(rock(q, k, { cuts: 5, squash: [1.2, 0.6, 1] }), { p: [s * (6.4 + q() * 1.2), k * 0.1, -q() * 13], r: [0, q() * 6, 0] }); })), { c: (f) => (f.g % 3 ? '#6a6a5c' : '#58584c'), v: 0.06, top: 0.14, surf: 'stone' }));
  return mill;
}
