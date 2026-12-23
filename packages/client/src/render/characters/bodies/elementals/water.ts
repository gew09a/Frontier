import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, warp, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { surgeAnims } from '../../clips/monsters/surge.ts';
import { castGlow, horn } from '../../parts.ts';
import type { ExtraBone } from '../../rig.ts';
import { lump } from '../giants/kit.ts';
import { columnWeights, curl, floating, stuff, twisted, whirl } from './kit.ts';

/** A river that has got up. It has kept everything that was ever thrown into it. */

const DRIFT: readonly ExtraBone[] = ([[0.95, 1.0, 0.1, 0.7], [-0.7, 0.62, 0.7, 0.8], [0.1, 1.3, -1.0, 0.62], [-0.85, 1.05, -0.4, 0.72]] as const).map(([x, y, z, r], i): ExtraBone => ({ name: `drift${i}`, parent: 'root', pos: [x, y, z], drive: { k: 'orbit', rate: r, bob: 0.1, tumble: i === 0 ? 0 : 0.5 } }));
const RIG = floating({ hip: 0.86, spine: 1.06, chest: 1.42, neck: 1.98, neckZ: 0.34, shX: 0.62, shY: 1.84, arm: 0.52, fore: 0.54, extras: [
  { name: 'eddy', parent: 'root', pos: [0, 0, 0], drive: { k: 'spin', rate: 2.4 } }, { name: 'eddy2', parent: 'root', pos: [0, 0, 0], drive: { k: 'spin', rate: -1.5 } }, { name: 'belt', parent: 'hips', pos: [0, 0.9, 0], drive: { k: 'spin', rate: 1.8, tilt: 0.14 } },
  { name: 'lip', parent: 'chest', pos: [0, 2.44, 0.5], drive: { k: 'cloth', stiff: 40, lift: -0.04, back: 0, min: -0.35, max: 0.4, flutter: 2.4 } }, { name: 'glowC', parent: 'chest', pos: [0, 2.5, 0.85], drive: { k: 'glow' } }, ...DRIFT,
] });

