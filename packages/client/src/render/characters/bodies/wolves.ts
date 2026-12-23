import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, fin, join, loft, rock, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../body.ts';
import { wolfAnims, type BeastFit } from '../clips/fourlegs.ts';
import { eyes, horn } from '../parts.ts';
import { planSpec, type BeastPlan } from '../plans.ts';
import { beastLeg, bigHead, coat, ear, hideWeights, oldArrow, onHead, ribs, SCAR, trunk, tufts, weals } from './beast-kit.ts';

/** Southwood wolves: deep chest, no waist, a ruff like a collar of knives. All forward, even standing. */

export const H = 1.24;
const HEAD = [1.13, 0.66] as const;
const PLAN: BeastPlan = {
  k: 'beast', hips: [0.88, -0.4], spine: [0.9, -0.06], neck: [0.93, 0.4], head: HEAD,
  hind: { x: 0.13, z: -0.43, a: 0.29, b: 0.3, c: 0.22, ball: 0.05, lean: 0.34 },
  fore: { x: 0.125, z: 0.32, a: 0.25, b: 0.33, c: 0.13, ball: 0.05, lean: 0.2 },
};
const EXTRAS = [
  { name: 'jaw', parent: 'head', pos: onHead(HEAD, H, 0, -0.04, 0.06), drive: { k: 'jaw' } },
  { name: 'earR', parent: 'head', pos: onHead(HEAD, H, -0.075, 0.11, -0.02), drive: { k: 'ear', side: -1, back: 0.9 } }, { name: 'earL', parent: 'head', pos: onHead(HEAD, H, 0.075, 0.11, -0.02), drive: { k: 'ear', side: 1, back: 0.9 } },
  { name: 'tail0', parent: 'hips', pos: [0, 0.96, -0.6], drive: { k: 'cloth', stiff: 60, lift: 0.08, back: 0.62, min: 0.2, max: 1.5, flutter: 0.6, wag: 0.14 } },
  { name: 'tail1', parent: 'tail0', pos: [0, 0.74, -0.6], drive: { k: 'cloth', stiff: 40, lift: -0.012, back: 0.12, min: -0.5, max: 0.8, wag: 0.2 } },
  { name: 'tail2', parent: 'tail1', pos: [0, 0.52, -0.6], drive: { k: 'cloth', stiff: 30, lift: -0.02, back: 0.16, min: -0.5, max: 0.8, flutter: 1.6, wag: 0.22 } },
] as const;
export const WOLF_RIG = planSpec(PLAN, EXTRAS);
export const WOLF_FIT: BeastFit = { k: 1, crouch: 0.13, thick: 0.17, tall: 0.72 };

export interface Fur { back: string; flank: string; belly: string; legs: string; muzzle: string; dark: string; eye: string; ruff: number; /** Where the mange has been. */ skin: string }

