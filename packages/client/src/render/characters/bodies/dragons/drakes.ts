import { fin, join, type Paint, type V3 } from '../../../materials/geo/index.ts';
import { PAL } from '../../../materials/palette.ts';
import type { Body, CharacterDefinition } from '../../body.ts';
import { dragonAnims, type DragonFit } from '../../clips/dragon.ts';
import { horn } from '../../parts.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import type { FlightStyle } from '../../wings/style.ts';
import { CLAW, DARK_HORN, dragonLeg, HORN, sideThorns, spineBlades, throatPlates, trunkOf, wingShoulder, type Coat } from './build.ts';
import { dragonHead, type HeadLook } from './head.ts';
import type { Station } from './skin.ts';
import { skinWing } from './wing.ts';

/**
 * Four legs and two wings. The drakeling is all head and paws and temper, the size of a man; the
 * drake is what it grows into: a bull's neck, a ram's brow and a tail that ends in a club.
 */
type Horns = HeadLook['horns'];
const TOOTH: Paint = { c: PAL.cream, v: 0.03, line: 0.5 };

// ── The drake ──
const HEAD: readonly [number, number] = [2.34, 1.94];
const PLAN: BeastPlan = {
  k: 'beast', hips: [1.42, -0.82], spine: [1.46, -0.22], neck: [1.62, 0.76], head: HEAD,
  hind: { x: 0.31, z: -0.86, a: 0.56, b: 0.54, c: 0.34, ball: 0.1, lean: 0.5 }, fore: { x: 0.33, z: 0.48, a: 0.52, b: 0.5, c: 0.2, ball: 0.1, lean: 0.18 },
  flyer: {
    neck: [[1.78, 1.06], [1.97, 1.34], [2.16, 1.62]],
    tail: [[1.4, -1.22], [1.36, -1.72], [1.31, -2.22], [1.26, -2.72], [1.21, -3.22], [1.17, -3.72], [1.13, -4.3]],
    wing: { at: [0.27, 1.88, 0.2], elbow: [0.56, -0.3], wrist: [0.76, 0.4], fingers: [[2.25, -0.4], [1.95, -1.35], [1.15, -1.95], [0.25, -2.0]], knee: 0.52 },
  },
};
const FLIGHT: FlightStyle = {
  rate: 1.0, amp: 0.86, glide: 12, rear: 0.7, heave: 0.16, rise: 0.12, tuck: [0.4, -0.55], dangle: 0.6, centre: [1.5, -0.1],
  fold: { arm: [0.42, 0.62, -0.66], fore: [0.12, -0.42, 0.9], hand: [0.05, 0.16, -0.98], face: [0.97, 0.24, 0.03], fan: 0.035 },
  tail: [-0.12, -0.05, 0.04, 0.08, 0.1, 0.08], whip: 46, girth: [0.26, 0.1],
};
const FIT: DragonFit = { k: 0.95, crouch: 0.18, thick: 0.4, tall: 1.42, slow: 1.05, neck: { s: 0.34, lift: 0.05 }, paws: true };
const RIG = planSpec(PLAN, [
  { name: 'jaw', parent: 'head', pos: [0, HEAD[0] - 0.05, HEAD[1] + 0.08], drive: { k: 'jaw' } },
  { name: 'glowM', parent: 'head', pos: [0, HEAD[0] - 0.03, HEAD[1] + 0.72], drive: { k: 'glow' } },
]);
const BACK: readonly Station[] = [
  { z: -4.3, y: 1.13, w: 0.06, h: 0.06 }, { z: -3.8, y: 1.165, w: 0.085, h: 0.09 }, { z: -3.25, y: 1.21, w: 0.12, h: 0.13 }, { z: -2.7, y: 1.26, w: 0.155, h: 0.17 }, { z: -2.15, y: 1.31, w: 0.2, h: 0.225 },
  { z: -1.65, y: 1.36, w: 0.255, h: 0.29 }, { z: -1.2, y: 1.4, w: 0.33, h: 0.365 }, { z: -0.82, y: 1.43, w: 0.38, h: 0.42 }, { z: -0.42, y: 1.45, w: 0.35, h: 0.385 }, { z: -0.02, y: 1.48, w: 0.39, h: 0.44, d: 1.04 },
  { z: 0.36, y: 1.54, w: 0.44, h: 0.5, d: 1.08 }, { z: 0.72, y: 1.62, w: 0.39, h: 0.46, d: 1.06 }, { z: 1.02, y: 1.75, w: 0.29, h: 0.38 }, { z: 1.32, y: 1.94, w: 0.235, h: 0.31 }, { z: 1.62, y: 2.14, w: 0.205, h: 0.262 }, { z: 1.86, y: 2.28, w: 0.19, h: 0.225 }, { z: 2.0, y: 2.35, w: 0.175, h: 0.195 },
];

