import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { fistAnims } from '../../clips/monsters/giant.ts';
import { laid } from '../../clips/monsters/lie.ts';
import { horn } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { columnWeights } from '../elementals/kit.ts';
import { fringe } from '../peoples/kit.ts';
import { IRON, lump, OLDWOOD, ring, ROPE } from './kit.ts';

/** Old wood that has had enough. Somebody left an axe in it, somebody else a birdhouse; it remembers which was which. */

const LIMBS: readonly (readonly [V3, V3, number])[] = [[[-0.3, 3.35, -0.05], [-1.0, 4.15, -0.1], 24], [[0.34, 3.4, -0.1], [1.05, 4.3, -0.25], 21], [[0.05, 3.5, -0.2], [0.05, 4.65, -0.5], 18], [[-0.12, 3.4, 0.2], [-0.3, 4.3, 0.55], 27]];
const RIG: RigSpec = {
  hipY: 1.24, hipW: 0.4, thigh: 0.52, shin: 0.46, ankle: 0.26, toe: 0.4, heel: 0.24,
  spineY: 1.55, chestY: 2.1, neckY: 2.85, neckZ: 0.22, shoulderX: 0.82, shoulderY: 2.72, upperArm: 0.95, foreArm: 0.98,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 2.78, 0.3], drive: { k: 'jaw' } },
    ...LIMBS.map(([a, , st], i): ExtraBone => ({ name: `limb${i}`, parent: 'head', pos: a, drive: { k: 'cloth', stiff: st, lift: 0.02, back: 0, min: -0.25, max: 0.3, flutter: 0.9, wag: 0.03 } })),
    { name: 'house', parent: 'limb1', pos: [0.9, 3.98, 0.12], drive: { k: 'hang', stiff: 24, swing: 0.1 } }, { name: 'rock', parent: 'handL', pos: [0.82, 0.72, 0], drive: { k: 'prop' } },
  ],
};
/** Bark: a loft with furrows running up it. */
const bark = (rings: readonly { y: number; rx: number; rz: number; x?: number; z?: number }[], n: number, deep: number, twist: number, seed = 1): Poly => { const r = mulberry32(seed); return warp(loft(rings, { n }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + deep * Math.sin(a * (n / 2) + y * twist) + (r() - 0.5) * deep * 0.5; return [x * k, y, z * k]; }); };

