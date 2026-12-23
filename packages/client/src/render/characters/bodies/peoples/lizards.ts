import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, cloth, dome, join, loft, rock, tube, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { withPosture } from '../../clips/folk.ts';
import { spearAnims } from '../../clips/monsters/reach.ts';
import { staffAnims } from '../../clips/staff.ts';
import { laid } from '../../clips/monsters/lie.ts';
import { castGlow, eyes, horn, limb, OUTLINES } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { trunk } from '../beast-kit.ts';
import { lump, ring, ROPE } from '../giants/kit.ts';
import { fringe, necklace, strip, tailBones, tailParts } from './kit.ts';

/** Lizardfolk of Jadewater. They moved into the temples when the builders moved out, and have kept the feast days. */

const RIG = (more: readonly ExtraBone[]): RigSpec => ({
  hipY: 0.94, hipW: 0.15, thigh: 0.36, shin: 0.32, ankle: 0.28, toe: 0.22, heel: 0.04,
  spineY: 1.06, chestY: 1.26, neckY: 1.6, neckZ: 0.12, shoulderX: 0.28, shoulderY: 1.52, upperArm: 0.31, foreArm: 0.33,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.62, 0.18], drive: { k: 'jaw' } }, { name: 'skirtF', parent: 'hips', pos: [0, 0.98, 0.14], drive: { k: 'skirt', face: 'F', amount: 0.75 } }, { name: 'skirtB', parent: 'hips', pos: [0, 0.98, -0.12], drive: { k: 'skirt', face: 'B', amount: 0.4 } },
    ...tailBones(5, [0, 0.96, -0.12], 0.3, { back: 1.02, stiff: 64, wag: 0.1 }), ...more,
  ],
});
interface Hide { back: string; side: string; belly: string; band: string; claw: string; eye: string; crest: string }
function lizard(b: Body, c: Hide): void {
  const skin: Paint = { v: 0.1, top: 0.16, c: (f: Facet) => (f.nz > 0.4 && Math.abs(f.x) < 0.14 ? c.belly : f.nz < -0.3 ? (f.g % 5 === 0 ? c.band : c.back) : c.side) }, arm: Paint = { v: 0.1, top: 0.16, c: (f) => (f.nz < -0.2 || f.g % 7 === 0 ? c.back : c.side) }, crest: Paint = { c: (f) => (f.g % 3 ? c.crest : c.band), v: 0.12, top: 0.18 }, claw: Paint = { c: c.claw, v: 0.05, top: 0.24 };
  b.part('hips', loft([{ y: -0.16, rx: 0.13, rz: 0.13 }, { y: 0, rx: 0.195, rz: 0.17, z: -0.01 }, { y: 0.14, rx: 0.17, rz: 0.15 }], { n: 9 }), arm); b.part('spine', loft([{ y: -0.05, rx: 0.165, rz: 0.145 }, { y: 0.22, rx: 0.19, rz: 0.155 }], { n: 10 }), skin); b.part('chest', loft([{ y: -0.05, rx: 0.19, rz: 0.155 }, { y: 0.12, rx: 0.245, rz: 0.18, z: 0.01 }, { y: 0.26, rx: 0.22, rz: 0.155 }, { y: 0.34, rx: 0.12, rz: 0.12, z: 0.03 }], { n: 11 }), skin);
  b.part('chest', tube([[0, 0.24, 0.0], [0, 0.34, 0.07], [0, 0.42, 0.13]], [0.13, 0.115, 0.1], 8), arm);
  // Skull: a wedge, longer than it looks from the front, which is the side they show you.
  b.part('head', trunk([{ z: -0.13, y: 0.09, w: 0.09, h: 0.09 }, { z: -0.02, y: 0.1, w: 0.14, h: 0.115 }, { z: 0.1, y: 0.09, w: 0.13, h: 0.1 }, { z: 0.24, y: 0.055, w: 0.085, h: 0.066, sq: 0.3 }, { z: 0.38, y: 0.035, w: 0.07, h: 0.05, sq: 0.35 }, { z: 0.44, y: 0.03, w: 0.045, h: 0.034, sq: 0.35 }], 9), { v: 0.09, top: 0.18, c: (f) => (f.ny < -0.4 ? '#8c4a4a' : f.ny > 0.45 ? c.back : f.g % 9 === 4 ? c.band : c.side) }); b.part('jaw', trunk([{ z: -0.12, y: 0.0, w: 0.105, h: 0.055, sq: 0.3 }, { z: 0.06, y: -0.005, w: 0.085, h: 0.04, sq: 0.35 }, { z: 0.24, y: 0.0, w: 0.055, h: 0.028, sq: 0.35 }], 8), { v: 0.08, c: (f) => (f.ny > 0.5 ? '#a8505a' : c.belly) });
  const teeth: Paint = { c: PAL.cream, v: 0.04, line: 0.4 }; b.part('head', join(...[-1, 1].flatMap((s) => [0.18, 0.25, 0.32, 0.39].map((z, i) => horn([[s * (0.082 - i * 0.008), 0.015, z], [s * (0.086 - i * 0.008), -0.015, z + 0.005], [s * (0.08 - i * 0.008), -0.04 - (i % 2) * 0.015, z]], 0.013, 4)))), teeth);
  eyes(b, [0, 0.115, 0.15], 0.098, 0.046, 0.034, { c: c.eye, glow: 0.8 }, 0.25); b.part('head', join(...[-1, 1].map((s) => xf(block(0.08, 0.024, 0.09, { bev: 0.008 }), { p: [s * 0.09, 0.155, 0.12], r: [0.15, s * 0.3, s * 0.28] }))), { c: c.back, v: 0.08 });
  // Crest from the brow to the shoulder blades.
  b.part('head', join(...[0, 1, 2, 3].map((i) => horn([[0, 0.18 - i * 0.012, 0.08 - i * 0.07], [0, 0.28 - i * 0.01, 0.02 - i * 0.09], [0, 0.36 - i * 0.03, -0.1 - i * 0.1]], 0.042, 4))), crest); b.part('chest', join(...[0, 1, 2, 3].map((i) => horn([[0, 0.36 - i * 0.12, -0.08 - i * 0.02], [0, 0.4 - i * 0.12, -0.18 - i * 0.015], [0, 0.4 - i * 0.13, -0.28 - i * 0.01]], 0.045, 4))), crest);
  tailParts(b, 5, 0.3, 0.13, 0.03, { v: 0.1, top: 0.14, c: (f) => (f.nz > 0.35 ? c.belly : f.g % 14 < 7 && f.g % 3 === 0 ? c.band : c.back) }, { fin: crest });
  b.sides((s, n) => {
    b.part(`pad${n}`, lump(4, 1, [0.115, 0.1, 0.11], [s * 0.005, 0, 0]), arm); b.part(`arm${n}`, limb(0.31, 0.085, 0.06), arm); b.part(`fore${n}`, limb(0.33, 0.066, 0.05, { bulge: 0.2 }), arm);
    b.part(`hand${n}`, lump(5, 0.066, [1, 0.95, 1.1], [0, 0, 0]), arm); b.part(`hand${n}`, join(...[-0.042, 0, 0.042].map((z) => tube([[-s * -0.05, 0.01, z], [0, -0.06, z], [-s * 0.055, -0.02, z]], [0.024, 0.026, 0.012], 5))), arm);
    // Up on the toes, heel in the air.
    b.part(`leg${n}`, limb(0.36, 0.125, 0.085, { bulge: 0.12, zs: 1.2 }), arm); b.part(`shin${n}`, limb(0.32, 0.088, 0.05, { bulge: 0.18, at: 0.25 }), arm); b.part(`foot${n}`, tube([[0, 0.02, -0.01], [0, -0.12, 0.05], [0, -0.23, 0.1]], [0.056, 0.05, 0.06], 7), arm);
    b.part(`foot${n}`, join(...[-0.075, 0, 0.075].map((x) => tube([[x * 0.4, -0.23, 0.09], [x * 0.9, -0.24, 0.19], [x * 1.15, -0.262, 0.27]], [0.04, 0.034, 0.024], 5)), tube([[0, -0.22, 0.08], [0, -0.255, -0.0]], [0.03, 0.016], 5)), arm); b.part(`foot${n}`, join(...[-0.075, 0, 0.075].map((x) => horn([[x * 1.12, -0.25, 0.26], [x * 1.2, -0.245, 0.31], [x * 1.22, -0.275, 0.35]], 0.022, 4))), claw);
  });
}
const POSE = { spRx: 0.24, chRx: 0.12, hdRx: -0.32 }, JADE: Paint = { c: (f) => (f.ny > 0.3 || f.g % 5 === 0 ? '#8ff0c0' : '#3fae84'), v: 0.08, top: 0.22, glow: 0.22 }, FEATHER = (a: string, c: string): Paint => ({ v: 0.12, top: 0.16, c: (f) => (f.g % 5 === 0 ? c : a) });
const FOE = { rim: '#dcf7c8', rimStrength: 0.8, headScale: 1.12, glows: [] as string[] };