export interface DrakeLook { coat: Coat; horns: Horns; horn: Paint; crest?: number; /** Frill behind the jaw, as tall as this. */ frill?: number; club: 'club' | 'blade' | 'thorn'; blades: number; nose?: boolean; thorns?: Paint; glow?: number }

function drakeBody(b: Body, k: DrakeLook): void {
  const c = k.coat, t = trunkOf(b, PLAN, BACK, c), dark: Paint = { c: c.ridge, v: 0.1, top: 0.2 };
  throatPlates(b, t, [0.78, 0.98, 1.18, 1.38, 1.58, 1.78], { c: c.scute, v: 0.08, top: 0.1 });
  spineBlades(b, t, -3.5, -0.4, 9, (u) => k.blades * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.15))), dark);
  spineBlades(b, t, 0.55, 1.78, 6, (u) => k.blades * (0.8 + 0.35 * u), dark, 1.6);
  sideThorns(b, t, [-1.3, -0.92, -0.5, 0.42, 0.74, 1.04], 0.13, k.thorns ?? k.horn);
  dragonHead(b, { k: 0.96, snout: 0.78, back: c.back, flank: c.flank, belly: c.belly, dark: '#211c22', eye: c.eye, horn: k.horn, tooth: TOOTH, wide: 1.3, crest: k.crest ?? 0.03, hook: 0.05, horns: k.horns });
  if (k.nose) b.part('head', horn([[0, 0.05, 0.7], [0, 0.2, 0.73], [0, 0.35, 0.66]], 0.06, 6), k.horn);
  b.sides((d, n) => {
    dragonLeg(b, n, false, PLAN, 1.02, c, CLAW); dragonLeg(b, n, true, PLAN, 1.08, c, CLAW);
    skinWing(b, d, n, PLAN.flyer!, { skin: c.skin, edge: c.edge, under: c.under, bone: { c: (f) => (f.ny > 0.35 ? c.back : c.shade), v: 0.08, top: 0.16 }, claw: CLAW, arm: [0.155, 0.115, 0.08], finger: 0.044, flank: [[0.26, 1.84, 0.05], [0.24, 1.66, -0.95]], scallop: 0.21, belly: 0.08, glow: k.glow ?? 0.12 });
    wingShoulder(b, d, n, PLAN, 0.95, c);
    if (k.frill) b.part('head', b.mir(d, fin([[0.17, 0.14, -0.02], [0.19, 0.05, -0.05], [0.18, -0.05, -0.04], [0.14, -0.13, 0.02]].map((p) => p as unknown as V3), [[0.26, 0.2 + k.frill * 0.9, -0.2 - k.frill * 0.5], [0.3 + k.frill * 0.6, 0.1 + k.frill * 0.35, -0.24 - k.frill * 0.8], [0.3 + k.frill * 0.6, -0.1 - k.frill * 0.2, -0.2 - k.frill * 0.7], [0.2 + k.frill * 0.3, -0.24 - k.frill * 0.4, -0.08 - k.frill * 0.3]].map((p) => p as unknown as V3), 0.016, 0.006)), { c: (f) => (f.g % 4 < 2 ? c.edge : c.skin), v: 0.08, line: 0.7, glow: 0.12 });
  });
  // The end of the tail is the end of many who thought they stood behind it.
  if (k.club === 'club') b.part('t5', join(...[-1, 1].flatMap((d) => [[0.05, 0.16], [-0.2, 0.2], [-0.42, 0.15]].map(([z, r]) => horn([[d * 0.05, 0, z!], [d * (0.1 + r!), 0.05, z! - 0.05], [d * (0.16 + r! * 1.5), 0.13, z! - 0.16]], 0.07, 5))), ...[0, -0.28].map((z) => horn([[0, 0.04, z], [0, 0.2, z - 0.05], [0, 0.32, z - 0.17]], 0.06, 5))), k.horn);
  else if (k.club === 'blade') b.part('t5', fin([[0, 0.03, 0.15], [0, 0.04, -0.15], [0, 0.03, -0.45], [0, 0, -0.62]], [[0, 0.16, 0.05], [0, 0.42, -0.32], [0, 0.3, -0.68], [0, 0.02, -0.98]], 0.035, 0.005), dark);
  else b.part('t5', join(...[-1, 1].flatMap((d) => [0.1, -0.16, -0.42].map((z) => horn([[d * 0.05, 0, z], [d * 0.2, 0.02, z - 0.1], [d * 0.3, 0.05, z - 0.36]], 0.045, 5))), horn([[0, 0, -0.4], [0, 0.01, -0.7], [0, 0.05, -1.0]], 0.06, 5)), k.horn);
}
const anim = dragonAnims(FIT, FLIGHT);
export const makeDrake = (k: DrakeLook, rim = '#ffe2c4'): CharacterDefinition => ({
  rig: RIG, anim, height: 2.75, radius: 1.15, reach: 2.6, rim, rimStrength: 0.75, glows: ['glowM'], muzzle: { bone: 'head', at: [0, -0.05, 0.85] }, build: (b) => drakeBody(b, k),
});

