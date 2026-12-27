import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../body.ts';
import { stillAnims } from '../clips/folk.ts';
import type { ExtraBone, RigSpec } from '../rig.ts';
import { HERO_RIG } from './warrior.ts';

/** Lamps, and what one waves at them: the things of the Sallowfen that burn. Whoever puts one out sees the flame go, and the lamp stays. */
const still = (extras: readonly ExtraBone[]): Pick<CharacterDefinition, 'rig' | 'anim' | 'rim' | 'rimStrength' | 'muzzle' | 'glows'> => { const rig: RigSpec = { ...HERO_RIG, extras }; return { rig, anim: stillAnims(rig, 600), rim: '#ffe2ae', rimStrength: 0.9, muzzle: { bone: 'root', at: [0, 1, 0.2] }, glows: [] }; };
/** The flame: it goes out with the lamp. */
const flame = (pos: V3, parent = 'root'): ExtraBone => ({ name: 'flame', parent, pos, drive: { k: 'fire', dies: true } });
const wood: Paint = { c: PAL.woodDark, v: 0.14, top: 0.16 }, iron: Paint = { c: PAL.steelDark, v: 0.08, top: 0.22 }, brass: Paint = { c: '#8f7340', v: 0.12, top: 0.25 }, mud: Paint = { c: '#5b5140', v: 0.14 };

/** By half its width, height and depth. */
const slab = (w: number, h: number, d: number, o?: Parameters<typeof block>[3]) => block(w * 2, h * 2, d * 2, o);
/** A ship's lamp: four bars, a lid with a ring, a pot for the oil. `y` is where it stands. */
function lamp(b: Body, bone: string, at: V3, k = 1, metal: Paint = brass): void {
  const [x, y, z] = at, r = 0.11 * k;
  b.part(bone, xf(loft([{ y: 0, r: r * 1.15 }, { y: 0.05 * k, r: r * 1.2 }, { y: 0.09 * k, r: r * 0.9 }], { n: 8 }), { p: at }), metal);
  b.part(bone, join(...[0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI * 2 + 0.4, dx = Math.sin(a) * r, dz = Math.cos(a) * r; return tube([[x + dx, y + 0.08 * k, z + dz], [x + dx * 1.12, y + 0.2 * k, z + dz * 1.12], [x + dx * 0.9, y + 0.33 * k, z + dz * 0.9]], [0.011 * k, 0.011 * k, 0.011 * k], 4); })), metal);
  b.part(bone, xf(loft([{ y: 0, r: r * 1.2 }, { y: 0.05 * k, r: r * 0.85 }, { y: 0.1 * k, r: r * 0.3 }, { y: 0.13 * k, r: 0.02 * k }], { n: 8 }), { p: [x, y + 0.32 * k, z] }), metal);
  b.part(bone, tube([[x - 0.045 * k, y + 0.44 * k, z], [x, y + 0.53 * k, z], [x + 0.045 * k, y + 0.44 * k, z]], [0.01 * k, 0.01 * k, 0.01 * k], 4), metal);
}
/** What burns in it, on its own bone, so that it can go out. */
const burning = (b: Body, k = 1): void => { b.part('flame', loft([{ y: -0.09 * k, r: 0.05 * k }, { y: -0.03 * k, r: 0.075 * k }, { y: 0.05 * k, r: 0.045 * k }, { y: 0.12 * k, r: 0.008 * k }], { n: 7 }), { c: (f) => (f.y < 0 ? '#ffe9b0' : '#f5a94c'), glow: 1, v: 0.02, line: 0 }); };

