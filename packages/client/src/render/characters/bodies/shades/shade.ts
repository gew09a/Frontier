import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, warp, xf, type Paint } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { phantomAnims } from '../../clips/phantom.ts';
import { castGlow } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { flake, GLOAM, hooks, moon, solid, streamer, thinning, violet } from './kit.ts';

/**
 * Shade: a traveller the Gloam has half finished. His left side is still a man in a broad hat with a
 * satchel; the right side is going, a splinter at a time, and what hangs below the belt has gone.
 */
const RIG: RigSpec = {
  hipY: 1.08, hipW: 0.1, thigh: 0.42, shin: 0.42, ankle: 0.1, toe: 0.14, heel: 0.06,
  spineY: 1.22, chestY: 1.4, neckY: 1.72, neckZ: 0.04, shoulderX: 0.27, shoulderY: 1.64, upperArm: 0.34, foreArm: 0.35,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.74, 0.08], drive: { k: 'jaw' } },
    ...Array.from({ length: 9 }, (_, i): ExtraBone => ({ name: `ribbon${i}`, parent: 'hips', pos: [Math.sin(i * 0.7) * 0.12, 1.02 + (i % 2) * 0.05, Math.cos(i * 0.7) * 0.1], drive: { k: 'cloth', stiff: 16 + (i % 3) * 5, lift: 0.11, back: 0.04 + (i > 2 && i < 7 ? 0.16 : -0.06), min: -0.35, max: 1.3, side: Math.sin(i * 0.7) * 0.2, flutter: 2.2 } })),
    { name: 'coat', parent: 'chest', pos: [0.02, 1.6, -0.17], drive: { k: 'cloth', stiff: 22, lift: 0.12, back: 0.14, min: 0, max: 1.3, flutter: 2 } },
    ...Array.from({ length: 7 }, (_, i): ExtraBone => ({ name: `bit${i}`, parent: i < 3 ? 'armR' : i < 5 ? 'chest' : 'head', pos: i < 3 ? [-0.36 - i * 0.06, 1.62 - i * 0.12, -0.05 + i * 0.05] : i < 5 ? [-0.34 - (i - 3) * 0.1, 1.5 + (i - 3) * 0.2, -0.12] : [-0.2 - (i - 5) * 0.1, 1.98 + (i - 5) * 0.12, -0.04], drive: { k: 'float', bob: 0.035, rate: 1.1 + i * 0.17, spin: 0.7, orbit: 0.04 } })),
    { name: 'glowC', parent: 'chest', pos: [0, 2.35, 0.24], drive: { k: 'glow' } },
  ],
};
export const shade: CharacterDefinition = {
  rig: RIG, height: 2.06, radius: 0.5, rim: GLOAM.wisp, rimStrength: 1.35, muzzle: { bone: 'handL', at: [0, -0.1, 0.1] }, castMuzzle: { bone: 'glowC', at: [0, 0, 0] }, glows: ['glowC', 'glowL', 'glowR'], castTint: GLOAM.violet,
  anim: { ...phantomAnims(RIG), idle: { breath: 1, rate: 1.2, sway: 1.6 } },
  build(b) {
    const cloth: Paint = { v: 0.12, top: 0.3, c: (f) => (f.x < -0.06 ? (f.g % 3 ? GLOAM.mid : GLOAM.pale) : f.g % 7 === 3 ? '#4d4a63' : '#5d5a74') }, hat: Paint = { v: 0.1, top: 0.3, c: (f) => (f.x < -0.14 ? GLOAM.pale : f.g % 5 === 1 ? '#3b364f' : '#494560') };
    b.part('hips', loft([{ y: -0.14, rx: 0.13, rz: 0.115 }, { y: 0.02, rx: 0.15, rz: 0.125 }, { y: 0.16, rx: 0.145, rz: 0.12 }], { n: 9 }), thinning(0.1, -0.3));
    for (let i = 0; i < 9; i++) b.part(`ribbon${i}`, streamer(0.085 - (i % 3) * 0.016, 0.5 + ((i * 7) % 5) * 0.13, i + 2, 0.3), thinning(0.02, -0.62));
    b.part('spine', loft([{ y: -0.04, rx: 0.145, rz: 0.12 }, { y: 0.2, rx: 0.19, rz: 0.145 }], { n: 9 }), cloth);
    b.part('chest', warp(loft([{ y: -0.04, rx: 0.19, rz: 0.15 }, { y: 0.12, rx: 0.235, rz: 0.17 }, { y: 0.26, rx: 0.2, rz: 0.15 }, { y: 0.34, rx: 0.09, rz: 0.09, z: 0.02 }], { n: 10 }), (x, y, z) => [x < -0.12 ? x * 0.82 : x, y, z]), cloth);
    // Lapels, a scarf, the strap of the satchel; the light shows where the coat no longer closes.
    b.part('chest', join(tube([[0.05, 0.27, 0.13], [0.1, 0.1, 0.17], [0.08, -0.06, 0.155]], [0.03, 0.04, 0.03], 4, 0.5), tube([[-0.05, 0.27, 0.13], [-0.09, 0.12, 0.165]], [0.028, 0.03], 4, 0.5)), { c: '#77738f', v: 0.1, top: 0.2 });
    b.part('chest', loft([{ y: 0.27, rx: 0.13, rz: 0.125, z: 0.02 }, { y: 0.34, rx: 0.14, rz: 0.13, z: 0.02 }, { y: 0.39, rx: 0.11, rz: 0.11, z: 0.02 }], { n: 9 }), { c: '#6b5a86', v: 0.12, top: 0.24 });
    b.part('chest', join(...[[-0.17, 0.16, 0.12, 0.05], [-0.2, 0.05, 0.08, 0.04], [-0.12, 0.02, 0.155, 0.03]].map(([x, y, z, r], i) => xf(rock(mulberry32(i + 2), r!, { detail: 0, cuts: 0, squash: [0.8, 1.3, 0.5] }), { p: [x!, y!, z!] }))), violet);
    b.part('chest', tube([[-0.13, 0.3, 0.08], [0.0, 0.16, 0.18], [0.15, -0.02, 0.15], [0.2, -0.1, 0.0]], [0.014, 0.02, 0.02, 0.016], 4, 0.6), { c: '#8a7f6e', v: 0.1 });
    b.part('hips', xf(join(block(0.08, 0.2, 0.24, { bev: 0.02 }), xf(block(0.09, 0.09, 0.25, { bev: 0.02 }), { p: [0.006, 0.07, 0] })), { p: [0.2, 0.0, 0.0], r: [0, 0, 0.1] }), { c: '#6f6450', v: 0.12, top: 0.2 });
    b.part('coat', join(xf(streamer(0.17, 0.86, 5, 0.22), { p: [0.1, 0, 0] }), xf(streamer(0.15, 0.74, 8, 0.22), { p: [-0.08, 0, 0.01] }), xf(streamer(0.1, 0.98, 11, 0.22), { p: [0.0, 0, -0.02] })), thinning(0.05, -0.95));
    // Face: a pit with two lights; the brim cuts it off, and half the brim is missing.
    b.part('head', loft([{ y: 0.0, rx: 0.085, rz: 0.09, z: 0.02 }, { y: 0.12, rx: 0.12, rz: 0.13, z: 0.02 }, { y: 0.24, rx: 0.115, rz: 0.12 }], { n: 8 }), solid);
    b.part('head', join(...[-1, 1].map((s) => xf(loft([{ y: -0.026, rx: 0.012, rz: 0.01 }, { y: 0, rx: 0.036, rz: 0.012 }, { y: 0.018, rx: 0.02, rz: 0.01 }], { n: 6 }), { p: [s * 0.05, 0.13, 0.142], r: [0, s * 0.3, s * 0.35] }))), moon);
    b.part('jaw', loft([{ y: -0.05, rx: 0.045, rz: 0.03, z: 0.05 }, { y: 0.02, rx: 0.075, rz: 0.055, z: 0.02 }], { n: 7 }), solid); b.part('jaw', xf(block(0.07, 0.02, 0.02, { bev: 0.004 }), { p: [0, 0.018, 0.078] }), violet);
    b.part('head', warp(loft([{ y: 0.2, rx: 0.36, rz: 0.37, tx: -0.1, tz: -0.06 }, { y: 0.225, rx: 0.37, rz: 0.38, tx: -0.1, tz: -0.06 }, { y: 0.25, rx: 0.16, rz: 0.17 }, { y: 0.34, rx: 0.145, rz: 0.155 }, { y: 0.42, rx: 0.12, rz: 0.13, z: -0.02 }, { y: 0.43, rx: 0.05, rz: 0.06, z: -0.02 }], { n: 13 }), (x, y, z) => { const r = Math.hypot(x, z); return x < -0.14 && r > 0.25 ? [x * 0.62, y + 0.03 * Math.sin(z * 30), z * 0.8] : [x, y - (r > 0.25 ? 0.05 * (z / 0.37) ** 2 : 0), z]; }), hat);
    b.part('head', loft([{ y: 0.25, rx: 0.165, rz: 0.175 }, { y: 0.285, rx: 0.162, rz: 0.172 }], { n: 11 }), { c: '#8f7fb8', v: 0.08 });
    for (let i = 0; i < 7; i++) b.part(`bit${i}`, flake(0.075 - (i % 3) * 0.016, i + 3), { c: i % 2 ? GLOAM.pale : GLOAM.wisp, v: 0.1, glow: 0.35 });
    // Left arm in a sleeve with a glove on the end. The right one is only reach.
    b.part('armL', loft([{ y: -0.34, rx: 0.07, rz: 0.08 }, { y: -0.1, rx: 0.08, rz: 0.088 }, { y: 0.05, rx: 0.075, rz: 0.08 }], { n: 8 }), cloth); b.part('foreL', loft([{ y: -0.32, rx: 0.075, rz: 0.085 }, { y: -0.24, rx: 0.07, rz: 0.08 }, { y: 0.03, rx: 0.064, rz: 0.068 }], { n: 8 }), cloth);
    b.part('foreL', loft([{ y: -0.335, rx: 0.084, rz: 0.094 }, { y: -0.25, rx: 0.08, rz: 0.09 }], { n: 8 }), { c: '#77738f', v: 0.1 }); b.part('handL', hooks(1, 0.12, 0.8), { c: '#4a4660', v: 0.1, top: 0.24 });
    b.part('armR', join(tube([[0, 0.03, 0], [-0.03, -0.14, 0.02], [0.01, -0.34, 0]], [0.05, 0.042, 0.036], 6), xf(streamer(0.06, 0.34, 4), { p: [0.02, 0.0, -0.05] })), thinning(0.1, -0.5)); b.part('foreR', join(tube([[0, 0.02, 0], [0.02, -0.18, 0.01], [0, -0.35, 0]], [0.038, 0.034, 0.028], 6), xf(streamer(0.05, 0.4, 9), { p: [0.0, -0.05, -0.04] })), thinning(0.05, -0.42));
    b.part('handR', hooks(-1, 0.15, 1.35), { ...thinning(0.05, -0.3), glow: (f) => (f.y < -0.16 ? 0.45 : 0) });
    castGlow(b, 'glowL', 0.08, [0, -0.1, 0.05]); castGlow(b, 'glowR', 0.09, [0, -0.14, 0.05]); castGlow(b, 'glowC', 0.17);
  },
};
