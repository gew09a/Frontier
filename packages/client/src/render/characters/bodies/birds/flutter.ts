import { mulberry32 } from '@frontier/shared';
import { block, fin, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { layer } from '../../clip.ts';
import { withPosture } from '../../clips/folk.ts';
import { phantomAnims } from '../../clips/phantom.ts';
import { castGlow, horn, limb } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { barnacles, clawHand, SHELL } from '../undead/kit.ts';
import { ruff } from './plume.ts';

/** Those that never land while anybody is looking: the harpy of the Skerrow, a cloud of bats, and the great moth. Their wings are small enough to beat by themselves. */

const flap = (name: string, parent: string, s: -1 | 1, pos: V3, rate: number, amp: number, rise = 0.1): ExtraBone => ({ name, parent, pos, drive: { k: 'flap', side: s, rate, amp, rise } });
/** Broad feather lying flat along `dir` from `at`. */
const plume = (at: V3, dir: V3, len: number, w: number): Poly => { const q = Math.hypot(...dir), p = (t: number): V3 => [at[0] + (dir[0] / q) * len * t, at[1] + (dir[1] / q) * len * t - 0.03 * Math.sin(t * 2), at[2] + (dir[2] / q) * len * t]; return tube([p(0), p(0.2), p(0.6), p(0.86), p(1)], [w * 0.4, w * 0.85, w, w * 0.7, 0.002], 4, 0.16); };

// ── Harpy ──
const GULL: RigSpec = {
  hipY: 1.22, hipW: 0.1, thigh: 0.38, shin: 0.4, ankle: 0.1, toe: 0.16, heel: 0.08,
  spineY: 1.34, chestY: 1.5, neckY: 1.8, neckZ: 0.06, shoulderX: 0.22, shoulderY: 1.73, upperArm: 0.3, foreArm: 0.31,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.82, 0.07], drive: { k: 'jaw' } },
    ...([-1, 1] as const).flatMap((s): ExtraBone[] => { const n = s < 0 ? 'R' : 'L'; return [flap(`wingA${n}`, 'chest', s, [s * 0.12, 1.72, -0.13], 1.5, 0.62, 0.32), flap(`wingB${n}`, `wingA${n}`, s, [s * 0.82, 1.78, -0.16], 1.5, 0.42, -0.12)]; }),
    { name: 'train', parent: 'hips', pos: [0, 1.2, -0.12], drive: { k: 'cloth', stiff: 26, lift: 0.08, back: 0.5, min: 0.1, max: 1.4, flutter: 0.8 } },
    { name: 'shawl', parent: 'hips', pos: [0, 1.28, 0.1], drive: { k: 'cloth', stiff: 30, lift: 0.06, back: 0, min: -0.3, max: 0.9, flutter: 1 } },
    { name: 'hair0', parent: 'head', pos: [0, 2.06, -0.08], drive: { k: 'cloth', stiff: 20, lift: 0.12, back: 0.3, min: 0, max: 1.5, flutter: 2 } },
    { name: 'glowC', parent: 'chest', pos: [0, 2.2, 0.3], drive: { k: 'glow' } },
  ],
};
// Leaning into the wind with her claws out; the legs trail like a gull's.
const held = withPosture(GULL, phantomAnims(GULL, { lunge: 0.42, slow: 0.86 }), { hipRx: 0.22, spRx: 0.08, chRx: 0.02, hdRx: -0.26, rx: -0.5, ry: -0.02, rz: 0.3, rp: -0.3, re: 0.7, lx: 0.52, ly: 0.04, lz: 0.28, lp: -0.4, le: 0.7, fRy: 0.2, fRz: -0.16, fRp: 0.5, fLy: 0.3, fLz: -0.05, fLp: 0.35 }, { ry: 0.14, ly: 0.2, rz: 0.36, lz: 0.34, jaw: 0.2 });
// The ritual set falls like a robe with nobody in it; she has legs, and they end up stretched out behind her.
const gull: typeof held = { ...held, death: layer(held.death, [{ t: 0, hipY: 0, fRy: 0, fRz: 0, fRp: 0, fLy: 0, fLz: 0, fLp: 0 }, { t: 0.5, e: 'in', hipY: -0.34, fRy: 0.12, fRz: -0.2, fRp: 0.6, fLy: 0.16, fLz: -0.1, fLp: 0.5 }, { t: 0.74, e: 'in', hipY: -0.05, fRy: 0, fRz: -0.06, fRp: 1.1, fLy: 0.05, fLz: 0.02, fLp: 0.9 }, { t: 1, hipY: -0.05, fRy: 0, fRz: -0.06, fRp: 1.1, fLy: 0.05, fLz: 0.02, fLp: 0.9 }]) };
export const harpy: CharacterDefinition = {
  rig: GULL, height: 2.12, radius: 0.6, reach: 1.9, headScale: 1.3, rim: '#eaf6ff', rimStrength: 0.9, muzzle: { bone: 'head', at: [0, 0, 0.2] }, castMuzzle: { bone: 'glowC', at: [0, 0, 0] }, glows: ['glowC'], castTint: '#a8e0ff',
  anim: { ...gull, idle: { breath: 1.5, rate: 1.9, sway: 1.6 }, flinch: 1.3 },
  build(b) {
    // A gull's colours on a woman nobody would invite in: white below, slate above, black at the tips.
    const skin: Paint = { v: 0.08, top: 0.14, c: (f) => (f.ny < -0.4 ? '#a98f7c' : '#cdb39a') }, white: Paint = { v: 0.1, top: 0.14, c: (f) => (f.g % 6 === 1 ? '#c4c6c4' : '#e6e4da') }, slate: Paint = { v: 0.11, top: 0.18, c: (f) => (f.g % 4 ? '#7b8894' : '#66727f') }, scale: Paint = { c: '#c98f3e', v: 0.1, top: 0.18 }, claw: Paint = { c: '#26242c', v: 0.05, top: 0.3 };
    b.part('hips', loft([{ y: -0.16, rx: 0.11, rz: 0.11 }, { y: 0.0, rx: 0.155, rz: 0.13 }, { y: 0.12, rx: 0.125, rz: 0.1 }], { n: 9 }), white); b.part('hips', join(ruff(12, [0.13, 0.17], 0.03, 0.22, 0.06, { drop: 1, out: 0.35 }), ruff(11, [0.12, 0.15], 0.12, 0.18, 0.055, { drop: 1, out: 0.35 })), white);
    b.part('spine', loft([{ y: -0.03, rx: 0.115, rz: 0.092 }, { y: 0.08, rx: 0.112, rz: 0.086 }, { y: 0.18, rx: 0.145, rz: 0.11 }], { n: 9 }), skin);
    b.part('chest', loft([{ y: -0.04, rx: 0.145, rz: 0.115 }, { y: 0.09, rx: 0.18, rz: 0.15, z: 0.02 }, { y: 0.2, rx: 0.175, rz: 0.12 }, { y: 0.27, rx: 0.09, rz: 0.08, z: 0.01 }], { n: 10 }), skin);
    b.part('chest', join(ruff(12, [0.15, 0.17], 0.12, 0.2, 0.06, { drop: 1, out: 0.25, rz: 0.85 }), ruff(11, [0.13, 0.17], 0.22, 0.16, 0.055, { drop: 0.9, out: 0.5, rz: 0.8 })), white); b.part('chest', tube([[0, 0.22, 0], [0, 0.3, 0.05], [0, 0.35, 0.06]], [0.06, 0.05, 0.055], 7), skin);
    // Somebody's net for a shawl, with what was in it.
    const net: Paint = { c: '#8a7f62', v: 0.12, line: 0.6 };
    b.part('chest', join(...[-0.12, 0.0, 0.12].flatMap((x) => [tube([[x - 0.16, 0.22, 0.1], [x, 0.08, 0.17], [x + 0.14, -0.06, 0.15]], [0.006, 0.009, 0.006], 3), tube([[x + 0.14, 0.22, 0.1], [x, 0.09, 0.172], [x - 0.12, -0.05, 0.15]], [0.006, 0.009, 0.006], 3)])), net); b.part('chest', barnacles([[[0.1, 0.06, 0.16], 0.03], [[-0.07, 0.12, 0.165], 0.026]]), SHELL);
    b.part('shawl', join(...[-0.1, -0.03, 0.04, 0.1].flatMap((x, i) => [tube([[x, 0.02, 0.03], [x + 0.03, -0.18, 0.05], [x - 0.02, -0.34 - (i % 2) * 0.08, 0.04]], [0.008, 0.01, 0.004], 3), tube([[x + 0.06, 0.0, 0.03], [x - 0.03, -0.16, 0.052], [x + 0.05, -0.3, 0.04]], [0.008, 0.009, 0.004], 3)])), net); b.part('shawl', join(...[[-0.08, -0.36], [0.04, -0.4]].map(([x, y]) => xf(rock(mulberry32(3), 0.036, { detail: 0, cuts: 0 }), { p: [x!, y!, 0.04] }))), { c: '#7e9a8c', v: 0.1, top: 0.25 });
    // Face: hungry, sharp, more nose than is comfortable.
    b.part('head', loft([{ y: -0.02, rx: 0.045, rz: 0.055, z: 0.06 }, { y: 0.06, rx: 0.085, rz: 0.1, z: 0.035 }, { y: 0.16, rx: 0.112, rz: 0.13, z: 0.01 }, { y: 0.25, rx: 0.1, rz: 0.12, z: -0.01 }, { y: 0.31, rx: 0.04, rz: 0.05, z: -0.02 }], { n: 9 }), { v: 0.07, top: 0.12, c: (f) => (f.g % 9 === 2 ? '#b8907c' : '#d6bda4') });
    b.part('head', horn([[0, 0.175, 0.125], [0, 0.13, 0.205], [0, 0.08, 0.19], [0, 0.055, 0.17]], 0.036, 5), { c: '#c9a07c', v: 0.05 });
    b.part('head', join(...[-1, 1].map((s) => xf(block(0.066, 0.034, 0.024, { bev: 0.008, tx: 0.6 }), { p: [s * 0.054, 0.156, 0.13], r: [0, s * 0.35, s * 0.4] }))), { c: '#ffe14a', glow: 0.95, v: 0, top: 0, line: 0 }); b.part('head', join(...[-1, 1].map((s) => horn([[s * 0.015, 0.172, 0.145], [s * 0.065, 0.205, 0.138], [s * 0.15, 0.27, 0.05]], 0.028, 4))), slate);
    b.part('jaw', loft([{ y: -0.055, rx: 0.025, rz: 0.025, z: 0.045 }, { y: -0.01, rx: 0.052, rz: 0.045, z: 0.03 }], { n: 7 }), skin); b.part('jaw', join(...[-0.03, -0.01, 0.012, 0.03].map((x) => horn([[x, -0.004, 0.068], [x, 0.012, 0.072], [x, 0.026, 0.07]], 0.007, 4))), { c: '#e6dcc0', v: 0.05, line: 0.4 });
    b.part('hair0', join(...[-0.11, -0.07, -0.03, 0.01, 0.05, 0.09, 0.12].map((x, i) => tube([[x * 0.8, 0.02, 0.06 - Math.abs(x) * 0.6], [x * 1.4, 0.06 - Math.abs(x) * 0.3, -0.06], [x * 2.0, -0.14 - (i % 3) * 0.06, -0.12], [x * 2.3, -0.38 - (i % 2) * 0.12, -0.09]], [0.03, 0.04, 0.03, 0.002], 4, 0.6))), { v: 0.12, top: 0.2, c: (f) => (f.y < -0.25 ? '#26242c' : f.g % 3 ? '#66727f' : '#4d5864') });
    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.3, 0.055, 0.042, { bulge: 0.12 }), skin); b.part(`fore${n}`, limb(0.31, 0.045, 0.032, { bulge: 0.16 }), skin); b.part(`fore${n}`, ruff(6, [0.04, 0.05], -0.04, 0.16, 0.034, { drop: 1, out: 0.3 }), white); clawHand(b, s, n, 0.095, 1.35, skin, claw);
      b.part(`leg${n}`, loft([{ y: -0.38, rx: 0.05, rz: 0.055 }, { y: -0.14, rx: 0.1, rz: 0.115 }, { y: 0.05, rx: 0.095, rz: 0.1 }], { n: 8 }), white); b.part(`leg${n}`, ruff(8, [0.05, 0.08], -0.22, 0.2, 0.05, { drop: 1, out: 0.3 }), white);
      b.part(`shin${n}`, limb(0.4, 0.042, 0.03), scale);
      b.part(`foot${n}`, join(...[-0.6, 0, 0.6].map((a) => tube([[0, 0, 0], [Math.sin(a) * 0.08, -0.05, Math.cos(a) * 0.09], [Math.sin(a) * 0.15, -0.09, Math.cos(a) * 0.18]], [0.032, 0.03, 0.024], 5)), tube([[0, 0, 0], [0, -0.06, -0.08], [0, -0.09, -0.12]], [0.03, 0.026, 0.02], 5)), scale); b.part(`foot${n}`, join(...[-0.6, 0, 0.6].map((a) => horn([[Math.sin(a) * 0.145, -0.085, Math.cos(a) * 0.17], [Math.sin(a) * 0.21, -0.08, Math.cos(a) * 0.25], [Math.sin(a) * 0.24, -0.16, Math.cos(a) * 0.28]], 0.024, 4)), horn([[0, -0.09, -0.11], [0, -0.1, -0.17], [0, -0.17, -0.19]], 0.022, 4)), claw);
      // Wings: arm half and hand half, long and narrow like a gannet's.
      const m = (p: Poly) => b.mir(s, p);
      b.part(`wingA${n}`, m(xf(loft([{ y: -0.02, rx: 0.045, rz: 0.075 }, { y: 0.4, rx: 0.038, rz: 0.065 }, { y: 0.74, rx: 0.028, rz: 0.05 }], { n: 6 }), { r: [0, 0, -Math.PI / 2 + 0.08] })), slate);
      b.part(`wingA${n}`, m(join(...Array.from({ length: 7 }, (_, i) => plume([0.08 + i * 0.1, 0.01 + i * 0.008 - 0.006 * i, -0.02], [0.05 + i * 0.03, 0, -1], 0.52 + 0.05 * i, 0.075)))), { v: 0.1, top: 0.1, c: (f) => (f.ny < -0.05 ? '#e6e4da' : f.z < -0.42 ? '#e6e4da' : '#7b8894') });
      b.part(`wingA${n}`, m(join(...Array.from({ length: 8 }, (_, i) => plume([0.05 + i * 0.09, 0.035 + i * 0.006, 0.02], [0.12, 0, -1], 0.27, 0.066)))), slate);
      b.part(`wingB${n}`, m(xf(loft([{ y: -0.04, rx: 0.03, rz: 0.052 }, { y: 0.34, rx: 0.018, rz: 0.03 }], { n: 6 }), { r: [0, 0, -Math.PI / 2] })), slate);
      b.part(`wingB${n}`, m(join(...Array.from({ length: 8 }, (_, i) => plume([0.02 + i * 0.045, 0.004 - 0.008 * i, -0.01], [0.18 + i * i * 0.075, 0, -1], 0.66 + 0.05 * i - 0.004 * i * i, 0.062)))), { v: 0.1, top: 0.1, c: (f) => (Math.hypot(f.x, f.z) > 0.56 ? '#26242c' : f.ny < -0.05 ? '#d8d8d0' : '#8f9ba6') }); b.part(`wingB${n}`, m(join(...Array.from({ length: 5 }, (_, i) => plume([0.0 + i * 0.07, 0.024, 0.015], [0.3 + i * 0.12, 0, -1], 0.24, 0.056)))), slate);
    });
    b.part('train', join(...[-2, -1, 0, 1, 2].map((i) => xf(tube([[0, 0.02, 0], [0, -0.3, 0.01], [0, -0.62 - 0.06 * (2 - Math.abs(i)), 0]], [0.04, 0.07, 0.004], 4, 0.2), { r: [0, 0, i * 0.17] }))), { v: 0.1, top: 0.1, c: (f) => (f.y < -0.45 ? '#26242c' : '#e6e4da') });
    castGlow(b, 'glowC', 0.15);
  },
};

