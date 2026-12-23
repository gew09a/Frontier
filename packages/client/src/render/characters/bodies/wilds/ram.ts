import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { hoofAnims } from '../../clips/monsters/hoofed.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import { beastLeg, bigHead, ear, hideWeights, onHead, trunk } from '../beast-kit.ts';

/** Downs ram: a boulder of wool with two more boulders for horns. Never been shorn by anybody who did it twice. */

const H = 1.22, HEAD = [1.0, 0.62] as const;
const PLAN: BeastPlan = {
  k: 'beast', hips: [0.8, -0.34], spine: [0.83, 0], neck: [0.88, 0.34], head: HEAD,
  hind: { x: 0.14, z: -0.37, a: 0.27, b: 0.26, c: 0.2, ball: 0.06, lean: 0.3 },
  fore: { x: 0.135, z: 0.28, a: 0.25, b: 0.27, c: 0.14, ball: 0.06, lean: 0.08 },
};
export const ram: CharacterDefinition = {
  rig: planSpec(PLAN, [
    { name: 'jaw', parent: 'head', pos: onHead(HEAD, H, 0, -0.05, 0.05), drive: { k: 'jaw' } },
    { name: 'earR', parent: 'head', pos: onHead(HEAD, H, -0.09, 0.0, -0.02), drive: { k: 'ear', side: -1, back: 0.4 } }, { name: 'earL', parent: 'head', pos: onHead(HEAD, H, 0.09, 0.0, -0.02), drive: { k: 'ear', side: 1, back: 0.4 } },
    { name: 'tail0', parent: 'hips', pos: [0, 0.86, -0.6], drive: { k: 'cloth', stiff: 60, lift: 0.0, back: 0.2, min: 0.1, max: 0.9, wag: 0.2 } },
    { name: 'bell', parent: 'chest', pos: [0, 0.72, 0.58], drive: { k: 'hang', stiff: 30, swing: 0.2 } },
  ]),
  anim: hoofAnims({ k: 0.94, crouch: 0.04, thick: 0.28, tall: 0.72 }, { bow: [0.5, 0.62], butts: true, graze: 1.15 }), height: 1.36, radius: 0.6, rim: '#fff0d2', rimStrength: 0.7,
  muzzle: { bone: 'head', at: [0, 0.05, 0.2] }, glows: [],
  build(body) {
    const b = bigHead(body, H), face = '#3f3636', legs = '#4a4040', r = mulberry32(8), hide = hideWeights(b, [['hips', -0.3], ['spine', 0.02], ['spine', 0.2], ['chest', 0.42]]);
    const wool: Paint = { c: (f) => (f.ny > 0.45 ? '#e3d6ba' : f.ny < -0.35 ? '#8f8069' : '#c6b696'), v: 0.1, top: 0.14 };
    b.part('root', trunk([{ z: -0.58, y: 0.8, w: 0.16, h: 0.17 }, { z: -0.44, y: 0.79, w: 0.27, h: 0.27 }, { z: -0.1, y: 0.77, w: 0.31, h: 0.3 }, { z: 0.22, y: 0.8, w: 0.3, h: 0.32 }, { z: 0.42, y: 0.87, w: 0.22, h: 0.26 }, { z: 0.54, y: 0.95, w: 0.13, h: 0.16 }], 11), wool, hide);
    // Curds of fleece, in rows, so the outline is lumpy and not round.
    const curls = [];
    for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) {
      const z = -0.5 + j * 0.18, a = -2.1 + (i / 6) * 4.2 + (j % 2) * 0.3, k = j === 0 ? 0.2 : j === 5 ? 0.24 : 0.3, y = 0.79 + (j === 5 ? 0.06 : 0);
      curls.push(xf(rock(r, 0.085 + r() * 0.03, { detail: 0, cuts: 0, rough: 0.1 }), { p: [Math.sin(a) * k, y + Math.cos(a) * k, z], r: [r() * 3, r() * 3, 0] }));
    }
    b.part('root', join(...curls), wool, hide);
    b.part('root', trunk([{ z: 0.36, y: 0.9, w: 0.2, h: 0.22 }, { z: 0.52, y: 0.97, w: 0.15, h: 0.16 }, { z: 0.62, y: 1.0, w: 0.1, h: 0.11 }], 8), wool, hideWeights(b, [['spine', 0.32], ['chest', 0.44], ['chest', 0.52], ['head', 0.64]]));
    // Burrs and a hedge he walked through.
    b.part('root', join(...([[0.27, 0.93, -0.1], [-0.25, 0.98, 0.16], [0.18, 1.06, -0.32], [-0.3, 0.8, -0.24]] as const).map((p) => xf(rock(r, 0.032, { detail: 0, cuts: 0, rough: 0.4 }), { p }))), { c: '#5b6a34', v: 0.1 }, hide);

    b.part('head', trunk([{ z: -0.09, y: 0.02, w: 0.07, h: 0.08 }, { z: 0.0, y: 0.03, w: 0.1, h: 0.11 }, { z: 0.1, y: 0.0, w: 0.085, h: 0.09 }, { z: 0.2, y: -0.045, w: 0.06, h: 0.062, sq: 0.35 }, { z: 0.265, y: -0.07, w: 0.05, h: 0.045, sq: 0.35 }], 8), { c: (f) => (f.z > 0.19 ? '#6a5c56' : face), v: 0.07, top: 0.22 });
    b.part('head', join(...[-1, 1].map((s) => xf(block(0.012, 0.03, 0.012), { p: [s * 0.022, -0.065, 0.292], r: [0, 0, s * 0.5] }))), { c: '#191418', line: 0, v: 0 });
    b.part('head', join(...([[0, 0.13, -0.01, 0.075], [0.06, 0.12, -0.05, 0.06], [-0.06, 0.12, -0.05, 0.06], [0, 0.12, 0.06, 0.05]] as const).map(([x, y, z, q]) => xf(rock(r, q, { detail: 0, cuts: 0 }), { p: [x, y, z] }))), wool);
    for (const s of [-1, 1]) {
      // Sideways pupils: he sees all of you at once.
      b.part('head', xf(rock(mulberry32(3), 0.024, { detail: 0, cuts: 0, rough: 0 }), { p: [s * 0.088, 0.035, 0.085] }), { c: '#e0a83c', glow: 0.65, v: 0, line: 0 });
      b.part('head', xf(block(0.01, 0.008, 0.028), { p: [s * 0.11, 0.036, 0.088], r: [0, s * 0.2, 0] }), { c: '#15101a', line: 0, v: 0 });
      // Horn: a turn and a half, thick as a leg, ridged.
      const path: V3[] = [], rad: number[] = [];
      for (let i = 0; i <= 13; i++) { const t = i / 13, a = -0.9 + t * 7.4, q = 0.055 + 0.13 * (1 - t) ** 0.8; path.push([s * (0.085 + t * 0.2), 0.06 + Math.sin(a + Math.PI) * -q * 1.05, -0.075 - Math.cos(a + Math.PI) * -q]); rad.push(0.074 * (1 - t) ** 0.6 * (i % 2 ? 1.1 : 0.94) + 0.004); }
      b.part('head', tube(path, rad, 7), { c: (f) => (f.g % 14 < 7 ? '#b99c6c' : '#8f744d'), v: 0.1, top: 0.24 });
      const e = ear(0.08, 0.13, true);
      b.part(`ear${s < 0 ? 'R' : 'L'}`, xf(e.outer, { r: [-0.2, s * 0.4, -s * 1.7] }), { c: face, v: 0.06 });
    }
    b.part('jaw', trunk([{ z: 0, y: -0.04, w: 0.055, h: 0.032, sq: 0.3 }, { z: 0.18, y: -0.07, w: 0.036, h: 0.02, sq: 0.35 }], 7), { c: '#5b4e4a', v: 0.05 });
    b.part('tail0', loft([{ y: -0.16, r: 0.03 }, { y: -0.08, r: 0.065 }, { y: 0.02, r: 0.05 }], { n: 6 }), wool);
    // Somebody owned him, once, and had ideas.
    b.part('chest', tube([[-0.17, 0.05, 0.12], [-0.12, -0.12, 0.22], [0, -0.17, 0.26], [0.12, -0.12, 0.22], [0.17, 0.05, 0.12]], [0.018, 0.02, 0.02, 0.02, 0.018], 5), { c: '#8c3a35', v: 0.1 });
    body.part('bell', loft([{ y: -0.12, r: 0.06 }, { y: -0.09, r: 0.052 }, { y: -0.03, r: 0.036 }, { y: 0.0, r: 0.012 }], { n: 7 }), { c: PAL.brass, v: 0.08, top: 0.26 });
    b.sides((_s, n) => {
      const paw: Paint = { c: '#26201f', v: 0.05, top: 0.3 }, low: Paint = { c: legs, v: 0.08 };
      beastLeg(b, n, false, PLAN.hind, { top: [0.12, 0.16], knee: [0.062, 0.076], hock: [0.036, 0.046], low: [0.034, 0.036], upper: { c: (f) => (f.y < -0.14 ? legs : '#c6b696'), v: 0.1 }, lower: low, paw, foot: [0.12, 0.066, 0.12], hoof: true, rise: 0.05 });
      beastLeg(b, n, true, PLAN.fore, { top: [0.11, 0.14], knee: [0.058, 0.064], hock: [0.04, 0.042], low: [0.036, 0.036], upper: { c: (f) => (f.y < -0.13 ? legs : '#c6b696'), v: 0.1 }, lower: low, paw, foot: [0.12, 0.066, 0.12], hoof: true, rise: 0.06 });
    });
  },
};
