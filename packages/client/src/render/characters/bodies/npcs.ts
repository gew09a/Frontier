import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, cloth, clothRow, dome, join, loft, rock, tube, warp, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../body.ts';
import { folkAnims, stillAnims } from '../clips/folk.ts';
import { belt, boot, castGlow, ear, fist, gaze, limb, nose, OUTLINES } from '../parts.ts';
import type { RigSpec } from '../rig.ts';
import { HERO_RIG } from './warrior.ts';

/** Townsfolk. Same skeleton as the heroes, plainer cloth, one big readable prop each. */

export const FOLK_RIG: RigSpec = { ...HERO_RIG, shoulderX: 0.25, hipW: 0.13, extras: [
  { name: 'skirtF', parent: 'hips', pos: [0, 0.92, 0.15], drive: { k: 'skirt', face: 'F', amount: 0.75 } },
  { name: 'skirtB', parent: 'hips', pos: [0, 0.92, -0.15], drive: { k: 'skirt', face: 'B', amount: 0.75 } },
  { name: 'cape0', parent: 'chest', pos: [0, 1.42, -0.17], drive: { k: 'cloth', stiff: 50, lift: 0.07, back: 0.08, min: 0.03, max: 1 } },
  { name: 'cape1', parent: 'cape0', pos: [0, 1.0, -0.17], drive: { k: 'cloth', stiff: 34, lift: 0.04, back: 0.02, min: -0.2, max: 0.7 } },
  { name: 'lamp', parent: 'handR', pos: [-0.25, 0.86, 0.86], drive: { k: 'hang', stiff: 30, swing: 0.3 } },
] };

export interface FolkLook { tunic: string; trim: string; sleeve: string; legs: string; skin: string; hair: string; boots?: string; belly?: number; beard?: string; long?: number; bareHead?: boolean; /** Of the eye, where it shows. */ white?: string }

