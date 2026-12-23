import { mulberry32 } from '@frontier/shared';
import { join, loft, rock, tube, xf, type Paint } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { dragonAnims } from '../../clips/dragon.ts';
import { horn } from '../../parts.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import type { FlightStyle } from '../../wings/style.ts';
import { beastLeg } from '../beast-kit.ts';
import { spineJoints, talons } from '../dragons/build.ts';
import { along, hide, serpent, type Station } from '../dragons/skin.ts';
import { plumeWing, ruff } from './plume.ts';

/**
 * Marchwing. The clans of the Highmarch say an owl and a snow cat once shared a cave for a winter.
 * Horned owl before, mountain cat behind, a tail as long as the rest of it, and not a sound from
 * either half until it is on you.
 */
const HEAD: readonly [number, number] = [1.58, 1.02];
const PLAN: BeastPlan = {
  k: 'beast', hips: [1.12, -0.64], spine: [1.14, -0.12], neck: [1.3, 0.62], head: HEAD,
  hind: { x: 0.2, z: -0.68, a: 0.42, b: 0.4, c: 0.3, ball: 0.07, lean: 0.45 }, fore: { x: 0.23, z: 0.42, a: 0.4, b: 0.46, c: 0.18, ball: 0.07, lean: 0.12 },
  flyer: {
    neck: [[1.46, 0.84]], tail: [[1.12, -0.98], [1.09, -1.32], [1.05, -1.66], [1.01, -2.0], [0.97, -2.34], [0.94, -2.76]],
    wing: { at: [0.22, 1.46, 0.24], elbow: [0.54, -0.28], wrist: [0.68, 0.4], fingers: [[1.7, -0.35], [1.5, -1.0], [0.98, -1.35], [0.2, -1.25]], knee: 0.55, feathered: true },
  },
};
const FLIGHT: FlightStyle = {
  rate: 1.2, amp: 0.84, glide: 11, rear: 0.62, heave: 0.12, rise: 0.12, tuck: [0.4, -0.45], dangle: 0.6, centre: [1.18, -0.08],
  fold: { arm: [0.42, 0.06, -0.9], fore: [0.12, 0.12, 0.98], hand: [0.0, 0.02, -1], face: [0.98, 0.2, 0.02], fan: 0.03 }, tail: [-0.3, -0.05, 0.16, 0.22, 0.22], whip: 34, girth: [0.12, 0.07],
};
const BACK: readonly Station[] = [
  { z: -2.76, y: 0.94, w: 0.075, h: 0.075 }, { z: -2.55, y: 0.955, w: 0.105, h: 0.105 }, { z: -2.2, y: 0.985, w: 0.098, h: 0.098 }, { z: -1.8, y: 1.03, w: 0.085, h: 0.088 }, { z: -1.4, y: 1.08, w: 0.08, h: 0.085 }, { z: -1.1, y: 1.11, w: 0.095, h: 0.105 }, { z: -0.94, y: 1.12, w: 0.17, h: 0.2 }, { z: -0.68, y: 1.12, w: 0.235, h: 0.27 },
  { z: -0.36, y: 1.14, w: 0.2, h: 0.215 }, { z: -0.04, y: 1.16, w: 0.22, h: 0.26 }, { z: 0.3, y: 1.2, w: 0.27, h: 0.33 }, { z: 0.56, y: 1.28, w: 0.255, h: 0.31 }, { z: 0.76, y: 1.4, w: 0.205, h: 0.24 }, { z: 0.92, y: 1.52, w: 0.18, h: 0.19 }, { z: 1.04, y: 1.6, w: 0.17, h: 0.16 },
];
export const marchwing: CharacterDefinition = {
  rig: planSpec(PLAN, [
    { name: 'jaw', parent: 'head', pos: [0, HEAD[0] - 0.05, HEAD[1] + 0.14], drive: { k: 'jaw' } }, { name: 'glowM', parent: 'head', pos: [0, HEAD[0], HEAD[1] + 0.3], drive: { k: 'glow' } },
    { name: 'earR', parent: 'head', pos: [-0.12, HEAD[0] + 0.17, HEAD[1]], drive: { k: 'ear', side: -1, back: 0.9 } }, { name: 'earL', parent: 'head', pos: [0.12, HEAD[0] + 0.17, HEAD[1]], drive: { k: 'ear', side: 1, back: 0.9 } },
  ]),
  anim: { ...dragonAnims({ k: 0.72, crouch: 0.15, thick: 0.28, tall: 1.12, slow: 0.95, neck: { s: 0.12, lift: 0.06 }, paws: true }, FLIGHT, { flinch: 0.6, beast: { trot: 0.8, gallop: 1.5, flex: 1.0, roll: 1.4 } }) },
  size: 1.25, height: 1.98, radius: 0.85, reach: 2.2, rim: '#eef2ff', rimStrength: 0.85, glows: ['glowM'], muzzle: { bone: 'head', at: [0, 0, 0.32] },
  build(b) {
    const N = 10, w = along(b, spineJoints(PLAN)), snow = '#d9d6cc', grey = '#a39f9c', dark = '#4a4650', gold = '#c9a468';
    // Cat behind: pale, with broken rings; the tail is ringed to the end.
    b.part('root', serpent(BACK, N), hide(N, grey, '#c4c0b6', '#eeeadf', { shade: '#d2cec3', at: [0.34, 0.74], v: 0.08, mark: (f, r) => { const ring = Math.floor(f.g / N); return ring < 5 ? (ring % 2 ? dark : snow) : r < 0.62 && r > 0.12 && (f.g * 7) % 5 === 0 && f.z < 0.2 ? dark : null; } }), w);
    b.part('root', join(...Array.from({ length: 14 }, (_, i) => { const z = -0.86 + i * 0.075, s = BACK.find((q) => q.z > z)!, a = (0.45 + ((i * 7) % 5) * 0.2) * (i % 2 ? 1 : -1); return xf(rock(mulberry32(i), 0.045, { detail: 0, cuts: 0, squash: [1, 0.35, 0.8] }), { p: [Math.sin(a) * s.w * 0.97, s.y + Math.cos(a) * s.h * 0.95, z], r: [0, 0, -a] }); })), { c: dark, v: 0.1, line: 0 }, w);
    // Owl before: a cape of feathers from the face down over the forelegs.
    const plume: Paint = { v: 0.12, top: 0.18, c: (f) => (f.g % 5 === 0 ? dark : f.g % 5 < 3 ? '#b8a88c' : '#d8ccb2') };
    b.part('root', join(...[[0.2, 0.13], [0.38, 0.14], [0.55, 0.13], [0.7, 0.12]].map(([z, k], j) => { const s = BACK.find((q) => q.z >= z!)!; return join(...Array.from({ length: 13 }, (_, i) => { const a = ((i + (j % 2) * 0.5) / 13) * Math.PI * 2, x = Math.sin(a), y = Math.cos(a); return tube([[x * s.w * 0.92, s.y + y * s.h * 0.92, z!], [x * (s.w + 0.05), s.y + y * (s.h + 0.05) - 0.03, z! - k! * 0.9], [x * (s.w + 0.045), s.y + y * (s.h + 0.03) - 0.05, z! - k! * 2.0]], [k! * 0.4, k! * 0.46, 0.003], 4, 0.5); })); })), plume, w);
    // Face: two dishes, a hook between them, and horns that are only feathers.
    b.part('head', loft([{ y: -0.14, rx: 0.12, rz: 0.13, z: 0.02 }, { y: -0.02, rx: 0.2, rz: 0.19, z: 0.02 }, { y: 0.1, rx: 0.215, rz: 0.2, z: 0.02 }, { y: 0.2, rx: 0.17, rz: 0.17, z: 0.0 }, { y: 0.26, rx: 0.08, rz: 0.09, z: -0.01 }], { n: 10 }), { v: 0.1, top: 0.16, c: (f) => (f.g % 6 === 1 ? dark : '#b8a88c') });
    b.sides((d, n) => {
      const dish = (r: number, z: number, p: Paint) => b.part('head', b.mir(d, xf(loft([{ y: 0, r }, { y: 0.03, r: r * 0.5 }], { n: 11 }), { r: [Math.PI / 2 + 0.08, 0.32, 0], p: [0.092, 0.04, z] })), p);
      dish(0.135, 0.168, { c: dark, v: 0.08 }); dish(0.118, 0.182, { v: 0.05, top: 0.05, c: (f) => (f.g % 11 % 2 ? '#e8e2d2' : '#d8ccb2') });
      b.part('head', b.mir(d, xf(rock(mulberry32(3), 0.05, { detail: 1, cuts: 0, rough: 0, squash: [1, 1, 0.5] }), { p: [0.093, 0.05, 0.212], r: [0, 0.3, 0] })), { c: '#ffb03a', glow: 0.9, v: 0, top: 0, line: 0.4 }); b.part('head', b.mir(d, xf(rock(mulberry32(3), 0.026, { detail: 0, cuts: 0, rough: 0, squash: [1, 1, 0.5] }), { p: [0.096, 0.05, 0.236], r: [0, 0.3, 0] })), { c: '#17131a', v: 0, line: 0 });
      b.part('head', b.mir(d, horn([[0.02, 0.08, 0.235], [0.09, 0.135, 0.22], [0.2, 0.2, 0.12]], 0.036, 5)), { c: '#efe9da', v: 0.06, top: 0.1 });
      b.part(`ear${n}`, b.mir(d, join(tube([[0, -0.06, 0.06], [0.04, 0.1, 0.0], [0.11, 0.3, -0.08]], [0.05, 0.05, 0.002], 4, 0.5), tube([[-0.03, -0.06, 0.05], [0.0, 0.07, -0.01], [0.04, 0.2, -0.08]], [0.04, 0.04, 0.002], 4, 0.5))), { v: 0.1, top: 0.18, c: (f) => (f.g % 3 ? dark : gold) });
      // Forelegs: feathered to the wrist, then all talon. Hind ones a cat's.
      beastLeg(b, n, true, PLAN.fore, { top: [0.13, 0.17], knee: [0.09, 0.1], hock: [0.05, 0.055], low: [0.046, 0.052], upper: plume, lower: { c: '#c9a468', v: 0.1, top: 0.18 }, paw: { c: '#c9a468', v: 0.1 }, foot: [0.12, 0.09, 0.14], rise: 0.14 });
      b.part(`arm${n}`, ruff(7, [0.07, 0.1], -0.26, 0.2, 0.06, { drop: 1, out: 0.3 }), plume); b.part(`fore${n}`, ruff(6, [0.05, 0.07], -0.05, 0.18, 0.05, { drop: 1, out: 0.3 }), plume);
      talons(b, `toeF${n}`, 0.9, -PLAN.fore.ball, { c: '#c9a468', v: 0.1 }, { c: '#26222a', v: 0.05, top: 0.3 }, [-0.55, 0, 0.55]);
      const fur: Paint = { v: 0.09, top: 0.16, c: (f) => (f.g % 7 === 3 ? dark : '#cbc7bc') };
      beastLeg(b, n, false, PLAN.hind, { top: [0.13, 0.22], knee: [0.08, 0.105], hock: [0.048, 0.062], low: [0.05, 0.055], upper: fur, lower: fur, paw: { c: '#e4e0d4', v: 0.06 }, claw: { c: '#26222a', line: 0.6 }, foot: [0.18, 0.1, 0.22], rise: 0.12 });
      plumeWing(b, d, n, PLAN.flyer!, { quill: '#cbbfa6', tip: '#4a4650', bar: '#6b6266', coverts: ['#b8a88c', '#ded4bd'], under: '#efe9da', arm: plume, thick: [0.105, 0.078, 0.052], flank: [[0.2, 1.42, 0.06], [0.18, 1.3, -0.42]], width: 0.1, count: 9 });
    });
    const beak: Paint = { c: '#3b353e', v: 0.06, top: 0.28 };
    b.part('head', horn([[0, 0.08, 0.2], [0, 0.03, 0.275], [0, -0.06, 0.27], [0, -0.11, 0.235]], 0.05, 6), beak); b.part('jaw', horn([[0, 0.0, 0.04], [0, -0.02, 0.09], [0, -0.06, 0.09]], 0.032, 5), beak);
  },
};