export const waterElemental: CharacterDefinition = {
  rig: RIG, anim: surgeAnims(RIG, { end: 'puddle' }), height: 2.75, radius: 0.85, rim: '#d2fff6', rimStrength: 1,
  muzzle: { bone: 'handR', at: [0, 0, 0.3] }, castMuzzle: { bone: 'glowC', at: [0, 0, 0] }, glows: ['glowC', 'glowL', 'glowR'], castTint: '#8ff0e4',
  build(b) {
    const water = stuff('#1f5870', '#2e8296', '#58b0b6', '#8fd6d2', { glow: 0.14 }), deep = stuff('#173f58', '#1f5b74', '#2e8296', '#7fcfcd', { glow: 0.1 }), foam: Paint = { c: (f) => (f.ny > -0.1 ? '#f0fbf4' : '#a9dcd8'), v: 0.05, top: 0.1, glow: 0.2 };
    const column = columnWeights(b, [['root', 0.1], ['hips', 0.8], ['spine', 1.15], ['chest', 1.55]]);
    // Narrow where a waist would be, heavy at the top: it has to keep falling to stand.
    b.part('root', twisted([{ y: -0.45, r: 0.72 }, { y: 0.05, r: 0.6 }, { y: 0.35, r: 0.42 }, { y: 0.7, r: 0.33, z: 0.02 }, { y: 1.0, r: 0.37, z: 0.04 }, { y: 1.3, r: 0.5, z: 0.04 }, { y: 1.6, r: 0.64, z: 0.02 }, { y: 1.86, r: 0.6, z: 0 }, { y: 2.04, r: 0.36, z: 0.06 }], { n: 15, deep: 0.13 }), water, column);
    b.part('eddy', whirl(6, 0.68, 0.42, 0.2, 0.8, -0.4), water); b.part('eddy2', whirl(5, 1.0, 0.18, 0.16, 0.9, -0.4), foam);
    b.part('belt', whirl(4, 0.4, 0.16, 0.1, 1.1, -0.06), foam);
    // The wave it is always about to be, breaking over its own head.
    b.part('chest', curl({ c: [0.66, -0.06], a0: -0.6, a1: 2.45, w: (t) => 0.3 + 0.36 * Math.sin(Math.min(1, t * 1.5) * 1.57) - 0.3 * t * t, r: (t) => 0.6 + 0.16 * Math.sin(t * 3.1) - 0.04 * t, thick: 0.24, cols: 9, rows: 8, cup: 0.1, teeth: (u) => 0.08 + 0.16 * Math.abs(Math.sin(u * 5 + 0.6)) }), { ...water, c: (f) => (f.z > 0.42 && f.y > 0.7 ? (f.g % 3 ? '#e4f6ef' : '#a9dcd8') : (water.c as (q: typeof f) => string)(f)) }, (_x, y, z) => { const t = Math.min(1, Math.max(0, (z + 0.2) * 1.4)) * (y > 0.5 ? 1 : 0); return [[b.bone('chest'), 1 - t], [b.bone('lip'), t]]; });
    b.part('lip', join(...[-0.32, -0.16, 0.0, 0.17, 0.31].map((x, i) => lump(i + 3, 0.075 + (i % 2) * 0.03, [1.1, 0.9, 1.2], [x, -0.02 - Math.abs(x) * 0.3 - (i % 2) * 0.03, 0.04 - Math.abs(x) * 0.2], [0, 0, i], 0.16)), ...[-0.24, 0.08, 0.27].map((x, i) => horn([[x, -0.02, 0.02], [x * 1.1, -0.12, 0.12], [x * 1.15, -0.28 + i * 0.03, 0.12]], 0.05, 5))), foam);
    // Spray torn off the crest behind it.
    b.part('chest', join(...[[-0.3, 1.18, -0.4], [0.0, 1.3, -0.36], [0.28, 1.16, -0.42], [0.46, 0.95, -0.4], [-0.48, 0.92, -0.42]].map(([x, y, z], i) => horn([[x!, y! - 0.08, z! + 0.12], [x! * 1.1, y! + 0.06, z! - 0.05], [x! * 1.25, y! + 0.12 + (i % 2) * 0.08, z! - 0.3]], 0.1, 5))), foam);
    // Face: a drowned one, or only the way the light falls in there.
    b.part('head', loft([{ y: -0.2, rx: 0.14, rz: 0.14 }, { y: 0.0, rx: 0.24, rz: 0.2 }, { y: 0.2, rx: 0.26, rz: 0.2 }, { y: 0.36, rx: 0.14, rz: 0.12 }], { n: 9 }), deep);
    for (const s of [-1, 1]) b.part('head', xf(block(0.15, 0.062, 0.04, { bev: 0.015, tx: 0.7 }), { p: [s * 0.115, 0.1, 0.195], r: [0, s * 0.35, s * -0.3] }), { c: '#eafff2', glow: 1, line: 0, v: 0 });
    b.part('head', xf(rock(mulberry32(4), 0.07, { detail: 0, cuts: 0, squash: [1, 1.3, 0.4] }), { p: [0, -0.07, 0.19] }), { c: '#0f2c40', line: 0, v: 0 });
    b.sides((s, n) => {
      b.part(`pad${n}`, lump(9 + s, 1, [0.27, 0.24, 0.27], [s * 0.02, -0.02, 0], [0, 0, s * 0.3], 0.12), water);
      b.part(`arm${n}`, warp(loft([{ y: -0.54, r: 0.12 }, { y: -0.3, r: 0.15 }, { y: 0, r: 0.2 }, { y: 0.14, r: 0.1 }], { n: 8 }), (x, y, z) => { const a = y * 5; return [x + Math.sin(a) * 0.035, y, z + Math.cos(a) * 0.035]; }), deep);
      b.part(`fore${n}`, twisted([{ y: -0.56, r: 0.27 }, { y: -0.34, r: 0.24 }, { y: -0.12, r: 0.15 }, { y: 0.06, r: 0.11 }], { n: 9, ribs: 3, turn: 5, deep: 0.16 }), water);
      // Fists are breakers: round behind, ragged in front.
      b.part(`hand${n}`, lump(5, 0.3, [0.95, 0.92, 1.05], [0, -0.04, 0], [0, 0, 0], 0.1), water);
      b.part(`hand${n}`, join(...[-0.16, -0.02, 0.13].map((x, i) => horn([[x, 0.02, 0.16], [x * 1.2, -0.02, 0.36], [x * 1.25, -0.2 - i * 0.02, 0.44]], 0.09, 5)), lump(6, 0.13, [1.5, 0.7, 1], [0, 0.16, 0.06], [0, 0, 0], 0.15)), foam);
      castGlow(b, `glow${n}`, 0.24);
    });
    castGlow(b, 'glowC', 0.32);
    // Half an oar, two stones, and a perch that did not notice in time.
    b.part('drift0', xf(join(tube([[0, -0.5, 0], [0, 0.2, 0]], [0.035, 0.035], 5), loft([{ y: 0.18, rx: 0.04, rz: 0.03 }, { y: 0.34, rx: 0.11, rz: 0.025 }, { y: 0.68, rx: 0.1, rz: 0.02 }, { y: 0.74, rx: 0.05, rz: 0.015 }], { n: 6 })), { r: [0.3, 0, 0.5] }), { c: PAL.wood, v: 0.12 });
    b.part('drift1', lump(12, 0.15, [1.2, 0.8, 1], [0, 0, 0], [0, 0, 0], 0.14), { c: '#83867f', v: 0.12, top: 0.24 }); b.part('drift3', lump(17, 0.11, [1, 0.8, 1.2], [0, 0, 0], [0, 0, 0], 0.14), { c: '#6d7a6c', v: 0.12, top: 0.24 });
    const fish = (p: V3[]): V3[] => p;
    b.part('drift2', join(tube(fish([[0, 0, 0.22], [0, 0.01, 0.12], [0, 0, -0.05], [0, 0, -0.2]]), [0.02, 0.085, 0.075, 0.02], 6, 0.5), tube([[0, 0, -0.18], [0, 0, -0.32]], [0.02, 0.1], 4, 0.14)), { c: (f) => (f.ny > 0.2 ? '#7c7f4a' : '#c9b98a'), v: 0.12, top: 0.2 });
  },
};