/** Curled round beside the jaw like a ram's: it settles things with its forehead. */
const RAM: Horns = [{ path: [[0.15, 0.15, 0.02], [0.3, 0.27, -0.12], [0.43, 0.2, -0.28], [0.46, 0.0, -0.3], [0.4, -0.15, -0.13], [0.35, -0.16, 0.06]], r: 0.105 }, { path: [[0.2, 0.0, -0.1], [0.3, -0.04, -0.26], [0.34, -0.02, -0.44]], r: 0.045 }];
const SWEPT: Horns = [{ path: [[0.13, 0.16, -0.02], [0.2, 0.36, -0.22], [0.22, 0.52, -0.5], [0.16, 0.6, -0.8]], r: 0.08 }, { path: [[0.19, 0.08, -0.06], [0.34, 0.14, -0.24], [0.42, 0.24, -0.48]], r: 0.055 }];
const SPIKES: Horns = [{ path: [[0.1, 0.18, -0.02], [0.14, 0.4, -0.12], [0.16, 0.62, -0.32]], r: 0.06 }, { path: [[0.18, 0.13, -0.05], [0.31, 0.29, -0.18], [0.4, 0.42, -0.38]], r: 0.055 }, { path: [[0.21, 0.03, -0.08], [0.37, 0.07, -0.24], [0.47, 0.13, -0.42]], r: 0.05 }];

export const drake = makeDrake({ coat: { back: '#5b3a34', flank: '#94584a', shade: '#7b4a40', belly: '#dcb98a', scute: '#b98d62', ridge: '#3f2d30', skin: '#7a3a32', edge: '#d0803f', under: '#a4552f', eye: '#ffc23d' }, horns: RAM, horn: HORN, club: 'club', blades: 0.17, nose: true });
export const drakeCrested = makeDrake({ coat: { back: '#3b4a3a', flank: '#6f8358', shade: '#58704d', belly: '#d6c890', scute: '#b0a068', ridge: '#b0582f', skin: '#8a4d2c', edge: '#d69a44', under: '#a8693a', eye: '#f2e05a' }, horns: SWEPT, horn: DARK_HORN, crest: 0.16, frill: 0.3, club: 'blade', blades: 0.27, thorns: DARK_HORN }, '#f2f0c8');
export const drakeSpined = makeDrake({ coat: { back: '#5a7486', flank: '#9db7c0', shade: '#7f9ba8', belly: '#e4ecea', scute: '#b8cdd2', ridge: '#dfeef2', skin: '#4f7690', edge: '#a9d4e0', under: '#7ea9bc', eye: '#8ff0ff' }, horns: SPIKES, horn: { c: (f) => (f.g % 3 ? '#e2eef0' : '#a9c6d2'), v: 0.06, top: 0.2 }, club: 'thorn', blades: 0.24 }, '#dcf4ff');