export function folk(b: Body, o: FolkLook): void {
  const fat = o.belly ?? 0, tunic: Paint = { c: o.tunic, v: 0.06 }, skin: Paint = { c: o.skin, v: 0.03 }, face: Paint = { ...skin, glow: 0.2 }, hair: Paint = { c: o.hair, v: 0.08 };
  b.part('hips', loft([{ y: -0.14, rx: 0.12, rz: 0.12 }, { y: 0, rx: 0.19 + fat, rz: 0.15 + fat }, { y: 0.14, rx: 0.18 + fat, rz: 0.145 + fat }], { n: 9 }), { c: o.legs });
  b.part('spine', loft([{ y: -0.05, rx: 0.17 + fat, rz: 0.14 + fat * 1.3, z: fat * 0.4 }, { y: 0.08, rx: 0.185 + fat * 1.1, rz: 0.15 + fat * 1.6, z: fat * 0.5 }, { y: 0.18, rx: 0.2 + fat * 0.8, rz: 0.155 + fat, z: fat * 0.3 }], { n: 10 }), tunic);
  b.part('chest', loft([{ y: -0.03, rx: 0.2 + fat * 0.8, rz: 0.155 + fat, z: fat * 0.3 }, { y: 0.12, rx: 0.235 + fat * 0.3, rz: 0.175 + fat * 0.4, z: 0.01 }, { y: 0.24, rx: 0.21, rz: 0.15 }, { y: 0.32, rx: 0.1, rz: 0.1 }], { n: 10 }), tunic);
  b.part('chest', loft([{ y: 0.26, rx: 0.135, rz: 0.125 }, { y: 0.36, rx: 0.125, rz: 0.12, tz: -0.2 }], { n: 8 }), { c: o.trim });
  belt(b, 'hips', 0.09, 0.19 + fat, 0.155 + fat, 0.07, { c: PAL.leatherDark }, { c: PAL.brass, top: 0.2 }, fat * 0.3);
  const len = o.long ?? 0.32, rows = 4, c = (f: { g: number }) => (clothRow(f.g, 5) === rows - 1 ? o.trim : o.tunic);
  b.part('skirtF', xf(cloth({ w0: 0.32 + fat * 1.6, w1: 0.4 + fat * 1.6, len, cols: 5, rows, curl: 0.09, flare: 0.05 }), { p: [0, 0, fat * 0.9] }), { c, v: 0.06 });
  b.part('skirtB', xf(cloth({ w0: 0.34 + fat * 1.6, w1: 0.42 + fat * 1.6, len: len + 0.03, cols: 5, rows, curl: 0.09, flare: 0.05 }), { r: [0, Math.PI, 0], p: [0, 0, -fat * 0.8] }), { c, v: 0.06 });

  b.part('head', loft([{ y: -0.02, rx: 0.075, rz: 0.08 }, { y: 0.05, rx: 0.115, rz: 0.125, z: 0.02 }, { y: 0.14, rx: 0.15, rz: 0.155, z: 0.012 }, { y: 0.26, rx: 0.145, rz: 0.15 }, { y: 0.34, rx: 0.09, rz: 0.1 }], { n: 9 }), face);
  b.part('head', xf(nose(0.055, 0.082, 0.062), { p: [0, 0.152, 0.162] }), face);
  gaze(b, [0.062, 0.192, 0.148], 0.026, { c: '#2b2027' }, { lash: '#241a1c', lid: { c: o.skin, glow: 0.1, top: 0 }, white: o.white });
  for (const s of [-1, 1]) {
    b.part('head', xf(block(0.068, 0.02, 0.024), { p: [s * 0.064, 0.23, 0.15], r: [0, s * 0.35, s * 0.1] }), { ...hair, line: 0 });
    b.part('head', xf(ear(0.034, 0.072, 0.052), { p: [s * 0.152, 0.162, 0.0] }), skin);
  }
  if (!o.bareHead) b.part('head', loft([{ y: 0.03, rx: 0.12, rz: 0.07, z: -0.09 }, { y: 0.16, rx: 0.158, rz: 0.12, z: -0.055 }, { y: 0.3, rx: 0.152, rz: 0.15, z: -0.02 }, { y: 0.375, rx: 0.08, rz: 0.09, z: -0.02 }], { n: 8 }), hair);
  if (o.beard) b.part('head', loft([{ y: -0.17, rx: 0.025, rz: 0.02, z: 0.15 }, { y: -0.05, rx: 0.095, rz: 0.06, z: 0.12 }, { y: 0.08, rx: 0.135, rz: 0.085, z: 0.085 }, { y: 0.12, rx: 0.12, rz: 0.07, z: 0.095 }], { n: 7 }), { c: o.beard, v: 0.07 });

  b.sides((s, n) => {
    b.part(`arm${n}`, limb(0.29, 0.085, 0.072), { c: o.sleeve });
    b.part(`fore${n}`, limb(0.28, 0.066, 0.055), skin);
    b.part(`fore${n}`, loft([{ y: -0.09, rx: 0.085, rz: 0.088 }, { y: -0.03, rx: 0.088, rz: 0.09 }, { y: 0.03, rx: 0.075, rz: 0.075 }], { n: 7 }), { c: o.sleeve });
    fist(b, s, n, 0.145, skin);
    b.part(`leg${n}`, limb(0.36, 0.11, 0.085), { c: o.legs });
    b.part(`shin${n}`, limb(0.34, 0.09, 0.075), { c: o.legs });
    b.part(`shin${n}`, loft([{ y: -0.3, r: 0.085 }, { y: -0.13, r: 0.1 }, { y: -0.1, r: 0.092 }], { n: 7 }), { c: o.boots ?? PAL.leather });
    boot(b, n, { ankle: 0.13, w: 0.09, len: 0.23, upper: { c: o.boots ?? PAL.leather }, sole: { c: PAL.leatherDark } });
  });
}

export const FRIEND = { rig: FOLK_RIG, rim: '#ffe6bd', headScale: 1.1, muzzle: { bone: 'handR', at: [0, 0, 0.9] as V3 } };

