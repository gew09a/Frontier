import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, fin, join, loft, rock, tube, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import type { CharacterDefinition } from '../body.ts';
import { boarAnims } from '../clips/fourlegs.ts';
import { eyes, horn } from '../parts.ts';
import { planSpec, type BeastPlan } from '../plans.ts';
import { beastLeg, bigHead, coat, ear, hideWeights, oldArrow, onHead, SCAR, trunk, tufts, weals } from './beast-kit.ts';

/** Briar boar: a wedge on short legs. Everything is shoulder and head, and half the hedge it lives in is stuck in its bristles. */

const H = 1.12, HEAD = [0.77, 0.56] as const;
const PLAN: BeastPlan = {
  k: 'beast', hips: [0.72, -0.36], spine: [0.76, -0.04], neck: [0.8, 0.34], head: HEAD,
  hind: { x: 0.15, z: -0.38, a: 0.22, b: 0.2, c: 0.15, ball: 0.045, lean: 0.24 },
  fore: { x: 0.16, z: 0.28, a: 0.22, b: 0.21, c: 0.1, ball: 0.045, lean: 0.1 },
};
const RIG = planSpec(PLAN, [
  { name: 'jaw', parent: 'head', pos: onHead(HEAD, H, 0, -0.09, 0.08), drive: { k: 'jaw' } },
  { name: 'earR', parent: 'head', pos: onHead(HEAD, H, -0.13, 0.13, 0.0), drive: { k: 'ear', side: -1, back: 0.7 } }, { name: 'earL', parent: 'head', pos: onHead(HEAD, H, 0.13, 0.13, 0.0), drive: { k: 'ear', side: 1, back: 0.7 } },
  { name: 'tail0', parent: 'hips', pos: [0, 0.86, -0.62], drive: { k: 'cloth', stiff: 70, lift: -0.16, back: 0.35, min: -1.7, max: 1.4, wag: 0.5, flutter: 2 } },
]);