const HUNT = RIG([strip('tie', 'handR', [-0.28, 0.88, 1.06], { stiff: 18, flutter: 2.4 })]);
export const lizardHunter: CharacterDefinition = {
  ...FOE, rig: HUNT, height: 1.92, radius: 0.55, muzzle: { bone: 'handR', at: [0, 0, 1.2] },
  anim: laid(withPosture(HUNT, spearAnims(HUNT, { shield: true, hunch: 0.3, crouch: 0.12, dir: 'front' }), POSE, { ...POSE, spRx: 0.32, hipY: -0.12, hdRx: -0.42, rx: -0.4, ry: 0.06, rz: 0.04, rh: 0.3, rp: -0.1, lx: 0.26, ly: 0.02, lz: 0.42, lh: 0.25 }, { lift: 1.3, stride: 1.05 }), 0.12),
  build(b) {
    lizard(b, { back: '#3f6a4a', side: '#6c9a58', belly: '#d9cd92', band: '#c97a35', claw: '#2b2a26', eye: '#ffc03a', crest: '#d9552f' });
    b.part('hips', join(ring(0.195, 0.168, 0.03, 11, 5, [0, 0.08, 0]), lump(4, 1, [0.06, 0.06, 0.03], [0, 0.07, 0.175])), { c: (f) => (f.g > 54 ? '#d9a03c' : PAL.leatherDark), v: 0.1, top: 0.2 }); b.part('skirtF', join(cloth({ w0: 0.17, w1: 0.13, len: 0.4, cols: 3, rows: 5, thick: 0.014, hem: (u) => -0.06 * u * u })), { v: 0.09, c: (f) => (Math.floor(f.g / 6) % 2 ? '#d9b04a' : '#a8402f') }); b.part('skirtB', fringe(5, 0.0, [0.12, 0.03], 0.3, 0.05, { from: 1.9, to: 4.4, flare: 0.05, seed: 3 }), FEATHER('#3f8f8a', '#d9b04a'));
    // Bone gorget, a strap of teeth. The larger ones are from relatives.
    b.part('chest', loft([{ y: 0.12, rx: 0.255, rz: 0.195, z: 0.012 }, { y: 0.24, rx: 0.225, rz: 0.17, z: 0.01 }, { y: 0.31, rx: 0.14, rz: 0.14, z: 0.03 }], { n: 9, arc: [-1.7, 1.7], thick: 0.02 }), { c: (f) => (f.g % 2 ? '#7a5236' : '#93683f'), v: 0.1 }); b.part('chest', necklace(8, 0.12, 0.024, { x: 0.17, y: 0.24, z: 0.205, long: 1.9 }), { c: PAL.bone, v: 0.08 });
    b.sides((s, n) => { if (s > 0) b.part('padL', join(...[0, 1, 2, 3, 4].map((i) => { const a = -0.9 + i * 0.45; return tube([[0.04, 0.05, 0], [0.12, 0.12 - Math.abs(a) * 0.04, Math.sin(a) * 0.14], [0.16, 0.02, Math.sin(a) * 0.24]], [0.02, 0.05, 0.004], 4, 0.4); })), FEATHER('#a8402f', '#d9b04a')); b.part(`fore${n}`, join(...[-0.1, -0.2].map((y) => ring(0.07, 0.07, 0.013, 8, 4, [0, y, 0]))), { c: '#d9a03c', v: 0.1, top: 0.26 }); b.part(`shin${n}`, join(...[-0.14, -0.19].map((y) => ring(0.078, 0.078, 0.013, 8, 4, [0, y, 0]))), ROPE); });
    // Spear: a leaf of jade on cane.
    b.part('handR', toGrip(tube([[0, -0.86, 0], [0.01, 0, 0], [0, 1.08, 0]], [0.018, 0.022, 0.02], 6)), { c: (f) => (f.g % 6 === 0 ? '#8a6a34' : '#c9a55e'), v: 0.1 }); b.part('handR', toGrip(loft([{ y: 1.04, rx: 0.03, rz: 0.02 }, { y: 1.16, rx: 0.075, rz: 0.022 }, { y: 1.3, rx: 0.055, rz: 0.018 }, { y: 1.5, r: 0.003 }], { n: 4 })), JADE); b.part('handR', toGrip(join(...[0.96, 1.0, 1.04].map((y) => loft([{ y: y - 0.012, r: 0.03 }, { y: y + 0.012, r: 0.03 }], { n: 6 })))), { c: '#a8402f', v: 0.1 }); b.part('tie', join(...[-0.03, 0, 0.03].map((x, i) => tube([[x * 0.4, 0.02, 0], [x, -0.1, 0.01], [x * 1.4, -0.24 + i * 0.03, 0]], [0.014, 0.032, 0.003], 4, 0.4))), FEATHER('#3f8f8a', '#e8dcb8'));
    // Turtle shell, still with the pattern it was born with.
    b.part('handL', xf(dome(OUTLINES.round(0.3, 10).map(([x, y]) => [x * 0.86, y * 1.1] as [number, number]), [{ s: 0.96, z: -0.03 }, { s: 1, z: 0.01 }, { s: 0.78, z: 0.09 }, { s: 0.42, z: 0.14 }], 0.02), { p: [0.02, 0, 0.08] }), { v: 0.12, top: 0.2, c: (f) => (f.g < 10 ? '#c9b070' : f.g < 20 ? (f.g % 2 ? '#5a6a3a' : '#7d8a48') : f.g % 2 ? '#7d8a48' : '#4b5a34') }); b.part('handL', join(...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.257 + 0.3; return tube([[0.02 + Math.sin(a) * 0.11, Math.cos(a) * 0.14, 0.215], [0.02 + Math.sin(a) * 0.2, Math.cos(a) * 0.26, 0.172]], [0.008, 0.01], 3); })), { c: '#c9b070', line: 0, v: 0 });
  },
};