// ── Bats ──
const BATS = 15, spot = (i: number): V3 => { const a = i * 2.4, r = 0.2 + 0.52 * ((i * 0.37) % 1); return [Math.sin(a) * r * 1.25, 0.74 + ((i * 0.618) % 1) * 1.35, Math.cos(a) * r]; };
const SWARM: RigSpec = {
  hipY: 0.9, hipW: 0.1, thigh: 0.36, shin: 0.36, ankle: 0.1, toe: 0.1, heel: 0.05, spineY: 1.05, chestY: 1.25, neckY: 1.5, shoulderX: 0.25, shoulderY: 1.42, upperArm: 0.3, foreArm: 0.3,
  extras: Array.from({ length: BATS }, (_, i): ExtraBone[] => { const p = spot(i), r = 3.0 + ((i * 0.41) % 1) * 1.4; return [{ name: `bat${i}`, parent: i % 3 === 0 ? 'chest' : 'root', pos: p, drive: { k: 'float', bob: 0.1 + (i % 3) * 0.05, rate: 2.0 + (i % 5) * 0.42, orbit: 0.16 + (i % 4) * 0.05 } }, flap(`b${i}R`, `bat${i}`, -1, [p[0] - 0.035, p[1], p[2]], r, 0.85, 0.2), flap(`b${i}L`, `bat${i}`, 1, [p[0] + 0.035, p[1], p[2]], r, 0.85, 0.2)]; }).flat(),
};
const cloud = phantomAnims(SWARM, { lunge: 0.7, slow: 0.75 });
export const batSwarm: CharacterDefinition = {
  rig: SWARM, height: 2.05, radius: 0.7, rim: '#f0c8b0', rimStrength: 0.9, muzzle: { bone: 'chest', at: [0, 0, 0.3] }, glows: [], castTint: '#c86a7a',
  anim: { ...cloud, idle: { breath: 1.5, rate: 2.2, sway: 2 }, flinch: 1.6 },
  build(b) {
    for (let i = 0; i < BATS; i++) {
      const k = 0.78 + ((i * 0.29) % 1) * 0.42, fur: Paint = { v: 0.14, top: 0.26, c: i % 3 === 0 ? '#77665c' : i % 3 === 1 ? '#5e5358' : '#8a705c' }, skin: Paint = { v: 0.1, top: 0.12, line: 0.7, c: (f) => (f.ny > 0 ? (f.g % 3 ? '#5f4a50' : '#4a3c44') : '#8a6a62') }, z = (p: Poly) => xf(p, { s: k });
      b.part(`bat${i}`, z(xf(loft([{ y: -0.1, r: 0.012 }, { y: -0.05, rx: 0.036, rz: 0.034 }, { y: 0.02, rx: 0.046, rz: 0.044 }, { y: 0.07, rx: 0.034, rz: 0.036 }, { y: 0.105, rx: 0.036, rz: 0.036 }, { y: 0.135, r: 0.016 }], { n: 7 }), { r: [Math.PI / 2 - 0.3, 0, 0] })), fur);
      b.part(`bat${i}`, z(join(...[-1, 1].map((s) => horn([[s * 0.02, 0.055, 0.1], [s * 0.038, 0.1, 0.095], [s * 0.05, 0.145, 0.075]], 0.02, 4)))), fur); b.part(`bat${i}`, z(join(...[-1, 1].map((s) => xf(rock(mulberry32(2), 0.009, { detail: 0, cuts: 0 }), { p: [s * 0.016, 0.045, 0.133] })))), { c: '#ff8a5a', glow: 1, v: 0, line: 0 });
      for (const [s, n] of [[-1, 'R'], [1, 'L']] as const) b.part(`b${i}${n}`, z(b.mir(s, xf(fin([[0, 0, 0.05], [0, 0.07, 0.07], [0, 0.14, 0.1], [0, 0.21, 0.07], [0, 0.28, 0.02], [0, 0.35, -0.05]], [[0, 0.0, -0.08], [0, 0.07, -0.05], [0, 0.13, -0.14], [0, 0.2, -0.07], [0, 0.26, -0.15], [0, 0.36, -0.12]], 0.007, 0.004), { r: [0, 0, -Math.PI / 2] }))), skin);
    }
  },
};

