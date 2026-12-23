import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Facet, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { toadAnims } from '../../clips/monsters/toad.ts';
import { laid } from '../../clips/monsters/lie.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import { beastLeg, hideWeights, trunk } from '../beast-kit.ts';
import { lump, ROPE } from '../giants/kit.ts';

/**
 * The toad that ate the bell. The abbey's third one, to be exact: you can see its shape under the
 * skin of the throat, the rope still hangs out of the corner of the mouth, and when the animal is
 * upset, it rings.
 */
// Everything is drawn standing on straight legs; the stance lets it down by this much.
const D = 0.62;
const PLAN: BeastPlan = {
  k: 'beast', hips: [D + 0.6, -0.48], spine: [D + 0.66, 0.02], neck: [D + 0.7, 0.42], head: [D + 0.72, 0.5],
  hind: { x: 0.38, z: -0.36, a: 0.5, b: 0.52, c: 0.3, ball: 0.07, lean: 1.15, splay: 0.8, out: 0.24 },
  fore: { x: 0.4, z: 0.36, a: 0.42, b: 0.42, c: 0.14, ball: 0.07, lean: 0.16, splay: 0.75, out: 0.14 },
};
export const frogGiant: CharacterDefinition = {
  rig: planSpec(PLAN, [
    { name: 'jaw', parent: 'head', pos: [0, D + 0.6, 0.42], drive: { k: 'jaw' } }, { name: 'tongue', parent: 'head', pos: [0, D + 0.6, 0.62], drive: { k: 'stretch', len: 2.6 } },
    { name: 'sac', parent: 'chest', pos: [0, D + 0.36, 0.62], drive: { k: 'pulse', amount: 0.09, rate: 2.6 } }, { name: 'pull', parent: 'jaw', pos: [0.5, D + 0.56, 0.72], drive: { k: 'cloth', stiff: 20, lift: 0.1, back: 0, min: -0.6, max: 0.9, flutter: 0.6, wag: 0.16 } },
    { name: 'lidR', parent: 'head', pos: [-0.33, D + 1.0, 0.56], drive: { k: 'twitch', amount: 0.3, rate: 1.1 } }, { name: 'lidL', parent: 'head', pos: [0.33, D + 1.0, 0.56], drive: { k: 'twitch', amount: 0.3, rate: 1.3 } },
  ]),
  anim: laid(toadAnims({ k: 1, crouch: D, thick: 0.46, tall: 0.75 }), 0.14), height: 1.35, radius: 1.05, rim: '#e4ecc0', rimStrength: 0.8,
  muzzle: { bone: 'head', at: [0, -0.1, 0.6] }, glows: [],
  build(b) {
    const back = '#57523a', side = '#7c7347', belly = '#c3b283', wart = '#8d6a45', dark = '#3f3b2e', hide = hideWeights(b, [['hips', -0.44], ['spine', 0.05], ['spine', 0.3], ['chest', 0.6]]);
    const skin: Paint = { v: 0.12, top: 0.18, c: (f: Facet) => (f.ny < -0.15 ? belly : f.ny > 0.45 ? (f.g % 5 === 0 ? wart : back) : f.g % 11 === 0 ? dark : side) }, limb: Paint = { v: 0.12, top: 0.18, c: (f) => (f.g % 9 === 0 ? dark : side) };
    b.part('root', trunk([
      { z: -0.92, y: D + 0.5, w: 0.16, h: 0.14 }, { z: -0.74, y: D + 0.56, w: 0.42, h: 0.32 }, { z: -0.36, y: D + 0.62, w: 0.64, h: 0.47 }, { z: 0.06, y: D + 0.62, w: 0.7, h: 0.5 }, { z: 0.4, y: D + 0.64, w: 0.66, h: 0.44 }, { z: 0.62, y: D + 0.68, w: 0.5, h: 0.32 },
    ], 13), skin, hide);
    const r = mulberry32(21);
    b.part('root', join(...Array.from({ length: 26 }, (_, i) => { const z = -0.72 + r() * 1.05, a = (r() - 0.5) * 2.6, w = 0.68 * Math.sqrt(1 - ((z + 0.05) / 1.05) ** 2), h = 0.48 * Math.sqrt(1 - ((z + 0.05) / 1.1) ** 2), q = 0.04 + r() * 0.055; return lump(i, q, [1, 0.8, 1], [Math.sin(a) * w, D + 0.63 + Math.cos(a) * h, z]); })), { c: (f) => (f.ny > 0.3 ? '#a57f50' : wart), v: 0.12, top: 0.2 }, hide);
    // Poison glands behind the eyes: two saddlebags.
    b.part('chest', join(...[-1, 1].map((s) => lump(4, 1, [0.17, 0.13, 0.28], [s * 0.44, 0.2, 0.0], [0.1, s * 0.3, s * -0.5], 0.08))), { c: (f) => (f.ny > 0.2 ? '#a57f50' : wart), v: 0.12, top: 0.2 });

    // Head: a lid on a box.
    b.part('head', trunk([{ z: -0.16, y: 0.06, w: 0.5, h: 0.22 }, { z: 0.06, y: 0.08, w: 0.6, h: 0.24 }, { z: 0.26, y: 0.05, w: 0.55, h: 0.2 }, { z: 0.42, y: 0.0, w: 0.4, h: 0.14 }, { z: 0.5, y: -0.03, w: 0.22, h: 0.08 }], 13), { ...skin, c: (f) => (f.ny < -0.5 ? '#7a3540' : (skin.c as (q: Facet) => string)(f)) });
    b.part('head', join(...[-1, 1].map((s) => xf(block(0.03, 0.02, 0.03), { p: [s * 0.08, 0.05, 0.5] }))), { c: '#191418', line: 0, v: 0 });
    b.part('jaw', trunk([{ z: -0.06, y: -0.05, w: 0.5, h: 0.14, sq: 0.2 }, { z: 0.16, y: -0.06, w: 0.62, h: 0.13, sq: 0.2 }, { z: 0.36, y: -0.05, w: 0.54, h: 0.1, sq: 0.2 }, { z: 0.52, y: -0.03, w: 0.38, h: 0.07, sq: 0.2 }, { z: 0.6, y: -0.01, w: 0.2, h: 0.04 }], 13), { v: 0.1, c: (f) => (f.ny > 0.5 ? '#8c404b' : f.ny > -0.2 ? '#a8986a' : belly) });
    b.part('jaw', trunk([{ z: 0.02, y: 0.06, w: 0.3, h: 0.05 }, { z: 0.3, y: 0.06, w: 0.3, h: 0.05 }, { z: 0.46, y: 0.05, w: 0.18, h: 0.04 }], 8), { c: '#b8606a', v: 0.06, line: 0.5 });
    b.part('tongue', join(trunk([{ z: 0, y: 0, w: 0.09, h: 0.05 }, { z: 0.8, y: 0, w: 0.07, h: 0.04 }, { z: 0.88, y: 0, w: 0.14, h: 0.09 }, { z: 0.97, y: 0, w: 0.17, h: 0.1 }, { z: 1, y: 0, w: 0.08, h: 0.05 }], 7)), { c: '#d06b74', v: 0.06, top: 0.2 });
    b.sides((s, n) => {
      b.part('head', lump(6, 1, [0.19, 0.17, 0.19], [s * 0.33, 0.22, 0.04]), { c: (f) => (f.ny > 0.4 ? back : side), v: 0.1, top: 0.2 });
      b.part('head', xf(rock(mulberry32(7), 0.145, { detail: 1, cuts: 0, rough: 0 }), { p: [s * 0.365, 0.25, 0.09] }), { c: '#e29a34', glow: 0.72, v: 0, line: 0 });
      b.part('head', xf(block(0.15, 0.036, 0.03, { bev: 0.01 }), { p: [s * 0.395, 0.25, 0.228], r: [0, s * 0.42, 0] }), { c: '#17121a', v: 0, line: 0 });
      b.part(`lid${n}`, xf(block(0.36, 0.09, 0.3, { bev: 0.03, tx: 0.72, tz: 0.8 }), { p: [s * 0.02, 0.0, 0.03], r: [0.3, s * 0.3, s * -0.1] }), { c: dark, v: 0.1, top: 0.2 });
    });
    // The bell.
    const BELL = { r: [-0.34, 0, 0.2] as V3, p: [0.02, 0.0, 0.06] as V3, s: 0.98 }, bell = loft([{ y: -0.3, r: 0.33 }, { y: -0.24, r: 0.31 }, { y: -0.02, r: 0.24 }, { y: 0.16, r: 0.2 }, { y: 0.24, r: 0.11 }], { n: 12 });
    b.part('sac', xf(bell, BELL), { c: (f) => (f.g % 6 === 0 ? '#c9b98c' : f.ny < -0.3 ? '#a8966a' : '#d4c494'), v: 0.07, top: 0.12 });
    b.part('sac', xf(join(loft([{ y: -0.255, r: 0.345 }, { y: -0.225, r: 0.345 }], { n: 12 }), loft([{ y: 0.06, r: 0.245 }, { y: 0.085, r: 0.245 }], { n: 12 })), BELL), { c: '#efe0b0', v: 0.05, line: 0 });
    b.part('sac', lump(9, 1, [0.44, 0.3, 0.3], [0, 0.02, -0.16]), { c: belly, v: 0.1 });
    // And the rope.
    b.part('pull', tube([[-0.08, 0.02, -0.03], [0, 0.0, 0.05], [0.03, -0.12, 0.06], [0.02, -0.3, 0.05]], [0.03, 0.032, 0.03, 0.028], 6), ROPE);
    b.part('pull', tube([[0.02, -0.27, 0.05], [0.02, -0.33, 0.05], [0.02, -0.45, 0.05], [0.02, -0.49, 0.05]], [0.034, 0.055, 0.055, 0.03], 6), { c: PAL.crimson, v: 0.1, top: 0.2 });
    b.sides((_s, n) => {
      const paw: Paint = { c: side, v: 0.1 };
      beastLeg(b, n, false, PLAN.hind, { top: [0.26, 0.28], knee: [0.14, 0.16], hock: [0.08, 0.1], low: [0.07, 0.075], upper: limb, lower: limb, paw, foot: [0.24, 0.08, 0.3], rise: 0.12 });
      beastLeg(b, n, true, PLAN.fore, { top: [0.18, 0.2], knee: [0.11, 0.13], hock: [0.095, 0.1], low: [0.085, 0.085], upper: limb, lower: limb, paw, foot: [0.2, 0.08, 0.2], rise: 0.1 });
      // Long toes, spread.
      for (const [bone, w, l] of [[`toe${n}`, 0.17, 0.34], [`toeF${n}`, 0.13, 0.22]] as const) b.part(bone, join(...[-1, -0.35, 0.35, 1].map((x) => tube([[x * w * 0.3, -0.03, 0.04], [x * w * 0.9, -0.035, l * 0.7], [x * w * 1.2, -0.05, l]], [0.045, 0.038, 0.03], 5))), { c: '#8f8455', v: 0.1 });
    });
  },
};
