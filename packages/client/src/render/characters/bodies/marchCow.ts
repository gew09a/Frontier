import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import type { CharacterDefinition } from '../body.ts';
import { hoofAnims } from '../clips/monsters/hoofed.ts';
import { planSpec, type BeastPlan } from '../plans.ts';
import { beastLeg, bigHead, ear, hideWeights, onHead, trunk } from './beast-kit.ts';

/**
 * The cows of the Highmarch, nine of them, and what the feud says it is about. Small, wide and shaggy, with horns one could dry washing on. Whoever has them at the moment has painted
 * their ears, and it comes off with spit.
 */
const H = 1.42, HEAD = [1.12, 0.92] as const;
const PLAN: BeastPlan = {
  k: 'beast', hips: [0.98, -0.52], spine: [1.0, 0], neck: [1.05, 0.52], head: HEAD,
  hind: { x: 0.2, z: -0.54, a: 0.33, b: 0.31, c: 0.24, ball: 0.07, lean: 0.26 },
  fore: { x: 0.19, z: 0.42, a: 0.3, b: 0.33, c: 0.17, ball: 0.07, lean: 0.06 },
};
/** `coat`: its hair above and below. `ears`: left and right, in the colour of whoever had it last. */
export function cow(coat: string, under: string, ears: readonly [string, string]): CharacterDefinition {
  return {
    rig: planSpec(PLAN, [
      { name: 'jaw', parent: 'head', pos: onHead(HEAD, H, 0, -0.07, 0.08), drive: { k: 'jaw' } },
      { name: 'earR', parent: 'head', pos: onHead(HEAD, H, -0.13, 0.05, -0.02), drive: { k: 'ear', side: -1, back: 0.35 } }, { name: 'earL', parent: 'head', pos: onHead(HEAD, H, 0.13, 0.05, -0.02), drive: { k: 'ear', side: 1, back: 0.35 } },
      { name: 'tail0', parent: 'hips', pos: [0, 1.2, -0.92], drive: { k: 'cloth', stiff: 40, lift: 0, back: 0.12, min: 0, max: 0.8, wag: 0.5 } },
    ]),
    anim: hoofAnims({ k: 1.45, crouch: 0.02, thick: 0.42, tall: 0.95 }, { bow: [0.5, 0.55], butts: false, heavy: 1.25, graze: 1.35 }), height: 1.62, radius: 0.8, rim: '#ffe9c8', rimStrength: 0.8, muzzle: { bone: 'head', at: [0, 0, 0.42] }, glows: [],
    build(body) {
      const b = bigHead(body, H), r = mulberry32(9), hide = hideWeights(b, [['hips', -0.48], ['spine', 0], ['spine', 0.3], ['chest', 0.6]]);
      const hair: Paint = { c: (f) => (f.ny > 0.4 ? coat : f.ny < -0.3 ? under : coat), v: 0.14, top: 0.16 }, lock: Paint = { c: (f) => (f.g % 3 ? coat : under), v: 0.12, top: 0.1 };
      b.part('root', trunk([{ z: -0.92, y: 1.06, w: 0.2, h: 0.24 }, { z: -0.74, y: 1.02, w: 0.36, h: 0.38 }, { z: -0.34, y: 0.95, w: 0.42, h: 0.43 }, { z: 0.08, y: 0.94, w: 0.42, h: 0.43 }, { z: 0.44, y: 1.02, w: 0.37, h: 0.41 }, { z: 0.66, y: 1.1, w: 0.26, h: 0.31 }, { z: 0.82, y: 1.15, w: 0.17, h: 0.2 }], 12), hair, hide);
      // It hangs down on both sides, longest where nobody has ever got at it with a comb.
      const locks = [];
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) {
        const z = -0.78 + i * 0.165 + (j % 2 ? 0.08 : 0), w = 0.39 - Math.abs(i - 4) * 0.022, long = [0.36, 0.3, 0.26][j]! + r() * 0.08;
        locks.push(xf(loft([{ y: -long, rx: 0.012, rz: 0.03 }, { y: -long * 0.7, rx: 0.03, rz: 0.075 }, { y: 0, rx: 0.02, rz: 0.115 }], { n: 6 }), { p: [s * w * [0.84, 1.03, 0.94][j]!, [0.74, 0.94, 1.14][j]!, z], r: [(r() - 0.5) * 0.22, 0, s * [0.04, 0.12, 0.3][j]!] }));
      }
      b.part('root', join(...locks), lock, hide);
      b.part('root', join(...[-0.12, 0, 0.12].map((x, i) => xf(loft([{ y: -0.34 - (i % 2) * 0.08, r: 0.01 }, { y: 0, r: 0.08 }], { n: 5 }), { p: [x, 0.84, 0.66], r: [0.14, 0, 0] }))), lock, hide);
      const face: Paint = { c: (f) => (f.z > 0.5 ? '#b98f7c' : f.z > 0.36 ? under : coat), v: 0.08, top: 0.14 };
      b.part('head', trunk([{ z: -0.14, y: 0.05, w: 0.12, h: 0.14 }, { z: 0, y: 0.05, w: 0.155, h: 0.165 }, { z: 0.16, y: 0.0, w: 0.125, h: 0.135 }, { z: 0.3, y: -0.07, w: 0.1, h: 0.095, sq: 0.35 }, { z: 0.4, y: -0.1, w: 0.105, h: 0.08, sq: 0.45 }, { z: 0.44, y: -0.105, w: 0.08, h: 0.06, sq: 0.45 }], 9), face);
      // The fringe. She sees everything.
      b.part('head', join(...[-0.1, -0.05, 0, 0.05, 0.1].map((x, i) => xf(loft([{ y: -0.25 - (i % 2) * 0.05, rx: 0.02, rz: 0.01 }, { y: -0.12, rx: 0.045, rz: 0.025 }, { y: 0.02, rx: 0.05, rz: 0.045 }], { n: 5 }), { p: [x, 0.21, 0.07], r: [-0.42, 0, x * 1.6] }))), lock);
      b.part('head', xf(rock(r, 0.13, { detail: 0, cuts: 0, squash: [1.1, 0.7, 1] }), { p: [0, 0.18, -0.03] }), lock);
      const horn: Paint = { c: (f) => (Math.abs(f.x) > 0.78 ? '#5b4a3c' : '#e4d6b4'), v: 0.06, top: 0.1 };
      for (const s of [-1, 1]) {
        const h: V3[] = [[s * 0.1, 0.16, -0.05], [s * 0.28, 0.19, -0.03], [s * 0.46, 0.27, 0.05], [s * 0.58, 0.44, 0.08]];
        b.part('head', tube(h, [0.052, 0.045, 0.032, 0.01], 7), horn);
        b.part('head', xf(block(0.012, 0.014, 0.01), { p: [s * 0.045, -0.085, 0.44] }), { c: '#3a2823', v: 0, line: 0 });
        b.part('head', xf(rock(mulberry32(3), 0.024, { detail: 0, cuts: 0, rough: 0 }), { p: [s * 0.135, 0.04, 0.13] }), { c: '#20161a', v: 0, line: 0 });
        b.part(`ear${s < 0 ? 'R' : 'L'}`, xf(ear(0.085, 0.24, true).outer, { r: [-0.1, s * 0.3, -s * 1.75] }), { c: ears[s < 0 ? 1 : 0], v: 0.1 });
      }
      b.part('jaw', trunk([{ z: 0, y: -0.06, w: 0.07, h: 0.04, sq: 0.3 }, { z: 0.3, y: -0.12, w: 0.06, h: 0.028, sq: 0.4 }], 7), { c: under, v: 0.06 });
      b.part('tail0', join(tube([[0, 0, 0], [0, -0.34, -0.06], [0, -0.66, -0.03]], [0.035, 0.022, 0.016], 5), xf(loft([{ y: -0.26, r: 0.01 }, { y: -0.1, r: 0.06 }, { y: 0.02, r: 0.03 }], { n: 6 }), { p: [0, -0.64, -0.03] })), lock);
      b.sides((_s, n) => {
        const paw: Paint = { c: '#2a2220', v: 0.05, top: 0.3 }, low: Paint = { c: under, v: 0.1 };
        beastLeg(b, n, false, PLAN.hind, { top: [0.16, 0.22], knee: [0.085, 0.1], hock: [0.055, 0.066], low: [0.05, 0.055], upper: hair, lower: low, paw, foot: [0.17, 0.08, 0.16], hoof: true, rise: 0.05 });
        beastLeg(b, n, true, PLAN.fore, { top: [0.14, 0.18], knee: [0.08, 0.09], hock: [0.058, 0.062], low: [0.054, 0.054], upper: hair, lower: low, paw, foot: [0.17, 0.08, 0.16], hoof: true, rise: 0.05 });
      });
    },
  };
}
const BLUE = '#4f7fae', GREEN = '#5f8f4c';
/** `march_cow`: just now with the Tolm. `march_cow_green`: with the Varrick. `red_cow`: Duchess, who has been over that hill forty times, one ear of each. */
export const MARCH_COWS: Readonly<Record<string, CharacterDefinition>> = { march_cow: cow('#8a5a34', '#5e3d26', [BLUE, BLUE]), march_cow_green: cow('#6f4a30', '#4a3121', [GREEN, GREEN]), red_cow: cow('#b0552a', '#7c3a1e', [BLUE, GREEN]) };
