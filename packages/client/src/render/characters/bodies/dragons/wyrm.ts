import { join, tube, type Paint, type V3 } from '../../../materials/geo/index.ts';
import { PAL } from '../../../materials/palette.ts';
import type { Body, CharacterDefinition } from '../../body.ts';
import { dragonAnims } from '../../clips/dragon.ts';
import { horn } from '../../parts.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import type { ExtraBone } from '../../rig.ts';
import type { FlightStyle } from '../../wings/style.ts';
import { CLAW, DARK_HORN, dragonLeg, HORN, sideThorns, spineBlades, throatPlates, trunkOf, wingShoulder, type Coat } from './build.ts';
import { dragonHead, type HeadLook } from './head.ts';
import type { Station } from './skin.ts';
import { skinWing } from './wing.ts';

/**
 * The great wyrm. Seventeen metres from the horns to the end of the tail, and the fire in it shows
 * through the plates of the throat. Written at the size of its smaller kin and drawn almost twice that.
 */
export const WYRM_HEAD: readonly [number, number] = [3.0, 2.52];
export const WYRM: BeastPlan = {
  k: 'beast', hips: [1.58, -1.05], spine: [1.64, -0.3], neck: [1.84, 0.92], head: WYRM_HEAD,
  hind: { x: 0.42, z: -1.08, a: 0.64, b: 0.58, c: 0.38, ball: 0.12, lean: 0.48 }, fore: { x: 0.45, z: 0.6, a: 0.6, b: 0.56, c: 0.22, ball: 0.12, lean: 0.16 },
  flyer: {
    neck: [[2.04, 1.26], [2.28, 1.56], [2.52, 1.84], [2.76, 2.14]],
    tail: [[1.55, -1.52], [1.5, -2.05], [1.44, -2.58], [1.38, -3.11], [1.32, -3.64], [1.26, -4.17], [1.2, -4.7], [1.15, -5.23], [1.1, -5.85]],
    wing: { at: [0.36, 2.14, 0.24], elbow: [0.78, -0.4], wrist: [1.05, 0.52], fingers: [[3.1, -0.45], [2.8, -1.6], [1.9, -2.5], [0.75, -2.75]], knee: 0.52 },
  },
};
const FLIGHT: FlightStyle = {
  rate: 0.9, amp: 0.8, glide: 14, rear: 0.66, heave: 0.2, rise: 0.12, tuck: [0.36, -0.5], dangle: 0.62, centre: [1.75, -0.1],
  fold: { arm: [0.45, 0.62, -0.64], fore: [0.1, -0.44, 0.89], hand: [0.06, 0.16, -0.98], face: [0.97, 0.24, 0.03], fan: 0.035 },
  tail: [-0.1, -0.06, -0.01, 0.04, 0.07, 0.08, 0.08, 0.06], whip: 34, girth: [0.34, 0.08],
};
export const WYRM_EXTRAS: ExtraBone[] = [
  { name: 'jaw', parent: 'head', pos: [0, WYRM_HEAD[0] - 0.055, WYRM_HEAD[1] + 0.09], drive: { k: 'jaw' } },
  { name: 'glowM', parent: 'head', pos: [0, WYRM_HEAD[0] - 0.03, WYRM_HEAD[1] + 0.8], drive: { k: 'glow' } },
];
const RIG = planSpec(WYRM, WYRM_EXTRAS);
export const WYRM_BACK: readonly Station[] = [
  { z: -5.85, y: 1.1, w: 0.02, h: 0.024 }, { z: -5.3, y: 1.145, w: 0.075, h: 0.082 }, { z: -4.75, y: 1.195, w: 0.112, h: 0.124 }, { z: -4.2, y: 1.255, w: 0.15, h: 0.168 }, { z: -3.65, y: 1.315, w: 0.19, h: 0.215 }, { z: -3.1, y: 1.375, w: 0.232, h: 0.265 }, { z: -2.55, y: 1.44, w: 0.282, h: 0.325 }, { z: -2.05, y: 1.495, w: 0.345, h: 0.395 },
  { z: -1.55, y: 1.55, w: 0.43, h: 0.475 }, { z: -1.1, y: 1.59, w: 0.49, h: 0.53 }, { z: -0.62, y: 1.62, w: 0.46, h: 0.5 }, { z: -0.12, y: 1.66, w: 0.505, h: 0.57, d: 1.06 }, { z: 0.38, y: 1.73, w: 0.56, h: 0.64, d: 1.1 }, { z: 0.8, y: 1.82, w: 0.49, h: 0.58, d: 1.08 },
  { z: 1.14, y: 1.96, w: 0.37, h: 0.46 }, { z: 1.46, y: 2.19, w: 0.295, h: 0.36 }, { z: 1.76, y: 2.44, w: 0.25, h: 0.3 }, { z: 2.06, y: 2.69, w: 0.222, h: 0.262 }, { z: 2.36, y: 2.91, w: 0.205, h: 0.23 }, { z: 2.6, y: 3.02, w: 0.19, h: 0.2 },
];
export interface WyrmLook { coat: Coat; horns: HeadLook['horns']; horn: Paint; /** Fire between the plates; null for something colder. */ fire: string | null; crest: number; blades: number; beard?: boolean }

