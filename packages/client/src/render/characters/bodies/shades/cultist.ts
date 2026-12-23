import { cloth, clothRow, join, loft, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { toGrip, type CharacterDefinition } from '../../body.ts';
import { withPosture } from '../../clips/folk.ts';
import { staffAnims } from '../../clips/staff.ts';
import { belt, castGlow, fist, horn, limb } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { skirtWeights } from '../mage.ts';
import { flake, GLOAM, moon, violet } from './kit.ts';

/** Umbral cultist: still a person, which is the worst of it. He wears the moon he helped to put out, black, behind a face with nothing on it. */
const RIG: RigSpec = {
  hipY: 0.92, hipW: 0.12, thigh: 0.38, shin: 0.37, ankle: 0.12, toe: 0.16, heel: 0.07,
  spineY: 1.06, chestY: 1.24, neckY: 1.56, neckZ: 0.02, shoulderX: 0.26, shoulderY: 1.49, upperArm: 0.31, foreArm: 0.3,
  extras: [
    ...(['F', 'B', 'R', 'L'] as const).map((f): ExtraBone => ({ name: `skirt${f}`, parent: 'hips', pos: [f === 'R' ? -0.11 : f === 'L' ? 0.11 : 0, 1.04, f === 'F' ? 0.11 : f === 'B' ? -0.11 : 0], drive: { k: 'skirt', face: f, amount: 0.62 } })),
    ...[-1, 1].map((s): ExtraBone => ({ name: s < 0 ? 'stoleR' : 'stoleL', parent: 'chest', pos: [s * 0.12, 1.5, -0.16], drive: { k: 'cloth', stiff: 34, lift: 0.08, back: 0.08, min: 0, max: 1.1, side: s * 0.05, flutter: 1.4 } })),
    { name: 'halo', parent: 'chest', pos: [0, 1.82, -0.24], drive: { k: 'float', bob: 0.02, rate: 1.1 } },
    ...[0, 1, 2, 3].map((i): ExtraBone => ({ name: `bit${i}`, parent: 'halo', pos: [Math.sin(i * 1.57 + 0.78) * 0.46, 1.82 + Math.cos(i * 1.57 + 0.78) * 0.46, -0.24], drive: { k: 'float', bob: 0.04, rate: 0.9 + i * 0.2, spin: 0.8 } })),
    { name: 'glowS', parent: 'handR', pos: [-0.26, 0.88, 1.14], drive: { k: 'glow' } },
  ],
};
const base = staffAnims(RIG);
export const umbralCultist: CharacterDefinition = {
  rig: RIG, height: 2.02, radius: 0.5, headScale: 1.08, rim: '#c9b6ff', rimStrength: 1.1, muzzle: { bone: 'glowS', at: [0, 0, 0] }, glows: ['glowS', 'glowL'], castTint: GLOAM.violet,
  anim: { ...withPosture(RIG, base, { spRx: 0.04, hdRx: 0.1 }, { hdRx: 0.02 }, { stride: 0.95, bob: 0.045 }), idle: { breath: 0.9, rate: 1.5, sway: 0.7 }, flinch: 1.1 },
  build(b) {
    const robe: Paint = { v: 0.1, top: 0.26, c: (f) => (f.y < -0.74 ? '#a99bd6' : f.g % 9 === 4 ? '#3a3458' : '#4a4272') }, inner: Paint = { v: 0.1, top: 0.2, c: '#8a80ae' }, dark: Paint = { v: 0.1, top: 0.3, c: '#2f2a46' }, silver: Paint = { v: 0.08, top: 0.3, c: (f) => (f.g % 4 ? '#b9b4cc' : '#8c86a6') }, w = skirtWeights(b, 0.02, 0.32);
    b.part('hips', warp(loft([{ y: -0.86, rx: 0.31, rz: 0.32, z: -0.03 }, { y: -0.75, rx: 0.285, rz: 0.29, z: -0.025 }, { y: -0.36, rx: 0.22, rz: 0.21 }, { y: 0.0, rx: 0.17, rz: 0.15 }, { y: 0.15, rx: 0.165, rz: 0.14 }], { n: 14, capBot: false }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.05 * Math.cos(a * 7) * Math.min(1, -y * 1.2); return [x * k, y, z * k]; }), robe, w);
    // Open down the front over something paler; long points of cloth down the back like the tails of a kite.
    b.part('skirtF', xf(cloth({ w0: 0.17, w1: 0.25, len: 0.8, cols: 3, rows: 6, thick: 0.018, curl: 0.03, flare: 0.17, hem: (u) => 0.1 * (1 - Math.abs(u)) }), { p: [0, 0.02, 0.045] }), { v: 0.1, top: 0.14, c: (f) => (clothRow(f.g, 3) >= 5 ? '#4a4272' : '#8a80ae') });
    b.part('skirtF', xf(moonSign(0.075), { p: [0, -0.34, 0.145], r: [-0.22, 0, 0] }), silver);
    b.part('spine', loft([{ y: -0.04, rx: 0.165, rz: 0.14 }, { y: 0.2, rx: 0.195, rz: 0.155 }], { n: 10 }), robe);
    b.part('chest', loft([{ y: -0.04, rx: 0.2, rz: 0.16 }, { y: 0.14, rx: 0.24, rz: 0.175 }, { y: 0.27, rx: 0.17, rz: 0.14 }, { y: 0.34, rx: 0.09, rz: 0.09 }], { n: 10 }), robe);
    belt(b, 'hips', 0.1, 0.18, 0.155, 0.07, dark, silver);
    // Shoulders cut like a crescent: two horns of stiff cloth pointing up and out.
    b.part('chest', warp(loft([{ y: 0.08, rx: 0.36, rz: 0.22 }, { y: 0.17, rx: 0.33, rz: 0.21 }, { y: 0.28, rx: 0.2, rz: 0.16 }, { y: 0.34, rx: 0.12, rz: 0.12 }], { n: 13 }), (x, y, z) => [x * 1.05, y + 0.5 * Math.max(0, Math.abs(x) - 0.22) - (y < 0.1 ? 0.12 * Math.max(0, 1 - Math.abs(x) * 5) : 0), z]), { v: 0.1, top: 0.3, c: (f) => (f.g < 13 ? '#b9b4cc' : '#2f2a46') });
    b.part('chest', xf(moonSign(0.06), { p: [0, 0.1, 0.225], r: [-0.3, 0, 0] }), violet);
    b.sides((s, n) => b.part(`stole${n}`, xf(cloth({ w0: 0.16, w1: 0.13, len: 1.12, cols: 2, rows: 8, thick: 0.014, curl: 0.02, hem: (u) => 0.16 * (1 - Math.abs(u)) }), { r: [0, Math.PI, 0] }), { v: 0.1, top: 0.14, c: (f) => (clothRow(f.g, 2) >= 7 ? GLOAM.wisp : clothRow(f.g, 2) % 3 === 2 ? '#8a80ae' : '#2f2a46') }, () => [[b.bone(`stole${s < 0 ? 'R' : 'L'}`), 1]]));
    // The black moon: a disc with a burning edge, cracked, pieces standing off it.
    b.part('halo', xf(loft([{ y: -0.012, r: 0.3 }, { y: 0.012, r: 0.3 }], { n: 20 }), { r: [Math.PI / 2, 0, 0] }), { c: '#211d30', v: 0.06, top: 0 });
    b.part('halo', tube(Array.from({ length: 19 }, (_, i): V3 => { const a = 0.5 + (i / 18) * 5.5; return [Math.sin(a) * 0.31, Math.cos(a) * 0.31, 0]; }), Array.from({ length: 19 }, (_, i) => 0.004 + 0.024 * Math.sin((Math.PI * i) / 18)), 5), { ...moon, line: 0.5 });
    b.part('halo', join(...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = 0.9 + i * 0.75, l = 0.13 + (i % 2) * 0.07; return horn([[Math.sin(a) * 0.32, Math.cos(a) * 0.32, 0], [Math.sin(a) * (0.32 + l * 0.6), Math.cos(a) * (0.32 + l * 0.6), 0], [Math.sin(a) * (0.32 + l), Math.cos(a) * (0.32 + l), 0]], 0.02, 4); })), violet);
    for (const i of [0, 1, 2, 3]) b.part(`bit${i}`, flake(0.045, i + 2), { c: '#4a4272', v: 0.1, glow: 0.1 });
    // Mask: an egg. One line across it where a mouth was thought better of.
    b.part('head', loft([{ y: -0.05, rx: 0.045, rz: 0.05, z: 0.05 }, { y: 0.02, rx: 0.09, rz: 0.1, z: 0.04 }, { y: 0.13, rx: 0.118, rz: 0.135, z: 0.02 }, { y: 0.24, rx: 0.105, rz: 0.12, z: 0.0 }, { y: 0.31, rx: 0.04, rz: 0.05, z: -0.01 }], { n: 11 }), { c: (f) => (f.nx > 0.4 ? '#cfc8e4' : '#ece6f8'), v: 0.03, top: 0.12 });
    b.part('head', tube([[-0.075, 0.06, 0.115], [0, 0.045, 0.15], [0.075, 0.06, 0.115]], [0.002, 0.007, 0.002], 4), { c: '#2f2a46', v: 0, line: 0 }); b.part('head', tube([[0.02, 0.3, 0.09], [0.035, 0.22, 0.128], [0.028, 0.15, 0.147]], [0.002, 0.008, 0.002], 4), { c: '#2f2a46', v: 0, line: 0 });
    b.part('head', loft([{ y: -0.08, rx: 0.15, rz: 0.15, z: -0.02, open: 0.62 }, { y: 0.08, rx: 0.17, rz: 0.185, z: -0.01, open: 0.78 }, { y: 0.24, rx: 0.16, rz: 0.185, z: -0.01, open: 0.66 }, { y: 0.35, rx: 0.11, rz: 0.15, z: -0.03, open: 0.3 }, { y: 0.43, rx: 0.02, rz: 0.04, z: -0.12, open: 0.05 }], { n: 11, arc: [0.7, 5.58], thick: 0.024 }), { v: 0.1, top: 0.26, c: (f) => (f.nx * f.x + f.nz * f.z < 0 && f.y < 0.3 ? '#2f2a46' : '#4a4272') });
    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.31, 0.086, 0.078), robe); b.part(`fore${n}`, limb(0.3, 0.045, 0.04), dark);
      b.part(`fore${n}`, warp(loft([{ y: -0.27, rx: 0.1, rz: 0.17, z: -0.06, tz: 0.5 }, { y: -0.1, rx: 0.085, rz: 0.11, z: -0.02 }, { y: 0.04, rx: 0.078, rz: 0.078 }], { n: 10 }), (x, y, z) => [x, y - (z < -0.1 && y < -0.1 ? 0.2 : 0), z]), { v: 0.1, top: 0.2, c: (f) => (f.ny < -0.7 ? '#8a80ae' : f.y < -0.27 ? '#b9b4cc' : '#4a4272') });
      fist(b, s, n, 0.105, dark); b.part(`shin${n}`, limb(0.37, 0.06, 0.05), dark); b.part(`foot${n}`, loft([{ y: -0.12, rx: 0.055, rz: 0.12, z: 0.05, sq: 0.3 }, { y: -0.04, rx: 0.05, rz: 0.08, z: 0.02 }, { y: 0.04, r: 0.05 }], { n: 7 }), dark); castGlow(b, `glow${n}`, 0.08, [0, -0.08, 0.05]);
    });
    // Staff with a sickle of moon on it, sharpened along the inside.
    b.part('handR', toGrip(join(tube([[0, -0.8, 0], [0, 0.2, 0], [0, 0.98, 0]], [0.018, 0.022, 0.022], 6), loft([{ y: 0.86, r: 0.034 }, { y: 0.92, r: 0.044 }, { y: 0.98, r: 0.02 }], { n: 7 }))), dark);
    b.part('handR', toGrip(tube(Array.from({ length: 11 }, (_, i): V3 => { const a = 0.75 + (i / 10) * 4.8; return [Math.sin(a) * 0.17, 1.16 + Math.cos(a) * 0.17, 0]; }), Array.from({ length: 11 }, (_, i) => 0.003 + 0.034 * Math.sin((Math.PI * i) / 10)), 5, 0.55)), silver);
    b.part('handR', toGrip(xf(flake(0.05, 4), { p: [0, 1.16, 0] })), violet); castGlow(b, 'glowS', 0.13);
  },
};
/** Thin moon lying on its back, in the plane of the cloth. */
function moonSign(r: number): Poly { return tube(Array.from({ length: 9 }, (_, i): V3 => { const a = 1.9 + (i / 8) * 2.5; return [Math.sin(a) * r, Math.cos(a) * r, 0]; }), Array.from({ length: 9 }, (_, i) => 0.002 + r * 0.24 * Math.sin((Math.PI * i) / 8)), 4, 0.5); }
