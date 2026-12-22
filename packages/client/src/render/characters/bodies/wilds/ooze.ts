import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, warp, xf, type Facet, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../../body.ts';
import { oozeAnims } from '../../clips/monsters/ooze.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { columnWeights } from '../elementals/kit.ts';
import { lump, ring } from '../giants/kit.ts';

/** Ooze. A ditch with appetite. What it cannot digest it wears. */

const BLISTERS: readonly V3[] = [[0.62, 0.5, 0.42], [-0.7, 0.36, 0.3], [0.3, 0.26, 0.86], [-0.5, 0.86, -0.3], [0.44, 0.94, -0.26]];
const RIG: RigSpec = {
  plan: { k: 'blob' }, hipY: 0.16, hipW: 0.2, thigh: 0.07, shin: 0.06, ankle: 0.03, toe: 0.1, heel: 0.1,
  spineY: 0.46, chestY: 0.82, neckY: 1.12, neckZ: 0.05, shoulderX: 0.5, shoulderY: 0.84, upperArm: 0.42, foreArm: 0.42,
  extras: BLISTERS.map((p, i): ExtraBone => ({ name: `blister${i}`, parent: i > 2 ? 'chest' : 'hips', pos: p, drive: { k: 'pulse', amount: 0.24, rate: 1.4 + i * 0.35 } })),
};
interface Slime { deep: string; mid: string; light: string; glint: string }
const gel = (c: Slime, glow = 0.16): Paint => ({ v: 0.09, top: 0.2, glow, c: (f: Facet) => (f.ny > 0.75 ? c.glint : f.ny > 0.25 ? c.light : f.ny < -0.3 || f.y < 0.12 ? c.deep : f.g % 5 === 0 ? c.light : c.mid) });

function mass(b: Body, c: Slime): void {
  const g = gel(c), col = columnWeights(b, [['root', 0.02], ['hips', 0.22], ['spine', 0.55], ['chest', 0.92], ['head', 1.26]]), r = mulberry32(7);
  const body = warp(loft([{ y: -0.02, r: 1.02 }, { y: 0.08, r: 1.06 }, { y: 0.2, r: 0.88 }, { y: 0.42, r: 0.79 }, { y: 0.68, r: 0.77 }, { y: 0.95, r: 0.68 }, { y: 1.18, r: 0.5 }, { y: 1.36, r: 0.27 }, { y: 1.42, r: 0.07 }], { n: 15 }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.07 * Math.sin(a * 3 + y * 4) + (y < 0.15 ? 0.14 * Math.sin(a * 5 + 1) : 0) + (r() - 0.5) * 0.04; return [x * k, y, z * k + (y > 0.7 ? 0.05 : 0)]; });
  b.part('root', body, g, col);
  // Runnels: it is always sliding down itself.
  b.part('root', join(...Array.from({ length: 11 }, (_, i) => { const a = i * 0.571 + 0.2, y = 1.0 - (i % 3) * 0.16, l = 0.34 + (i % 4) * 0.1, q = (h: number) => (h > 0.95 ? 0.66 : h > 0.6 ? 0.75 : h > 0.35 ? 0.78 : 0.86), at = (h: number, d: number): V3 => [Math.sin(a + d) * q(h), h, Math.cos(a + d) * q(h) + (h > 0.7 ? 0.05 : 0)]; return tube([at(y, 0), at(y - l * 0.5, 0.05), at(y - l * 0.85, 0.02), at(y - l, 0)], [0.02, 0.075, 0.115, 0.04], 6); })), { ...g, c: (f) => (f.ny > 0.5 ? c.light : f.ny < -0.3 ? c.deep : c.mid) }, col);
  BLISTERS.forEach((_, i) => b.part(`blister${i}`, xf(rock(mulberry32(i), 0.15 + (i % 3) * 0.035, { detail: 1, cuts: 0, rough: 0.04 }), {}), { ...g, c: (f) => (f.ny > 0.35 ? c.glint : c.light) }));
  b.sides((_s, n) => {
    b.part(`arm${n}`, loft([{ y: -0.44, r: 0.15 }, { y: -0.2, r: 0.2 }, { y: 0, r: 0.27 }, { y: 0.12, r: 0.16 }], { n: 9 }), g);
    b.part(`fore${n}`, loft([{ y: -0.44, r: 0.2 }, { y: -0.22, r: 0.155 }, { y: 0.03, r: 0.15 }], { n: 9 }), g);
    b.part(`hand${n}`, lump(6, 0.25, [1, 0.85, 1.1], [0, -0.05, 0.02], [0, 0, 0], 0.12), g);
    b.part(`hand${n}`, join(...[-0.1, 0.06, 0.16].map((x, i) => loft([{ y: -0.42 - i * 0.05, r: 0.03, x, z: 0.05 }, { y: -0.34, r: 0.05, x, z: 0.05 }, { y: -0.16, r: 0.045, x: x * 0.9, z: 0.03 }], { n: 5 }))), g);
  });
}
/** Something inside, near enough to the skin to be seen: its own colour, drowned in the colour of the jelly. */
const sunk = (own: string): Paint => ({ c: own, v: 0.05, line: 0, glow: 0.12, top: 0.05 });