function wyrmBody(b: Body, k: WyrmLook): void {
  const c = k.coat, t = trunkOf(b, WYRM, WYRM_BACK, c, { n: 12 }), dark: Paint = { c: c.ridge, v: 0.1, top: 0.22 }, zs = [0.72, 0.94, 1.16, 1.36, 1.56, 1.76, 1.96, 2.16, 2.36];
  // Under the plates: what it breathes, seen through the gaps.
  if (k.fire) throatPlates(b, t, zs.map((z) => z + 0.1), { c: k.fire, glow: 0.85, v: 0, top: 0, line: 0 }, 0.08);
  throatPlates(b, t, zs, { c: (f) => (f.g % 2 ? c.scute : c.belly), v: 0.08, top: 0.1 }, k.fire ? 0.075 : 0.11);
  spineBlades(b, t, -5.0, -0.5, 15, (u) => k.blades * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 1.08))), dark, 1.9);
  spineBlades(b, t, -0.2, 2.42, 11, (u) => k.blades * (0.95 - 0.25 * u), dark, 1.5);
  sideThorns(b, t, [-2.1, -1.6, -1.1, -0.6, 0.55, 0.9, 1.2, 1.5, 1.8], 0.17, k.horn, 0.55);
  sideThorns(b, t, [-1.35, -0.85, 0.3, 0.72, 1.05], 0.13, k.horn, 0.85);
  dragonHead(b, { k: 1.14, snout: 0.92, back: c.back, flank: c.flank, belly: c.belly, dark: '#1f1a20', eye: c.eye, horn: k.horn, tooth: { c: PAL.cream, v: 0.03, line: 0.5 }, tongue: '#c0402f', wide: 1.12, crest: k.crest, hook: 0.055, horns: k.horns });
  if (k.beard) b.part('jaw', join(...[-1, 1].flatMap((d) => [[0.1, 0.12], [0.3, 0.1], [0.5, 0.085]].map(([z, x]) => horn([[d * x!, -0.06, z!], [d * x! * 1.15, -0.16, z! - 0.08], [d * x! * 1.1, -0.28, z! - 0.22]], 0.04, 4))), horn([[0, -0.05, 0.68], [0, -0.17, 0.66], [0, -0.3, 0.56]], 0.045, 5)), k.horn);
  // The last of the tail is a flail.
  b.part('t7', join(...[-1, 1].flatMap((d) => [[0.1, 0.24], [-0.16, 0.2], [-0.38, 0.15]].map(([z, r]) => horn([[d * 0.04, 0.01, z!], [d * r! * 0.8, 0.05, z! - 0.14], [d * r! * 1.25, 0.1, z! - 0.4]], 0.055, 5))), ...[0.02, -0.26].map((z) => horn([[0, 0.05, z], [0, 0.22, z - 0.1], [0, 0.32, z - 0.32]], 0.055, 5))), k.horn);
  b.sides((d, n) => {
    dragonLeg(b, n, false, WYRM, 1.3, c, CLAW); dragonLeg(b, n, true, WYRM, 1.38, c, CLAW);
    skinWing(b, d, n, WYRM.flyer!, { skin: c.skin, edge: c.edge, under: c.under, bone: { c: (f) => (f.ny > 0.35 ? c.back : c.shade), v: 0.08, top: 0.16 }, claw: CLAW, arm: [0.22, 0.155, 0.11], finger: 0.058, flank: [[0.34, 2.08, 0.05], [0.32, 1.86, -1.35]], scallop: 0.21, belly: 0.1, torn: 0.035, glow: 0.14 });
    wingShoulder(b, d, n, WYRM, 1.25, c);
    // Tendons over the shoulder blade, so that so much flank has something going on in it.
    b.part('root', b.mir(d, join(...[0, 1, 2].map((i) => tube([[0.47, 1.98 - i * 0.02, 0.2 - i * 0.2], [0.5 + i * 0.01, 1.72, 0.02 - i * 0.2], [0.47, 1.46, -0.06 - i * 0.2]].map((p) => p as unknown as V3), [0.012, 0.03, 0.01], 5)))), { c: c.flank, v: 0.05, top: 0.3, line: 0.4 }, t.w);
  });
}
export const wyrmAnim = dragonAnims({ k: 1.02, crouch: 0.2, thick: 0.5, tall: 1.6, slow: 1.35, neck: { s: 0.55, lift: 0.3 }, paws: true }, FLIGHT, { gait: { stride: 0.92, lift: 0.8, bob: 0.045 }, beast: { trot: 1.0, gallop: 2.0, flex: 0.5, roll: 1.5 }, flinch: 0.22 });
export const makeWyrm = (k: WyrmLook, rim: string): CharacterDefinition => ({
  rig: RIG, anim: wyrmAnim, size: 1.9, height: 3.5, radius: 1.35, reach: 4.2, rim, rimStrength: 0.85, glows: ['glowM'], muzzle: { bone: 'head', at: [0, -0.05, 0.95] }, build: (b) => wyrmBody(b, k),
});
/** Up, back, and forward again at the tips: a crown nobody gave it. */
const CROWN: HeadLook['horns'] = [{ path: [[0.12, 0.17, -0.03], [0.21, 0.38, -0.22], [0.28, 0.62, -0.5], [0.27, 0.86, -0.72], [0.2, 1.05, -0.74]], r: 0.085 }, { path: [[0.18, 0.12, -0.06], [0.34, 0.24, -0.24], [0.46, 0.4, -0.5], [0.48, 0.56, -0.7]], r: 0.065 }, { path: [[0.21, 0.02, -0.08], [0.37, 0.05, -0.25], [0.49, 0.13, -0.47]], r: 0.05 }];
/** Two great scythes laid along the neck. */
const SCYTHES: HeadLook['horns'] = [{ path: [[0.14, 0.15, -0.02], [0.3, 0.26, -0.25], [0.44, 0.3, -0.62], [0.46, 0.2, -1.02], [0.36, 0.05, -1.3]], r: 0.1 }, { path: [[0.1, 0.2, 0.02], [0.13, 0.36, -0.12], [0.12, 0.46, -0.34]], r: 0.05 }];
export const wyrm = makeWyrm({ coat: { back: '#4a2a30', flank: '#8a3d38', shade: '#6f3234', belly: '#d9a869', scute: '#a87344', ridge: '#2e2027', skin: '#5e2a2e', edge: '#b9502f', under: '#8f3a2a', eye: '#ffd23d' }, horns: CROWN, horn: HORN, fire: PAL.ember, crest: 0.05, blades: 0.3, beard: true }, '#ffcfa0');
export const wyrmHorned = makeWyrm({ coat: { back: '#39424f', flank: '#66768a', shade: '#515f73', belly: '#c9cdb8', scute: '#97a08e', ridge: '#232a35', skin: '#3f4a63', edge: '#8195b0', under: '#5c6d8a', eye: '#a8f0ff' }, horns: SCYTHES, horn: DARK_HORN, fire: null, crest: 0.14, blades: 0.36 }, '#cfe6ff');