export const boar: CharacterDefinition = {
  rig: RIG, anim: boarAnims({ k: 0.74, crouch: 0.07, thick: 0.25, tall: 0.62 }), height: 1.22, rim: '#ffe0b8', rimStrength: 0.6,
  muzzle: { bone: 'head', at: [0, -0.05, 0.42] }, glows: [],
  build(body) {
    const b = bigHead(body, H);
    const back = '#40302c', flank = '#6b4a3c', belly = '#8d6d55', bristle: Paint = { c: '#38282a', v: 0.14, top: 0.2 }, snout = '#a8756a';
    const hide = hideWeights(b, [['hips', -0.34], ['spine', 0.02], ['spine', 0.24], ['chest', 0.46]]), fur = coat(back, flank, belly, { up: 0.5, down: -0.6 });
    // Barrel that climbs all the way from the tail to a hump over the shoulders.
    b.part('root', trunk([
      { z: -0.64, y: 0.72, w: 0.09, h: 0.12 }, { z: -0.54, y: 0.7, w: 0.2, h: 0.22 }, { z: -0.32, y: 0.69, w: 0.245, h: 0.26 }, { z: -0.06, y: 0.7, w: 0.265, h: 0.29 },
      { z: 0.18, y: 0.76, w: 0.28, h: 0.35 }, { z: 0.36, y: 0.79, w: 0.25, h: 0.34, lean: -0.1 }, { z: 0.5, y: 0.78, w: 0.2, h: 0.27, lean: -0.15 },
    ], 10), fur, hide);
    b.part('root', trunk([{ z: 0.34, y: 0.79, w: 0.235, h: 0.31 }, { z: 0.5, y: 0.78, w: 0.215, h: 0.25 }, { z: 0.62, y: 0.77, w: 0.18, h: 0.2 }], 9), fur, hideWeights(b, [['spine', 0.3], ['chest', 0.42], ['chest', 0.48], ['head', 0.62]]));

    // Bristle crest from between the ears to the small of the back: the outline everybody learns to respect.
    const crest: V3[] = [], tip: V3[] = [];
    for (let i = 0; i <= 9; i++) { const t = i / 9, z = 0.5 - t * 0.9, y = 1.02 + 0.09 * Math.sin(Math.min(1, t * 1.8) * Math.PI) - t * 0.13; crest.push([0, y - 0.04, z]); tip.push([0, y + (0.2 - 0.12 * t) * (i % 2 ? 1 : 0.66), z - 0.1 - 0.05 * t]); }
    b.part('root', fin(crest, tip, 0.055, 0.006), bristle, hide);
    b.part('root', tufts(Array.from({ length: 6 }, (_, i) => { const s = i % 2 ? 1 : -1, z = 0.46 - Math.floor(i / 2) * 0.17; return [[s * 0.09, 1.0, z], [s * 0.2, 1.13, z - 0.2], 0.06] as const; })), bristle, hide);
    // Beard under the throat.
    b.part('chest', tufts([[[0, -0.27, 0.1], [0, -0.42, 0.0], 0.07], [[0.08, -0.26, 0.04], [0.11, -0.38, -0.06], 0.055], [[-0.08, -0.26, 0.04], [-0.11, -0.38, -0.06], 0.055]]), bristle);

    // The hedge it lives in, grown into the bristles: thorns mostly, and the last leaves of the year.
    const thorn: Paint = { c: '#5f5138', v: 0.1 }, leaf: Paint = { c: (f) => (f.g % 2 ? '#7a7a3e' : '#5a6436'), v: 0.12, line: 0.7 };
    const vines: V3[][] = [[[-0.27, 0.78, 0.34], [-0.23, 0.99, 0.26], [-0.1, 1.09, 0.12], [0.06, 1.08, 0.02], [0.2, 0.98, -0.1], [0.265, 0.78, -0.14]], [[0.26, 0.86, 0.36], [0.16, 1.05, 0.22], [0.0, 1.1, 0.24], [-0.13, 1.03, -0.02], [-0.22, 0.92, -0.2]]];
    for (const [j, v] of vines.entries()) {
      b.part('root', tube(v, v.map((_, i) => (i === 0 || i === v.length - 1 ? 0.008 : 0.024)), 5), thorn, hide);
      b.part('root', join(...v.slice(1, -1).flatMap((p, i) => [horn([p, [p[0] * 1.1, p[1] + 0.05, p[2] + 0.02], [p[0] * 1.3, p[1] + 0.11, p[2] + (i % 2 ? 0.05 : -0.04)]], 0.018, 4), horn([p, [p[0] * 1.15, p[1] - 0.01, p[2] - 0.03], [p[0] * 1.42, p[1] + 0.01, p[2] - 0.06]], 0.015, 4)])), thorn, hide);
      b.part('root', join(...v.slice(1).filter((_, i) => i % 2 === j).map((p, i) => xf(xf(loft([{ y: 0, r: 0.008 }, { y: 0.055, rx: 0.05, rz: 0.012 }, { y: 0.14, r: 0.003 }], { n: 4 }), { r: [0.8, j * 2 + i * 2.1, 0] }), { p: [p[0], p[1] + 0.005, p[2]] }))), leaf, hide);
    }
    // Not the first hunt it walks away from.
    const shot = oldArrow([-0.22, 0.92, 0.06], [-0.62, 0.7, -0.35]);
    b.part('root', shot.shaft, { c: PAL.woodDark }, hide); b.part('root', shot.feathers, { c: '#8c7f70', v: 0.1 }, hide);
    b.part('root', weals([0.262, 0.86, 0.16], [0.272, 0.62, -0.08], [0, 0.03, 0.065]), SCAR, hide);
    b.part('root', weals([-0.25, 0.8, -0.22], [-0.245, 0.62, -0.36], [0, 0.03, 0.055], 2), SCAR, hide);

    // Head: a wedge, wider than it is high, ending in a plate made for digging.
    b.part('head', trunk([{ z: -0.1, y: 0.02, w: 0.17, h: 0.18 }, { z: 0.03, y: 0.03, w: 0.175, h: 0.17 }, { z: 0.17, y: -0.01, w: 0.13, h: 0.13, sq: 0.2 }, { z: 0.31, y: -0.05, w: 0.085, h: 0.088, sq: 0.35 }, { z: 0.38, y: -0.06, w: 0.08, h: 0.08, sq: 0.35 }], 9), coat(back, flank, '#5b4036', { up: 0.4 }));
    b.part('head', trunk([{ z: 0.36, y: -0.055, w: 0.09, h: 0.088, sq: 0.25 }, { z: 0.415, y: -0.052, w: 0.1, h: 0.096, sq: 0.25, lean: 0.12 }], 9), { c: snout, v: 0.05 });
    for (const s of [-1, 1]) {
      b.part('head', xf(block(0.026, 0.04, 0.012), { p: [s * 0.036, -0.05, 0.423], r: [0.1, 0, s * 0.3] }), { c: '#5d2f2c', v: 0, line: 0 });
      b.part('head', xf(block(0.12, 0.05, 0.08, { bev: 0.015, tx: 0.75 }), { p: [s * 0.09, 0.125, 0.12], r: [0.5, s * 0.3, s * 0.42] }), { c: '#35282a', v: 0.08 });
      b.part('head', tufts([[[s * 0.15, 0.02, 0.02], [s * 0.25, -0.06, -0.12], 0.06], [[s * 0.14, -0.06, 0.04], [s * 0.21, -0.17, -0.08], 0.055]]), { c: flank, v: 0.1 });
      // Tusks curl out and up past the snout: lower pair long, upper pair short.
      b.part('jaw', horn([[s * 0.075, 0.02, 0.19], [s * 0.135, 0.03, 0.235], [s * 0.165, 0.11, 0.24], [s * 0.15, 0.2, 0.21]], 0.034, 6), { c: (f) => (f.y > 0.13 ? PAL.cream : PAL.bone), v: 0.05, top: 0.2 });
      b.part('head', horn([[s * 0.085, -0.08, 0.24], [s * 0.125, -0.07, 0.265], [s * 0.13, 0.0, 0.27]], 0.022, 5), { c: PAL.boneShade, v: 0.05 });
    }
    eyes(b, [0, 0.075, 0.165], 0.093, 0.04, 0.026, { c: '#ff9a3a', glow: 0.8 }, 0.45);
    b.part('jaw', trunk([{ z: -0.06, y: 0.0, w: 0.115, h: 0.055, sq: 0.3 }, { z: 0.12, y: -0.005, w: 0.08, h: 0.04, sq: 0.35 }, { z: 0.26, y: 0.005, w: 0.055, h: 0.028, sq: 0.35 }], 8), { c: '#5b4036', v: 0.07 });
    b.part('jaw', xf(block(0.09, 0.012, 0.2), { p: [0, 0.038, 0.12] }), { c: '#8e2f38', v: 0.04, line: 0 });

    // Foam at the lips.
    b.part('jaw', join(...[-1, 1].flatMap((s) => [[0.07, 0.015, 0.16, 0.022], [0.06, -0.005, 0.22, 0.018], [0.075, -0.03, 0.1, 0.016]].map(([x, y, z, r], i) => xf(rock(mulberry32(i + 3), r!, { detail: 0, cuts: 0 }), { p: [s * x!, y!, z!] })))), { c: '#d9d2bd', v: 0.04, line: 0.4 });

    b.sides((s, n) => {
      const e = ear(0.13, s < 0 ? 0.16 : 0.09, true), tilt = { r: [0.1, s * 0.4, -s * 0.7] as V3 };
      b.part(`ear${n}`, xf(e.outer, tilt), { c: back, v: 0.08 }); b.part(`ear${n}`, xf(e.inner, tilt), { c: '#b0705c', v: 0.05, line: 0 });
      const hoof: Paint = { c: '#33272b', v: 0.08, top: 0.25 }, sock = '#382a2a';
      beastLeg(b, n, false, PLAN.hind, { top: [0.125, 0.18], knee: [0.075, 0.09], hock: [0.045, 0.055], low: [0.04, 0.044], upper: { c: flank, v: 0.09 }, lower: { c: (f) => (f.y < -0.08 ? sock : '#573d33'), v: 0.08 }, paw: hoof, foot: [0.12, 0.07, 0.12], hoof: true, rise: 0.05 });
      beastLeg(b, n, true, PLAN.fore, { top: [0.12, 0.17], knee: [0.075, 0.085], hock: [0.05, 0.055], low: [0.044, 0.046], upper: { c: flank, v: 0.09 }, lower: { c: (f) => (f.y < -0.08 ? sock : '#573d33'), v: 0.08 }, paw: hoof, foot: [0.125, 0.07, 0.125], hoof: true, rise: 0.1 });
    });
    b.part('tail0', tube([[0, 0.02, 0], [0, -0.12, 0], [0.01, -0.22, 0]], [0.022, 0.017, 0.013], 5), { c: flank });
    b.part('tail0', loft([{ y: -0.36, r: 0.004 }, { y: -0.27, rx: 0.036, rz: 0.03 }, { y: -0.19, r: 0.014 }], { n: 5 }), bristle);
  },
};