const SHAM = RIG([strip('mantle', 'chest', [0, 1.54, -0.14], { stiff: 28, back: 0.1, flutter: 1.2 }), { name: 'flame', parent: 'handR', pos: [-0.28, 0.88, 1.32], drive: { k: 'fire', dies: true } }, { name: 'glowS', parent: 'handR', pos: [-0.28, 0.88, 1.4], drive: { k: 'glow' } }]);
export const lizardShaman: CharacterDefinition = {
  ...FOE, rig: SHAM, height: 2.16, radius: 0.55, rim: '#c8ffe4', rimStrength: 1, muzzle: { bone: 'handR', at: [0, 0, 1.4] }, glows: ['glowS', 'glowL'], castTint: '#7af0b8',
  anim: laid(withPosture(SHAM, staffAnims(SHAM), { ...POSE, hdRx: -0.3, rx: -0.42, rz: 0.36 }, { ...POSE, spRx: 0.28, hdRx: -0.36, rz: 0.4 }, { lift: 1.2 }), 0.12),
  build(b) {
    lizard(b, { back: '#4a4f78', side: '#6f86a0', belly: '#e6d6a4', band: '#8f5fa0', claw: '#2b2a30', eye: '#9affc8', crest: '#3fae84' });
    b.part('hips', ring(0.198, 0.17, 0.034, 11, 5, [0, 0.08, 0]), { c: '#d9a03c', v: 0.1, top: 0.26 }); b.part('skirtF', cloth({ w0: 0.2, w1: 0.17, len: 0.52, cols: 3, rows: 6, thick: 0.014, hem: (u) => 0.05 * u * u }), { v: 0.08, c: (f) => (f.g % 6 === 2 || f.g % 6 === 3 ? '#e6d6a4' : Math.floor(f.g / 6) % 2 ? '#8f5fa0' : '#5f3f7a') });
    // Mantle of long feathers over the back and shoulders, three to a year.
    b.part('mantle', join(...[-3, -2, -1, 0, 1, 2, 3].flatMap((i) => [xf(tube([[0, 0.02, 0], [i * 0.02, -0.3, -0.05], [i * 0.035, -0.74 + Math.abs(i) * 0.07, 0]], [0.03, 0.075, 0.004], 5, 0.3), { p: [i * 0.075, 0, Math.abs(i) * 0.03], r: [0, 0, i * 0.09] })])), { v: 0.12, top: 0.18, c: (f) => (f.y < -0.5 ? '#f0d060' : f.y < -0.24 ? '#3fae84' : '#c9402f') }); b.part('chest', fringe(13, 0.33, [0.13, 0.12], 0.3, 0.055, { from: 0.9, to: 5.4, flare: 0.17, seed: 7, rag: 0.3 }), FEATHER('#c9402f', '#f0d060')); b.part('chest', necklace(9, 0.13, 0.03, { x: 0.17, y: 0.26, z: 0.2 }), JADE);
    // Jade mask over the brow with the sun behind it: rays of gold sheet and tail feathers.
    b.part('head', xf(loft([{ y: -0.05, rx: 0.06, rz: 0.03 }, { y: 0.04, rx: 0.115, rz: 0.05 }, { y: 0.14, rx: 0.12, rz: 0.045 }, { y: 0.2, rx: 0.07, rz: 0.03 }], { n: 8 }), { p: [0, 0.12, 0.16], r: [-0.75, 0, 0] }), JADE); b.part('head', join(...[-1, 1].map((s) => xf(block(0.05, 0.016, 0.02), { p: [s * 0.055, 0.215, 0.165], r: [-0.75, 0, s * 0.2] }))), { c: '#f0d060', glow: 0.8, line: 0, v: 0 });
    b.part('head', join(...[-3, -2, -1, 0, 1, 2, 3].map((i) => xf(loft([{ y: 0, rx: 0.028, rz: 0.012 }, { y: 0.16, rx: 0.036, rz: 0.012 }, { y: 0.3 - Math.abs(i) * 0.03, r: 0.003 }], { n: 4 }), { p: [i * 0.034, 0.21 - Math.abs(i) * 0.02, 0.03], r: [-0.35, 0, -i * 0.3] }))), { c: '#e0ab45', v: 0.08, top: 0.28 }); b.part('head', join(...[-2, -1, 0, 1, 2].map((i) => xf(tube([[0, 0, 0], [0, 0.26, -0.03], [0, 0.5 - Math.abs(i) * 0.05, -0.14]], [0.012, 0.045, 0.004], 4, 0.4), { p: [i * 0.045, 0.22, -0.02], r: [-0.3, 0, -i * 0.34] }))), { v: 0.12, top: 0.18, c: (f) => (f.y > 0.52 ? '#f0d060' : '#c9402f') });
    b.sides((s, n) => { b.part(`fore${n}`, loft([{ y: -0.26, r: 0.064 }, { y: -0.08, r: 0.078 }], { n: 8 }), { c: '#e0ab45', v: 0.1, top: 0.28 }); b.part(`arm${n}`, ring(0.088, 0.088, 0.018, 9, 4, [0, -0.12, 0]), JADE); castGlow(b, `glow${n}`, 0.08); void s; });
    // Staff with a temple lamp: a bowl between two heads that do not agree.
    b.part('handR', toGrip(tube([[0, -0.86, 0], [0.012, 0, 0], [0, 1.12, 0]], [0.02, 0.026, 0.028], 7)), { c: '#5f4030', v: 0.12 }); b.part('handR', toGrip(join(loft([{ y: 1.1, r: 0.03 }, { y: 1.18, r: 0.05 }, { y: 1.3, r: 0.13 }, { y: 1.34, r: 0.12 }], { n: 9 }), ...[-1, 1].map((s) => tube([[s * 0.03, 1.08, 0], [s * 0.16, 1.12, 0], [s * 0.2, 1.28, 0], [s * 0.15, 1.42, 0], [s * 0.24, 1.48, 0]], [0.028, 0.03, 0.026, 0.034, 0.008], 6)))), { c: '#e0ab45', v: 0.1, top: 0.28 }); const fire: Poly = loft([{ y: 0, r: 0.07 }, { y: 0.07, r: 0.085 }, { y: 0.26, r: 0.003 }], { n: 6 }); b.part('flame', xf(fire, { r: [Math.PI / 2, 0, 0] }), { c: '#7af0b8', glow: 1, line: 0.3, v: 0 }); b.part('flame', xf(rock(mulberry32(2), 0.05, { detail: 0, cuts: 0 }), { p: [0, 0, 0.05] as V3 }), { c: '#e9fff2', glow: 1, line: 0, v: 0 }); castGlow(b, 'glowS', 0.14);
  },
};
