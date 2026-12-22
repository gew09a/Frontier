import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../body.ts';
import { spiderAnims } from '../clips/spider.ts';
import { horn } from '../parts.ts';
import { planSpec, type CrawlerPlan } from '../plans.ts';
import type { ExtraBone } from '../rig.ts';
import { oldArrow, trunk, tufts } from './beast-kit.ts';

/** Webwood spiders: a low body slung between knees that stand higher than itself. The legs are the silhouette, the abdomen the warning. */

const plan = (reach: number, thick: number): CrawlerPlan => ({
  k: 'crawler', body: [0.5, 0.05], abdomen: [0.54, -0.2], head: [0.48, 0.28],
  legs: [
    { x: 0.13, y: 0.52, z: 0.2, yaw: 0.5, reach: 0.78 * reach, a: 0.42 * thick, b: 0.42 * thick, c: 0.36 },
    { x: 0.17, y: 0.52, z: 0.1, yaw: 1.12, reach: 0.68 * reach, a: 0.38 * thick, b: 0.38 * thick, c: 0.33 },
    { x: 0.17, y: 0.52, z: -0.01, yaw: 1.82, reach: 0.68 * reach, a: 0.38 * thick, b: 0.38 * thick, c: 0.33 },
    { x: 0.13, y: 0.52, z: -0.1, yaw: 2.55, reach: 0.82 * reach, a: 0.43 * thick, b: 0.43 * thick, c: 0.37 },
  ],
});
const MOUTH: ExtraBone[] = [
  { name: 'fang', parent: 'head', pos: [0, 0.44, 0.38], drive: { k: 'jaw' } },
  { name: 'palpR', parent: 'head', pos: [-0.09, 0.44, 0.34], drive: { k: 'twitch', amount: 0.7, rate: 1.9 } }, { name: 'palpL', parent: 'head', pos: [0.09, 0.44, 0.34], drive: { k: 'twitch', amount: 0.7, rate: 2.3 } },
];

interface Shell { shell: string; dark: string; joint: string; band: string; eye: string; belly: string; leg: number }

/** Legs, breast, head: common to all of them. */
function chassis(b: Body, p: CrawlerPlan, c: Shell): void {
  const shell: Paint = { c: c.shell, v: 0.12, top: 0.28 }, dark: Paint = { c: c.dark, v: 0.1, top: 0.2 }, w = c.leg;
  b.part('hips', trunk([{ z: -0.2, y: 0.0, w: 0.09, h: 0.08 }, { z: -0.08, y: 0.03, w: 0.18, h: 0.13 }, { z: 0.08, y: 0.04, w: 0.19, h: 0.13 }, { z: 0.2, y: 0.02, w: 0.13, h: 0.1 }], 9), { ...shell, c: (f) => (f.ny < -0.3 ? c.dark : c.shell) });
  // A cracked shield on the back: one groove down the middle and three to each side.
  b.part('hips', join(...[-1, 0, 1].flatMap((i) => [-1, 1].map((s) => tube([[0, 0.165, 0.02 + i * 0.03], [s * 0.1, 0.15, i * 0.09], [s * 0.165, 0.09, i * 0.13]], [0.006, 0.011, 0.004], 4)))), { c: c.dark, line: 0 });
  b.part('head', trunk([{ z: -0.08, y: 0.02, w: 0.12, h: 0.09 }, { z: 0.05, y: 0.02, w: 0.13, h: 0.1 }, { z: 0.13, y: -0.005, w: 0.095, h: 0.075 }], 8), shell);
  // Eight eyes, two of them big enough to be looked at by.
  const eye: Paint = { c: c.eye, glow: 0.9, v: 0, top: 0, line: 0 };
  b.part('head', join(...[-1, 1].flatMap((s) => ([[0.042, 0.05, 0.136, 0.032], [0.088, 0.06, 0.1, 0.021], [0.035, 0.1, 0.105, 0.018], [0.085, 0.02, 0.12, 0.016]] as const).map(([x, y, z, r]) => xf(rock(mulberry32(3), r, { detail: 0, cuts: 0, rough: 0 }), { p: [s * x, y, z] })))), eye);
  for (const s of [-1, 1]) {
    b.part('fang', xf(loft([{ y: -0.1, rx: 0.028, rz: 0.03 }, { y: 0.0, rx: 0.046, rz: 0.05 }, { y: 0.05, rx: 0.03, rz: 0.03 }], { n: 6 }), { p: [s * 0.045, 0, 0.02], r: [-0.3, 0, 0] }), dark);
    b.part('fang', horn([[s * 0.045, -0.08, 0.05], [s * 0.05, -0.17, 0.07], [s * 0.035, -0.25, 0.02]], 0.026, 5), { c: (f) => (f.y < -0.2 ? '#8fbf4a' : '#1d171c'), v: 0.05, top: 0.3 });
    const n = s < 0 ? 'R' : 'L';
    b.part(`palp${n}`, join(tube([[0, 0, 0], [s * 0.04, 0.02, 0.1], [s * 0.03, -0.1, 0.17]], [0.024, 0.022, 0.014], 5)), { c: c.joint, v: 0.1 });
  }
  p.legs.forEach((l, j) => {
    for (const n of ['R', 'L'] as const) {
      const at = (i: number) => `l${j}${n}${i}`, k = j === 0 ? 1.12 : 1;
      // Thigh swells away from the body, shin tapers, the last link is a spike: thick, thin, needle.
      b.part(at(0), loft([{ y: -l.a - 0.02, r: 0.03 * w * k }, { y: -l.a * 0.8, r: 0.05 * w * k }, { y: -l.a * 0.4, r: 0.056 * w * k }, { y: 0.02, r: 0.036 * w }], { n: 6 }), { c: (f) => (f.y < -l.a * 0.82 ? c.joint : c.shell), v: 0.12, top: 0.2 });
      b.part(at(1), loft([{ y: -l.b - 0.01, r: 0.024 * w }, { y: -l.b * 0.6, r: 0.036 * w * k }, { y: -l.b * 0.12, r: 0.046 * w * k }, { y: 0.045, r: 0.03 * w }], { n: 6 }), { c: (f) => (f.y > -l.b * 0.3 && f.y < -0.02 ? c.band : f.y > -0.02 ? c.joint : c.shell), v: 0.12, top: 0.15 });
      b.part(at(2), loft([{ y: -l.c, r: 0.003 }, { y: -l.c * 0.6, r: 0.018 * w }, { y: 0.02, r: 0.028 * w }], { n: 5 }), { c: (f) => (f.y > -l.c * 0.45 ? c.band : c.dark), v: 0.1 });
      // Bristles, on the outer side only: enough to look unpleasant.
      b.part(at(1), tufts([[[0, -l.b * 0.3, 0.03 * w], [0, -l.b * 0.42, 0.1 * w], 0.013], [[0, -l.b * 0.6, 0.025 * w], [0, -l.b * 0.74, 0.085 * w], 0.011]], 3), dark);
    }
  });
}