export function wolfBody(body: Body, c: Fur): void {
  const b = bigHead(body, H);
  const hide = hideWeights(b, [['hips', -0.36], ['spine', 0.1], ['spine', 0.26], ['chest', 0.5]]), fur = coat(c.back, c.flank, c.belly), dark: Paint = { c: c.dark, v: 0.1 }, big = c.ruff;
  // Rump to throat in one piece: narrow loins, a chest like a keel, shoulders above the back.
  b.part('root', trunk([
    { z: -0.62, y: 0.9, w: 0.06, h: 0.09 }, { z: -0.54, y: 0.89, w: 0.145, h: 0.16 }, { z: -0.36, y: 0.89, w: 0.165, h: 0.18 }, { z: -0.16, y: 0.93, w: 0.112, h: 0.125 }, { z: 0.04, y: 0.89, w: 0.162, h: 0.2 },
    { z: 0.26, y: 0.88, w: 0.195, h: 0.25 }, { z: 0.42, y: 0.92, w: 0.17, h: 0.23, lean: -0.2 }, { z: 0.52, y: 1.0, w: 0.125, h: 0.17, lean: -0.4 },
  ], 9), fur, hide);
  // Neck, thick as the head: rides neck and skull together.
  b.part('root', trunk([{ z: 0.34, y: 0.95, w: 0.17, h: 0.24, lean: -0.3 }, { z: 0.5, y: 1.04, w: 0.158, h: 0.205, lean: -0.4 }, { z: 0.64, y: 1.13, w: 0.135, h: 0.155, lean: -0.3 }], 8), fur, hideWeights(b, [['spine', 0.34], ['chest', 0.46], ['chest', 0.56], ['head', 0.68]]));
  // Ruff: two rows of blades swept back from the jaw, and a crest down to the withers.
  const ruff: [V3, V3, number][] = [];
  for (let i = 0; i < 7; i++) { const a = -2.35 + (i / 6) * 4.7, s = Math.sin(a), q = Math.cos(a); ruff.push([[s * 0.12, 1.07 + q * 0.12, 0.5], [s * 0.25 * big, 1.02 + q * 0.23 * big, 0.3 - 0.05 * Math.abs(q)], 0.075]); }
  for (let i = 0; i < 6; i++) { const a = -2.1 + (i / 5) * 4.2, s = Math.sin(a), q = Math.cos(a); ruff.push([[s * 0.14, 0.98 + q * 0.15, 0.38], [s * 0.26 * big, 0.95 + q * 0.25 * big, 0.14], 0.08]); }
  b.part('chest', tufts(ruff.map(([p, q, r]) => [[p[0], p[1] - 0.93, p[2] - 0.4], [q[0], q[1] - 0.93, q[2] - 0.4], r])), { v: 0.13, top: 0.2, c: (f) => (f.y > 0.12 ? c.dark : f.y < -0.08 ? c.belly : c.back) });
  b.part('spine', fin([[0, 0.16, 0.34], [0, 0.18, 0.16], [0, 0.14, -0.04], [0, 0.1, -0.2]], [[0, 0.3 * big, 0.2], [0, 0.29 * big, 0.02], [0, 0.22 * big, -0.16], [0, 0.13, -0.3]], 0.045, 0.006), dark);

  // Hungry: ribs, a ridge of hip bone, and bald patches where it has been biting at itself.
  const half = (z: number, y: number): number => { const t = Math.min(1, Math.max(0, (z + 0.16) / 0.36)), w = 0.116 + 0.078 * t, h = 0.13 + 0.11 * t; return w * Math.sqrt(Math.max(0.05, 1 - ((y - 0.9) / h) ** 2)) * 0.985; };
  b.part('root', ribs([0.2, 0.12, 0.04, -0.04], 0.98, 0.76, half), { c: c.flank, v: 0.05, top: 0.35, line: 0.35 }, hide);
  b.part('hips', join(...[-1, 1].map((s) => xf(block(0.05, 0.1, 0.15, { bev: 0.02, tx: 0.5 }), { p: [s * 0.1, 0.15, 0.04], r: [0.2, 0, -s * 0.5] }))), { c: c.back, v: 0.08 });
  b.part('root', join(xf(rock(mulberry32(5), 1, { detail: 0, cuts: 0, rough: 0.2, squash: [0.02, 0.07, 0.1] }), { p: [-0.152, 0.94, -0.36] }), xf(rock(mulberry32(8), 1, { detail: 0, cuts: 0, rough: 0.2, squash: [0.02, 0.055, 0.075] }), { p: [0.178, 0.99, 0.14] })), { c: c.skin, v: 0.1, line: 0 }, hide);

  // Skull, brow, a long square muzzle.
  b.part('head', trunk([{ z: -0.07, y: 0.02, w: 0.08, h: 0.09 }, { z: 0.0, y: 0.03, w: 0.12, h: 0.115 }, { z: 0.09, y: 0.03, w: 0.115, h: 0.1 }, { z: 0.15, y: 0.005, w: 0.08, h: 0.072 }], 8), coat(c.back, c.flank, c.belly, { up: 0.3 }));
  b.part('head', trunk([{ z: 0.11, y: 0.0, w: 0.074, h: 0.062, sq: 0.4 }, { z: 0.24, y: -0.012, w: 0.055, h: 0.046, sq: 0.45 }, { z: 0.33, y: -0.012, w: 0.046, h: 0.04, sq: 0.45 }], 8), { v: 0.06, c: (f) => (f.ny > 0.55 ? c.flank : c.muzzle) });
  b.part('head', xf(block(0.062, 0.045, 0.05, { bev: 0.014, tx: 0.8 }), { p: [0, 0.016, 0.34] }), { c: '#1f1a20', v: 0, top: 0.3 });
  for (const s of [-1, 1]) {
    b.part('head', xf(block(0.085, 0.028, 0.055, { bev: 0.008, tx: 0.7 }), { p: [s * 0.062, 0.095, 0.115], r: [0.25, s * 0.35, s * 0.42] }), dark);
    // Cheek fur squares the head off.
    b.part('head', tufts([[[s * 0.09, 0.0, 0.04], [s * 0.17, -0.06, -0.1], 0.045], [[s * 0.075, -0.05, 0.05], [s * 0.12, -0.14, -0.07], 0.04]]), { c: c.belly, v: 0.1 });
  }
  eyes(b, [0, 0.07, 0.143], 0.058, 0.045, 0.024, { c: c.eye, glow: 0.75 }, 0.4);
  const teeth: Paint = { c: PAL.cream, v: 0.02, line: 0.4 };
  b.part('head', join(...[-1, 1].flatMap((s) => [horn([[s * 0.036, -0.03, 0.3], [s * 0.038, -0.06, 0.305], [s * 0.036, -0.09, 0.3]], 0.016, 4), horn([[s * 0.046, -0.03, 0.22], [s * 0.047, -0.055, 0.22], [s * 0.046, -0.07, 0.218]], 0.012, 4)])), teeth);
  b.part('jaw', trunk([{ z: -0.02, y: -0.03, w: 0.062, h: 0.034, sq: 0.4 }, { z: 0.12, y: -0.028, w: 0.045, h: 0.024, sq: 0.4 }, { z: 0.22, y: -0.02, w: 0.034, h: 0.018, sq: 0.4 }], 7), { c: c.muzzle, v: 0.06 });
  b.part('jaw', xf(block(0.05, 0.012, 0.18), { p: [0, 0.0, 0.1] }), { c: '#8e2f38', v: 0.04, line: 0 });
  b.part('jaw', join(...[-1, 1].map((s) => horn([[s * 0.03, -0.01, 0.2], [s * 0.032, 0.02, 0.205], [s * 0.03, 0.05, 0.2]], 0.013, 4))), teeth);

  b.sides((s, n) => {
    const e = ear(0.12, s < 0 ? 0.17 : 0.11, true), tilt = { r: [-0.18, s * 0.3, -s * 0.2] as V3 };
    b.part(`ear${n}`, xf(e.outer, tilt), { c: c.dark, v: 0.08 }); b.part(`ear${n}`, xf(e.inner, tilt), { c: '#a06a5c', v: 0.05, line: 0 });
    const paw: Paint = { c: c.legs, v: 0.08 };
    beastLeg(b, n, false, PLAN.hind, { top: [0.095, 0.16], knee: [0.06, 0.082], hock: [0.034, 0.05], low: [0.034, 0.038], upper: { c: (f) => (f.y < -0.2 ? c.legs : c.flank), v: 0.09 }, lower: { c: c.legs, v: 0.07 }, paw, claw: { c: '#2a2226', line: 0.6 }, foot: [0.135, 0.082, 0.17], rise: 0.09 });
    beastLeg(b, n, true, PLAN.fore, { top: [0.095, 0.135], knee: [0.066, 0.076], hock: [0.048, 0.05], low: [0.046, 0.048], upper: { c: (f) => (f.y < -0.16 ? c.legs : c.flank), v: 0.09 }, lower: { c: c.legs, v: 0.07 }, paw, claw: { c: '#2a2226', line: 0.6 }, foot: [0.148, 0.088, 0.18], rise: 0.13 });
    // Elbow feathering: a notch in the silhouette where the leg meets the chest.
    b.part(`arm${n}`, tufts([[[0, -0.12, -0.05], [0, -0.24, -0.16], 0.045]]), { c: c.flank, v: 0.1 });
    b.part(`leg${n}`, tufts([[[0, -0.06, -0.12], [0, -0.22, -0.21], 0.05]]), { c: c.back, v: 0.1 });
  });
  // Brush of a tail: three links, fattest in the middle, dark at the tip.
  b.part('tail0', loft([{ y: -0.24, rx: 0.07, rz: 0.075 }, { y: -0.08, rx: 0.055, rz: 0.055 }, { y: 0.03, rx: 0.04, rz: 0.04 }], { n: 6 }), { c: c.back, v: 0.1 });
  b.part('tail1', loft([{ y: -0.23, rx: 0.066, rz: 0.07 }, { y: -0.1, rx: 0.085, rz: 0.09 }, { y: 0.04, rx: 0.062, rz: 0.068 }], { n: 6 }), { c: c.flank, v: 0.1 });
  b.part('tail2', loft([{ y: -0.24, r: 0.004 }, { y: -0.12, rx: 0.045, rz: 0.05 }, { y: 0.04, rx: 0.062, rz: 0.066 }], { n: 6 }), dark);
}

