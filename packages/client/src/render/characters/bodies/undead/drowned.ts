import { mulberry32 } from '@frontier/shared';
import { cloth, clothRow, join, loft, rock, tube, warp, xf, type Paint } from '../../../materials/geo/index.ts';
import { chain, toGrip, type CharacterDefinition } from '../../body.ts';
import { withPosture } from '../../clips/folk.ts';
import { shambleAnims } from '../../clips/shamble.ts';
import { staffAnims } from '../../clips/staff.ts';
import { castGlow, horn, limb } from '../../parts.ts';
import type { RigSpec } from '../../rig.ts';
import { hood } from '../costume.ts';
import { skirtWeights } from '../mage.ts';
import { bareFoot, barnacles, clawHand, deadHead, DROWNED, flesh, rag, ragPaint, SHELL, weeds, WEED } from './kit.ts';

/** The drowned of the fen and of the abbey under it. They came up fat with water, and they brought their lights. */

const LAMP = '#b6f58a', skin = flesh(DROWNED), nail: Paint = { c: '#3a4746', v: 0.06 };
const VILLAGER: RigSpec = {
  hipY: 0.84, hipW: 0.15, thigh: 0.35, shin: 0.34, ankle: 0.13, toe: 0.17, heel: 0.08,
  spineY: 0.97, chestY: 1.18, neckY: 1.5, neckZ: 0.06, shoulderX: 0.34, shoulderY: 1.42, upperArm: 0.31, foreArm: 0.3,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.52, 0.06], drive: { k: 'jaw' } },
    { name: 'skirtF', parent: 'hips', pos: [0, 0.94, 0.27], drive: { k: 'skirt', face: 'F', amount: 0.7 } }, { name: 'skirtB', parent: 'hips', pos: [0, 0.94, -0.21], drive: { k: 'skirt', face: 'B', amount: 0.7 } },
    { name: 'weed0', parent: 'chest', pos: [0.1, 1.46, -0.2], drive: { k: 'cloth', stiff: 30, lift: 0.08, back: 0.05, min: 0, max: 1 } }, { name: 'weed1', parent: 'chest', pos: [-0.2, 1.44, 0.16], drive: { k: 'cloth', stiff: 30, lift: 0.05, back: 0.0, min: -0.5, max: 0.6 } },
    { name: 'lamp', parent: 'handL', pos: [0.34, 0.81, 0], drive: { k: 'hang', stiff: 26, swing: 0.8 } },
  ],
};
export const drowned: CharacterDefinition = {
  rig: VILLAGER, anim: shambleAnims(VILLAGER, { sp: 0.16, ch: 0.14, hd: -0.12, loll: 0.22, heavy: 1.35, thick: 0.3 }), height: 1.86, radius: 0.65, headScale: 1.1, rim: '#c8f0dc', rimStrength: 0.85, muzzle: { bone: 'head', at: [0, 0, 0.22] }, castMuzzle: { bone: 'lamp', at: [0, -0.3, 0] }, glows: [], castTint: LAMP,
  build(b) {
    // A shirt that fitted once. The belly has come out under it, and something has been at the belly.
    const shirt: Paint = { v: 0.12, top: 0.18, c: (f) => (f.g % 9 === 2 ? '#5b6a5a' : '#7c8570') }, breeches: Paint = { c: '#4d4a44', v: 0.12 };
    b.part('hips', loft([{ y: -0.16, rx: 0.17, rz: 0.17 }, { y: 0.0, rx: 0.26, rz: 0.24, z: 0.02 }, { y: 0.14, rx: 0.3, rz: 0.29, z: 0.05 }], { n: 10 }), breeches);
    b.part('spine', loft([{ y: -0.08, rx: 0.3, rz: 0.29, z: 0.06 }, { y: 0.06, rx: 0.345, rz: 0.34, z: 0.09 }, { y: 0.2, rx: 0.33, rz: 0.31, z: 0.07 }, { y: 0.28, rx: 0.29, rz: 0.25, z: 0.03 }], { n: 11 }), skin);
    b.part('spine', join(tube([[-0.13, 0.12, 0.395], [-0.03, 0.03, 0.43], [0.02, -0.02, 0.425]], [0.004, 0.014, 0.004], 4), tube([[0.12, 0.17, 0.375], [0.13, 0.06, 0.4]], [0.004, 0.012], 4)), { c: DROWNED.sore, v: 0.1, line: 0 });
    b.part('chest', warp(loft([{ y: -0.12, rx: 0.345, rz: 0.3, z: 0.05 }, { y: 0.02, rx: 0.325, rz: 0.265, z: 0.03 }, { y: 0.17, rx: 0.3, rz: 0.215 }, { y: 0.28, rx: 0.17, rz: 0.14, z: 0.02 }], { n: 12 }), (x, y, z) => [x, y - (y < -0.08 ? 0.07 * Math.sin(Math.atan2(x, z) * 5) : 0), z]), shirt);
    b.part('chest', tube([[0, 0.22, 0.02], [0, 0.32, 0.06], [0, 0.37, 0.07]], [0.13, 0.11, 0.1], 8), skin);
    deadHead(b, 1.02, DROWNED, LAMP, {});
    // Hair plastered down, and a crown of what grows on the bottom.
    b.part('head', loft([{ y: 0.19, rx: 0.15, rz: 0.17, z: -0.03, open: 0.95 }, { y: 0.28, rx: 0.14, rz: 0.165, z: -0.03, open: 0.75 }, { y: 0.35, rx: 0.07, rz: 0.09, z: -0.035, open: 0.2 }], { n: 9, arc: [0.9, 5.38], thick: 0.02 }), { c: '#37423a', v: 0.12, top: 0.25 });
    b.part('head', weeds([[-0.13, 0.27, 0.06], [-0.14, 0.24, -0.04], [0.13, 0.28, 0.05], [0.12, 0.2, -0.09], [0.0, 0.25, -0.17], [-0.06, 0.22, -0.16]], (i) => 0.3 + (i % 3) * 0.1, 0.034, 5), WEED);
    b.part('weed0', weeds([[-0.16, 0, 0], [-0.06, 0.02, -0.01], [0.05, 0.02, 0], [0.13, 0, 0.01]], (i) => 0.55 + (i % 2) * 0.24, 0.055, 2), WEED);
    b.part('weed1', join(weeds([[-0.03, 0, 0.06], [0.05, 0.01, 0.07], [0.12, 0.02, 0.06]], (i) => 0.42 + (i % 2) * 0.2, 0.05, 7)), WEED);
    b.part('chest', tube([[-0.31, 0.27, 0.06], [-0.18, 0.22, 0.23], [0.04, 0.1, 0.31], [0.26, -0.04, 0.24], [0.33, -0.1, 0.02], [0.22, 0.0, -0.22], [-0.1, 0.2, -0.22], [-0.31, 0.27, -0.06]], [0.02, 0.024, 0.024, 0.022, 0.02, 0.02, 0.022, 0.02], 5), { c: '#a3976f', v: 0.14 });
    b.part('chest', barnacles([[[0.29, 0.13, 0.12], 0.045], [[0.31, 0.06, 0.05], 0.035], [[0.26, 0.19, 0.02], 0.04], [[-0.18, 0.24, -0.15], 0.045], [[-0.26, 0.17, -0.12], 0.035]]), SHELL);
    const clothP = ragPaint('#4d4a44', '#3c3a36', 5, 3);
    b.part('skirtF', rag(0.36, 0.26, 1, { tear: 0.07 }), clothP); b.part('skirtB', xf(rag(0.4, 0.3, 3, { tear: 0.09 }), { r: [0, Math.PI, 0] }), clothP);
    // Miller's lantern. It has been burning since the day the dam went.
    const iron: Paint = { c: '#54605c', v: 0.12, top: 0.25 };
    b.part('lamp', join(tube([[0, 0.02, 0], [0, -0.1, 0]], [0.01, 0.01], 4), tube([[-0.07, -0.16, 0], [-0.05, -0.1, 0], [0.05, -0.1, 0], [0.07, -0.16, 0]], [0.01, 0.012, 0.012, 0.01], 4), loft([{ y: -0.22, r: 0.1 }, { y: -0.17, r: 0.045 }], { n: 6 }), loft([{ y: -0.46, r: 0.095 }, { y: -0.42, r: 0.1 }], { n: 6 }), ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return tube([[Math.sin(a) * 0.088, -0.42, Math.cos(a) * 0.088], [Math.sin(a) * 0.088, -0.22, Math.cos(a) * 0.088]], [0.01, 0.01], 4); })), iron);
    b.part('lamp', loft([{ y: -0.42, r: 0.055 }, { y: -0.34, r: 0.074 }, { y: -0.24, r: 0.03 }], { n: 6 }), { c: LAMP, glow: 1, v: 0, top: 0, line: 0 });
    b.part('lamp', weeds([[0.07, -0.44, 0.03], [-0.05, -0.45, -0.05]], (i) => 0.2 + i * 0.1, 0.03, 3), WEED);
    b.sides((s, n) => {
      b.part(`pad${n}`, b.mir(s, loft([{ y: -0.14, rx: 0.115, rz: 0.125 }, { y: 0.0, rx: 0.13, rz: 0.14 }, { y: 0.08, rx: 0.08, rz: 0.1 }], { n: 8 })), shirt);
      b.part(`arm${n}`, limb(0.31, 0.105, 0.085, { bulge: 0.12 }), s > 0 ? shirt : skin); b.part(`fore${n}`, limb(0.3, 0.095, 0.075, { bulge: 0.18 }), skin);
      if (s > 0) b.part(`arm${n}`, warp(loft([{ y: -0.34, rx: 0.115, rz: 0.12 }, { y: -0.2, rx: 0.105, rz: 0.11 }], { n: 9 }), (x, y, z) => [x, y - (y < -0.3 ? 0.03 * Math.sin(Math.atan2(x, z) * 4) : 0), z]), shirt);
      clawHand(b, s, n, 0.135, 0.85, { c: '#6b8279', v: 0.1 }, nail);
      b.part(`leg${n}`, limb(0.35, 0.145, 0.105, { bulge: 0.06 }), breeches); b.part(`shin${n}`, limb(0.34, 0.1, 0.08, { bulge: 0.14 }), skin);
      b.part(`shin${n}`, warp(loft([{ y: -0.16, rx: 0.115, rz: 0.12 }, { y: 0.02, rx: 0.11, rz: 0.115 }], { n: 9 }), (x, y, z) => [x, y - (y < -0.1 ? 0.04 * Math.sin(Math.atan2(x, z) * 4 + s) : 0), z]), breeches);
      bareFoot(b, n, 0.13, 0.27, 0.075, { c: '#6b8279', v: 0.1 }, nail);
    });
  },
};