const spinnerPlan = plan(1, 1.16);
export const spinner: CharacterDefinition = {
  rig: planSpec(spinnerPlan, MOUTH), anim: spiderAnims(0.8, { down: 0.82 }), height: 1.02, rim: '#e6e0ff', rimStrength: 0.75,
  muzzle: { bone: 'spine', at: [0, 0.05, -0.5] }, glows: [],
  build(b) {
    const c: Shell = { shell: '#4a4048', dark: '#2b2329', joint: '#6d5a58', band: '#8a7a68', eye: '#c8f06a', belly: '#6a5b62', leg: 1 };
    chassis(b, spinnerPlan, c);
    // Abdomen like a badly tied sack, with a pale mark that could be a skull if you are nervous.
    b.part('spine', trunk([{ z: 0.02, y: 0, w: 0.07, h: 0.07 }, { z: -0.1, y: 0.05, w: 0.2, h: 0.17 }, { z: -0.28, y: 0.09, w: 0.28, h: 0.235 }, { z: -0.44, y: 0.07, w: 0.22, h: 0.19 }, { z: -0.55, y: 0.01, w: 0.09, h: 0.085 }].reverse(), 9), { v: 0.14, top: 0.26, c: (f) => (f.ny < -0.35 ? c.belly : c.shell) });
    const mark: Paint = { c: '#b9ad94', v: 0.08, line: 0 };
    b.part('spine', join(xf(rock(mulberry32(2), 0.1, { detail: 0, cuts: 0, squash: [0.95, 0.24, 0.8] }), { p: [0, 0.3, -0.24] }), xf(block(0.075, 0.03, 0.12, { bev: 0.01 }), { p: [0, 0.292, -0.36], r: [-0.22, 0, 0] })), mark);
    b.part('spine', join(...[-1, 1].map((s) => xf(rock(mulberry32(6), 0.03, { detail: 0, cuts: 0, squash: [1, 0.5, 1.1] }), { p: [s * 0.04, 0.326, -0.22] }))), { c: c.dark, line: 0 });
    b.part('spine', tufts([[[0.12, 0.24, -0.16], [0.2, 0.35, -0.3], 0.03], [[-0.12, 0.24, -0.16], [-0.2, 0.35, -0.3], 0.03], [[0.18, 0.2, -0.32], [0.28, 0.28, -0.46], 0.03], [[-0.18, 0.2, -0.32], [-0.28, 0.28, -0.46], 0.03], [[0, 0.24, -0.44], [0, 0.32, -0.6], 0.03]]), { c: c.dark, v: 0.1 });
    b.part('spine', join(...[-1, 1].map((s) => horn([[s * 0.03, 0, -0.53], [s * 0.045, -0.02, -0.6], [s * 0.04, -0.05, -0.65]], 0.024, 4))), { c: c.joint });
  },
};

