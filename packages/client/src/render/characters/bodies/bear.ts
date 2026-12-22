import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import type { CharacterDefinition } from '../body.ts';
import { bearAnims } from '../clips/fourlegs.ts';
import { eyes, horn } from '../parts.ts';
import { planSpec, type BeastPlan } from '../plans.ts';
import { beastLeg, bigHead, coat, ear, hideWeights, oldArrow, onHead, SCAR, trunk, tufts, weals } from './beast-kit.ts';

/** Old Oak Bear: so old and so rarely woken that the forest has started on its back. Moss, shelf fungus, and one hopeful sapling. */

const H = 1.1, HEAD = [1.12, 0.76] as const;
const PLAN: BeastPlan = {
  k: 'beast', hips: [0.98, -0.44], spine: [1.02, -0.04], neck: [1.08, 0.46], head: HEAD,
  hind: { x: 0.21, z: -0.48, a: 0.35, b: 0.3, c: 0.15, ball: 0.07, lean: 0.3 },
  fore: { x: 0.225, z: 0.34, a: 0.35, b: 0.33, c: 0.11, ball: 0.07, lean: 0.12 },
};
const RIG = planSpec(PLAN, [
  { name: 'jaw', parent: 'head', pos: onHead(HEAD, H, 0, -0.08, 0.08), drive: { k: 'jaw' } },
  { name: 'earR', parent: 'head', pos: onHead(HEAD, H, -0.14, 0.14, -0.02), drive: { k: 'ear', side: -1, back: 0.5 } }, { name: 'earL', parent: 'head', pos: onHead(HEAD, H, 0.14, 0.14, -0.02), drive: { k: 'ear', side: 1, back: 0.5 } },
  { name: 'tree', parent: 'spine', pos: [0.04, 1.42, 0.12], drive: { k: 'cloth', stiff: 26, lift: 0.02, back: 0, min: -0.4, max: 0.5, flutter: 0.8 } },
]);