const MONK: RigSpec = {
  hipY: 0.92, hipW: 0.12, thigh: 0.38, shin: 0.36, ankle: 0.13, toe: 0.16, heel: 0.07,
  spineY: 1.06, chestY: 1.25, neckY: 1.58, neckZ: 0.05, shoulderX: 0.27, shoulderY: 1.5, upperArm: 0.32, foreArm: 0.31,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.6, 0.06], drive: { k: 'jaw' } },
    ...(['F', 'B', 'R', 'L'] as const).map((f) => ({ name: `skirt${f}`, parent: 'hips', pos: [f === 'R' ? -0.12 : f === 'L' ? 0.12 : 0, 1.04, f === 'F' ? 0.12 : f === 'B' ? -0.12 : 0] as const, drive: { k: 'skirt', face: f, amount: 0.55 } as const })),
    { name: 'cape0', parent: 'chest', pos: [0, 1.5, -0.2], drive: { k: 'cloth', stiff: 40, lift: 0.06, back: 0.06, min: 0, max: 0.9 } }, { name: 'cape1', parent: 'cape0', pos: [0, 1.1, -0.2], drive: { k: 'cloth', stiff: 28, lift: 0.04, back: 0.03, min: -0.2, max: 0.7 } },
    { name: 'beads', parent: 'hips', pos: [-0.16, 1.02, 0.13], drive: { k: 'cloth', stiff: 40, lift: 0.05, back: 0, min: -0.5, max: 0.6 } },
    { name: 'bell', parent: 'handR', pos: [-0.27, 0.87, 1.06], drive: { k: 'hang', stiff: 24, swing: 0.7 } }, { name: 'glowS', parent: 'handR', pos: [-0.27, 0.87, 1.06], drive: { k: 'glow' } },
  ],
};
const office = staffAnims(MONK);
/** Still keeps the hours. The bell has no tongue; it is heard all the same. */
const monk = (armed: boolean): CharacterDefinition => ({
  rig: MONK, height: 2.0, radius: 0.6, headScale: 1.08, rim: '#c8f0dc', rimStrength: 0.9, muzzle: { bone: 'bell', at: [0, -0.2, 0] }, glows: ['glowS', 'glowL'], castTint: LAMP,
  anim: { ...withPosture(MONK, office, { hipY: -0.04, spRx: 0.18, chRx: 0.12, hdRx: 0.06, hdRz: 0.12 }, { spRx: 0.2, chRx: 0.12, hdRx: -0.08 }, { stride: 0.86, lift: 0.6, bob: 0.06, sway: 2.0, lean: 0.2 }), idle: { breath: 0.6, rate: 1.0, sway: 1.8 }, flinch: 1 },
  build(b) {
    const habit: Paint = { v: 0.12, top: 0.2, c: (f) => (f.y < -0.62 ? '#5f7059' : f.g % 13 === 5 ? '#6a7862' : '#7c7260') }, wet: Paint = { v: 0.1, top: 0.24, c: '#5f564a' }, w = skirtWeights(b, 0.02, 0.32), cream: Paint = { c: '#a79d82', v: 0.12, top: 0.16 };
    b.part('hips', warp(loft([{ y: -0.84, rx: 0.34, rz: 0.34, z: -0.03 }, { y: -0.6, rx: 0.29, rz: 0.285, z: -0.02 }, { y: -0.28, rx: 0.235, rz: 0.22 }, { y: 0.02, rx: 0.19, rz: 0.165 }, { y: 0.15, rx: 0.185, rz: 0.155 }], { n: 15, capBot: false }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.05 * Math.sin(a * 6) * Math.min(1, -y); return [x * k, y - (y < -0.8 ? 0.08 * Math.sin(a * 9) + (z < 0 ? 0.04 : 0) : 0), z * k]; }), habit, w);
    b.part('spine', loft([{ y: -0.05, rx: 0.185, rz: 0.155 }, { y: 0.2, rx: 0.21, rz: 0.17 }], { n: 10 }), habit);
    b.part('chest', loft([{ y: -0.04, rx: 0.215, rz: 0.175 }, { y: 0.14, rx: 0.245, rz: 0.19 }, { y: 0.27, rx: 0.17, rz: 0.15 }, { y: 0.34, rx: 0.1, rz: 0.11, z: 0.03 }], { n: 10 }), habit);
    // Scapular, gone the colour of the water; rope belt with a tail of mussel shells for beads.
    b.part('skirtF', xf(cloth({ w0: 0.2, w1: 0.24, len: 0.72, cols: 3, rows: 6, thick: 0.02, curl: 0.03, flare: 0.17, hem: (u) => 0.06 * Math.sin(u * 7) }), { p: [0, 0.02, 0.055] }), { v: 0.12, top: 0.1, c: (f) => (clothRow(f.g, 3) >= 4 ? '#6f7a5e' : '#a79d82') });
    b.part('chest', xf(cloth({ w0: 0.19, w1: 0.2, len: 0.4, cols: 3, rows: 3, thick: 0.02, curl: 0.03 }), { p: [0, 0.23, 0.17], r: [-0.12, 0, 0] }), cream);
    b.part('hips', loft([{ y: 0.09, rx: 0.2, rz: 0.17, tx: 0.08 }, { y: 0.135, rx: 0.2, rz: 0.17, tx: 0.08 }], { n: 10 }), { c: '#8b7a55', v: 0.12 });
    b.part('beads', join(...Array.from({ length: 7 }, (_, i) => xf(rock(mulberry32(i + 3), 0.036, { detail: 0, cuts: 0, squash: [0.6, 1.1, 0.9] }), { p: [Math.sin(i) * 0.012, -0.05 - i * 0.07, 0.03 + i * 0.012] }))), { c: (f) => (f.g % 3 ? '#3f4a5e' : '#7b86a0'), v: 0.12, top: 0.25 });
    b.part('cape0', xf(cloth({ w0: 0.44, w1: 0.62, len: 0.86, cols: 6, rows: 7, thick: 0.022, curl: 0.12, pleat: 0.018, hem: (u) => 0.1 * Math.sin(u * 10) }), { r: [0, Math.PI, 0] }), { v: 0.12, top: 0.16, c: (f) => (clothRow(f.g, 6) >= 5 ? '#5f7059' : '#5f564a') }, chain([b.bone('cape0'), b.bone('cape1')], [0.4, 0.44]));
    b.part('cape0', weeds([[-0.17, -0.02, -0.05], [-0.04, 0.0, -0.06], [0.12, -0.02, -0.05], [0.2, 0.0, -0.02]], (i) => 0.5 + (i % 3) * 0.16, 0.05, 11), WEED, chain([b.bone('cape0'), b.bone('cape1')], [0.4, 0.44]));
    b.part('chest', warp(loft([{ y: 0.05, rx: 0.32, rz: 0.24 }, { y: 0.2, rx: 0.27, rz: 0.21 }, { y: 0.35, rx: 0.135, rz: 0.14, z: 0.02 }], { n: 12 }), (x, y, z) => [x, y - (y < 0.1 ? 0.04 * Math.sin(Math.atan2(x, z) * 5) : 0), z]), wet);
    b.part('chest', barnacles([[[-0.24, 0.2, 0.08], 0.042], [[-0.28, 0.13, 0.02], 0.036], [[-0.2, 0.26, 0.0], 0.034], [[0.22, 0.22, -0.1], 0.042], [[0.17, 0.27, -0.07], 0.032]]), SHELL);
    deadHead(b, 0.98, DROWNED, LAMP, { long: 1.02 });
    b.part('head', hood(1.04, 0.1, 0.92), wet);
    b.part('head', weeds([[-0.16, 0.2, 0.12], [0.17, 0.14, 0.1], [0.1, 0.34, 0.12], [-0.08, 0.36, 0.1]], (i) => 0.2 + (i % 2) * 0.12, 0.032, 9), WEED);
    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.32, 0.1, 0.09), habit);
      b.part(`fore${n}`, warp(loft([{ y: -0.29, rx: 0.115, rz: 0.17, z: -0.05, tz: 0.4 }, { y: -0.12, rx: 0.1, rz: 0.12, z: -0.02 }, { y: 0.04, rx: 0.09, rz: 0.09 }], { n: 10 }), (x, y, z) => [x, y - (z < -0.1 && y < -0.1 ? 0.1 + 0.03 * Math.sin(x * 50) : 0), z]), { v: 0.12, top: 0.18, c: (f) => (f.ny < -0.7 ? '#2d2a27' : f.y < -0.26 ? '#5f7059' : '#7c7260') });
      b.part(`fore${n}`, limb(0.31, 0.05, 0.04), skin); clawHand(b, s, n, 0.115, 1.0, skin, nail);
      b.part(`leg${n}`, limb(0.38, 0.1, 0.08), wet); b.part(`shin${n}`, limb(0.36, 0.075, 0.058), skin); bareFoot(b, n, 0.13, 0.24, 0.062, skin, nail); castGlow(b, `glow${n}`, 0.08, [0, -0.08, 0.05]);
    });
    if (armed) {
      // Crozier of bog oak with the little sacring bell hung in its crook.
      b.part('handR', toGrip(tube([[0, -0.85, 0], [0.01, -0.2, 0], [0, 0.5, 0], [0.01, 0.95, 0], [0.07, 1.2, 0], [0.02, 1.36, 0], [-0.09, 1.33, 0], [-0.11, 1.22, 0]], [0.022, 0.028, 0.028, 0.03, 0.03, 0.028, 0.024, 0.014], 6)), { c: '#4a3a2c', v: 0.14, top: 0.2 });
      b.part('handR', toGrip(join(...[0.62, 0.72, 0.9].map((y) => loft([{ y: y - 0.018, r: 0.04 }, { y: y + 0.018, r: 0.04 }], { n: 7 })))), { c: '#7e8a6a', v: 0.12, top: 0.28 });
      b.part('bell', join(tube([[0, 0.15, 0], [0, 0.02, 0]], [0.008, 0.008], 4), loft([{ y: -0.17, r: 0.1 }, { y: -0.14, r: 0.088 }, { y: -0.05, r: 0.062 }, { y: 0.01, r: 0.048 }, { y: 0.035, r: 0.016 }], { n: 9 })), { c: (f) => (f.g % 5 === 0 ? '#6d8f7c' : '#9a8550'), v: 0.12, top: 0.28 });
      b.part('bell', loft([{ y: -0.21, r: 0.03 }, { y: -0.16, r: 0.05 }], { n: 6 }), { c: LAMP, glow: 0.9, v: 0, line: 0 });
      b.part('handR', xf(horn([[0.03, 0, 1.2], [0.07, 0.03, 1.28], [0.05, 0.08, 1.35]], 0.014, 4), {}), WEED);
    }
    castGlow(b, 'glowS', 0.13, [0, -0.15, 0]);
  },
});
/** And one who has put it down. */
export const drownedMonk = monk(true), drownedMonkAtRest = monk(false);