const lingPlan = plan(1.1, 1.24);
export const spiderling: CharacterDefinition = {
  rig: planSpec(lingPlan, MOUTH), anim: spiderAnims(0.85, { down: 0.7, small: true }), height: 1.0, rim: '#f2efe0', rimStrength: 0.8,
  muzzle: { bone: 'head', at: [0, 0, 0.15] }, glows: [],
  build(b) {
    // Fresh from the egg: pale, half see-through, all legs, still trailing silk.
    const c: Shell = { shell: '#b3a493', dark: '#6d5c58', joint: '#8b5f5a', band: '#d8cdb8', eye: '#ff7a5a', belly: '#c9b9a4', leg: 1.18 };
    chassis(b, lingPlan, c);
    b.part('spine', trunk([{ z: 0.02, y: 0, w: 0.06, h: 0.06 }, { z: -0.12, y: 0.03, w: 0.18, h: 0.16 }, { z: -0.28, y: 0.03, w: 0.19, h: 0.17 }, { z: -0.4, y: 0, w: 0.07, h: 0.07 }].reverse(), 8), { v: 0.12, top: 0.22, c: (f) => (f.g % 5 === 0 ? c.joint : c.belly) });
    b.part('spine', tufts([[[0.08, 0.12, -0.3], [0.12, 0.2, -0.6], 0.022], [[-0.06, 0.1, -0.34], [-0.12, 0.1, -0.66], 0.02]], 3), { c: '#e4dfd2', v: 0.04, line: 0.4 });
  },
};

