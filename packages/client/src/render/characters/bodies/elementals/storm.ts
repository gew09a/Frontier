import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { surgeAnims } from '../../clips/monsters/surge.ts';
import { castGlow } from '../../parts.ts';
import type { ExtraBone } from '../../rig.ts';
import { lump } from '../giants/kit.ts';
import { bolt, floating, twisted } from './kit.ts';

/** Stormspine. Weather that has noticed you. */

const RINGS = [[0.12, 0.2, 4.4], [0.42, 0.29, 3.6], [0.78, 0.4, 3.0], [1.14, 0.53, 2.5]] as const, BOLTS = 7;
/** Everything here that is only cloud hangs on a bone of its own and is gone a second after the storm is. */
const FADE = { k: 'gone', after: 0.25, secs: 0.9 } as const, ARM = [['pad', 2.12], ['arm', 2.12], ['fore', 1.56], ['hand', 0.98]] as const;
const RIG = floating({ hip: 0.9, spine: 1.26, chest: 1.66, neck: 2.2, neckZ: 0.3, shX: 0.86, shY: 2.12, arm: 0.56, fore: 0.58, extras: [
  { name: 'low', parent: 'root', pos: [0, 0, 0], drive: FADE }, { name: 'waist', parent: 'hips', pos: [0, 0.9, 0], drive: FADE }, { name: 'mass', parent: 'chest', pos: [0, 1.66, 0], drive: FADE }, { name: 'brow', parent: 'head', pos: [0, 2.2, 0.3], drive: FADE }, ...([[-1, 'R'], [1, 'L']] as const).flatMap(([d, n]) => ARM.map(([k, y]): ExtraBone => ({ name: `c_${k}${n}`, parent: `${k}${n}`, pos: [d * 0.86, y, 0], drive: FADE }))),
  { name: 'pool', parent: 'root', pos: [0, 0, 0], drive: { k: 'left', after: 0.5, secs: 0.9 } },
  ...RINGS.map(([y, , rate], i): ExtraBone => ({ name: `ring${i}`, parent: i < 2 ? 'low' : 'waist', pos: [0, y, 0], drive: { k: 'spin', rate, tilt: 0.05 + i * 0.03 } })), { name: 'ring4', parent: 'mass', pos: [0, 1.66, 0], drive: { k: 'spin', rate: 1.7, tilt: 0.04 } },
  ...Array.from({ length: BOLTS }, (_, i): ExtraBone => ({ name: `bolt${i}`, parent: i < 3 ? 'root' : i < 5 ? 'chest' : i === 5 ? 'handR' : 'handL', pos: i < 3 ? [0, 0, 0] : i < 5 ? [0, 1.7, 0] : [i === 5 ? -0.86 : 0.86, 0.98, 0], drive: { k: 'flicker', rate: 9 + i * 1.7, duty: i < 3 ? 0.24 : 0.3 } })),
  { name: 'cock', parent: 'root', pos: [0.5, 2.0, 1.0], drive: { k: 'orbit', rate: 1.2, bob: 0.14 } }, ...[0, 1, 2, 3].map((i): ExtraBone => ({ name: `bit${i}`, parent: 'root', pos: [Math.sin(i * 1.6 + 2) * (0.8 + i * 0.12), 0.6 + i * 0.36, Math.cos(i * 1.6 + 2) * (0.8 + i * 0.12)], drive: { k: 'orbit', rate: 1.9 - i * 0.2, bob: 0.12, tumble: 2.2 } })), { name: 'glowC', parent: 'chest', pos: [0, 2.9, 0.4], drive: { k: 'glow' } },
] });