export const bear: CharacterDefinition = {
  rig: RIG, anim: bearAnims({ k: 1.03, crouch: 0.1, thick: 0.34, tall: 0.86 }), height: 1.62, rim: '#ffe2b4', rimStrength: 0.6,
  muzzle: { bone: 'head', at: [0, -0.05, 0.34] }, glows: [],
  build(body) {
    const b = bigHead(body, H);
    const back = '#362a28', flank = '#564036', belly = '#6d5344', pale = '#a08362', dark = '#271f20';
    const hide = hideWeights(b, [['hips', -0.42], ['spine', 0.04], ['spine', 0.3], ['chest', 0.6]]), fur = coat(back, flank, belly, { up: 0.5, down: -0.6 });
    b.part('root', trunk([
      { z: -0.78, y: 0.96, w: 0.12, h: 0.16 }, { z: -0.68, y: 0.94, w: 0.29, h: 0.3 }, { z: -0.44, y: 0.93, w: 0.35, h: 0.36 }, { z: -0.12, y: 0.92, w: 0.37, h: 0.37 },
      { z: 0.16, y: 0.98, w: 0.38, h: 0.42 }, { z: 0.36, y: 1.02, w: 0.35, h: 0.42, lean: -0.1 }, { z: 0.54, y: 1.04, w: 0.27, h: 0.33, lean: -0.2 },
    ], 11), fur, hide);
    b.part('root', trunk([{ z: 0.4, y: 1.05, w: 0.31, h: 0.37 }, { z: 0.6, y: 1.08, w: 0.26, h: 0.29 }, { z: 0.78, y: 1.12, w: 0.2, h: 0.21 }], 9), fur, hideWeights(b, [['spine', 0.36], ['chest', 0.52], ['chest', 0.6], ['head', 0.8]]));
    // Shaggy edges: jowls, elbows, the seat of the pants.
    b.part('chest', tufts([[[0.2, -0.12, 0.1], [0.36, -0.28, -0.06], 0.1], [[-0.2, -0.12, 0.1], [-0.36, -0.28, -0.06], 0.1], [[0, -0.28, 0.08], [0, -0.48, -0.06], 0.12], [[0.24, 0.06, 0.04], [0.4, 0.0, -0.14], 0.09], [[-0.24, 0.06, 0.04], [-0.4, 0.0, -0.14], 0.09]]), { c: flank, v: 0.12 });
    b.part('hips', tufts([[[0.22, -0.02, -0.12], [0.3, -0.24, -0.3], 0.12], [[-0.22, -0.02, -0.12], [-0.3, -0.24, -0.3], 0.12]]), { c: back, v: 0.12 });

    // What the forest has done to him.
    const moss: Paint = { c: (f) => (f.ny > 0.5 ? '#73793f' : f.g % 3 ? '#565f36' : '#454d30'), v: 0.14, top: 0.25 }, r = mulberry32(19);
    b.part('root', join(...[[0.0, 1.38, 0.18, 0.21, 0.07], [0.2, 1.27, -0.02, 0.13, 0.05], [-0.2, 1.28, 0.05, 0.12, 0.055], [-0.03, 1.27, -0.2, 0.17, 0.055], [0.12, 1.22, -0.46, 0.12, 0.05], [-0.16, 1.22, -0.44, 0.09, 0.04]].map(([x, y, z, w, h]) => xf(rock(r, 1, { detail: 1, cuts: 0, rough: 0.12, squash: [w!, h!, w! * 0.9] }), { p: [x!, y!, z!], r: [0, r() * 3, x! * -1.6] }))), moss, hide);
    const cap: Paint = { c: (f) => (f.ny > 0.25 ? '#9a6142' : PAL.creamShade), v: 0.08, top: 0.2 };
    b.part('root', join(...[[-0.3, 1.18, -0.1, 0.1], [-0.33, 1.08, 0.0, 0.08], [-0.28, 1.2, -0.28, 0.085], [0.31, 1.16, 0.18, 0.08]].map(([x, y, z, k]) => xf(loft([{ y: -0.02, rx: k! * 0.5, rz: k! * 0.4 }, { y: 0.0, rx: k!, rz: k! * 0.75 }, { y: k! * 0.45, rx: k! * 0.5, rz: k! * 0.4 }], { n: 7 }), { p: [x!, y!, z!], r: [0, 0, -Math.sign(x!) * 0.35] }))), cap, hide);
    b.part('tree', tube([[0, -0.08, 0], [0.01, 0.1, 0], [-0.02, 0.24, 0.02], [0.01, 0.34, 0.03]], [0.022, 0.018, 0.013, 0.006], 5), { c: PAL.wood });
    b.part('tree', tube([[0, 0.12, 0], [0.09, 0.2, 0.01], [0.13, 0.27, 0]], [0.012, 0.009, 0.004], 4), { c: PAL.wood });
    b.part('tree', join(tube([[-0.01, 0.2, 0.01], [-0.09, 0.28, -0.02], [-0.11, 0.38, -0.05]], [0.011, 0.008, 0.003], 4), tube([[0.0, 0.32, 0.03], [0.05, 0.42, 0.05], [0.04, 0.52, 0.09]], [0.008, 0.006, 0.002], 4), tube([[0.12, 0.25, 0], [0.19, 0.3, 0.04], [0.21, 0.4, 0.04]], [0.008, 0.006, 0.002], 4)), { c: PAL.woodDark });
    b.part('tree', join(...[[-0.11, 0.36, -0.05, 1], [0.21, 0.37, 0.04, 3.4], [0.04, 0.5, 0.09, 5]].map(([x, y, z, a]) => xf(xf(loft([{ y: -0.1, r: 0.004 }, { y: -0.05, rx: 0.045, rz: 0.012 }, { y: 0.01, r: 0.006 }], { n: 4 }), { r: [0.3, a!, 0] }), { p: [x!, y!, z!] }))), { c: PAL.leafWarm, v: 0.14, line: 0.7 });
    // Shot at for forty years, and once by somebody with a spear.
    for (const [q, d, l] of [[[0.3, 1.16, 0.3], [0.7, 0.62, -0.3], 0.2], [[0.27, 1.12, 0.1], [0.8, 0.45, -0.4], 0.26], [[-0.28, 1.2, -0.3], [-0.6, 0.72, -0.35], 0.22]] as const) { const o = oldArrow(q, d, l); b.part('root', o.shaft, { c: PAL.woodDark }, hide); b.part('root', o.feathers, { c: '#857868', v: 0.1 }, hide); }
    b.part('root', tube([[-0.22, 1.2, 0.36], [-0.5, 1.52, 0.2]], [0.024, 0.02], 6), { c: PAL.wood, v: 0.1 }, hide);
    b.part('root', weals([0.375, 1.02, 0.02], [0.35, 0.72, -0.24], [0, 0.03, 0.09], 4, 0.017), SCAR, hide);
    b.part('root', weals([-0.37, 1.04, -0.02], [-0.365, 0.8, 0.16], [0, 0.03, 0.08], 3, 0.016), SCAR, hide);
    b.part('head', weals([-0.03, 0.17, 0.09], [-0.12, 0.0, 0.17], [0.045, 0.01, 0], 3, 0.013), SCAR);

    // Head: a dish face, a brow like a shelf, small patient eyes.
    b.part('head', trunk([{ z: -0.12, y: 0.0, w: 0.17, h: 0.17 }, { z: 0.02, y: 0.02, w: 0.205, h: 0.18 }, { z: 0.13, y: 0.0, w: 0.165, h: 0.145 }, { z: 0.19, y: -0.03, w: 0.12, h: 0.1 }], 9), coat(back, flank, belly, { up: 0.45 }));
    b.part('head', trunk([{ z: 0.14, y: -0.035, w: 0.1, h: 0.085, sq: 0.3 }, { z: 0.27, y: -0.045, w: 0.08, h: 0.066, sq: 0.35 }, { z: 0.33, y: -0.042, w: 0.068, h: 0.056, sq: 0.35 }], 8), { c: pale, v: 0.06 });
    b.part('head', xf(block(0.095, 0.06, 0.05, { bev: 0.016, tx: 0.85 }), { p: [0, -0.008, 0.335] }), { c: '#1f191c', v: 0, top: 0.35 });
    for (const s of [-1, 1]) b.part('head', xf(block(0.12, 0.04, 0.07, { bev: 0.012, tx: 0.75 }), { p: [s * 0.08, 0.1, 0.15], r: [0.35, s * 0.3, s * 0.32] }), { c: dark, v: 0.08 });
    eyes(b, [0, 0.062, 0.176], 0.08, 0.034, 0.024, { c: '#ffb95a', glow: 0.6 }, 0.35);
    const teeth: Paint = { c: PAL.cream, v: 0.02, line: 0.4 };
    b.part('head', join(...[-1, 1].map((s) => horn([[s * 0.05, -0.08, 0.28], [s * 0.052, -0.12, 0.285], [s * 0.05, -0.155, 0.275]], 0.02, 4))), teeth);
    b.part('jaw', trunk([{ z: -0.05, y: -0.02, w: 0.11, h: 0.05, sq: 0.3 }, { z: 0.12, y: -0.02, w: 0.075, h: 0.036, sq: 0.35 }, { z: 0.21, y: -0.012, w: 0.055, h: 0.026, sq: 0.35 }], 8), { c: pale, v: 0.06 });
    b.part('jaw', xf(block(0.085, 0.012, 0.18), { p: [0, 0.018, 0.09] }), { c: '#8e2f38', v: 0.04, line: 0 });
    b.part('jaw', join(...[-1, 1].map((s) => horn([[s * 0.042, 0.0, 0.18], [s * 0.046, 0.04, 0.19], [s * 0.044, 0.075, 0.18]], 0.018, 4))), teeth);

    b.sides((s, n) => {
      const e = ear(0.16, s > 0 ? 0.12 : 0.06, false), tilt = { r: [0, s * 0.35, -s * 0.35] as V3 };
      b.part(`ear${n}`, xf(e.outer, tilt), { c: back, v: 0.08 }); b.part(`ear${n}`, xf(e.inner, tilt), { c: pale, v: 0.05, line: 0 });
      const paw: Paint = { c: dark, v: 0.08 }, claw: Paint = { c: PAL.boneShade, line: 0.7 };
      beastLeg(b, n, false, PLAN.hind, { top: [0.18, 0.24], knee: [0.13, 0.15], hock: [0.09, 0.1], low: [0.088, 0.09], upper: { c: flank, v: 0.1 }, lower: { c: (f) => (f.y < -0.14 ? dark : back), v: 0.08 }, paw, claw, foot: [0.23, 0.12, 0.3], rise: 0.1 });
      beastLeg(b, n, true, PLAN.fore, { top: [0.17, 0.22], knee: [0.125, 0.14], hock: [0.105, 0.11], low: [0.1, 0.1], upper: { c: flank, v: 0.1 }, lower: { c: (f) => (f.y < -0.14 ? dark : back), v: 0.08 }, paw, claw, foot: [0.25, 0.125, 0.29], rise: 0.16 });
      b.part(`fore${n}`, tufts([[[0, -0.1, -0.08], [0, -0.26, -0.2], 0.075]]), { c: back, v: 0.1 });
    });
    b.part('hips', xf(rock(mulberry32(2), 0.09, { detail: 0, cuts: 0 }), { p: [0, 0.0, -0.36] }), { c: back, v: 0.1 });
  },
};