export const villager: CharacterDefinition = {
  ...FRIEND, height: 1.98, anim: folkAnims(FOLK_RIG, {}),
  build(b) {
    folk(b, { tunic: PAL.creamShade, trim: PAL.brassDark, sleeve: PAL.cream, legs: PAL.woodDark, skin: PAL.skin, hair: PAL.hair });
    b.part('skirtF', xf(cloth({ w0: 0.24, w1: 0.28, len: 0.4, cols: 4, rows: 3, curl: 0.05, flare: 0.06 }), { p: [0, 0.02, 0.03] }), { c: PAL.teal });
    b.part('chest', xf(warp(block(0.22, 0.3, 0.02), (x, y, z) => [x, y, z - x * x * 1.6]), { p: [0, 0.02, 0.195], r: [-0.05, 0, 0] }), { c: PAL.teal });
    // Straw hat, wide and lopsided.
    b.part('head', xf(loft([{ y: 0.24, rx: 0.34, rz: 0.36 }, { y: 0.265, rx: 0.34, rz: 0.36 }, { y: 0.31, rx: 0.17, rz: 0.18 }, { y: 0.41, rx: 0.13, rz: 0.14 }, { y: 0.44, rx: 0.07, rz: 0.08 }], { n: 11 }), { r: [0.06, 0, 0.09] }), { c: '#d9b765', v: 0.09, top: 0.18 });
    b.part('head', xf(loft([{ y: 0.3, rx: 0.176, rz: 0.186 }, { y: 0.345, rx: 0.165, rz: 0.175 }], { n: 11 }), { r: [0.06, 0, 0.09] }), { c: PAL.crimson });
    // Hay fork.
    b.part('handR', toGrip(loft([{ y: -0.98, r: 0.022 }, { y: 0.62, r: 0.024 }], { n: 5 })), { c: PAL.wood });
    b.part('handR', toGrip(join(tube([[-0.12, 0.66, 0], [0.12, 0.66, 0]], [0.022, 0.022], 5), ...[-0.12, 0, 0.12].map((x) => tube([[x, 0.64, 0], [x * 1.1, 0.8, 0.03], [x, 0.98, 0]], [0.018, 0.018, 0.004], 5)))), { c: PAL.steelDark });
  },
};

export const guard: CharacterDefinition = {
  ...FRIEND, height: 1.98, muzzle: { bone: 'handR', at: [0, 0, 1.2] },
  anim: folkAnims(FOLK_RIG, { rx: -0.42, lx: 0.4, ly: -0.12, lz: 0.2, lh: 0.7, lp: 0, le: 0.1 }, { rp: -0.35, rh: 0.05, ry: -0.02, lx: 0.26, ly: 0.0, lz: 0.42, lh: 0.3, spRx: 0.08 }),
  build(b) {
    folk(b, { tunic: PAL.teal, trim: PAL.cream, sleeve: PAL.steelDark, legs: PAL.woodDark, skin: PAL.skin, hair: PAL.hair, long: 0.4 });
    const steel: Paint = { c: PAL.steel, v: 0.05, top: 0.16 };
    b.part('chest', loft([{ y: -0.02, rx: 0.215, rz: 0.17 }, { y: 0.12, rx: 0.255, rz: 0.195, z: 0.01 }, { y: 0.24, rx: 0.23, rz: 0.17 }, { y: 0.29, rx: 0.15, rz: 0.13 }], { n: 10 }), { ...steel, c: (f) => (Math.abs(f.x) < 0.09 && f.nz > 0.3 ? PAL.teal : PAL.steel) });
    // Kettle hat: the brim makes a guard a guard from any distance.
    b.part('head', loft([{ y: 0.21, rx: 0.27, rz: 0.29 }, { y: 0.235, rx: 0.27, rz: 0.29 }, { y: 0.275, rx: 0.175, rz: 0.19 }, { y: 0.37, rx: 0.14, rz: 0.15 }, { y: 0.44, rx: 0.02, rz: 0.03 }], { n: 10 }), steel);
    b.part('head', loft([{ y: 0.265, rx: 0.182, rz: 0.197 }, { y: 0.3, rx: 0.172, rz: 0.187 }], { n: 10 }), { c: PAL.brass });
    b.sides((s, n) => b.part(`pad${n}`, b.mir(s, xf(loft([{ y: -0.14, rx: 0.13, rz: 0.15, sq: 0.3 }, { y: -0.03, rx: 0.135, rz: 0.155, sq: 0.3 }, { y: 0.06, rx: 0.08, rz: 0.1 }], { n: 7 }), { p: [0.03, 0.02, 0], r: [0, 0, -0.35] })), steel));
    b.part('handR', toGrip(loft([{ y: -0.95, r: 0.022 }, { y: 1.05, r: 0.024 }], { n: 5 })), { c: PAL.wood });
    b.part('handR', toGrip(loft([{ y: 1.0, rx: 0.035, rz: 0.03 }, { y: 1.1, rx: 0.085, rz: 0.02 }, { y: 1.4, rx: 0.004, rz: 0.003 }], { n: 4 })), steel);
    b.part('handR', toGrip(loft([{ y: 0.72, r: 0.022 }, { y: 0.8, r: 0.085 }, { y: 0.98, r: 0.032 }], { n: 7 })), { c: PAL.crimson, v: 0.12 });
    b.part('handL', xf(dome(OUTLINES.round(0.36, 10), [{ s: 0.98, z: -0.02 }, { s: 1, z: 0.015 }, { s: 0.86, z: 0.04 }, { s: 0.82, z: 0.02 }, { s: 0.3, z: 0.055 }, { s: 0.24, z: 0.1 }], 0.02), { p: [0.02, 0, 0.09] }), { v: 0.05, c: (f) => (f.g < 30 || f.g >= 40 ? PAL.brass : f.g % 2 ? PAL.teal : PAL.cream) });
  },
};