export const treant: CharacterDefinition = {
  rig: RIG, anim: laid(fistAnims(RIG, { sp: 0.1, ch: 0.08, hd: -0.12 }, { slow: 1.2, thick: 0.55, flinch: 0.3 }), 0.14), height: 3.7, radius: 1.3, rim: '#e4f0b8', rimStrength: 0.75,
  muzzle: { bone: 'handL', at: [0, -0.5, 0.1] }, glows: [],
  build(b) {
    const wood: Paint = { c: (f: Facet) => (f.ny > 0.45 ? '#8c7a62' : f.g % 6 === 0 ? '#4b3c35' : f.g % 6 === 3 ? '#7c6652' : '#665247'), v: 0.12, top: 0.16 }, pale: Paint = { c: (f) => (f.g % 3 ? '#a58c6a' : '#8d7458'), v: 0.1, top: 0.16 }, moss: Paint = { c: (f) => (f.ny > 0.45 ? '#8a9a48' : f.g % 3 ? '#62733a' : '#4c5c30'), v: 0.14, top: 0.22 };
    const leaf: Paint = { c: (f) => (f.ny > 0.55 ? (f.g % 3 ? '#8fa345' : '#a8b456') : f.ny > -0.1 ? '#5f7d38' : '#38552f'), v: 0.13, top: 0.2 };
    // Trunk in one piece, from the fork of the legs to the brow.
    const col = columnWeights(b, [['hips', 1.2], ['spine', 1.75], ['chest', 2.3], ['chest', 2.6], ['head', 3.0]]);
    b.part('root', bark([{ y: 0.92, rx: 0.4, rz: 0.36 }, { y: 1.15, rx: 0.62, rz: 0.52 }, { y: 1.5, rx: 0.58, rz: 0.5 }, { y: 1.95, rx: 0.62, rz: 0.54 }, { y: 2.4, rx: 0.78, rz: 0.6 }, { y: 2.72, rx: 0.76, rz: 0.56, z: 0.03 }, { y: 3.02, rx: 0.52, rz: 0.48, z: 0.1 }, { y: 3.36, rx: 0.44, rz: 0.4, z: 0.08 }, { y: 3.62, rx: 0.3, rz: 0.28, z: 0.02 }], 16, 0.075, 2.2, 3), wood, col);
    // Where a branch came off, long ago: rings.
    b.part('spine', join(xf(loft([{ y: -0.05, r: 0.2 }, { y: 0.05, r: 0.19 }], { n: 9 }), { p: [-0.36, 0.22, 0.44], r: [1.35, 0, 0.5] })), pale); b.part('spine', xf(ring(0.1, 0.1, 0.016, 8, 4), { p: [-0.385, 0.233, 0.495], r: [1.35, 0, 0.5] }), { c: '#5b463a', line: 0 });

    // The face is what the bark did around two holes and a split.
    b.part('head', join(xf(block(0.36, 0.13, 0.22, { bev: 0.04, tx: 0.8, n: 8 }), { p: [-0.2, 0.3, 0.45], r: [0.3, -0.28, -0.26] }), xf(block(0.36, 0.13, 0.22, { bev: 0.04, tx: 0.8, n: 8 }), { p: [0.2, 0.3, 0.45], r: [0.3, 0.28, 0.26] }), tube([[0, 0.34, 0.42], [0.01, 0.16, 0.56], [0.02, 0.0, 0.62], [0.0, -0.05, 0.5]], [0.1, 0.09, 0.11, 0.05], 6), horn([[0.02, 0.03, 0.62], [0.05, 0.04, 0.78], [0.14, 0.09, 0.9]], 0.045, 5)), wood);
    for (const s of [-1, 1]) { b.part('head', xf(rock(mulberry32(s + 4), 0.1, { detail: 0, cuts: 0, squash: [1.2, 0.8, 0.5] }), { p: [s * 0.19, 0.16, 0.47] }), { c: '#1e1613', line: 0, v: 0 }); b.part('head', xf(rock(mulberry32(5), 0.05, { detail: 0, cuts: 0, squash: [1.1, 0.8, 0.8] }), { p: [s * 0.185, 0.155, 0.52] }), { c: '#ffd66b', glow: 0.95, line: 0, v: 0 }); }
    b.part('head', xf(block(0.44, 0.08, 0.1), { p: [0, -0.08, 0.42] }), { c: '#1e1613', line: 0, v: 0 });
    b.part('jaw', bark([{ y: -0.34, rx: 0.2, rz: 0.12, z: 0.12 }, { y: -0.18, rx: 0.33, rz: 0.2, z: 0.1 }, { y: -0.03, rx: 0.34, rz: 0.2, z: 0.1 }], 9, 0.06, 2, 5), wood);
    b.part('jaw', fringe(9, -0.08, [0.3, 0.22], 0.62, 0.085, { from: -1.3, to: 1.3, flare: 0.05, seed: 5, z: 0.12, rag: 0.7 }), moss);

    // Crown on four limbs, each with its own idea of the wind.
    LIMBS.forEach(([a, c], i) => {
      const d: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], s = Math.sign(d[0]) || 1;
      b.part(`limb${i}`, join(tube([[-d[0] * 0.3, -0.3, 0], [d[0] * 0.3, d[1] * 0.35, d[2] * 0.2], [d[0] * 0.75, d[1] * 0.7, d[2] * 0.7], d], [0.17, 0.12, 0.09, 0.03], 6), horn([[d[0] * 0.5, d[1] * 0.5, d[2] * 0.4], [d[0] * 0.5 + s * 0.3, d[1] * 0.62, d[2] * 0.4 + 0.24], [d[0] * 0.5 + s * 0.46, d[1] * 0.92, d[2] * 0.4 + 0.34]], 0.06, 5)), wood);
      const clumps: V3[] = [[d[0], d[1], d[2]], [d[0] + s * 0.4, d[1] - 0.16, d[2] + 0.18], [d[0] - s * 0.34, d[1] + 0.08, d[2] - 0.26], [d[0] * 0.5 + s * 0.44, d[1] * 0.92, d[2] * 0.4 + 0.36]];
      b.part(`limb${i}`, join(...clumps.map((p, j) => xf(rock(mulberry32(i * 7 + j), 0.44 - j * 0.055, { detail: 1, cuts: 0, rough: 0.2, squash: [1.15, 0.72, 1.1] }), { p, r: [0, j + i, 0] }))), leaf);
      b.part(`limb${i}`, xf(fringe(5, 0, [0.3, 0.3], 0.44, 0.05, { seed: i + 3, flare: 0.04 }), { p: [d[0], d[1] - 0.18, d[2]] }), moss);
    });

    b.sides((s, n) => {
      b.part(`pad${n}`, bark([{ y: -0.24, rx: 0.26, rz: 0.26 }, { y: 0.0, rx: 0.32, rz: 0.33 }, { y: 0.2, rx: 0.2, rz: 0.22 }], 9, 0.08, 3, s + 6), wood); b.part(`pad${n}`, lump(s + 8, 1, [0.32, 0.12, 0.3], [s * 0.05, 0.2, -0.02], [0, 0, s * -0.4], 0.14), moss);
      b.part(`arm${n}`, bark([{ y: -0.98, rx: 0.13, rz: 0.13 }, { y: -0.6, rx: 0.15, rz: 0.16, x: s * 0.04 }, { y: -0.2, rx: 0.2, rz: 0.2 }, { y: 0.1, rx: 0.17, rz: 0.17 }], 9, 0.09, 5, s + 2), wood);
      b.part(`fore${n}`, bark([{ y: -0.98, rx: 0.2, rz: 0.21 }, { y: -0.66, rx: 0.24, rz: 0.25 }, { y: -0.3, rx: 0.18, rz: 0.19 }, { y: 0.05, rx: 0.14, rz: 0.14 }], 9, 0.1, 5, s + 3), wood);
      b.part(`fore${n}`, join(horn([[s * 0.16, -0.35, 0], [s * 0.36, -0.28, -0.08], [s * 0.5, -0.02, -0.1]], 0.05, 5), horn([[s * 0.2, -0.62, -0.05], [s * 0.38, -0.66, -0.16], [s * 0.46, -0.5, -0.3]], 0.04, 5)), wood); b.part(`fore${n}`, xf(rock(mulberry32(s + 5), 0.17, { detail: 0, cuts: 0, rough: 0.2 }), { p: [s * 0.52, 0.05, -0.1] }), leaf);
      // Hands: a stump that split into fingers.
      b.part(`hand${n}`, lump(5, 0.23, [1, 0.9, 1.1], [0, 0.02, 0], [0, 0, 0], 0.12), wood);
      b.part(`hand${n}`, join(...[-0.2, -0.07, 0.07, 0.2].map((z, i) => tube([[0, -0.08, z], [s * 0.1, -0.32, z * 1.5], [s * 0.02, -0.56 + (i === 0 || i === 3 ? 0.1 : 0), z * 1.9], [-s * 0.08, -0.72 + (i === 0 || i === 3 ? 0.14 : 0), z * 1.8]], [0.085, 0.07, 0.055, 0.008], 5)), tube([[-s * 0.12, 0, 0.14], [-s * 0.26, -0.2, 0.26], [-s * 0.2, -0.42, 0.28]], [0.08, 0.06, 0.008], 5)), wood);
      b.part(`leg${n}`, bark([{ y: -0.54, rx: 0.23, rz: 0.24 }, { y: -0.2, rx: 0.3, rz: 0.31 }, { y: 0.14, rx: 0.3, rz: 0.3 }], 10, 0.08, 4, s + 4), wood); b.part(`shin${n}`, bark([{ y: -0.5, rx: 0.3, rz: 0.31 }, { y: -0.2, rx: 0.24, rz: 0.25 }, { y: 0.06, rx: 0.23, rz: 0.24 }], 10, 0.09, 4, s + 5), wood);
      b.part(`foot${n}`, join(loft([{ y: -0.26, r: 0.36 }, { y: -0.1, r: 0.32 }, { y: 0.1, r: 0.28 }], { n: 9 }), ...[-0.9, -0.25, 0.4, 1.1, 2.3, 3.5].map((a, i) => tube([[Math.sin(a) * 0.2, -0.06, Math.cos(a) * 0.2], [Math.sin(a) * 0.46, -0.12, Math.cos(a) * 0.46], [Math.sin(a + 0.2) * 0.66, -0.24, Math.cos(a + 0.2) * (0.7 - (i > 3 ? 0.14 : 0))]], [0.13, 0.095, 0.02], 5))), wood);
      b.part(`foot${n}`, join(lump(6, 1, [0.2, 0.07, 0.16], [s * 0.1, 0.0, 0.26], [0.4, 0, 0], 0.14)), moss);
    });
    // Moss like a stole, shelf fungus, ivy that will not let go.
    b.part('chest', join(lump(3, 1, [0.4, 0.13, 0.26], [-0.44, 0.7, -0.14], [0.2, 0, 0.5], 0.14), lump(4, 1, [0.26, 0.11, 0.2], [0.44, 0.66, 0.16], [0, 0, -0.5], 0.14), lump(8, 1, [0.4, 0.12, 0.16], [0, 0.6, -0.5], [-0.5, 0, 0], 0.14)), moss); b.part('chest', fringe(11, 0.6, [0.66, 0.5], 0.5, 0.07, { from: 2.1, to: 5.2, flare: 0.05, seed: 8, rag: 0.8 }), moss);
    b.part('spine', join(...[[0.55, 0.06, 0.24, 0.17], [0.52, 0.28, 0.32, 0.13], [0.6, -0.14, 0.1, 0.12]].map(([x, y, z, k]) => xf(loft([{ y: -0.03, rx: k! * 0.5, rz: k! * 0.5 }, { y: 0, rx: k!, rz: k! }, { y: k! * 0.4, rx: k! * 0.55, rz: k! * 0.55 }], { n: 8 }), { p: [x!, y!, z!], r: [0, 0, -0.2] }))), { c: (f) => (f.ny > 0.25 ? '#b0704a' : PAL.creamShade), v: 0.08, top: 0.2 });
    // The axe: old growth has closed round it. The one who swung it did not get to pull it out.
    b.part('spine', xf(join(block(0.05, 0.3, 0.26, { bev: 0.015, tz: 0.7 })), { p: [-0.62, 0.3, 0.12], r: [0, 0, 0.9] }), IRON); b.part('spine', tube([[-0.66, 0.36, 0.16], [-0.86, 0.3, 0.52], [-0.98, 0.18, 0.86]], [0.03, 0.028, 0.034], 5), OLDWOOD);
    // The birdhouse is in good order.
    b.part('house', join(tube([[0, 0.05, 0], [0, -0.22, 0]], [0.012, 0.012], 4)), ROPE); b.part('house', xf(block(0.26, 0.3, 0.24, { bev: 0.015 }), { p: [0, -0.42, 0] }), { c: '#b5583f', v: 0.08 });
    b.part('house', xf(loft([{ y: -0.28, rx: 0.25, rz: 0.22, sq: 1 }, { y: -0.08, rx: 0.02, rz: 0.22, sq: 1 }], { n: 4, phase: Math.PI / 4 }), { p: [0, 0.04, 0] }), { c: '#5b4a40', v: 0.1, top: 0.2 }); b.part('house', xf(rock(mulberry32(2), 0.055, { detail: 0, cuts: 0, squash: [1, 1, 0.3] }), { p: [0, -0.38, 0.12] }), { c: '#1e1613', line: 0, v: 0 });
    b.part('rock', xf(rock(mulberry32(31), 0.5, { detail: 1, cuts: 8 }), { p: [0, -0.62, 0.1] }), { c: (f) => (f.ny > 0.5 ? '#7d8a45' : '#857d6e'), v: 0.14, top: 0.24 });
  },
};