const motherPlan = plan(1, 1.2);
/** Every part of her is somebody's supper, or was. */
export const silkmother: CharacterDefinition = {
  rig: planSpec(motherPlan, [
    ...MOUTH,
    ...([[0.2, 0.3, 0], [-0.22, 0.26, 2], [0.02, 0.42, 4]] as const).map(([x, y, o], i): ExtraBone => ({ name: `egg${i}`, parent: 'spine', pos: [x, 0.54 + y, -0.44 - o * 0.03], drive: { k: 'twitch', amount: 0.22, rate: 1.3 + i * 0.4 } })),
    { name: 'silk0', parent: 'spine', pos: [0.2, 0.44, -0.66], drive: { k: 'cloth', stiff: 20, lift: 0.1, back: 0.1, min: -0.3, max: 1.1, flutter: 1.6 } }, { name: 'silk1', parent: 'spine', pos: [-0.16, 0.42, -0.72], drive: { k: 'cloth', stiff: 16, lift: 0.12, back: 0.14, min: -0.3, max: 1.1, flutter: 1.8 } },
  ]),
  anim: spiderAnims(0.82, { down: 1.14, heavy: true }), height: 1.12, rim: '#dfe8ff', rimStrength: 1,
  muzzle: { bone: 'head', at: [0, -0.02, 0.2] }, castMuzzle: { bone: 'head', at: [0, 0, 0.24] }, glows: [],
  build(b) {
    const c: Shell = { shell: '#a39a92', dark: '#4a4149', joint: '#6b4a4c', band: '#cbc1b0', eye: '#d6ff7a', belly: '#8d8078', leg: 1.12 }, silk: Paint = { c: '#e2ddd0', v: 0.05, top: 0.14, line: 0.6 };
    chassis(b, motherPlan, c);
    // Crown of eyes: a third row nobody else has, set in a ridge of horn.
    b.part('head', join(...[-0.1, -0.05, 0, 0.05, 0.1].map((x, i) => horn([[x, 0.1, 0.04], [x * 1.3, 0.17, 0.02], [x * 1.7, 0.25 - Math.abs(i - 2) * 0.03, -0.04]], 0.024, 4))), { c: c.dark, v: 0.1, top: 0.3 });
    // Swollen, veined abdomen: three times what the legs were built for.
    b.part('spine', trunk([{ z: 0.02, y: 0.02, w: 0.09, h: 0.09 }, { z: -0.1, y: 0.1, w: 0.27, h: 0.24 }, { z: -0.32, y: 0.17, w: 0.4, h: 0.36 }, { z: -0.54, y: 0.16, w: 0.36, h: 0.32 }, { z: -0.72, y: 0.08, w: 0.21, h: 0.19 }, { z: -0.82, y: 0.02, w: 0.08, h: 0.08 }].reverse(), 11), { v: 0.1, top: 0.24, c: (f) => (f.ny < -0.4 ? c.belly : '#b9afa6') });
    const vein: Paint = { c: '#7d4f5c', v: 0.05, line: 0 };
    b.part('spine', join(...[-1, 1].flatMap((s) => [tube([[s * 0.06, 0.48, -0.2], [s * 0.18, 0.47, -0.34], [s * 0.3, 0.36, -0.4], [s * 0.38, 0.18, -0.36]], [0.004, 0.014, 0.011, 0.004], 4), tube([[s * 0.18, 0.47, -0.34], [s * 0.2, 0.42, -0.54], [s * 0.3, 0.26, -0.6]], [0.01, 0.011, 0.004], 4)])), vein);
    b.part('spine', join(...[[0, 0.52, -0.3], [0, 0.49, -0.52], [0, 0.36, -0.7]].map((p, i) => horn([p as unknown as V3, [0, p[1]! + 0.08, p[2]! - 0.05], [0, p[1]! + 0.17 - i * 0.02, p[2]! - 0.15]], 0.04, 5))), { c: c.dark, v: 0.1, top: 0.3 });
    // Egg silk: bundles tied to her back, warm from inside, never quite still.
    const wrap = (r: number, seed: number): Poly => { const n: Poly[] = []; for (let i = 0; i < 3; i++) n.push(xf(tube([[-r * 0.9, 0, 0], [-r * 0.5, 0, r * 0.85], [r * 0.5, 0, r * 0.85], [r * 0.95, 0, 0], [r * 0.5, 0, -r * 0.85], [-r * 0.5, 0, -r * 0.85], [-r * 0.9, 0, 0]], [0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012], 3), { r: [seed + i * 1.1, i * 0.8, i * 0.5] })); return join(...n); };
    [0.15, 0.14, 0.12].forEach((r, i) => {
      b.part(`egg${i}`, xf(rock(mulberry32(20 + i), r, { detail: 1, cuts: 0, rough: 0.05, squash: [1, 1.12, 1] }), { p: [0, r * 0.5, 0] }), { c: (f) => (f.ny < 0.1 ? '#d8b98a' : '#e2ddd0'), glow: (f) => (f.ny < 0.1 ? 0.35 : 0), v: 0.05, top: 0.1 });
      b.part(`egg${i}`, xf(wrap(r * 1.05, i), { p: [0, r * 0.5, 0] }), silk);
      b.part(`egg${i}`, xf(rock(mulberry32(5), r * 0.4, { detail: 0, cuts: 0, squash: [0.8, 0.9, 0.5] }), { p: [r * 0.15, r * 0.45, r * 0.72] }), { c: '#5d3f46', line: 0, v: 0.05 });
    });
    // What is left of a traveller, hung from her side for later: a boot sole and a hand are enough.
    b.part('silk0', loft([{ y: -0.42, r: 0.03 }, { y: -0.34, rx: 0.085, rz: 0.08 }, { y: -0.16, rx: 0.1, rz: 0.09 }, { y: -0.02, rx: 0.05, rz: 0.05 }, { y: 0.05, r: 0.012 }], { n: 7 }), silk);
    b.part('silk0', xf(wrap(0.1, 2), { p: [0, -0.22, 0] }), silk);
    b.part('silk0', xf(block(0.07, 0.05, 0.15, { bev: 0.015 }), { p: [0.01, -0.44, 0.04], r: [0.5, 0, 0] }), { c: PAL.leatherDark });
    b.part('silk1', join(tube([[0, 0.05, 0], [0.01, -0.2, 0], [0, -0.5, 0.01]], [0.014, 0.01, 0.003], 4), tube([[0.05, 0.04, 0], [0.08, -0.14, 0.01], [0.07, -0.36, 0]], [0.01, 0.008, 0.002], 4), tube([[-0.05, 0.02, 0], [-0.07, -0.1, 0], [-0.09, -0.28, 0.02]], [0.01, 0.007, 0.002], 4)), silk);
    for (const [p, d] of [[[0.12, 0.17, 0.02], [0.7, 0.6, 0.1]], [[-0.1, 0.16, -0.08], [-0.6, 0.75, -0.2]]] as const) { const o = oldArrow(p, d, 0.16); b.part('hips', o.shaft, { c: PAL.woodDark }); b.part('hips', o.feathers, { c: '#6d3a3e', v: 0.1 }); }
  },
};