/** Come down with the barge it belonged to, and still going. */
export const ridingLight: CharacterDefinition = {
  ...still([flame([0.06, 0.4, 0.02])]), height: 0.9, radius: 0.4,
  build(b) {
    // A piece of somebody's stern, with the bracket on it.
    b.part('root', join(xf(slab(0.42, 0.06, 0.16), { p: [0, 0.07, 0], r: [0.05, 0.3, 0.08] }), xf(slab(0.36, 0.05, 0.13), { p: [-0.05, 0.16, 0.05], r: [-0.06, -0.2, -0.04] })), wood);
    lamp(b, 'root', [0.06, 0.2, 0.02], 1.15); burning(b, 1.15);
    b.part('root', join(...([[-0.35, 0.16, 0.11], [0.36, -0.1, 0.09]] as const).map(([x, z, r], i) => xf(rock(mulberry32(50 + i), r, { detail: 0, squash: [1.2, 0.6, 1] }), { p: [x, r * 0.25, z] }))), mud);
  },
};
/** Hung out over the shallows on a crooked pole, where a landing ought to be and is not. */
export const falseLight: CharacterDefinition = {
  ...still([{ name: 'hang', parent: 'root', pos: [0.52, 2.18, 0], drive: { k: 'cloth', stiff: 9, lift: 0, back: 0, min: -0.16, max: 0.16, flutter: 1.2, wag: 0.05 } }, flame([0.52, 1.88, 0], 'hang')]), height: 2.5, radius: 0.45,
  build(b) {
    b.part('root', tube([[0, -0.2, 0], [0.03, 0.8, 0.02], [-0.04, 1.7, 0], [0.12, 2.2, 0], [0.54, 2.3, 0]], [0.075, 0.066, 0.056, 0.05, 0.032], 6), wood);
    b.part('root', tube([[-0.02, 1.62, 0.02], [0.22, 1.9, 0.01], [0.36, 2.24, 0]], [0.028, 0.026, 0.024], 5), wood);
    b.part('root', join(...([[-0.14, 0.1, 0.13], [0.13, 0.1, 0.1], [0, -0.17, 0.12]] as const).map(([x, z, r], i) => xf(rock(mulberry32(60 + i), r, { detail: 0, squash: [1.1, 0.7, 1] }), { p: [x, r * 0.3, z] }))), mud);
    b.part('hang', tube([[0, 0.1, 0], [0, -0.06, 0]], [0.008, 0.008], 4), iron);
    lamp(b, 'hang', [0, -0.58, 0], 1.1, iron); burning(b, 1.1);
  },
};
/** Set down beside a post for the first nine nights. The glass is a jar. */
export const graveLamp: CharacterDefinition = {
  ...still([flame([0, 0.34, 0])]), height: 0.75, radius: 0.35,
  build(b) {
    b.part('root', xf(rock(mulberry32(71), 0.24, { detail: 0, squash: [1.2, 0.42, 1] }), { p: [0, 0.08, 0] }), { c: '#857a6d', v: 0.12, top: 0.14 });
    lamp(b, 'root', [0, 0.18, 0], 0.9); burning(b, 0.85);
    b.part('root', join(...[0.7, 2.6, 4.4].map((a) => tube([[Math.sin(a) * 0.28, 0, Math.cos(a) * 0.28], [Math.sin(a) * 0.24, 0.2, Math.cos(a) * 0.24], [Math.sin(a + 0.4) * 0.3, 0.33, Math.cos(a + 0.4) * 0.3]], [0.014, 0.012, 0.006], 4))), { c: '#7d8a4a', v: 0.14 });
  },
};
/** Six lamps on a plank between two stones, wiped, each with a string where the label hangs. One place is empty. */
export const lampShelf: CharacterDefinition = {
  ...still([]), height: 1.5, radius: 0.8,
  build(b) {
    b.part('root', join(xf(slab(0.13, 0.42, 0.2), { p: [-0.72, 0.4, 0] }), xf(slab(0.12, 0.42, 0.19), { p: [0.72, 0.4, 0.02] })), wood);
    for (const [y, lean] of [[0.42, 0.01], [0.86, -0.015]] as const) b.part('root', xf(slab(0.92, 0.032, 0.21), { p: [0, y, 0], r: [0, 0, lean] }), { ...wood, c: '#7d6448' });
    ([[-0.62, 0.89, 1], [-0.22, 0.89, 0.86], [0.56, 0.89, 1.08], [-0.48, 0.45, 0.8], [0.04, 0.45, 0.92], [0.5, 0.45, 0.78]] as const).forEach(([x, y, k], i) => {
      lamp(b, 'root', [x, y, 0], k, i % 2 ? iron : brass);
      b.part('root', xf(slab(0.045, 0.03, 0.004), { p: [x + 0.06, y - 0.05, 0.215], r: [0, 0, 0.12 - (i % 3) * 0.1] }), { c: '#e3d7b8', v: 0.05, line: 0.5 });
    });
    // The label of the one that is not there.
    b.part('root', xf(slab(0.07, 0.045, 0.005), { p: [0.17, 0.84, 0.216], r: [0, 0, -0.05] }), { c: '#f2e8cc', v: 0.04, line: 0.6 });
  },
};
/** Bella's good sheet, on the longest pole in Mudhaven. */
export const goodSheet: CharacterDefinition = {
  ...still([{ name: 'sheet', parent: 'root', pos: [0.04, 3.05, 0], drive: { k: 'cloth', stiff: 7, lift: 0.1, back: 0.1, min: -0.5, max: 1.1, flutter: 3.2, wag: 0.12 } }]), height: 3.3, radius: 0.45,
  build(b) {
    b.part('root', tube([[0, -0.25, 0], [0.02, 1.4, 0.01], [-0.02, 3.2, 0]], [0.07, 0.056, 0.04], 6), wood);
    b.part('root', xf(slab(0.62, 0.022, 0.022), { p: [0.5, 3.08, 0] }), wood);
    b.part('sheet', xf(cloth({ w0: 1.1, w1: 1.16, len: 1.55, cols: 6, rows: 8, thick: 0.012, hem: (u) => 0.05 * Math.sin(u * 9) }), { p: [0.5, 0, 0] }), { c: '#e6e0cf', v: 0.05, top: 0.06 });
    b.part('sheet', xf(slab(0.12, 0.09, 0.006), { p: [0.78, -1.02, 0.02], r: [0, 0, 0.2] }), { c: '#a9b8b4', v: 0.06, line: 0.5 });
    b.part('root', join(...([[-0.2, 0.12, 0.15], [0.19, 0.1, 0.13], [0.02, -0.21, 0.14], [0.05, 0.24, 0.1]] as const).map(([x, z, r], i) => xf(rock(mulberry32(80 + i), r, { detail: 0, squash: [1.1, 0.7, 1] }), { p: [x, r * 0.3, z] }))), mud);
  },
};
/** A shutter somebody has painted and the wind has carried off. */
export const lostShutter: CharacterDefinition = {
  ...still([]), height: 0.6, radius: 0.6,
  build(b) {
    const green: Paint = { c: '#55695c', v: 0.14, top: 0.14 };
    for (let i = 0; i < 4; i++) b.part('root', xf(slab(0.12, 0.022, 0.62), { p: [-0.37 + i * 0.25, 0.14 + i * 0.05, 0], r: [0.04, 0.12, 0.2] }), { ...green, c: i % 2 ? '#4d6155' : '#5c7164' });
    b.part('root', join(...[-0.4, 0.38].map((z) => xf(slab(0.5, 0.02, 0.05), { p: [0, 0.25, z], r: [0, 0.12, 0.2] }))), wood);
    b.part('root', xf(slab(0.05, 0.02, 0.08), { p: [0.36, 0.33, 0.38], r: [0, 0.12, 0.2] }), iron);
  },
};
/** The lamp of the Folly, down in its iron cage at the foot of what is left. Nobody has lit it for sixty years, and it has been cleaned every Thursday. */
export const greatLamp: CharacterDefinition = {
  ...still([{ name: 'flame', parent: 'root', pos: [0, 1.25, 0], drive: { k: 'fire', after: 0.2, lasts: 90 } }]), height: 2.6, radius: 1,
  build(b) {
    b.part('root', xf(loft([{ y: 0, r: 0.78 }, { y: 0.3, r: 0.72 }, { y: 0.42, r: 0.5 }], { n: 10 }), {}), { c: '#8b8377', v: 0.12, top: 0.14 });
    b.part('root', xf(loft([{ y: 0, r: 0.42 }, { y: 0.22, r: 0.5 }, { y: 0.36, r: 0.36 }], { n: 10 }), { p: [0, 0.42, 0] }), brass);
    b.part('root', join(...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); return tube([[s * 0.5, 0.7, c * 0.5], [s * 0.6, 1.3, c * 0.6], [s * 0.46, 1.95, c * 0.46]], [0.026, 0.026, 0.026], 5); })), iron);
    b.part('root', xf(loft([{ y: 0, r: 0.56 }, { y: 0.16, r: 0.44 }, { y: 0.34, r: 0.16 }, { y: 0.52, r: 0.05 }], { n: 10 }), { p: [0, 1.94, 0] }), brass);
    b.part('root', xf(loft([{ y: 0, r: 0.24 }, { y: 0.3, r: 0.36 }, { y: 0.66, r: 0.34 }, { y: 0.9, r: 0.2 }], { n: 9 }), { p: [0, 0.82, 0] }), { c: '#b9c9bd', v: 0.05, top: 0.3 });
    burning(b, 3.4);
  },
};
/** One room of a house, on its way up: the boards, the bed, and a cat on it who has not been asked. */
export const raisedFloor: CharacterDefinition = {
  ...still([]), height: 1.6, radius: 3, reach: 4,
  build(b) {
    for (let i = 0; i < 11; i++) b.part('root', xf(slab(0.27, 0.05, 2.86), { p: [-2.8 + i * 0.56, (i % 3) * 0.008, (i % 2) * 0.05], r: [0, (i % 3 - 1) * 0.006, 0] }), { ...wood, c: ['#8a6d4c', '#7a5f41', '#937551'][i % 3]! });
    b.part('root', join(...[-2.3, 0, 2.3].map((z) => xf(slab(3, 0.09, 0.1), { p: [0, -0.13, z] })), ...[-2.7, 2.7].map((x) => xf(slab(0.1, 0.1, 2.9), { p: [x, -0.3, 0] }))), wood);
    // The bed, made. Nobody goes up a plank with an unmade bed.
    b.part('root', join(xf(slab(0.62, 0.12, 1.02), { p: [-1.5, 0.3, -1.2] }), xf(slab(0.66, 0.42, 0.05), { p: [-1.5, 0.44, -2.24] }), xf(slab(0.66, 0.26, 0.05), { p: [-1.5, 0.3, -0.16] })), wood);
    b.part('root', xf(slab(0.6, 0.09, 0.94, { bev: 0.05 }), { p: [-1.5, 0.5, -1.16] }), { c: '#8d6f63', v: 0.16, top: 0.14 }); b.part('root', xf(slab(0.42, 0.07, 0.2, { bev: 0.05 }), { p: [-1.5, 0.62, -1.92] }), { c: '#ddd4bf', v: 0.06 });
    // The cat.
    const cat: Paint = { c: (f) => (f.ny > 0.3 ? '#8c8377' : '#6d655b'), v: 0.12 };
    b.part('root', xf(rock(mulberry32(91), 0.19, { detail: 1, cuts: 0, squash: [1.35, 0.62, 1], rough: 0.06 }), { p: [-1.38, 0.68, -0.96] }), cat); b.part('root', xf(rock(mulberry32(92), 0.095, { detail: 1, cuts: 0, rough: 0.05 }), { p: [-1.58, 0.68, -0.8] }), cat);
    b.part('root', join(...[-1, 1].map((q) => xf(loft([{ y: 0, r: 0.03 }, { y: 0.06, r: 0.004 }], { n: 4 }), { p: [-1.6 + q * 0.045, 0.75, -0.79] }))), cat); b.part('root', tube([[-1.18, 0.62, -1.02], [-1.13, 0.6, -0.84], [-1.3, 0.6, -0.72], [-1.46, 0.61, -0.72]], [0.03, 0.03, 0.026, 0.016], 5), cat);
    // A stove, a stool, and four ropes that go up to nobody knows what.
    b.part('root', xf(loft([{ y: 0, r: 0.34 }, { y: 0.55, r: 0.36 }, { y: 0.7, r: 0.26 }], { n: 9 }), { p: [1.7, 0.05, -1.7] }), iron); b.part('root', tube([[1.7, 0.7, -1.7], [1.7, 1.5, -1.74], [1.86, 1.86, -1.9]], [0.09, 0.08, 0.08], 7), iron);
    b.part('root', join(xf(slab(0.24, 0.03, 0.24), { p: [0.9, 0.5, 0.7] }), ...[[-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18]].map(([x, z]) => xf(slab(0.025, 0.24, 0.025), { p: [0.9 + x!, 0.27, 0.7 + z!] }))), wood);
    b.part('root', join(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => tube([[x! * 2.7, -0.1, z! * 2.7], [x! * 2.9, 0.5, z! * 2.9], [x! * 3.05, 1.05, z! * 3.05]], [0.035, 0.035, 0.035], 5))), { c: '#b9a272', v: 0.1 });
  },
};
/** Whoever lies on a door under a blanket has his hat on his chest. One sees the blanket, the hat and the boots. */
export const laidDoor: CharacterDefinition = {
  ...still([]), height: 0.6, radius: 0.9, reach: 1.4,
  build(b) {
    for (let i = 0; i < 4; i++) b.part('root', xf(slab(0.128, 0.028, 1.06), { p: [-0.39 + i * 0.26, 0, 0] }), { c: i % 2 ? '#5d7f6a' : '#557561', v: 0.14, top: 0.1 });
    b.part('root', join(...[-0.7, 0.66].map((z) => xf(slab(0.52, 0.02, 0.07), { p: [0, -0.045, z] }))), wood);
    const cloak: Paint = { c: '#6b665a', v: 0.12, top: 0.1 };
    b.part('root', xf(loft([{ y: -0.86, rx: 0.17, rz: 0.12 }, { y: -0.5, rx: 0.19, rz: 0.13 }, { y: 0, rx: 0.24, rz: 0.16 }, { y: 0.36, rx: 0.29, rz: 0.18 }, { y: 0.56, rx: 0.2, rz: 0.13 }], { n: 9 }), { p: [0, 0.11, 0], r: [Math.PI / 2, 0, 0] }), cloak);
    b.part('root', xf(rock(mulberry32(95), 0.115, { detail: 1, cuts: 0, rough: 0.05, squash: [0.9, 0.9, 1.1] }), { p: [0, 0.13, 0.76] }), { c: '#cfc4ad', v: 0.05 });
    b.part('root', join(...[-0.09, 0.1].map((x) => xf(slab(0.055, 0.1, 0.05), { p: [x, 0.14, -0.94], r: [-0.1, x * 1.4, 0] }))), { c: '#3f342a', v: 0.1 });
    b.part('root', xf(loft([{ y: 0, r: 0.2 }, { y: 0.02, r: 0.19 }, { y: 0.03, r: 0.11 }, { y: 0.12, r: 0.085 }, { y: 0.135, r: 0.03 }], { n: 9 }), { p: [0.02, 0.28, 0.2], r: [0.08, 0, 0.05] }), { c: '#4b4236', v: 0.1, top: 0.12 });
    b.part('root', xf(slab(0.36, 0.012, 0.02), { p: [0, 0.27, -0.24], r: [0, 0.1, 0] }), { c: '#b9a272', v: 0.08 });
  },
};
export const FEN_THINGS: Readonly<Record<string, CharacterDefinition>> = { riding_light: ridingLight, false_light: falseLight, grave_lamp: graveLamp, lamp_shelf: lampShelf, good_sheet: goodSheet, lost_shutter: lostShutter, great_lamp: greatLamp, raised_floor: raisedFloor, laid_door: laidDoor };