export const elder: CharacterDefinition = {
  ...FRIEND, height: 1.86,
  anim: folkAnims(FOLK_RIG, { hipY: -0.05, spRx: 0.22, chRx: 0.16, hdRx: -0.26, rx: -0.36, ry: 0.0, rz: 0.36, rp: -1.66 }, {}, { stride: 0.8, lean: 0.12 }),
  build(b) {
    folk(b, { tunic: PAL.crimsonDark, trim: PAL.brass, sleeve: PAL.crimson, legs: PAL.leatherDark, skin: PAL.skinDark, hair: '#cfc6b4', beard: '#d8cfbd', long: 0.6 });
    const long = loft([{ y: -0.42, rx: 0.02, rz: 0.015, z: 0.17 }, { y: -0.2, rx: 0.075, rz: 0.035, z: 0.16 }, { y: 0.0, rx: 0.11, rz: 0.05, z: 0.13 }], { n: 6 });
    b.part('head', long, { c: '#d8cfbd', v: 0.07 });
    // Fringed shawl and a chain of office.
    b.part('chest', warp(loft([{ y: 0.0, rx: 0.33, rz: 0.25 }, { y: 0.17, rx: 0.28, rz: 0.2 }, { y: 0.31, rx: 0.13, rz: 0.13 }], { n: 11 }), (x, y, z) => [x, y - (y < 0.1 ? 0.18 * Math.max(0, 1 - Math.abs(x) * 3.4) : 0), z]), { c: (f) => (f.g < 11 ? PAL.creamShade : PAL.cream), v: 0.07 });
    b.part('chest', xf(dome(OUTLINES.round(0.05, 8), [{ s: 1, z: 0 }, { s: 0.6, z: 0.02 }], 0.01), { p: [0, 0.02, 0.27], r: [-0.2, 0, 0] }), { c: PAL.brass, top: 0.2 });
    // Gnarled staff with a crook, and a lantern swinging from it.
    b.part('handR', toGrip(tube([[0, -0.98, 0], [0.015, -0.4, 0], [-0.015, 0.2, 0], [0.01, 0.75, 0], [-0.03, 0.96, 0], [-0.13, 1.03, 0], [-0.2, 0.95, 0], [-0.17, 0.87, 0]], [0.028, 0.034, 0.032, 0.038, 0.034, 0.03, 0.026, 0.012], 6)), { c: PAL.woodDark, v: 0.1 });
    b.part('lamp', join(xf(block(0.012, 0.1, 0.012), { p: [0, -0.05, 0.16] }), xf(loft([{ y: -0.16, r: 0.075 }, { y: -0.1, r: 0.02 }], { n: 6 }), { p: [0, 0.03, 0.16] }), xf(loft([{ y: -0.33, r: 0.065 }, { y: -0.3, r: 0.07 }], { n: 6 }), { p: [0, 0.03, 0.16] })), { c: PAL.brassDark, top: 0.2 });
    b.part('lamp', xf(rock(mulberry32(2), 0.055, { detail: 0, cuts: 0, squash: [0.9, 1.3, 0.9] }), { p: [0, -0.2, 0.16] }), { c: '#ffd98a', glow: 0.95, line: 0 });
  },
};

