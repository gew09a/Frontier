import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { fistAnims } from '../../clips/monsters/giant.ts';
import { lowAnims } from '../../clips/monsters/prowl.ts';
import { castGlow, horn } from '../../parts.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { beastLeg, hideWeights, trunk } from '../beast-kit.ts';
import { lump } from '../giants/kit.ts';
import { columns, fire, tongue } from './kit.ts';

/** Firelands: what the mountain sends down itself. */

const LAVA: Paint = { c: (f) => (f.g % 4 === 0 ? '#ffe07a' : f.g % 4 === 2 ? '#ff6a1e' : '#ffa032'), glow: 1, v: 0.05, line: 0.3, top: 0 }, BASALT: Paint = { v: 0.13, top: 0.3, c: (f) => (f.ny > 0.6 ? '#7d7580' : f.g % 6 === 1 ? '#575059' : '#423c46') };
const M_RIG: RigSpec = {
  hipY: 0.9, hipW: 0.34, thigh: 0.32, shin: 0.3, ankle: 0.2, toe: 0.28, heel: 0.22, spineY: 1.04, chestY: 1.36, neckY: 1.62, neckZ: 0.44, shoulderX: 0.86, shoulderY: 1.98, upperArm: 0.56, foreArm: 0.66,
  extras: [{ name: 'jaw', parent: 'head', pos: [0, 1.6, 0.5], drive: { k: 'jaw' } }, { name: 'rock', parent: 'handL', pos: [0.86, 0.76, 0], drive: { k: 'prop' } }, { name: 'pool', parent: 'chest', pos: [0, 2.16, -0.04], drive: { k: 'pulse', amount: 0.05, rate: 2.2 } }, ...[-0.16, 0.15].map((x, i): ExtraBone => ({ name: `spout${i}`, parent: 'chest', pos: [x, 2.18, -0.06 + i * 0.08], drive: { k: 'fire', dies: true } })), ...[0, 1, 2].map((i): ExtraBone => ({ name: `smoke${i}`, parent: 'chest', pos: [0, 2.4, -0.04], drive: { k: 'smoke', h: 1.5, phase: i / 3 } }))],
};
/** Magma brute. Where other people keep a head it keeps a crater, and speaks from the chest. */
export const magmaBrute: CharacterDefinition = {
  rig: M_RIG, anim: fistAnims(M_RIG, { sp: 0.22, ch: 0.1, hd: -0.16 }, { slow: 1.12, thick: 0.5, flinch: 0.35 }), height: 2.75, radius: 1.15, rim: '#ffa860', rimStrength: 0.95, muzzle: { bone: 'head', at: [0, 0, 0.3] }, glows: ['glowL', 'glowR'], castTint: '#ff7a24',
  build(b) {
    b.part('hips', lump(4, 1, [0.4, 0.28, 0.34], [0, -0.02, 0], [0, 0, 0], 0.1), LAVA); b.part('hips', columns([[-0.26, 0.16, -0.2, 0.12, 0.15], [0, 0.24, -0.26, 0.1, 0.15], [0.26, 0.16, -0.18, 0.14, 0.15], [-0.32, -0.12, -0.2, 0.14, 0.15], [0.32, -0.12, -0.22, 0.12, 0.15], [0, -0.24, -0.2, 0.14, 0.16]]), BASALT); b.part('spine', loft([{ y: -0.1, rx: 0.34, rz: 0.3 }, { y: 0.34, rx: 0.5, rz: 0.4 }], { n: 9 }), LAVA);
    // Torso: molten inside, and round it the mountain, in columns, higher at the back like the pipes of an organ.
    b.part('chest', loft([{ y: -0.1, rx: 0.52, rz: 0.42 }, { y: 0.3, rx: 0.72, rz: 0.5 }, { y: 0.7, rx: 0.6, rz: 0.46 }, { y: 0.8, rx: 0.42, rz: 0.36 }], { n: 11 }), LAVA);
    b.part('chest', columns([[-0.62, 0.22, -0.12, 0.66, 0.17], [0.62, 0.22, -0.06, 0.7, 0.17], [-0.36, 0.42, 0.3, 0.8, 0.16], [0.36, 0.42, 0.34, 0.76, 0.16], [-0.08, 0.44, 0.46, 0.86, 0.15], [0.15, 0.47, 0.48, 0.78, 0.12], [-0.3, 0.38, -0.24, 0.04, 0.15], [0.3, 0.38, -0.2, 0.06, 0.15], [0, 0.46, -0.3, -0.02, 0.15]]), BASALT);
    b.part('chest', columns([[-0.74, -0.08, 0.0, 0.92, 0.18], [0.74, -0.08, 0.02, 0.88, 0.18], [-0.58, -0.34, -0.1, 1.08, 0.18], [0.58, -0.34, -0.06, 1.16, 0.18], [-0.3, -0.48, -0.14, 1.3, 0.18], [0.02, -0.54, -0.2, 1.46, 0.19], [0.32, -0.48, -0.1, 1.26, 0.17], [-0.14, -0.74, 0.0, 1.0, 0.16], [0.2, -0.72, 0.06, 0.84, 0.15], [-0.46, -0.6, 0.1, 0.8, 0.14], [0.5, -0.58, 0.1, 0.9, 0.14]]), BASALT);
    b.part('pool', loft([{ y: -0.1, rx: 0.5, rz: 0.42 }, { y: 0.03, rx: 0.46, rz: 0.38 }, { y: 0.07, rx: 0.24, rz: 0.2 }], { n: 10 }), { c: (f) => (f.ny > 0.8 ? '#ffe07a' : '#ff9a2e'), glow: 1, line: 0.2, v: 0.04 }); b.part('spout0', tongue(0.44, 0.13, 0.4, 5), fire(0.44)); b.part('spout1', tongue(0.32, 0.1, -0.5, 5), fire(0.32)); for (let i = 0; i < 3; i++) b.part(`smoke${i}`, lump(i + 2, 0.17, [1, 0.8, 1], [0, 0, 0], [0, 0, 0], 0.1), { c: '#5a5058', v: 0.1, top: 0.2, line: 0.4 });
    // Overflow, down the front and round the face.
    b.part('chest', join(tube([[-0.24, 0.84, 0.3], [-0.25, 0.7, 0.56], [-0.27, 0.42, 0.58], [-0.3, 0.2, 0.56]], [0.05, 0.06, 0.05, 0.075], 5), tube([[0.27, 0.8, 0.34], [0.26, 0.66, 0.58], [0.28, 0.5, 0.6]], [0.04, 0.05, 0.065], 5)), LAVA);
    b.part('head', loft([{ y: -0.06, rx: 0.3, rz: 0.16, sq: 0.4 }, { y: 0.12, rx: 0.36, rz: 0.2, z: 0.02, sq: 0.4 }, { y: 0.3, rx: 0.32, rz: 0.2, z: 0.02, sq: 0.4 }, { y: 0.4, rx: 0.2, rz: 0.14, sq: 0.3 }], { n: 9 }), BASALT); b.part('head', xf(block(0.66, 0.1, 0.16, { bev: 0.03, tx: 0.9 }), { p: [0, 0.29, 0.16], r: [0.2, 0, 0.03] }), BASALT);
    for (const s of [-1, 1]) b.part('head', xf(block(0.17, 0.07, 0.05, { bev: 0.015, tx: 0.7 }), { p: [s * 0.15, 0.2, 0.2], r: [0, s * 0.16, s * 0.3] }), { c: '#fff0a8', glow: 1, line: 0, v: 0 }); b.part('head', xf(block(0.44, 0.13, 0.06), { p: [0, 0.03, 0.17] }), { c: '#ff8a26', glow: 1, line: 0, v: 0 }); b.part('head', join(...[-0.15, 0.02, 0.17].map((x, i) => loft([{ y: 0.1, r: 0.05, x, z: 0.2, }, { y: -0.03 - (i % 2) * 0.03, r: 0.03, x, z: 0.21 }], { n: 6 }))), BASALT);
    b.part('jaw', loft([{ y: -0.17, rx: 0.2, rz: 0.12, z: 0.08, sq: 0.4 }, { y: -0.04, rx: 0.29, rz: 0.17, z: 0.08, sq: 0.4 }, { y: 0.02, rx: 0.28, rz: 0.16, z: 0.08, sq: 0.4 }], { n: 9 }), BASALT); b.part('jaw', join(...[-0.2, -0.06, 0.1, 0.22].map((x, i) => loft([{ y: -0.04, r: 0.045, x, z: 0.2 }, { y: 0.05 + (i % 2) * 0.03, r: 0.036, x, z: 0.2 }], { n: 6 }))), BASALT); b.part('jaw', tube([[0.02, 0.0, 0.22], [0.03, -0.12, 0.25], [0.02, -0.26, 0.22]], [0.05, 0.045, 0.06], 5), LAVA);
    b.sides((s, n) => {
      b.part(`pad${n}`, lump(6, 1, [0.24, 0.22, 0.24], [0, 0, 0]), LAVA); b.part(`pad${n}`, columns([[s * 0.02, 0.2, -0.16, 0.24, 0.15], [s * 0.16, 0.0, -0.22, 0.3, 0.16], [s * 0.02, -0.2, -0.16, 0.34, 0.16], [-s * 0.1, 0.02, 0.0, 0.26, 0.15]]), BASALT);
      b.part(`arm${n}`, loft([{ y: -0.6, r: 0.13 }, { y: -0.3, r: 0.15 }, { y: 0, r: 0.2 }], { n: 7 }), LAVA); b.part(`arm${n}`, join(lump(3, 1, [0.17, 0.2, 0.1], [0, -0.26, 0.11]), lump(4, 1, [0.17, 0.2, 0.1], [0, -0.3, -0.11])), BASALT); b.part(`fore${n}`, lump(7, 1, [0.22, 0.3, 0.22], [0, -0.3, 0]), LAVA);
      // The fists are columns too: seven of them, ends worn by what they were used on.
      b.part(`fore${n}`, columns([[0, 0, -0.72, 0.1, 0.13], ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.047 + 0.5; return [Math.sin(a) * 0.225, Math.cos(a) * 0.225, -0.78 + ((i * 5) % 4) * 0.055, -0.12 + ((i * 3) % 4) * 0.07, 0.125] as const; })]), BASALT); b.part(`hand${n}`, lump(8, 1, [0.24, 0.16, 0.24], [0, -0.06, 0]), LAVA); b.part(`hand${n}`, columns([[s * 0.0, 0.0, -0.26, 0.02, 0.14], ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.047; return [Math.sin(a) * 0.21, Math.cos(a) * 0.21, -0.22 + ((i * 7) % 3) * 0.05, 0.02, 0.115] as const; })]), BASALT); castGlow(b, `glow${n}`, 0.3);
      b.part(`leg${n}`, loft([{ y: -0.36, r: 0.17 }, { y: 0.06, r: 0.22 }], { n: 7 }), LAVA); b.part(`leg${n}`, lump(5, 1, [0.22, 0.2, 0.14], [s * 0.02, -0.14, 0.12]), BASALT); b.part(`shin${n}`, columns([[0, 0.14, -0.26, 0.08, 0.13], [s * 0.15, 0.0, -0.28, 0.02, 0.13], [-s * 0.14, 0.02, -0.28, 0.04, 0.12], [0, -0.14, -0.28, 0.0, 0.13]]), BASALT); b.part(`foot${n}`, columns([[0, 0.26, -0.2, -0.06, 0.14], [s * 0.18, 0.14, -0.2, -0.04, 0.14], [-s * 0.16, 0.14, -0.2, -0.05, 0.14], [0, -0.04, -0.2, 0.06, 0.18], [s * 0.1, -0.2, -0.2, -0.02, 0.13], [-s * 0.1, -0.18, -0.2, 0.0, 0.13]]), BASALT);
    });
    b.part('rock', columns([[0, 0, -0.34, 0.36, 0.2], [0.26, 0.1, -0.24, 0.3, 0.18], [-0.24, 0.12, -0.3, 0.2, 0.18], [0.04, -0.28, -0.2, 0.34, 0.18]]), BASALT); b.part('rock', lump(9, 1, [0.36, 0.2, 0.32], [0, 0, 0]), LAVA);
  },
};