// ── Moth ──
const MOTH: RigSpec = {
  hipY: 1.3, hipW: 0.1, thigh: 0.36, shin: 0.36, ankle: 0.1, toe: 0.1, heel: 0.05, spineY: 1.38, chestY: 1.5, neckY: 1.6, neckZ: 0.26, shoulderX: 0.12, shoulderY: 1.5, upperArm: 0.3, foreArm: 0.32,
  extras: [
    ...([-1, 1] as const).flatMap((s): ExtraBone[] => { const n = s < 0 ? 'R' : 'L'; return [flap(`fw${n}`, 'chest', s, [s * 0.1, 1.62, 0.02], 1.05, 0.72, 0.3), flap(`hw${n}`, 'chest', s, [s * 0.1, 1.58, -0.12], 1.05, 0.6, 0.12), { name: `feel${n}`, parent: 'head', pos: [s * 0.06, 1.72, 0.36], drive: { k: 'twitch', amount: 0.35, rate: 1.4 } }]; }),
    { name: 'tail0', parent: 'chest', pos: [0, 1.5, -0.16], drive: { k: 'cloth', stiff: 34, lift: 0.05, back: 0.5, min: 0.1, max: 1.3, flutter: 0.4 } }, { name: 'tail1', parent: 'tail0', pos: [0, 1.14, -0.16], drive: { k: 'cloth', stiff: 26, lift: 0.03, back: 0.12, min: -0.3, max: 0.8, flutter: 0.6 } },
    ...[0, 1, 2, 3, 4, 5].map((i): ExtraBone => ({ name: `leg${i}`, parent: 'chest', pos: [(i % 2 ? 1 : -1) * 0.09, 1.42, 0.12 - Math.floor(i / 2) * 0.1], drive: { k: 'cloth', stiff: 24 + i * 3, lift: 0.04, back: 0.1, min: -0.4, max: 0.9, side: (i % 2 ? 1 : -1) * 0.35, flutter: 1 } })),
    ...[0, 1, 2, 3, 4, 5].map((i): ExtraBone => ({ name: `dust${i}`, parent: 'root', pos: [Math.sin(i * 1.05) * 0.8, 0.7 + (i % 3) * 0.34, Math.cos(i * 1.05) * 0.6 - 0.2], drive: { k: 'float', bob: 0.16, rate: 0.7 + i * 0.1, orbit: 0.2, spin: 0.5 } })),
    { name: 'glowC', parent: 'chest', pos: [0, 1.7, 0.7], drive: { k: 'glow' } },
  ],
};
const drift = phantomAnims(MOTH, { lunge: 0.5, slow: 1.1 });
/** A wing panel in the x/z plane from an outline of [out, back] pairs along the front and hind edges; `spots` lie on top. */
const panel = (front: readonly (readonly [number, number])[], hind: readonly (readonly [number, number])[], t = 0.008): Poly => xf(fin(front.map(([x, z]): V3 => [0, x, z]), hind.map(([x, z]): V3 => [0, x, z]), t, t * 0.6), { r: [0, 0, -Math.PI / 2] });
const spotOn = (x: number, z: number, r: number, y: number, n = 9): Poly => xf(loft([{ y: 0, rx: r, rz: r * 0.86 }, { y: 0.006, rx: r * 0.94, rz: r * 0.8 }], { n }), { p: [x, y, z] });
export const mothGiant: CharacterDefinition = {
  rig: MOTH, height: 2.0, radius: 0.75, reach: 1.9, size: 1.1, rim: '#f0e6ff', rimStrength: 1.0, muzzle: { bone: 'head', at: [0, 0, 0.2] }, castMuzzle: { bone: 'glowC', at: [0, 0, 0] }, glows: ['glowC'], castTint: '#cfe08a',
  anim: { ...drift, idle: { breath: 1.2, rate: 1.4, sway: 1.8 }, flinch: 1.2 },
  build(b) {
    // Bark above, and on the hind wings two eyes that have never blinked.
    const wool: Paint = { v: 0.12, top: 0.2, c: (f) => (f.g % 4 ? '#d8ccb4' : '#b5a488') }, dark: Paint = { c: '#3b2f38', v: 0.08, top: 0.24 };
    b.part('chest', xf(loft([{ y: -0.2, rx: 0.11, rz: 0.12 }, { y: -0.04, rx: 0.19, rz: 0.185 }, { y: 0.14, rx: 0.185, rz: 0.18 }, { y: 0.26, rx: 0.1, rz: 0.1 }], { n: 9 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.06, 0] }), wool);
    b.part('chest', join(...[-0.12, 0.0, 0.12].map((z, j) => xf(ruff(11, [0.14, 0.18], 0, 0.17, 0.05, { drop: 1, out: 0.35 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.06, z + 0.04 * j] }))), wool);
    b.part('tail0', loft([{ y: -0.38, rx: 0.13, rz: 0.13 }, { y: -0.16, rx: 0.155, rz: 0.155 }, { y: 0.04, rx: 0.11, rz: 0.11 }], { n: 9 }), { v: 0.1, top: 0.2, c: (f) => (Math.floor(f.g / 9) % 2 ? '#b5a488' : '#7d6650') }); b.part('tail0', join(ruff(10, [0.13, 0.15], -0.05, 0.14, 0.045, { drop: 1, out: 0.3 }), ruff(10, [0.13, 0.15], -0.2, 0.14, 0.045, { drop: 1, out: 0.3 })), wool);
    b.part('tail1', loft([{ y: -0.34, r: 0.01 }, { y: -0.2, rx: 0.085, rz: 0.085 }, { y: 0.03, rx: 0.13, rz: 0.13 }], { n: 9 }), { v: 0.1, top: 0.2, c: '#7d6650' }); b.part('tail1', ruff(9, [0.1, 0.12], -0.02, 0.14, 0.045, { drop: 1, out: 0.3 }), wool);
    b.part('head', xf(rock(mulberry32(4), 0.12, { detail: 1, cuts: 0, rough: 0.05, squash: [1, 0.95, 0.9] }), { p: [0, 0.05, 0.05] }), wool); b.part('head', join(...[-1, 1].map((s) => xf(rock(mulberry32(5), 0.068, { detail: 1, cuts: 0, rough: 0.02, squash: [0.8, 1.05, 1] }), { p: [s * 0.088, 0.05, 0.1] }))), { c: (f) => (f.g % 5 === 0 ? '#ffd98a' : '#d9843a'), glow: 0.5, v: 0.06, top: 0.2 });
    b.part('head', tube([[0, -0.02, 0.14], [0, -0.1, 0.2], [0.0, -0.17, 0.17], [0, -0.17, 0.12], [0, -0.13, 0.13]], [0.018, 0.015, 0.012, 0.01, 0.002], 5), dark);
    b.sides((s, n) => {
      const m = (p: Poly) => b.mir(s, p), top = (a: string, c: string): Paint => ({ v: 0.09, top: 0.08, line: 0.7, glow: 0.1, c: (f) => (f.ny < 0 ? '#c9b48f' : f.g % 8 < 4 ? a : c) });
      // Feelers like ferns.
      b.part(`feel${n}`, m(join(tube([[0, 0, 0], [0.09, 0.12, 0.08], [0.24, 0.2, 0.12], [0.4, 0.17, 0.12]], [0.014, 0.013, 0.01, 0.002], 4), ...[0.2, 0.35, 0.5, 0.65, 0.8].flatMap((t) => { const p: V3 = [0.4 * t, 0.2 * Math.sin(t * 2.3), 0.12 * Math.min(1, t * 1.6)], l = 0.1 * (1 - t * 0.55); return [-1, 1].map((d) => tube([p, [p[0] + 0.03, p[1] + d * l * 0.5, p[2] + l * 0.3], [p[0] + 0.07, p[1] + d * l, p[2] + l * 0.4]], [0.006, 0.006, 0.001], 3)); }))), { c: '#7d6650', v: 0.1, line: 0.7 });
      b.part(`fw${n}`, m(join(panel([[0, 0.1], [0.36, 0.36], [0.8, 0.52], [1.2, 0.5]], [[0, -0.14], [0.34, -0.26], [0.68, -0.36], [0.98, -0.42]]), xf(panel([[0.8, 0.515], [1.2, 0.49], [1.46, 0.38], [1.56, 0.12]], [[0.68, -0.36], [0.98, -0.43], [1.2, -0.44], [1.4, -0.26]]), { p: [0, 0.003, 0] }))), top('#8f7355', '#a88c68'));
      b.part(`fw${n}`, m(join(tube([[0, 0.015, 0.09], [0.36, 0.015, 0.355], [0.8, 0.015, 0.51], [1.46, 0.01, 0.37]], [0.026, 0.024, 0.016, 0.004], 5), ...[[0.36, -0.24], [0.76, -0.36], [1.18, -0.42]].map(([x, z]) => tube([[0.02, 0.012, 0.04], [x! * 0.55, 0.014, 0.1 + z! * 0.2], [x!, 0.01, z!]], [0.012, 0.009, 0.003], 4)))), { c: '#5c4838', v: 0.08 });
      b.part(`fw${n}`, m(join(spotOn(0.86, 0.14, 0.13, 0.012), ...[0.62, 0.84, 1.06, 1.26].map((x, i) => spotOn(x, -0.24 + i * 0.01, 0.055 - i * 0.004, 0.012, 6)))), { c: '#3b2f38', v: 0.05, line: 0, top: 0 }); b.part(`fw${n}`, m(spotOn(0.86, 0.14, 0.075, 0.018)), { c: '#e8d7a0', v: 0, line: 0, glow: 0.4 });
      b.part(`hw${n}`, m(join(panel([[0, 0.06], [0.36, 0.08], [0.78, 0.0], [1.0, -0.22]], [[0.0, -0.2], [0.16, -0.66], [0.46, -0.88], [0.86, -0.66]]))), top('#c98a4a', '#d9a05a'));
      b.part(`hw${n}`, m(tube([[0.44, 0.0, -0.84], [0.52, 0.0, -1.06], [0.47, 0.0, -1.3], [0.55, 0.0, -1.46]], [0.045, 0.03, 0.028, 0.045], 4, 0.25)), { c: '#8f7355', v: 0.08 });
      for (const [r, y, c, g] of [[0.24, 0.012, '#3b2f38', 0], [0.19, 0.018, '#e8d7a0', 0.3], [0.125, 0.024, '#c0402f', 0.4], [0.07, 0.03, '#17131a', 0]] as const) { b.part(`hw${n}`, m(spotOn(0.5, -0.32, r, y, 11)), { c, glow: g, v: 0, top: 0, line: 0 }); }
      b.part(`hw${n}`, m(spotOn(0.54, -0.27, 0.026, 0.036, 6)), { c: '#ffffff', glow: 0.8, v: 0, line: 0 });
    });
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; b.part(`leg${i}`, tube([[0, 0.02, 0], [s * 0.09, -0.1, 0.05], [s * 0.05, -0.28, 0.07], [s * 0.08, -0.4, 0.13]], [0.024, 0.02, 0.014, 0.003], 5), dark); b.part(`dust${i}`, join(...[0, 1, 2].map((j) => xf(rock(mulberry32(i * 3 + j), 0.016, { detail: 0, cuts: 0 }), { p: [Math.sin(j * 2.1) * 0.07, j * 0.05, Math.cos(j * 2.1) * 0.07] }))), { c: '#f0e2a8', glow: 0.7, v: 0, line: 0 }); }
    castGlow(b, 'glowC', 0.16);
  },
};