export const merchant: CharacterDefinition = {
  ...FRIEND, height: 1.98,
  anim: folkAnims(FOLK_RIG, { rx: -0.34, ry: -0.08, rz: 0.26, rp: -0.4, rh: 0.6, re: 0.5, lx: 0.32, ly: 0.02, lz: 0.4, lp: -0.6, lh: -0.2, le: 0.4, spRx: 0.08 }, {}, { stride: 0.85, sway: 1.8 }),
  build(b) {
    folk(b, { tunic: PAL.brassDark, trim: PAL.cream, sleeve: PAL.teal, legs: PAL.leatherDark, skin: PAL.skin, hair: PAL.leatherDark, belly: 0.085, long: 0.3 });
    b.part('head', join(...[-1, 1].map((s) => xf(loft([{ y: -0.09, r: 0.004 }, { y: 0, rx: 0.026, rz: 0.03 }, { y: 0.03, r: 0.01 }], { n: 5 }), { p: [s * 0.045, 0.1, 0.165], r: [0, 0, s * 1.25] }))), { c: PAL.leatherDark });
    // Soft cap with a teal plume.
    b.part('head', xf(loft([{ y: 0.24, rx: 0.17, rz: 0.18 }, { y: 0.3, rx: 0.21, rz: 0.22, x: 0.03 }, { y: 0.38, rx: 0.18, rz: 0.18, x: 0.06 }, { y: 0.42, rx: 0.08, rz: 0.08, x: 0.07 }], { n: 9 }), {}), { c: PAL.crimson, v: 0.07 });
    b.part('head', loft([{ y: 0.235, rx: 0.178, rz: 0.188 }, { y: 0.275, rx: 0.182, rz: 0.192 }], { n: 9 }), { c: PAL.cream });
    b.part('head', tube([[-0.15, 0.3, 0.05], [-0.22, 0.44, -0.02], [-0.24, 0.56, -0.13], [-0.2, 0.62, -0.26]], [0.015, 0.045, 0.05, 0.004], 5, 0.35), { c: PAL.tealPale, v: 0.1 });
    // The pack is the character: taller than he is, bedroll on top, pans and a lantern off the sides.
    b.part('chest', xf(block(0.5, 0.6, 0.32, { bev: 0.07, n: 8, tx: 0.9 }), { p: [0, 0.05, -0.36], r: [-0.06, 0, 0.02] }), { c: PAL.leather, v: 0.07 });
    b.part('chest', xf(block(0.53, 0.09, 0.35, { bev: 0.02 }), { p: [0, 0.18, -0.36], r: [-0.06, 0, 0.02] }), { c: PAL.leatherDark });
    b.part('chest', xf(loft([{ y: -0.36, r: 0.1 }, { y: -0.34, r: 0.12 }, { y: 0.34, r: 0.12 }, { y: 0.36, r: 0.1 }], { n: 8 }), { r: [0, 0, Math.PI / 2], p: [0, 0.46, -0.36] }), { c: (f) => (Math.abs(f.x) > 0.2 ? PAL.cream : PAL.teal), v: 0.06 });
    b.part('chest', xf(dome(OUTLINES.round(0.13, 8), [{ s: 1, z: 0 }, { s: 0.92, z: 0.03 }, { s: 0.86, z: 0.01 }], 0.03), { p: [-0.29, 0.02, -0.36], r: [0, -Math.PI / 2, 0] }), { c: PAL.steelDark, top: 0.2 });
    b.part('chest', xf(tube([[0, 0.12, 0], [0, 0.32, 0]], [0.016, 0.014], 5), { p: [-0.31, 0.02, -0.36] }), { c: PAL.steelDark });
    b.part('chest', xf(loft([{ y: -0.1, r: 0.06 }, { y: 0.02, r: 0.075 }, { y: 0.09, r: 0.02 }], { n: 6 }), { p: [0.31, -0.02, -0.34] }), { c: PAL.brass, top: 0.2 });
    for (const s of [-1, 1]) b.part('chest', xf(warp(block(0.05, 0.4, 0.025), (x, y, z) => [x, y, z - y * y * 0.9]), { p: [s * 0.14, 0.13, 0.19] }), { c: PAL.leatherDark });
    b.part('hips', xf(rock(mulberry32(6), 0.085, { detail: 1, cuts: 0, squash: [1, 1.1, 0.8] }), { p: [0.24, 0.0, 0.13] }), { c: PAL.brass, v: 0.08 });
  },
};