const D = 0.3, SP: BeastPlan = {
  k: 'beast', hips: [D + 0.36, -0.62], spine: [D + 0.38, 0.0], neck: [D + 0.4, 0.56], head: [D + 0.44, 0.84],
  hind: { x: 0.28, z: -0.56, a: 0.28, b: 0.27, c: 0.12, ball: 0.05, lean: 0.4, splay: 0.75, out: 0.2 }, fore: { x: 0.28, z: 0.4, a: 0.27, b: 0.27, c: 0.12, ball: 0.05, lean: 0.2, splay: 0.75, out: 0.18 },
}, TAIL = 5, TL = 0.32, FL: readonly (readonly [string, string, V3, number, number])[] = [['f0', 'hips', [0, D + 0.62, -0.5], 0.3, -0.5], ['f1', 'spine', [0, D + 0.68, -0.16], 0.42, -0.45], ['f2', 'spine', [0, D + 0.68, 0.2], 0.46, -0.4], ['f3', 'chest', [0, D + 0.64, 0.56], 0.5, -0.35], ['f4', 'chest', [-0.24, D + 0.54, 0.6], 0.42, -0.4], ['f5', 'chest', [0.24, D + 0.54, 0.6], 0.42, -0.4]];
/** Salamander. Drinks lava, sleeps in hearths. Smiths leave the back door open for it and never mention it to the guild. */
export const salamander: CharacterDefinition = {
  rig: planSpec(SP, [
    { name: 'jaw', parent: 'head', pos: [0, D + 0.4, 0.86], drive: { k: 'jaw' } }, ...FL.map(([name, parent, pos]): ExtraBone => ({ name, parent, pos, drive: { k: 'fire', dies: true } })), 
    ...Array.from({ length: TAIL }, (_, i): ExtraBone => ({ name: `tail${i}`, parent: i ? `tail${i - 1}` : 'hips', pos: [0, D + 0.36, -0.98 - i * TL], drive: { k: 'whip', amount: 0.44 + i * 0.05, rate: 1.7, lag: i * 0.6 } })),
    { name: 'tip', parent: 'tail4', pos: [0, D + 0.36, -0.98 - (TAIL - 0.4) * TL], drive: { k: 'fire', dies: true } },
  ]),
  anim: lowAnims({ k: 0.85, crouch: D, thick: 0.28, tall: 0.45 }, { spits: true }), height: 1.15, radius: 1.05, rim: '#ffb060', rimStrength: 0.95, muzzle: { bone: 'head', at: [0, 0, 0.6] }, glows: [],
  build(b) {
    const black = '#2c2630', soot = '#443a48', hot = '#ff8a1e', gold = '#ffc04a', hide = hideWeights(b, [['hips', -0.52], ['spine', 0.0], ['spine', 0.34], ['chest', 0.66]]);
    // Patches like embers under ash, never the same on two of them.
    const spot = (x: number, y: number, z: number): boolean => Math.sin(x * 9 + 1) + Math.sin(z * 7.4 + 0.6) + Math.sin(y * 11 + z * 3) > 0.95, skin: Paint = { v: 0.1, top: 0.24, c: (f) => (f.ny < -0.4 ? gold : spot(f.x, f.y, f.z) ? hot : f.g % 4 === 0 ? soot : black), glow: (f) => (f.ny < -0.4 ? 0.5 : spot(f.x, f.y, f.z) ? 0.75 : 0) }, limbs: Paint = { v: 0.1, top: 0.22, c: (f) => (f.g % 5 === 1 ? hot : f.g % 3 ? black : soot), glow: (f) => (f.g % 5 === 1 ? 0.7 : 0) };
    b.part('root', trunk([{ z: -1.02, y: D + 0.36, w: 0.18, h: 0.16 }, { z: -0.7, y: D + 0.36, w: 0.29, h: 0.24 }, { z: -0.25, y: D + 0.37, w: 0.36, h: 0.29 }, { z: 0.15, y: D + 0.38, w: 0.36, h: 0.29 }, { z: 0.48, y: D + 0.4, w: 0.29, h: 0.24 }, { z: 0.7, y: D + 0.42, w: 0.25, h: 0.2 }, { z: 0.88, y: D + 0.44, w: 0.24, h: 0.18 }], 11), skin, hide);
    b.part('head', trunk([{ z: -0.12, y: 0.02, w: 0.25, h: 0.17, sq: 0.2 }, { z: 0.06, y: 0.04, w: 0.33, h: 0.18, sq: 0.2 }, { z: 0.26, y: 0.03, w: 0.31, h: 0.14, sq: 0.25 }, { z: 0.44, y: 0.0, w: 0.22, h: 0.09, sq: 0.3 }, { z: 0.54, y: -0.02, w: 0.12, h: 0.05, sq: 0.3 }], 11), { ...skin, c: (f) => (f.ny < -0.4 ? '#ff7a1e' : spot(f.x + 0.4, f.y, f.z) ? hot : f.g % 4 ? black : soot), glow: (f) => (f.ny < -0.4 ? 0.9 : spot(f.x + 0.4, f.y, f.z) ? 0.75 : 0) }); b.part('jaw', trunk([{ z: -0.12, y: -0.07, w: 0.26, h: 0.08, sq: 0.25 }, { z: 0.18, y: -0.06, w: 0.31, h: 0.07, sq: 0.25 }, { z: 0.38, y: -0.04, w: 0.2, h: 0.05, sq: 0.3 }, { z: 0.48, y: -0.03, w: 0.1, h: 0.03, sq: 0.3 }], 10), { v: 0.06, c: (f) => (f.ny > 0.4 ? '#ffd257' : f.ny < -0.3 ? gold : soot), glow: (f) => (f.ny > 0.4 ? 1 : f.ny < -0.3 ? 0.5 : 0) });
    for (const s of [-1, 1]) { b.part('head', lump(4, 1, [0.1, 0.1, 0.11], [s * 0.2, 0.17, 0.12]), { c: black, v: 0.08, top: 0.2 }); b.part('head', xf(rock(mulberry32(3), 0.07, { detail: 1, cuts: 0, rough: 0 }), { p: [s * 0.245, 0.185, 0.155] }), { c: '#ffe28a', glow: 1, line: 0, v: 0 }); b.part('head', xf(block(0.016, 0.09, 0.03, { bev: 0.004 }), { p: [s * 0.3, 0.188, 0.19], r: [0, s * 0.7, 0] }), { c: '#1c1016', line: 0, v: 0 }); }
    b.part('head', join(...[-1, 1].flatMap((s) => [0.0, 0.1].map((z, i) => horn([[s * 0.2, 0.05 - i * 0.02, -0.08 + z], [s * 0.36, 0.1 - i * 0.05, -0.14 + z], [s * 0.46, 0.18 - i * 0.12, -0.26 + z]], 0.05, 4)))), { c: (f) => (Math.abs(f.x) > 0.36 ? hot : black), glow: (f) => (Math.abs(f.x) > 0.36 ? 0.9 : 0), v: 0.08 });
    FL.forEach(([name, , , h, lean], i) => { b.part(name, join(xf(tongue(h, 0.12, 0.3, 5), { r: [lean, 0, i > 3 ? (i === 4 ? 0.7 : -0.7) : 0] }), xf(tongue(h * 0.6, 0.08, -0.4, 4), { p: [0, 0, 0.12], r: [lean, 0, i > 3 ? (i === 4 ? 1 : -1) : 0.2] })), fire(h)); });
    for (let i = 0; i < TAIL; i++) { const w = (t: number) => 0.045 + 0.14 * t, a = 1 - i / TAIL, c = 1 - (i + 1) / TAIL; b.part(`tail${i}`, trunk([{ z: -TL - 0.04, y: 0, w: w(c), h: w(c) * 0.95 }, { z: 0.05, y: 0, w: w(a), h: w(a) * 0.95 }], 8), { ...skin, c: (f) => (i % 2 ? (f.g % 3 ? hot : black) : f.g % 4 ? black : soot), glow: () => (i % 2 ? 0.45 : 0) }); } b.part('tip', join(tongue(0.44, 0.12, 0.4, 5), xf(tongue(0.3, 0.09, -0.4, 4), { r: [-0.7, 0, 0.2] })), fire(0.44));
    b.sides((_s, n) => { const paw: Paint = { c: black, v: 0.1, top: 0.2 }, claw: Paint = { c: '#ffb040', glow: 0.7, line: 0.6 }; beastLeg(b, n, false, SP.hind, { top: [0.13, 0.15], knee: [0.09, 0.1], hock: [0.065, 0.07], low: [0.06, 0.065], upper: limbs, lower: limbs, paw, claw, foot: [0.2, 0.06, 0.24], rise: 0.07 }); beastLeg(b, n, true, SP.fore, { top: [0.12, 0.13], knee: [0.085, 0.09], hock: [0.065, 0.065], low: [0.06, 0.06], upper: limbs, lower: limbs, paw, claw, foot: [0.19, 0.06, 0.2], rise: 0.07 }); });
  },
};
