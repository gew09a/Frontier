import { mulberry32 } from '@frontier/shared';
import { block, cloth, clothRow, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { chain, toGrip, type CharacterDefinition } from '../../body.ts';
import { withPosture } from '../../clips/folk.ts';
import { ritualAnims } from '../../clips/ritual.ts';
import { staffAnims } from '../../clips/staff.ts';
import { castGlow, horn } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { bigHead } from '../beast-kit.ts';
import { boneHand, longBone, skull, vertebrae } from '../bone-kit.ts';
import { skirtWeights } from '../mage.ts';

/**
 * The Pale Regent. He was to keep the throne warm for a child, eight hundred years ago. The kingdom
 * froze, the child died, and he goes on signing things. Ice for a crown, and his heart in a cage
 * that floats where nobody can get at it.
 */
const RIG: RigSpec = {
  hipY: 1.28, hipW: 0.13, thigh: 0.5, shin: 0.5, ankle: 0.12, toe: 0.16, heel: 0.07,
  spineY: 1.44, chestY: 1.68, neckY: 2.08, neckZ: 0.04, shoulderX: 0.36, shoulderY: 1.98, upperArm: 0.42, foreArm: 0.42,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 2.09, 0.08], drive: { k: 'jaw' } },
    ...(['F', 'B', 'R', 'L'] as const).map((f, i): ExtraBone => ({ name: `skirt${f}`, parent: 'hips', pos: [f === 'R' ? -0.12 : f === 'L' ? 0.12 : 0, 1.4, f === 'F' ? 0.13 : f === 'B' ? -0.13 : 0], drive: { k: 'cloth', stiff: 26 - i, lift: f === 'B' ? 0.1 : 0.07, back: f === 'B' ? 0.08 : 0.01, min: -0.25, max: 1.0, flutter: 1.2 } })),
    { name: 'tail', parent: 'skirtB', pos: [0, 0.62, -0.34], drive: { k: 'cloth', stiff: 16, lift: 0.09, back: 0.08, min: -0.3, max: 1.1, flutter: 1.8 } },
    { name: 'cape0', parent: 'chest', pos: [0, 2.0, -0.24], drive: { k: 'cloth', stiff: 34, lift: 0.07, back: 0.12, min: 0.05, max: 1.0 } }, { name: 'cape1', parent: 'cape0', pos: [0, 1.5, -0.24], drive: { k: 'cloth', stiff: 24, lift: 0.05, back: 0.06, min: -0.15, max: 0.8 } }, { name: 'cape2', parent: 'cape1', pos: [0, 0.94, -0.24], drive: { k: 'cloth', stiff: 16, lift: 0.05, back: 0.1, min: -0.25, max: 0.9, flutter: 1.8 } },
    { name: 'heart', parent: 'chest', pos: [0.62, 2.2, -0.1], drive: { k: 'float', bob: 0.07, rate: 1.1, spin: 0.5, orbit: 0.06 } },
    { name: 'gem', parent: 'handR', pos: [-0.36, 1.14, 1.36], drive: { k: 'float', bob: 0.016, rate: 1.7, spin: 0.9 } }, { name: 'glowS', parent: 'handR', pos: [-0.36, 1.14, 1.36], drive: { k: 'glow' } }, { name: 'glowC', parent: 'chest', pos: [0, 2.85, 0.3], drive: { k: 'glow' } },
    ...[0, 1, 2, 3, 4].map((i): ExtraBone => ({ name: `shard${i}`, parent: 'root', pos: [Math.sin(i * 1.257) * 0.95, 0.5 + (i % 3) * 0.34, Math.cos(i * 1.257) * 0.85 - 0.1], drive: { k: 'float', bob: 0.1, rate: 0.8 + i * 0.13, spin: 0.4 + i * 0.1, orbit: 0.16 } })),
  ],
};
const COLDFIRE = '#bdf0ff', DEEP = '#5ab4e6', court = staffAnims(RIG), rite = ritualAnims(RIG);
/** Old ivory gone blue. */
const PALE: Paint = { c: (f) => (f.ny < -0.35 ? '#7f8b96' : f.g % 7 === 0 ? '#a3adb0' : '#c9cdc6'), v: 0.08, top: 0.18 };
const ICY: Paint = { c: (f) => (f.g % 4 === 0 ? '#eefbff' : f.g % 4 === 2 ? '#86c3e2' : '#b8e2f2'), v: 0.05, top: 0.14, glow: 0.22 };
export const paleRegent: CharacterDefinition = {
  rig: RIG, height: 2.95, radius: 0.85, rim: '#cdefff', rimStrength: 1.25, muzzle: { bone: 'gem', at: [0, 0, 0] }, castMuzzle: { bone: 'gem', at: [0, 0, 0] }, glows: ['glowS', 'glowL'], castTint: DEEP,
  anim: {
    // Never touches the floor of his own hall. The staff comes from the scholars, the rest from the dead.
    ...withPosture(RIG, court, { spRx: 0.04, chRx: 0.04, hdRx: 0.12, rp: -1.5, rx: -0.48, ry: 0.0, rz: 0.26, lx: 0.34, ly: 0.04, lz: 0.34, lp: -0.9, lh: 0.3 }, { spRx: 0.06, hdRx: 0.02 }, { ...rite.gait, lean: 0.3 }),
    casts: { ...court.casts, nova: rite.casts.channel!, shout: rite.casts.channel!, bless: rite.casts.channel! }, clips: { ...court.clips, nova: rite.clips.shout!, shout: rite.clips.shout! }, death: rite.death, idle: { breath: 0.8, rate: 0.9, sway: 0.8 }, flinch: 0.4,
  },
  build(b) {
    const robe: Paint = { v: 0.1, top: 0.24, c: (f) => (f.y < -1.0 ? '#c4d6dc' : f.g % 12 === 5 ? '#34405c' : '#46557a') }, silver: Paint = { c: (f) => (f.g % 5 === 0 ? '#8e99a6' : '#b9c0c6'), v: 0.1, top: 0.3 }, w = skirtWeights(b, 0.04, 0.4), tail = b.bone('tail'), dark: Paint = { c: '#262d40', v: 0.08 };
    // Robe to where the feet would be, frozen stiff at the hem and broken off in points.
    b.part('hips', warp(loft([{ y: -1.12, rx: 0.4, rz: 0.42, z: -0.08 }, { y: -0.98, rx: 0.375, rz: 0.39, z: -0.06 }, { y: -0.56, rx: 0.3, rz: 0.3, z: -0.03 }, { y: -0.18, rx: 0.225, rz: 0.21 }, { y: 0.06, rx: 0.185, rz: 0.16 }, { y: 0.2, rx: 0.18, rz: 0.15 }], { n: 16, capBot: false }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.06 * Math.sin(a * 8) * Math.min(1, -y); return [x * k, y - (y < -1.05 ? 0.16 * Math.max(0, Math.cos(a * 8)) + (z < -0.15 ? 0.12 : 0) : 0), z * k]; }), robe, (x, y, z) => (y > -0.62 || z > 0 ? w(x, y, z) : [[tail, 0.65], [b.bone('skirtB'), 0.35]]));
    b.part('skirtF', xf(cloth({ w0: 0.2, w1: 0.3, len: 1.12, cols: 3, rows: 8, thick: 0.02, curl: 0.03, flare: 0.25, hem: (u) => 0.1 * (1 - Math.abs(u)) }), { p: [0, 0.05, 0.045] }), { v: 0.1, top: 0.12, c: (f) => { const r = clothRow(f.g, 3); return r >= 7 ? '#b9c0c6' : r % 3 === 1 ? '#8fa0b8' : '#d3dadb'; } });
    b.part('hips', loft([{ y: 0.09, rx: 0.2, rz: 0.17 }, { y: 0.18, rx: 0.197, rz: 0.167 }], { n: 10 }), silver); b.part('hips', join(xf(rock(mulberry32(4), 0.07, { detail: 0, cuts: 0, squash: [0.9, 1.2, 0.5] }), { p: [0, 0.13, 0.18] })), ICY);
    b.part('spine', vertebrae(-0.02, 0.24, 0.045), PALE); b.part('spine', loft([{ y: -0.03, rx: 0.18, rz: 0.15, open: 0.5 }, { y: 0.24, rx: 0.24, rz: 0.19, open: 0.55 }], { n: 11, arc: [0.5, 5.78], thick: 0.022 }), robe);
    b.part('chest', join(...[0, 1, 2, 3, 4].flatMap((i) => [-1, 1].map((s) => { const y = -0.06 + i * 0.07, k = 0.8 + 0.2 * Math.sin(i * 0.7 + 0.4); return tube([[s * 0.02, y + 0.04, -0.14], [s * 0.2 * k, y + 0.03, -0.08], [s * 0.24 * k, y, 0.03], [s * 0.15 * k, y - 0.04, 0.16], [s * 0.025, y - 0.045, 0.19]], [0.018, 0.021, 0.021, 0.018, 0.012], 5); })), vertebrae(-0.03, 0.42, 0.042)), PALE);
    b.part('chest', loft([{ y: -0.08, rx: 0.245, rz: 0.2, open: 0.68 }, { y: 0.14, rx: 0.31, rz: 0.225, open: 0.6 }, { y: 0.3, rx: 0.28, rz: 0.2, open: 0.55 }, { y: 0.38, rx: 0.16, rz: 0.15, open: 0.5 }], { n: 12, arc: [0.6, 5.68], thick: 0.024 }), robe);
    // Ermine: a deep collar over both shoulders, tails and all; a chain of office lies on it.
    b.part('chest', warp(loft([{ y: 0.04, rx: 0.5, rz: 0.34, z: -0.02, open: 0.42 }, { y: 0.2, rx: 0.46, rz: 0.32, z: -0.02, open: 0.42 }, { y: 0.36, rx: 0.3, rz: 0.24, z: -0.01, open: 0.42 }, { y: 0.42, rx: 0.18, rz: 0.17, open: 0.42 }], { n: 15, arc: [0.42, 5.86], thick: 0.045 }), (x, y, z) => [x * (1 + 0.03 * Math.sin(Math.atan2(x, z) * 9)), y - (y < 0.08 ? 0.05 * Math.abs(Math.sin(Math.atan2(x, z) * 6)) : 0), z]), { v: 0.07, top: 0.16, c: '#dfe3e0' });
    b.part('chest', join(...Array.from({ length: 13 }, (_, i) => { const a = 0.6 + i * 0.42, r = i % 2 ? 0.52 : 0.47, y = i % 2 ? 0.1 : 0.22; return horn([[Math.sin(a) * r, y + 0.03, Math.cos(a) * r * 0.69 - 0.02], [Math.sin(a) * r * 1.05, y - 0.03, Math.cos(a) * r * 0.73 - 0.02], [Math.sin(a) * r * 1.05, y - 0.09, Math.cos(a) * r * 0.73 - 0.02]], 0.019, 4); })), { c: '#23232c', v: 0.05, line: 0.4 });
    b.part('chest', join(...Array.from({ length: 11 }, (_, i) => { const a = -1.15 + i * 0.23; return xf(block(0.055, 0.04, 0.02, { bev: 0.008 }), { p: [Math.sin(a) * 0.4, 0.24 - Math.cos(a) * 0.2, 0.05 + Math.cos(a) * 0.245], r: [-0.5, a * 0.8, -a * 0.6] }); })), silver); b.part('chest', xf(rock(mulberry32(9), 0.055, { detail: 0, cuts: 0, squash: [0.9, 1.2, 0.5] }), { p: [0, -0.02, 0.3] }), ICY);
    b.part('cape0', xf(cloth({ w0: 0.78, w1: 1.5, len: 1.86, cols: 10, rows: 10, thick: 0.03, curl: 0.26, flare: 0.16, pleat: 0.035, hem: (u) => 0.1 * Math.abs(Math.sin(u * 13)) }), { r: [0, Math.PI, 0] }), { v: 0.1, top: 0.14, fade: [-2, 0, 0.72], c: (f) => { const r = clothRow(f.g, 10); return r >= 9 ? '#dfeef2' : r >= 8 ? '#8ea8c0' : '#2f3a58'; } }, chain([b.bone('cape0'), b.bone('cape1'), b.bone('cape2')], [0.5, 0.56, 0.66]));
    // A narrow long skull under a tall crown that is all icicle, growing upward.
    const h = bigHead(b, 1.14); skull(h, 1, { c: COLDFIRE, glow: 1, v: 0, top: 0, line: 0 });
    h.part('jaw', join(tube([[-0.1, 0.06, -0.06], [-0.085, 0.0, 0.0], [-0.04, -0.03, 0.09], [0.04, -0.03, 0.09], [0.085, 0.0, 0.0], [0.1, 0.06, -0.06]], [0.014, 0.02, 0.024, 0.024, 0.02, 0.014], 5)), PALE);
    h.part('jaw', join(...[-0.05, -0.02, 0.02, 0.05].map((x, i) => horn([[x, -0.02, 0.08], [x * 0.9, -0.14, 0.11], [x * 0.5, -0.3 - (i % 2) * 0.1, 0.09]], 0.022, 5))), ICY);
    h.part('head', loft([{ y: 0.24, rx: 0.155, rz: 0.17, z: -0.012 }, { y: 0.31, rx: 0.165, rz: 0.18, z: -0.012 }], { n: 12, arc: [0.02, 6.26], thick: 0.02 }), silver);
    h.part('head', join(...Array.from({ length: 11 }, (_, i): Poly => { const a = (i / 11) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), H = [0.52, 0.2, 0.34, 0.24, 0.42, 0.22, 0.22, 0.42, 0.24, 0.34, 0.2][i]!; return xf(loft([{ y: -0.02, r: 0.032 }, { y: H * 0.35, r: 0.036 }, { y: H, r: 0.002 }], { n: 5, phase: i }), { p: [x * 0.16, 0.3, z * 0.175 - 0.012], r: [z * 0.16, 0, -x * 0.16] }); })), ICY);
    h.part('head', join(...[-0.12, -0.06, 0.05, 0.11].map((x, i) => tube([[x, 0.24, -0.08], [x * 1.4, 0.04, -0.16], [x * 1.6, -0.26 - (i % 2) * 0.12, -0.16]], [0.03, 0.03, 0.002], 4))), { c: '#d7dcdc', v: 0.1, line: 0.7 });
    // The heart in its cage.
    b.part('heart', rock(mulberry32(8), 0.075, { detail: 1, cuts: 0, rough: 0.12, squash: [0.9, 1.15, 0.9] }), { c: '#ff6f8a', glow: 1, v: 0, top: 0, line: 0 });
    b.part('heart', join(...[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return tube([[0, 0.19, 0], [Math.sin(a) * 0.1, 0.12, Math.cos(a) * 0.1], [Math.sin(a) * 0.13, 0, Math.cos(a) * 0.13], [Math.sin(a) * 0.09, -0.12, Math.cos(a) * 0.09], [0, -0.2, 0]], [0.012, 0.014, 0.014, 0.014, 0.01], 4); }), horn([[0, 0.18, 0], [0, 0.24, 0], [0, 0.34, 0]], 0.026, 5), horn([[0, -0.18, 0], [0, -0.24, 0], [0, -0.36, 0]], 0.026, 5)), silver);
    for (const i of [0, 1, 2, 3, 4]) b.part(`shard${i}`, xf(loft([{ y: -0.16, r: 0.003 }, { y: -0.02, rx: 0.04, rz: 0.034 }, { y: 0.2, r: 0.003 }], { n: 5 }), { r: [0.3 * i, 0, 0.4 - 0.2 * i], s: 0.8 + (i % 3) * 0.3 }), ICY);
    b.sides((s, n) => {
      b.part(`arm${n}`, loft([{ y: -0.42, rx: 0.12, rz: 0.15 }, { y: -0.14, rx: 0.105, rz: 0.115 }, { y: 0.06, rx: 0.1, rz: 0.1 }], { n: 9 }), robe); b.part(`arm${n}`, longBone(0.42, 0.028), PALE);
      b.part(`fore${n}`, warp(loft([{ y: -0.32, rx: 0.15, rz: 0.27, z: -0.12, tz: 0.55 }, { y: -0.12, rx: 0.12, rz: 0.16, z: -0.04 }, { y: 0.04, rx: 0.1, rz: 0.1 }], { n: 11 }), (x, y, z) => [x, y - (z < -0.16 && y < -0.1 ? 0.3 + 0.05 * Math.sin(x * 30) : 0), z]), { v: 0.1, top: 0.2, c: (f) => (f.ny < -0.7 ? '#262d40' : f.y < -0.32 ? '#c4d6dc' : '#46557a') });
      b.part(`fore${n}`, join(xf(longBone(0.42, 0.02), { p: [0.02, 0, 0] }), xf(longBone(0.42, 0.017), { p: [-0.022, 0, 0.004] })), PALE);
      const mine = { ...b, get triangles() { return b.triangles; }, part: ((bone: string, p: Poly) => b.part(bone, p, PALE)) as typeof b.part }; boneHand(mine, s, n, 0.14, s > 0 ? 1.6 : 1.1);
      b.part(`hand${n}`, xf(loft([{ y: -0.012, r: 0.03 }, { y: 0.012, r: 0.03 }], { n: 6 }), { p: [s * 0.03, -0.05, 0.02], r: [0, 0, 1.2] }), silver);
      b.part(`shin${n}`, loft([{ y: -0.3, r: 0.02 }, { y: 0, r: 0.06 }], { n: 5 }), dark); castGlow(b, `glow${n}`, 0.09, [0, -0.12, 0.06]);
    });
    // Sceptre grown to the height of a lance: silver below, and above it winter.
    b.part('handR', toGrip(join(tube([[0, -1.05, 0], [0, 0, 0], [0, 1.05, 0]], [0.02, 0.027, 0.03], 7), ...[-0.9, -0.3, 0.3, 0.8, 1.02].map((y) => loft([{ y: y - 0.022, r: 0.042 }, { y: y + 0.022, r: 0.042 }], { n: 8 })), ...[-1, 1].map((s) => tube([[s * 0.02, 1.02, 0], [s * 0.15, 1.12, 0], [s * 0.19, 1.32, 0], [s * 0.11, 1.52, 0]] as V3[], [0.03, 0.028, 0.022, 0.002], 5)))), silver);
    b.part('gem', xf(join(loft([{ y: -0.15, r: 0.01 }, { y: -0.03, rx: 0.075, rz: 0.065 }, { y: 0.07, rx: 0.07, rz: 0.06 }, { y: 0.26, r: 0.004 }], { n: 6 })), { r: [Math.PI / 2, 0, 0] }), { ...ICY, glow: 0.55 });
    castGlow(b, 'glowS', 0.17); castGlow(b, 'glowC', 0.2);
  },
};