export const ooze: CharacterDefinition = {
  rig: RIG, anim: oozeAnims(RIG), height: 1.42, radius: 0.95, rim: '#eaffb8', rimStrength: 0.95,
  muzzle: { bone: 'head', at: [0, 0.2, 0.4] }, glows: [],
  build(b) {
    const c: Slime = { deep: '#4a6126', mid: '#7b9634', light: '#a3bd4a', glint: '#c6dc74' }, bone: Paint = { c: (f) => (f.ny > 0.3 ? PAL.bone : '#b0a06e'), v: 0.08, top: 0.14 };
    mass(b, c);
    // The last man who jumped the ditch. He is as near to a face as it has.
    b.part('chest', join(lump(3, 1, [0.2, 0.21, 0.2], [0.03, 0.2, 0.6], [-0.3, 0.1, 0.16]), xf(block(0.22, 0.13, 0.15, { bev: 0.03, tx: 0.85 }), { p: [0.062, 0.02, 0.69], r: [-0.3, 0.1, 0.16] })), bone);
    b.part('chest', join(...[-1, 1].map((s) => xf(rock(mulberry32(4), 0.062, { detail: 0, cuts: 0 }), { p: [0.038 + s * 0.08, 0.2 + s * 0.013, 0.775] })), xf(block(0.035, 0.05, 0.02), { p: [0.054, 0.1, 0.795], r: [0, 0, 0.16] })), { c: '#2b3418', line: 0, v: 0 });
    b.part('chest', join(...[-1.5, -0.5, 0.5, 1.5].map((i) => xf(block(0.034, 0.06, 0.016), { p: [0.07 + i * 0.045, -0.01 + i * 0.008, 0.772], r: [-0.3, 0.1, 0.16] }))), { c: PAL.cream, line: 0, v: 0.04 });
    // His sword arm, hilt still in it, coming out of the back; a boot; a wheel that was not his.
    b.part('spine', join(tube([[-0.3, 0.3, -0.5], [-0.52, 0.52, -0.66], [-0.6, 0.74, -0.68]], [0.034, 0.026, 0.034], 5), lump(2, 0.06, [1, 1.2, 0.8], [-0.61, 0.8, -0.68])), bone);
    b.part('spine', xf(join(xf(block(0.05, 0.62, 0.016, { bev: 0.006, tx: 0.5 }), { p: [0, 0.42, 0] }), xf(block(0.2, 0.035, 0.04), { p: [0, 0.1, 0] }), tube([[0, 0.1, 0], [0, -0.08, 0]], [0.018, 0.024], 5)), { p: [-0.62, 0.82, -0.68], r: [0.2, 0.3, 0.4] }), { c: '#8a7763', v: 0.14, top: 0.2 });
    b.part('hips', join(xf(loft([{ y: -0.02, rx: 0.07, rz: 0.13, z: 0.05, sq: 0.4 }, { y: 0.08, rx: 0.065, rz: 0.11, z: 0.03 }, { y: 0.14, r: 0.062 }, { y: 0.32, r: 0.075 }], { n: 7 }), { p: [-0.78, 0.36, 0.26], r: [0.5, 0.6, 1.3] })), { c: PAL.leather, v: 0.1, top: 0.2 });
    b.part('hips', xf(join(ring(0.3, 0.3, 0.034, 10, 4), ...[0, 1, 2].map((i) => tube([[Math.sin(i * 1.05) * 0.3, 0, Math.cos(i * 1.05) * 0.3], [-Math.sin(i * 1.05) * 0.3, 0, -Math.cos(i * 1.05) * 0.3]], [0.022, 0.022], 4))), { p: [0.68, 0.46, -0.3], r: [0.5, 0.5, 1.1] }), { c: '#5f4c36', v: 0.12 });
    // Further in: ribs, a bottle, things with fins.
    b.part('spine', join(...[0, 1, 2].map((i) => tube([[-0.34, 0.22 - i * 0.1, 0.72], [-0.2, 0.26 - i * 0.1, 0.795], [-0.05, 0.2 - i * 0.1, 0.8]], [0.012, 0.02, 0.012], 4)), tube([[-0.2, 0.32, 0.77], [-0.2, -0.04, 0.8]], [0.02, 0.02], 4)), sunk('#bccb7a'));
    b.part('hips', xf(loft([{ y: -0.14, r: 0.06 }, { y: 0.04, r: 0.062 }, { y: 0.1, r: 0.022 }, { y: 0.18, r: 0.024 }], { n: 6 }), { p: [0.42, 0.42, 0.73], r: [0, 0.4, 0.9] }), sunk('#3f5a34'));
    for (const [x, y, z, q] of [[0.3, 0.78, 0.62, 0.05], [-0.36, 0.7, 0.62, 0.035], [0.14, 0.34, 0.84, 0.04], [-0.1, 0.62, 0.78, 0.028], [0.52, 0.66, 0.5, 0.03]] as const) b.part('root', xf(rock(mulberry32(4), q, { detail: 0, cuts: 0, rough: 0 }), { p: [x, y, z] }), { c: c.glint, glow: 0.7, line: 0, v: 0 }, columnWeights(b, [['root', 0.02], ['hips', 0.22], ['spine', 0.55], ['chest', 0.92], ['head', 1.26]]));
  },
};