/** It took the weathercock off a church in the first gust. It has never once been wrong since. */
export const stormElemental: CharacterDefinition = {
  rig: RIG, anim: surgeAnims(RIG, { end: 'gutter', slow: 0.88, lean: 0.4, breath: 1.6, rate: 2.6, flinch: 0.8 }), height: 2.95, radius: 0.9, rim: '#dfe9ff', rimStrength: 0.95,
  muzzle: { bone: 'handR', at: [0, 0, 0.3] }, castMuzzle: { bone: 'glowC', at: [0, 0, 0] }, glows: ['glowC', 'glowL', 'glowR'], castTint: '#dff0ff',
  build(b) {
    const cloud: Paint = { v: 0.07, top: 0.14, c: (f) => (f.ny > 0.5 ? '#c4cddd' : f.ny > 0.05 ? '#8791a8' : f.ny > -0.4 ? '#59627a' : '#3b4258') }, gale: Paint = { v: 0.09, top: 0.12, c: (f) => (f.g % 7 === 0 ? '#a9b4c8' : f.g % 7 < 3 ? '#6f7a92' : '#4b546b') }, flash: Paint = { c: (f) => (f.g % 3 ? '#fffbe0' : '#b8d8ff'), glow: 1, line: 0, v: 0, top: 0 };
    // Each storey of it turns at its own speed, the narrow ones fastest.
    RINGS.forEach(([, r], i) => { const h = 0.44, w = 1.34; b.part(`ring${i}`, twisted([{ y: -0.1, r: r * 0.92 }, { y: h * 0.3, r }, { y: h * 0.72, r: r * w * 0.96 }, { y: h, r: r * w * 0.98 }], { n: 13, ribs: 4, turn: 6, deep: 0.13 }), gale); b.part(`ring${i}`, join(...[0, 1, 2].map((j) => { const p: V3[] = Array.from({ length: 6 }, (_, q) => { const a = j * 2.094 + q * 0.34, k = r * (1.14 + q * 0.055); return [Math.sin(a) * k, 0.02 + q * 0.055, Math.cos(a) * k]; }); return tube(p, [0.008, 0.045, 0.06, 0.055, 0.035, 0.004], 4, 0.6); })), { c: (f) => (f.ny > 0 ? '#d8e0ec' : '#8d98ae'), v: 0.05, top: 0.1 }); });
    b.part('ring4', twisted([{ y: -0.22, r: 0.58 }, { y: 0.02, r: 0.72 }, { y: 0.26, r: 0.78 }, { y: 0.44, r: 0.6 }], { n: 14, ribs: 5, turn: 5, deep: 0.1 }), gale);
    // Thunderhead: shoulders and head piled out of it, flat underneath and dark as a cellar.
    const puff = (seed: number, x: number, y: number, z: number, r: number, k = 0.86): Poly => lump(seed, r, [1.1, k, 1], [x, y, z], [0, seed, 0], 0.09);
    b.part('mass', join(puff(1, -0.3, 0.42, 0.06, 0.38), puff(2, 0.32, 0.44, 0.04, 0.39), puff(3, 0, 0.36, 0.26, 0.36), puff(4, 0.0, 0.62, -0.24, 0.44), puff(5, -0.4, 0.66, -0.2, 0.3), puff(6, 0.42, 0.7, -0.22, 0.32), puff(7, 0.06, 0.98, -0.34, 0.34), puff(8, -0.24, 1.0, -0.3, 0.25), puff(9, 0.3, 1.02, -0.36, 0.22)), cloud);
    b.part('brow', join(puff(11, 0, 0.14, 0.0, 0.29, 0.9), puff(12, -0.16, 0.3, -0.06, 0.18), puff(13, 0.17, 0.29, -0.08, 0.2), puff(14, 0.0, 0.38, -0.08, 0.2)), cloud); b.part('brow', loft([{ y: 0.0, rx: 0.2, rz: 0.07, z: 0.24 }, { y: 0.14, rx: 0.25, rz: 0.08, z: 0.235 }, { y: 0.24, rx: 0.19, rz: 0.07, z: 0.22 }], { n: 8 }), { c: '#262b40', v: 0.04, top: 0, line: 0.4 });
    for (const s of [-1, 1]) { b.part('brow', xf(block(0.14, 0.055, 0.04, { bev: 0.012, tx: 0.6 }), { p: [s * 0.11, 0.13, 0.305], r: [0, s * 0.28, s * 0.48] }), { c: '#fffbe0', glow: 1, line: 0, v: 0 }); b.part('brow', lump(3, 1, [0.17, 0.06, 0.1], [s * 0.13, 0.225, 0.26], [0.1, s * 0.3, s * 0.4], 0.06), cloud); } b.part('brow', tube([[0.15, 0.13, 0.29], [0.12, 0.06, 0.3], [0.16, 0.03, 0.29], [0.1, -0.05, 0.29]], [0.003, 0.012, 0.012, 0.003], 4), flash);
    b.sides((s, n) => {
      b.part(`c_pad${n}`, join(puff(21, s * 0.02, 0.04, 0, 0.32), puff(22, s * 0.2, 0.1, -0.06, 0.22), puff(23, -s * 0.04, 0.24, -0.04, 0.21)), cloud); b.part(`c_arm${n}`, join(puff(24, 0, -0.2, 0, 0.2, 1.1), puff(25, 0, -0.44, 0.02, 0.18, 1)), cloud); b.part(`c_fore${n}`, twisted([{ y: -0.52, r: 0.11 }, { y: -0.36, r: 0.17 }, { y: -0.14, r: 0.23 }, { y: 0.06, r: 0.14 }], { n: 9, ribs: 3, turn: 7, deep: 0.16 }), gale); b.part(`c_fore${n}`, puff(26, 0, -0.06, 0, 0.22), cloud);
      // Hands are where it gets out.
      b.part(`c_hand${n}`, xf(rock(mulberry32(4), 0.1, { detail: 1, cuts: 0, rough: 0.05 }), { p: [0, -0.02, 0] }), flash); b.part(`c_hand${n}`, join(...[-0.1, 0, 0.1].map((z, i) => bolt([0, -0.04, z * 0.6], [-s * 0.05, -0.42 - (i === 1 ? 0.12 : 0), z * 2.2], 0.036, i + 4 + s, 4, 0.12))), flash); b.part(n === 'R' ? 'bolt5' : 'bolt6', join(bolt([0, 0, 0], [s * 0.3, 0.5, 0.2], 0.03, 7 + s, 5, 0.16), bolt([0, 0, 0], [-s * 0.2, -0.7, 0.36], 0.03, 9 + s, 5, 0.16)), flash); castGlow(b, `glow${n}`, 0.24);
    }); castGlow(b, 'glowC', 0.34);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; b.part(`bolt${i}`, join(bolt([Math.sin(a) * 0.5, 1.7, Math.cos(a) * 0.5], [Math.sin(a + 0.6) * 0.5, 0.0, Math.cos(a + 0.6) * 0.5], 0.05, i + 1, 8, 0.12), bolt([Math.sin(a) * 0.58, 0.9, Math.cos(a) * 0.58], [Math.sin(a - 0.6) * 0.9, 0.3, Math.cos(a - 0.6) * 0.9], 0.028, i + 11, 4, 0.16)), flash); }
    b.part('bolt3', join(bolt([-0.5, 0.6, -0.1], [0.5, 1.2, -0.36], 0.04, 21, 7, 0.14), bolt([0.0, 1.0, -0.5], [-0.2, 1.7, -0.3], 0.03, 22, 4, 0.14)), flash); b.part('bolt4', join(bolt([0.7, 0.5, 0.2], [0, 0.1, 0.8], 0.034, 23, 6, 0.14), bolt([-0.7, 0.5, 0.2], [-0.1, 1.3, -0.1], 0.034, 24, 6, 0.14)), flash);
    // What it leaves: rain, and hail the size of excuses.
    b.part('pool', loft([{ y: 0.0, rx: 0.95, rz: 0.7 }, { y: 0.025, rx: 0.9, rz: 0.66 }], { n: 13 }), { c: (f) => (f.ny > 0.5 ? '#6f86a4' : '#43506a'), v: 0.05, top: 0.24, line: 0.6 }); b.part('pool', join(...[[0.3, 0.2], [-0.4, 0.3], [-0.2, -0.3], [0.62, -0.2], [0.0, 0.5], [-0.7, -0.1], [0.9, 0.36]].map(([x, z], i) => lump(i + 50, 0.05 + (i % 3) * 0.02, [1, 0.85, 1], [x!, 0.05, z!]))), { c: '#e8f2fa', v: 0.05, top: 0.1 });
    // The weathercock, tiles, half a shutter.
    const gilt: Paint = { c: (f) => (f.g % 5 ? '#d9a33a' : '#a8742a'), v: 0.1, top: 0.3 }; b.part('cock', join(tube([[0, -0.34, 0], [0, 0.02, 0]], [0.014, 0.014], 4), tube([[0, -0.2, -0.24], [0, -0.2, 0.26]], [0.012, 0.012], 4), xf(loft([{ y: 0, rx: 0.05, rz: 0.01 }, { y: 0.1, r: 0.002 }], { n: 4 }), { p: [0, -0.2, 0.24], r: [1.57, 1.57, 0] }), tube([[0, 0.12, -0.2], [0, 0.04, -0.08], [0, 0.02, 0.06], [0, 0.1, 0.14], [0, 0.2, 0.17]], [0.03, 0.07, 0.085, 0.05, 0.03], 6, 0.3), ...[0.5, 0.95, 1.4].map((a) => tube([[0, 0.06, -0.12], [0, 0.1 + Math.sin(a) * 0.14, -0.14 - Math.cos(a) * 0.12], [0, 0.06 + Math.sin(a) * 0.22, -0.18 - Math.cos(a) * 0.2]], [0.03, 0.036, 0.004], 4, 0.3)), tube([[0, 0.2, 0.19], [0, 0.19, 0.25]], [0.018, 0.002], 4)), gilt); b.part('cock', tube([[0, 0.22, 0.12], [0, 0.27, 0.16], [0, 0.23, 0.2]], [0.01, 0.026, 0.008], 4, 0.4), { c: '#c23b2c', v: 0.06 });
    for (let i = 0; i < 3; i++) b.part(`bit${i}`, xf(block(0.17, 0.24, 0.035, { bev: 0.012, tx: 0.86 }), { r: [i, i * 1.3, 0] }), { c: i === 1 ? '#8c4a3a' : '#a35a42', v: 0.12, top: 0.2 }); b.part('bit3', join(...[-0.08, 0, 0.08].map((x, i) => xf(block(0.07, 0.4 - (i % 2) * 0.1, 0.03, { bev: 0.01 }), { p: [x, i * 0.03, 0] })), xf(block(0.24, 0.04, 0.05), { p: [0, 0.08, 0.02] })), { c: PAL.wood, v: 0.14 });
  },
};