// ── The drakeling ──
const LH: readonly [number, number] = [1.52, 1.24];
const LITTLE: BeastPlan = {
  k: 'beast', hips: [0.98, -0.56], spine: [1.0, -0.14], neck: [1.1, 0.52], head: LH,
  hind: { x: 0.21, z: -0.58, a: 0.4, b: 0.38, c: 0.24, ball: 0.08, lean: 0.5 }, fore: { x: 0.22, z: 0.36, a: 0.36, b: 0.34, c: 0.15, ball: 0.08, lean: 0.18 },
  flyer: {
    neck: [[1.22, 0.76], [1.37, 0.98]], tail: [[0.96, -0.84], [0.93, -1.18], [0.9, -1.52], [0.87, -1.86], [0.84, -2.2], [0.81, -2.56]],
    wing: { at: [0.17, 1.28, 0.16], elbow: [0.32, -0.18], wrist: [0.42, 0.24], fingers: [[1.15, -0.25], [0.95, -0.8], [0.45, -1.08]], knee: 0.52 },
  },
};
const LFLY: FlightStyle = { ...FLIGHT, rate: 1.7, amp: 0.95, glide: 9, rear: 0.75, heave: 0.09, centre: [1.05, -0.05], tail: [-0.05, 0.05, 0.12, 0.16, 0.16], whip: 70, girth: [0.17, 0.05] };
const LRIG = planSpec(LITTLE, [
  { name: 'jaw', parent: 'head', pos: [0, LH[0] - 0.05, LH[1] + 0.06], drive: { k: 'jaw' } }, { name: 'glowM', parent: 'head', pos: [0, LH[0] - 0.03, LH[1] + 0.5], drive: { k: 'glow' } },
  { name: 'earR', parent: 'head', pos: [-0.12, LH[0] + 0.06, LH[1] - 0.02], drive: { k: 'ear', side: -1, back: 0.8 } }, { name: 'earL', parent: 'head', pos: [0.12, LH[0] + 0.06, LH[1] - 0.02], drive: { k: 'ear', side: 1, back: 0.8 } },
]);
const LBACK: readonly Station[] = [
  { z: -2.56, y: 0.81, w: 0.012, h: 0.014 }, { z: -2.2, y: 0.84, w: 0.04, h: 0.045 }, { z: -1.8, y: 0.875, w: 0.068, h: 0.075 }, { z: -1.4, y: 0.91, w: 0.1, h: 0.112 }, { z: -1.05, y: 0.945, w: 0.145, h: 0.162 }, { z: -0.78, y: 0.965, w: 0.2, h: 0.222 },
  { z: -0.52, y: 0.985, w: 0.235, h: 0.25 }, { z: -0.22, y: 1.0, w: 0.225, h: 0.24 }, { z: 0.08, y: 1.02, w: 0.25, h: 0.275, d: 1.05 }, { z: 0.36, y: 1.07, w: 0.255, h: 0.29, d: 1.04 }, { z: 0.58, y: 1.14, w: 0.205, h: 0.245 }, { z: 0.8, y: 1.25, w: 0.165, h: 0.2 }, { z: 1.0, y: 1.38, w: 0.148, h: 0.172 }, { z: 1.22, y: 1.51, w: 0.14, h: 0.15 },
];
function drakelingBody(b: Body, c: Coat): void {
  const t = trunkOf(b, LITTLE, LBACK, c, { bands: 2 }), dark: Paint = { c: c.ridge, v: 0.1, top: 0.2 };
  throatPlates(b, t, [0.5, 0.66, 0.82, 0.98], { c: c.scute, v: 0.08, top: 0.1 }, 0.08);
  spineBlades(b, t, -2.1, -0.3, 7, (u) => 0.09 + 0.06 * Math.sin(Math.PI * u), dark); spineBlades(b, t, 0.34, 1.08, 4, (u) => 0.11 + 0.04 * u, dark, 1.6);
  // Too much head for the neck, too much eye for the head: it has not grown into either.
  dragonHead(b, { k: 0.8, snout: 0.6, back: c.back, flank: c.flank, belly: c.belly, dark: '#211c22', eye: c.eye, horn: HORN, tooth: TOOTH, wide: 1.28, crest: 0.02, hook: 0.08, horns: [{ path: [[0.12, 0.17, 0.0], [0.17, 0.32, -0.12], [0.18, 0.42, -0.3]], r: 0.07 }] });
  b.sides((d, n) => {
    dragonLeg(b, n, false, LITTLE, 0.78, c, CLAW); dragonLeg(b, n, true, LITTLE, 0.92, c, CLAW);
    skinWing(b, d, n, LITTLE.flyer!, { skin: c.skin, edge: c.edge, under: c.under, bone: { c: (f) => (f.ny > 0.35 ? c.back : c.shade), v: 0.08 }, claw: CLAW, arm: [0.095, 0.072, 0.05], finger: 0.03, flank: [[0.16, 1.24, 0.06], [0.15, 1.14, -0.62]], scallop: 0.2, belly: 0.05 });
    wingShoulder(b, d, n, LITTLE, 0.58, c);
    b.part(`ear${n}`, b.mir(d, fin([[0, 0.08, 0.02], [0.01, 0, 0], [0, -0.1, 0.0]], [[0.14, 0.32, -0.12], [0.34, 0.1, -0.2], [0.2, -0.14, -0.14]], 0.014, 0.005)), { c: (f) => (f.g % 4 < 2 ? c.edge : c.skin), v: 0.08, line: 0.7, glow: 0.14 });
  });
}
export const drakeling: CharacterDefinition = {
  rig: LRIG, anim: { ...dragonAnims({ k: 0.66, crouch: 0.14, thick: 0.24, tall: 0.98, slow: 0.84, neck: { s: 0.3, lift: 0.1 }, paws: true }, LFLY, { flinch: 1.1 }) }, height: 1.82, radius: 0.7, reach: 1.6, rim: '#ffd9a8', rimStrength: 0.75, glows: ['glowM'], muzzle: { bone: 'head', at: [0, -0.04, 0.62] },
  build(b) { drakelingBody(b, { back: '#7e3b2c', flank: '#c2693d', shade: '#a2523a', belly: '#edcf8f', scute: '#d2a35c', ridge: '#4a2a2c', skin: '#a23f2c', edge: '#f0a043', under: '#cf6b33', eye: '#ffe25a' }); },
};