/** Anyone the client does not know by name: a hooded traveller. Clearly a person, clearly not a foe. */
export const wanderer: CharacterDefinition = {
  ...FRIEND, height: 1.94, anim: folkAnims(FOLK_RIG, {}),
  build(b) {
    folk(b, { tunic: PAL.cream, trim: PAL.brassDark, sleeve: PAL.creamShade, legs: PAL.woodDark, skin: PAL.skin, hair: PAL.hair, bareHead: true });
    const cape = { c: '#6c7f86', v: 0.07 };
    b.part('cape0', xf(cloth({ w0: 0.4, w1: 0.66, len: 0.86, cols: 6, rows: 6, thick: 0.022, curl: 0.13, pleat: 0.014 }), { r: [0, Math.PI, 0] }), { ...cape, fade: [-0.9, 0, 0.75] }, chain([b.bone('cape0'), b.bone('cape1')], [0.42, 0.44]));
    b.part('chest', loft([{ y: 0.05, rx: 0.31, rz: 0.23 }, { y: 0.2, rx: 0.26, rz: 0.19 }, { y: 0.33, rx: 0.12, rz: 0.12 }], { n: 10 }), cape);
    b.part('head', loft([{ y: -0.03, rx: 0.17, rz: 0.17, z: -0.02, open: 0.55 }, { y: 0.12, rx: 0.19, rz: 0.205, z: 0, open: 0.72 }, { y: 0.25, rx: 0.18, rz: 0.21, open: 0.6 }, { y: 0.35, rx: 0.13, rz: 0.19, z: -0.02, open: 0.1 }, { y: 0.41, rx: 0.02, rz: 0.05, z: -0.14, open: 0.03 }], { n: 10, arc: [0.7, Math.PI * 2 - 0.7], thick: 0.026 }), cape);
    b.part('handR', toGrip(tube([[0, -0.98, 0], [0.02, -0.3, 0], [-0.01, 0.3, 0], [0.02, 0.72, 0]], [0.024, 0.03, 0.028, 0.034], 5)), { c: PAL.wood, v: 0.1 });
    castGlow(b, 'glowL', 0.07);
  },
};

/** Interactable that has no visual of its own yet: a strapped supply stack. */
export const supplies: CharacterDefinition = {
  rig: HERO_RIG, rim: '#ffe6bd', height: 1.1, anim: stillAnims(HERO_RIG), muzzle: { bone: 'root', at: [0, 0.6, 0] },
  build(b) {
    const wood: Paint = { c: PAL.wood, v: 0.1 }, iron: Paint = { c: PAL.steelDark, top: 0.2 };
    const crate = (p: V3, r: number, k: number) => {
      b.part('root', xf(block(0.56 * k, 0.5 * k, 0.56 * k, { bev: 0.02 }), { p, r: [0, r, 0] }), wood);
      for (const y of [-0.2, 0.2]) b.part('root', xf(block(0.6 * k, 0.07 * k, 0.6 * k), { p: [p[0], p[1] + y * k, p[2]], r: [0, r, 0] }), { c: PAL.woodDark });
    };
    crate([-0.18, 0.25, 0], 0.15, 1); crate([0.42, 0.2, 0.12], -0.3, 0.78); crate([-0.05, 0.72, 0.0], 0.5, 0.78);
    b.part('root', xf(loft([{ y: 0, r: 0.15 }, { y: 0.12, r: 0.19 }, { y: 0.34, r: 0.19 }, { y: 0.46, r: 0.15 }], { n: 9 }), { p: [0.2, 0, -0.42] }), wood);
    b.part('root', xf(join(loft([{ y: 0.1, r: 0.195 }, { y: 0.15, r: 0.2 }], { n: 9 }), loft([{ y: 0.31, r: 0.2 }, { y: 0.36, r: 0.195 }], { n: 9 })), { p: [0.2, 0, -0.42] }), iron);
    b.part('root', xf(cloth({ w0: 0.34, w1: 0.3, len: 0.36, cols: 3, rows: 3 }), { p: [-0.22, 0.52, 0.31], r: [0, 0.15, 0] }), { c: PAL.crimson });
  },
};