export const wolf: CharacterDefinition = {
  rig: WOLF_RIG, anim: wolfAnims(WOLF_FIT), height: 1.3, rim: '#ffe2c0', rimStrength: 0.65,
  muzzle: { bone: 'head', at: [0, -0.02, 0.32] }, glows: [],
  build(b) { wolfBody(b, { back: '#49434a', flank: '#726960', belly: '#b3a48a', legs: '#80766c', muzzle: '#a89a84', dark: '#2e2930', eye: '#ffb63d', ruff: 1.12, skin: '#8f6d62' }); },
};

/**
 * Greymaw. Twice the winters, and none of them kind: a silver cape of a mane, an eye gone milky under
 * four old claw marks, and the shafts of everybody who came to collect the bounty.
 */
export const greymaw: CharacterDefinition = {
  rig: WOLF_RIG, anim: wolfAnims(WOLF_FIT, { heavy: true }), height: 1.38, rim: '#dfe6ee', rimStrength: 0.85,
  muzzle: { bone: 'head', at: [0, -0.02, 0.32] }, glows: [],
  build(body) {
    wolfBody(body, { back: '#38343b', flank: '#544e52', belly: '#8d8478', legs: '#4b464b', muzzle: '#b9b1a4', dark: '#8f8a86', eye: '#ff8f3a', ruff: 1.42, skin: '#7d5b56' });
    const b = bigHead(body, H), hide = hideWeights(b, [['hips', -0.36], ['spine', 0.1], ['spine', 0.26], ['chest', 0.5]]), silver: Paint = { c: (f) => (f.g % 3 === 0 ? '#c3bdb3' : f.g % 3 === 1 ? '#9c9691' : '#77727a'), v: 0.12, top: 0.22 };
    // A second mantle over the ruff, down to the elbows and half way along the back.
    const mane: [V3, V3, number][] = [];
    for (let i = 0; i < 9; i++) { const a = -2.0 + (i / 8) * 4.0, s = Math.sin(a), q = Math.cos(a); mane.push([[s * 0.17, 0.95 + q * 0.2, 0.3], [s * 0.34, 0.9 + q * 0.36, -0.02 - 0.08 * Math.abs(q)], 0.1]); }
    for (let i = 0; i < 5; i++) { const s = (i - 2) / 2; mane.push([[s * 0.1, 1.08 - Math.abs(s) * 0.03, 0.02], [s * 0.2, 1.2 - Math.abs(s) * 0.12, -0.3], 0.085]); }
    for (const s of [-1, 1]) mane.push([[s * 0.12, 0.72, 0.36], [s * 0.2, 0.5, 0.2], 0.09]);
    b.part('root', tufts(mane), silver, hide);
    // Grey has climbed from the lips to the brow.
    b.part('head', tufts([-1, 1].flatMap((s): [V3, V3, number][] => [[[s * 0.05, 0.08, 0.1], [s * 0.1, 0.17, -0.04], 0.04], [[s * 0.07, -0.05, 0.12], [s * 0.13, -0.17, 0.02], 0.045], [[s * 0.02, -0.07, 0.2], [s * 0.05, -0.17, 0.13], 0.035]])), { c: '#cfc8bb', v: 0.1 });
    b.part('head', weals([0.03, 0.13, 0.1], [0.085, -0.02, 0.15], [0.03, 0.0, -0.012], 4, 0.012), SCAR);
    // The blind one: no light in it, laid over the other's twin.
    b.part('head', xf(block(0.055, 0.034, 0.024, { bev: 0.008 }), { p: [0.06, 0.07, 0.148], r: [0, 0.25, 0.4] }), { c: '#c9ccc6', v: 0, line: 0, glow: 0.18 });
    b.part('root', weals([-0.17, 1.0, -0.1], [-0.17, 0.8, -0.3], [0, 0.02, 0.06], 3, 0.014), SCAR, hide);
    for (const [q, d, l] of [[[0.12, 1.06, 0.02], [0.5, 0.75, -0.42], 0.24], [[-0.13, 1.03, -0.24], [-0.55, 0.72, -0.42], 0.2], [[0.15, 0.96, -0.36], [0.85, 0.4, -0.35], 0.22]] as const) { const o = oldArrow(q, d, l); b.part('root', o.shaft, { c: PAL.woodDark }, hide); b.part('root', o.feathers, { c: '#7d3038', v: 0.1 }, hide); }
  },
};
