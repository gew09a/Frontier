import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { hoofAnims } from '../../clips/monsters/hoofed.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import { beastLeg, bigHead, ear, hideWeights, onHead, trunk } from '../beast-kit.ts';

/** A goat: all ribs, knees and opinions. Nothing about it is round but the belly, and nobody has ever owned one, whatever they say. */

const H = 1.08, HEAD = [1.1, 0.6] as const;
const PLAN: BeastPlan = {
  k: 'beast', hips: [0.79, -0.32], spine: [0.79, 0], neck: [0.88, 0.32], head: HEAD,
  hind: { x: 0.1, z: -0.35, a: 0.27, b: 0.26, c: 0.2, ball: 0.05, lean: 0.3 },
  fore: { x: 0.09, z: 0.27, a: 0.25, b: 0.27, c: 0.14, ball: 0.05, lean: 0.06 },
};
export const goat: CharacterDefinition = {
  rig: planSpec(PLAN, [
    { name: 'jaw', parent: 'head', pos: onHead(HEAD, H, 0, -0.05, 0.05), drive: { k: 'jaw' } },
    { name: 'earR', parent: 'head', pos: onHead(HEAD, H, -0.075, 0.05, -0.03), drive: { k: 'ear', side: -1, back: 0.4 } }, { name: 'earL', parent: 'head', pos: onHead(HEAD, H, 0.075, 0.05, -0.03), drive: { k: 'ear', side: 1, back: 0.4 } },
    { name: 'tail0', parent: 'hips', pos: [0, 0.9, -0.5], drive: { k: 'cloth', stiff: 60, lift: 0.0, back: 0.2, min: 0.1, max: 0.6, wag: 0.5 } },
    { name: 'bell', parent: 'chest', pos: [0, 0.76, 0.46], drive: { k: 'hang', stiff: 30, swing: 0.2 } },
  ]),
  anim: hoofAnims({ k: 0.94, crouch: 0.04, thick: 0.2, tall: 0.72 }, { bow: [0.5, 0.62], butts: true, graze: 1.2 }), height: 1.42, radius: 0.5, rim: '#fff0d2', rimStrength: 0.7,
  muzzle: { bone: 'head', at: [0, 0.05, 0.2] }, glows: [],
  build(body) {
    const b = bigHead(body, H), r = mulberry32(21), hide = hideWeights(b, [['hips', -0.3], ['spine', 0.02], ['spine', 0.2], ['chest', 0.4]]);
    // Pale, and as if somebody had put a brown blanket over its shoulders and it had stayed.
    const coat: Paint = { c: (f) => (f.z > 0.1 && f.y > 0.72 ? (f.ny > 0.3 ? '#8a6a4a' : '#74563a') : f.ny > 0.45 ? '#ddd3bd' : f.ny < -0.35 ? '#8d826e' : '#bfb49c'), v: 0.08, top: 0.14 }, dark = '#5d4632', shag: Paint = { c: (f) => (f.g % 3 ? '#a89c84' : '#8f836c'), v: 0.1, top: 0.1 };
    b.part('root', trunk([{ z: -0.52, y: 0.84, w: 0.09, h: 0.11 }, { z: -0.42, y: 0.8, w: 0.16, h: 0.19 }, { z: -0.24, y: 0.74, w: 0.2, h: 0.23 }, { z: -0.02, y: 0.71, w: 0.22, h: 0.25 }, { z: 0.18, y: 0.75, w: 0.17, h: 0.23 }, { z: 0.34, y: 0.8, w: 0.13, h: 0.2 }, { z: 0.42, y: 0.86, w: 0.09, h: 0.14 }], 10), coat, hide);
    // Long hair along the spine and under the belly, in points.
    const hair = []; for (let i = 0; i < 11; i++) { const z = -0.46 + i * 0.085; hair.push(xf(loft([{ y: 0, rx: 0.03, rz: 0.055 }, { y: 0.075 + 0.02 * r(), r: 0.004 }], { n: 4 }), { p: [0.012 * (i % 2 ? 1 : -1), 0.955 - 0.03 * Math.abs(i - 3) * 0.5, z], r: [-0.6, 0, 0.14 * (r() - 0.5)] })); if (i > 1 && i < 9) for (const s of [-1, 1]) hair.push(xf(loft([{ y: 0, rx: 0.02, rz: 0.06 }, { y: -0.13 - 0.05 * r(), r: 0.005 }], { n: 4 }), { p: [s * 0.13, 0.55, z], r: [0, 0, s * 0.12] })); }
    b.part('root', join(...hair), shag, hide);
    b.part('root', trunk([{ z: 0.3, y: 0.86, w: 0.13, h: 0.18 }, { z: 0.42, y: 0.97, w: 0.095, h: 0.13 }, { z: 0.52, y: 1.08, w: 0.07, h: 0.09 }, { z: 0.57, y: 1.13, w: 0.055, h: 0.07 }], 8), coat, hideWeights(b, [['spine', 0.3], ['chest', 0.4], ['chest', 0.48], ['head', 0.58]]));
    // A long face with a dark stripe down it, and a nose that has been in everything.
    b.part('head', trunk([{ z: -0.09, y: 0.05, w: 0.05, h: 0.06 }, { z: 0.0, y: 0.055, w: 0.074, h: 0.085 }, { z: 0.1, y: 0.02, w: 0.062, h: 0.075 }, { z: 0.21, y: -0.035, w: 0.044, h: 0.055, sq: 0.3 }, { z: 0.285, y: -0.065, w: 0.04, h: 0.04, sq: 0.35 }], 8), { c: (f) => (f.z > 0.235 ? '#7a665c' : f.ny > 0.5 ? dark : f.z > 0.05 && Math.abs(f.nx) > 0.5 ? '#d8cdb6' : '#a08b70'), v: 0.06, top: 0.16 });
    b.part('head', join(...[-1, 1].map((s) => xf(block(0.012, 0.026, 0.012), { p: [s * 0.018, -0.06, 0.312], r: [0, 0, s * 0.5] }))), { c: '#191418', line: 0, v: 0 });
    for (const s of [-1, 1]) {
      b.part('head', xf(rock(mulberry32(3), 0.021, { detail: 0, cuts: 0, rough: 0 }), { p: [s * 0.063, 0.06, 0.07] }), { c: '#e0a83c', glow: 0.55, v: 0, line: 0 }); b.part('head', xf(block(0.01, 0.007, 0.026), { p: [s * 0.083, 0.061, 0.073], r: [0, s * 0.2, 0] }), { c: '#15101a', line: 0, v: 0 });
      // Horns like two sickles, back over the neck, and apart at the tips.
      const path: V3[] = [], rad: number[] = []; for (let i = 0; i <= 10; i++) { const t = i / 10, a = t * 1.75; path.push([s * (0.034 + 0.075 * t * t), 0.115 + 0.25 * Math.sin(a), -0.01 - 0.27 * (1 - Math.cos(a))]); rad.push(0.034 * (1 - t) ** 0.65 * (i % 2 ? 1.12 : 0.94) + 0.003); }
      b.part('head', tube(path, rad, 6), { c: (f) => (f.g % 12 < 6 ? '#7d6d56' : '#5f523f'), v: 0.1, top: 0.24 });
      const e = ear(0.055, 0.17, true); b.part(`ear${s < 0 ? 'R' : 'L'}`, xf(e.outer, { r: [-0.1, s * 0.3, -s * 1.5] }), { c: '#8d785e', v: 0.06 });
    }
    b.part('jaw', trunk([{ z: 0, y: -0.02, w: 0.042, h: 0.03, sq: 0.3 }, { z: 0.2, y: -0.07, w: 0.03, h: 0.018, sq: 0.35 }], 7), { c: '#a08b70', v: 0.05 });
    b.part('jaw', xf(loft([{ y: 0, rx: 0.026, rz: 0.034 }, { y: -0.08, rx: 0.022, rz: 0.026 }, { y: -0.2, r: 0.004 }], { n: 6 }), { p: [0, -0.075, 0.15], r: [0.18, 0, 0] }), shag);
    // Always up, always busy.
    b.part('tail0', loft([{ y: 0.15, r: 0.012 }, { y: 0.08, rx: 0.034, rz: 0.022 }, { y: 0, r: 0.032 }], { n: 6 }), coat);
    b.part('chest', tube([[-0.1, 0.12, 0.13], [-0.08, -0.02, 0.2], [0, -0.07, 0.23], [0.08, -0.02, 0.2], [0.1, 0.12, 0.13]], [0.013, 0.014, 0.014, 0.014, 0.013], 5), { c: '#6d5a3c', v: 0.1 });
    body.part('bell', loft([{ y: -0.09, r: 0.042 }, { y: -0.07, r: 0.037 }, { y: -0.02, r: 0.026 }, { y: 0.0, r: 0.009 }], { n: 7 }), { c: PAL.brass, v: 0.08, top: 0.26 });
    b.sides((_s, n) => {
      const paw: Paint = { c: '#26201f', v: 0.05, top: 0.3 }, low: Paint = { c: (f) => (f.y < -0.1 ? dark : '#9a8a70'), v: 0.08 }, upper: Paint = { c: (f) => (f.y < -0.16 ? '#9a8a70' : '#bfb49c'), v: 0.08 };
      beastLeg(b, n, false, PLAN.hind, { top: [0.08, 0.13], knee: [0.046, 0.06], hock: [0.029, 0.037], low: [0.026, 0.028], upper, lower: low, paw, foot: [0.09, 0.055, 0.1], hoof: true, rise: 0.05 });
      beastLeg(b, n, true, PLAN.fore, { top: [0.07, 0.1], knee: [0.042, 0.048], hock: [0.03, 0.032], low: [0.027, 0.028], upper, lower: low, paw, foot: [0.09, 0.055, 0.1], hoof: true, rise: 0.06 });
    });
  },
};
