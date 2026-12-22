import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, warp, xf, type Facet, type Paint, type Poly } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { coilAnims } from '../../clips/monsters/coil.ts';
import { eyes, horn } from '../../parts.ts';
import type { SerpentPlan } from '../../plansMore.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { trunk } from '../beast-kit.ts';
import { columnWeights } from '../elementals/kit.ts';
import { lump, ring } from '../giants/kit.ts';

/** Things that are one long idea. */

const snakeRig = (p: SerpentPlan, extras: readonly ExtraBone[]): RigSpec => ({ plan: p, extras, hipY: p.base[0], hipW: 0.2, thigh: 0.4, shin: 0.4, ankle: 0.1, toe: 0, heel: 0, spineY: p.spine[0], chestY: p.chest[0], neckY: p.head[0], shoulderX: 0.3, shoulderY: p.chest[0], upperArm: 0.4, foreArm: 0.4 });

const JP: SerpentPlan = { k: 'serpent', base: [0.32, 0], spine: [0.78, 0], chest: [1.45, 0], head: [2.1, 0.06], n: 18, len: 0.38, amp: 0.62, wave: 3.1, loop: 0.98, lie: (u) => 0.32 * (1 - u * 0.78) };
const FORK: readonly ExtraBone[] = [{ name: 'tongue', parent: 'jaw', pos: [0, 2.08, 0.5], drive: { k: 'twitch', amount: 0.25, rate: 3.1 } }];
/** Priests fed it for three hundred years. They have been gone for two hundred, and it is still on time for supper. */
export const serpentGiant: CharacterDefinition = {
  rig: snakeRig(JP, [{ name: 'jaw', parent: 'head', pos: [0, 2.06, 0.08], drive: { k: 'jaw' } }, ...FORK, { name: 'hoodR', parent: 'chest', pos: [-0.2, 1.6, 0], drive: { k: 'ear', side: -1, back: -0.1 } }, { name: 'hoodL', parent: 'chest', pos: [0.2, 1.6, 0], drive: { k: 'ear', side: 1, back: -0.1 } }]),
  anim: coilAnims(1.25), height: 2.45, radius: 1.1, rim: '#d8ffcf', rimStrength: 0.9, muzzle: { bone: 'head', at: [0, -0.02, 0.5] }, glows: [],
  build(b) {
    const back = '#2f6b58', side = '#4f9676', belly = '#e0c98a', band = '#c9552f', dark = '#1f4a42', scale = (f: Facet, n: number): string => (f.nz > 0.45 && f.y > 0.6 ? (f.g % 2 ? belly : '#c9ae70') : f.g % n === 0 ? dark : f.nz < -0.3 ? back : side);
    // From the ground up to the skull in one skin.
    const col = columnWeights(b, [['hips', 0.4], ['spine', 0.95], ['chest', 1.6], ['head', 2.12]]);
    b.part('root', join(tube([[0, 0.3, -0.62], [0, 0.31, -0.28], [0, 0.42, -0.02], [0, 0.72, 0.06], [0, 1.1, 0.02], [0, 1.5, 0], [0, 1.9, 0.02], [0, 2.14, 0.06]], [0.3, 0.315, 0.32, 0.29, 0.27, 0.27, 0.22, 0.17], 11)), { v: 0.1, top: 0.14, c: (f) => scale(f, 7) }, (x, y, z) => (z < -0.2 ? [[b.bone('hips'), 1]] : col(x, y, z)));
    // Belly plates, one over the other, like the front of a drawer.
    b.part('root', join(...Array.from({ length: 9 }, (_, i) => { const y = 0.62 + i * 0.16, w = 0.2 - Math.max(0, y - 1.5) * 0.11; return xf(block(w * 2, 0.12, 0.05, { bev: 0.02, tx: 0.92, n: 8 }), { p: [0, y, 0.235 + (y < 0.9 ? 0.05 : 0) - Math.max(0, y - 1.5) * 0.1], r: [-0.2, 0, 0] }); })), { c: (f) => (f.ny > 0.4 ? '#f0dea4' : belly), v: 0.07, top: 0.16 }, col);
    // Hood with two eyes on the back of it, for whoever comes from the other side.
    b.sides((s, n) => {
      const web = warp(loft([{ y: -0.52, rx: 0.02, rz: 0.03 }, { y: -0.2, rx: 0.22, rz: 0.05 }, { y: 0.14, rx: 0.34, rz: 0.05 }, { y: 0.42, rx: 0.24, rz: 0.045 }, { y: 0.58, rx: 0.05, rz: 0.03 }], { n: 10 }), (x, y, z) => [x + s * 0.17, y, z + 0.4 * (x * s > 0 ? x * x : 0) + 0.02]); b.part(`hood${n}`, web, { v: 0.09, top: 0.14, c: (f) => (f.nz > 0 ? (f.g % 10 < 3 ? band : belly) : f.g % 10 < 4 ? dark : back) });
      b.part(`hood${n}`, join(...[0.42, 0.14, -0.14].map((y, i) => tube([[0, y - 0.02, 0.05], [s * (0.2 + 0.05 * (i === 1 ? 1 : 0)), y, 0.08], [s * (0.44 - i * 0.05), y + 0.02, 0.13]], [0.02, 0.016, 0.004], 4))), { c: '#c9ae70', v: 0.07, line: 0.6 });
      b.part(`hood${n}`, xf(ring(0.1, 0.12, 0.022, 10, 4), { p: [s * 0.22, 0.12, -0.035], r: [Math.PI / 2, 0, 0] }), { c: band, line: 0, v: 0.05 }); b.part(`hood${n}`, xf(rock(mulberry32(3), 0.055, { detail: 0, cuts: 0, squash: [1, 1.2, 0.3] }), { p: [s * 0.22, 0.12, -0.04] }), { c: '#f0dea4', line: 0, v: 0 });
    });
    b.part('head', trunk([{ z: -0.14, y: 0.02, w: 0.16, h: 0.14 }, { z: 0.02, y: 0.05, w: 0.24, h: 0.15 }, { z: 0.18, y: 0.04, w: 0.225, h: 0.12 }, { z: 0.36, y: 0.015, w: 0.15, h: 0.085, sq: 0.3 }, { z: 0.47, y: 0.0, w: 0.09, h: 0.055, sq: 0.3 }], 10), { v: 0.09, top: 0.18, c: (f) => (f.ny < -0.4 ? '#8c3a44' : f.ny > 0.45 ? (f.g % 4 ? back : dark) : side) });
    b.part('head', join(...[-1, 1].map((s) => horn([[s * 0.15, 0.13, 0.1], [s * 0.21, 0.2, -0.02], [s * 0.24, 0.24, -0.2]], 0.045, 5)), ...[0, 1, 2].map((i) => horn([[0, 0.17 - i * 0.01, 0.06 - i * 0.12], [0, 0.26 - i * 0.02, -0.03 - i * 0.13], [0, 0.3 - i * 0.05, -0.16 - i * 0.14]], 0.045, 4))), { c: band, v: 0.1, top: 0.2 }); eyes(b, [0, 0.085, 0.245], 0.155, 0.075, 0.042, { c: '#ffd23a', glow: 0.85 }, 0.34); b.part('head', join(...[-1, 1].map((s) => xf(block(0.012, 0.045, 0.012), { p: [s * 0.158, 0.085, 0.262] }))), { c: '#141018', line: 0, v: 0 });
    const teeth: Paint = { c: PAL.cream, v: 0.03, line: 0.5 }; b.part('head', join(...[-1, 1].map((s) => tube([[s * 0.075, -0.02, 0.38], [s * 0.08, -0.12, 0.41], [s * 0.075, -0.22, 0.37]], [0.026, 0.018, 0.002], 5))), teeth);
    b.part('jaw', trunk([{ z: -0.1, y: 0.0, w: 0.16, h: 0.07 }, { z: 0.12, y: -0.01, w: 0.19, h: 0.055 }, { z: 0.3, y: 0.0, w: 0.12, h: 0.04 }, { z: 0.42, y: 0.01, w: 0.06, h: 0.025 }], 9), { v: 0.08, c: (f) => (f.ny > 0.5 ? '#a8505a' : belly) }); b.part('tongue', join(tube([[0, 0, -0.1], [0, 0, 0.08]], [0.014, 0.012], 4), tube([[0, 0, 0.08], [0.035, 0.01, 0.2]], [0.01, 0.002], 4), tube([[0, 0, 0.08], [-0.035, 0.01, 0.2]], [0.01, 0.002], 4)), { c: '#d8485a', line: 0.5, v: 0 });
    // The temple's own collar. It went on when the snake was small.
    b.part('chest', join(xf(loft([{ y: -0.14, r: 0.33 }, { y: -0.1, r: 0.37 }, { y: 0.1, r: 0.37 }, { y: 0.14, r: 0.33 }], { n: 12 }), { p: [0, -0.3, 0] })), { c: (f) => (f.g % 12 === 3 ? '#8d8a74' : '#b3ae94'), v: 0.1, top: 0.2 }); b.part('chest', join(...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.047; return xf(join(block(0.1, 0.03, 0.02), block(0.03, 0.12, 0.02)), { p: [Math.sin(a) * 0.37, -0.3, Math.cos(a) * 0.37], r: [0, a, 0] }); })), { c: '#58d8a0', glow: 0.55, line: 0, v: 0 });
    for (let i = 0; i < JP.n; i++) {
      const u0 = (i + 1) / JP.n, r = (u: number): number => 0.31 * (1 - u ** 1.6) + 0.025, L = JP.len, last = i === JP.n - 1, hot = i % 4 === 1;
      b.part(`s${i}`, trunk([{ z: last ? -0.3 : -0.04, y: 0, w: last ? 0.006 : r(u0 + 0.01) * 1.02, h: last ? 0.006 : r(u0) }, { z: L * 0.35, y: 0.0, w: r(u0 - 0.025) * 1.06, h: r(u0 - 0.03) }, { z: L * 0.72, y: 0.0, w: r(u0 - 0.05) * 1.05, h: r(u0 - 0.05) }, { z: L + 0.06, y: 0, w: r(u0 - 1 / JP.n) * 1.0, h: r(u0 - 1 / JP.n) * 0.98 }], 9), { v: 0.1, top: 0.18, c: (f) => (f.ny < -0.45 ? belly : hot && f.g % 27 > 8 && f.g % 27 < 18 ? band : f.ny > 0.4 ? (f.g % 5 ? back : dark) : side) });
    }
  },
};

const WP: SerpentPlan = { k: 'serpent', base: [0.1, 0], spine: [1.0, 0], chest: [2.1, 0], head: [3.1, 0.06], n: 13, len: 0.62, amp: 0.7, wave: 5.2, loop: 1.75, lie: (u) => -0.95 + 1.35 * Math.max(0, Math.sin(u * 8.6 - 1.7)) * (1 - u * 0.45) };
const JAWS = 4;
/** Sand worm. The dunes move from the west. Now and then one of them comes from somewhere else. */
export const sandWorm: CharacterDefinition = {
  rig: snakeRig(WP, [...Array.from({ length: JAWS }, (_, i): ExtraBone => { const a = (i / JAWS) * Math.PI * 2 + Math.PI / 4; return { name: `petal${i}`, parent: 'head', pos: [Math.sin(a) * 0.36, 3.34, 0.06 + Math.cos(a) * 0.36], drive: { k: 'petal', yaw: a, wide: 1.1 } }; }), { name: 'gullet', parent: 'head', pos: [0, 3.36, 0.06], drive: { k: 'pulse', amount: 0.1, rate: 3 } }]),
  anim: coilAnims(1.9, { burrows: true, slow: 1.2, bend: 1.5 }), height: 3.6, radius: 1.3, rim: '#ffe6b4', rimStrength: 0.8, muzzle: { bone: 'head', at: [0, 0.5, 0.2] }, glows: [],
  build(b) {
    const hide = '#a77a56', dark = '#7a5440', pale = '#d8b588', plate: Paint = { c: (f) => (f.ny > 0.35 ? '#c9a070' : f.g % 4 === 0 ? '#6b4838' : '#8f6446'), v: 0.12, top: 0.22 }, sand: Paint = { c: (f) => (f.ny > 0.3 ? '#e2c48a' : f.g % 3 ? '#cba868' : '#b18f55'), v: 0.08, top: 0.12 };
    const col = columnWeights(b, [['hips', 0.3], ['spine', 1.3], ['chest', 2.4], ['head', 3.15]]), r = mulberry32(4);
    // Rings, each a little prouder than the one below it.
    const rings: { y: number; r: number }[] = []; for (let i = 0; i < 13; i++) { const y = -1.6 + i * 0.4, q = 0.66 - Math.max(0, y) * 0.055; rings.push({ y, r: q }, { y: y + 0.3, r: q * 1.09 }, { y: y + 0.34, r: q * 0.94 }); }
    b.part('root', loft(rings.filter((q) => q.y < 3.35), { n: 12 }), { v: 0.1, top: 0.2, c: (f) => { const j = Math.floor(f.g / 12) % 3; return f.nz > 0.5 ? (j === 1 ? dark : pale) : j === 1 ? dark : f.g % 5 === 0 ? '#93694a' : hide; } }, col);
    // Back plates like roof slates laid by somebody in a rage.
    b.part('root', join(...Array.from({ length: 9 }, (_, i) => { const y = 0.1 + i * 0.36, k = 1 - i * 0.045; return xf(block(0.56 * k, 0.5, 0.15, { bev: 0.04, tx: 0.5, tz: 0.4, n: 8 }), { p: [0, y, -0.6 * k - 0.02], r: [-0.42, 0, (r() - 0.5) * 0.2] }); }), ...Array.from({ length: 16 }, (_, i) => { const s = i % 2 ? 1 : -1, y = 0.24 + Math.floor(i / 2) * 0.38, k = 1 - y * 0.12; return xf(block(0.34 * k, 0.34, 0.12, { bev: 0.03, tx: 0.45, tz: 0.4 }), { p: [s * 0.46 * k, y, -0.44 * k], r: [-0.4, s * 0.8, 0] }); })), plate, col);
    b.part('root', join(...Array.from({ length: 12 }, (_, i) => { const s = i % 2 ? 1 : -1, y = 0.4 + Math.floor(i / 2) * 0.44, k = 1 - y * 0.11; return horn([[s * 0.56 * k, y, 0.18], [s * 0.76 * k, y + 0.03, 0.26], [s * 0.88 * k, y - 0.1, 0.36]], 0.055, 4); })), { c: '#6b4838', v: 0.1 }, col);
    // Mouth: four lids, and inside a throat with teeth all the way down.
    const tooth: Paint = { c: PAL.cream, v: 0.06, line: 0.6, top: 0.1 };
    b.part('gullet', loft([{ y: -0.24, r: 0.12 }, { y: -0.05, r: 0.32 }, { y: 0.02, r: 0.4 }], { n: 11 }), { c: (f) => (f.g < 11 ? '#3a141c' : '#5e1f2a'), line: 0, v: 0.05 }); b.part('gullet', loft([{ y: -0.02, r: 0.24 }, { y: 0.03, r: 0.23 }], { n: 9 }), { c: '#ff9a4a', glow: 0.5, line: 0, v: 0 }); b.part('gullet', join(...Array.from({ length: 11 }, (_, i) => { const a = i * 0.571; return horn([[Math.sin(a) * 0.36, 0.0, Math.cos(a) * 0.36], [Math.sin(a) * 0.3, 0.12, Math.cos(a) * 0.3], [Math.sin(a) * 0.2, 0.16, Math.cos(a) * 0.2]], 0.04, 4); })), tooth);
    for (let i = 0; i < JAWS; i++) {
      const a = (i / JAWS) * Math.PI * 2 + Math.PI / 4, shape = (inn: number): Poly => loft([{ y: -0.12, rx: 0.32, rz: 0.12 - inn, z: 0.02 }, { y: 0.16, rx: 0.32, rz: 0.13 - inn, z: 0.05 }, { y: 0.46, rx: 0.22, rz: 0.1 - inn, z: -0.05 }, { y: 0.72, rx: 0.06, rz: 0.05 - inn * 0.5, z: -0.22 }, { y: 0.8, rx: 0.01, rz: 0.01, z: -0.28 }], { n: 8 });
      b.part(`petal${i}`, xf(shape(0), { r: [0, a, 0] }), { v: 0.12, top: 0.2, c: (f) => (f.nx * Math.sin(a) + f.nz * Math.cos(a) < -0.35 ? '#a83e48' : f.g % 8 < 2 ? dark : hide) }); b.part(`petal${i}`, xf(join(xf(block(0.2, 0.46, 0.08, { bev: 0.03, tx: 0.4 }), { p: [0, 0.24, 0.14], r: [-0.24, 0, 0] })), { r: [0, a, 0] }), plate);
      b.part(`petal${i}`, xf(join(...[-0.2, -0.07, 0.07, 0.2].flatMap((x, j) => [0.12, 0.34].map((y) => horn([[x * (1 - y * 0.5), y, -0.05 - y * 0.1], [x * (1 - y * 0.5), y + 0.05, -0.17 - y * 0.12], [x * (1 - y * 0.6), y + 0.12 + (j % 2) * 0.03, -0.26 - y * 0.14]], 0.034, 4))), horn([[0, 0.7, -0.2], [0, 0.88, -0.3], [0, 1.0, -0.46]], 0.05, 5)), { r: [0, a, 0] }), tooth);
    }
    // Thrown-up sand where it comes out of the ground.
    const spill = mulberry32(9); b.part('root', join(...Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * 6.283 + spill() * 0.3, d = 0.82 + spill() * 0.34, q = 0.24 + spill() * 0.16; return xf(rock(spill, q, { detail: 0, cuts: 0, rough: 0.2, squash: [1.2, 0.62, 1] }), { p: [Math.sin(a) * d, 0.02, Math.cos(a) * d], r: [0, a, 0] }); }), loft([{ y: -0.2, r: 1.36 }, { y: 0.03, r: 1.12 }, { y: 0.2, r: 0.76 }], { n: 14, capTop: false })), sand);
    for (let i = 0; i < WP.n; i++) { const u = (i + 1) / WP.n, q = 0.64 * (1 - u * 0.75), L = WP.len; b.part(`s${i}`, trunk([{ z: -0.02, y: 0, w: q * 0.88, h: q * 0.88 }, { z: L * 0.5, y: 0, w: q * 1.04, h: q * 1.04 }, { z: L, y: 0, w: q * 1.0, h: q }], 10), { v: 0.1, top: 0.2, c: (f) => (f.g % 6 === 0 ? dark : hide) }); b.part(`s${i}`, xf(block(q * 0.9, 0.16, L * 0.8, { bev: 0.04, tx: 0.5, tz: 0.7 }), { p: [0, q * 0.95, L * 0.4], r: [-0.14, 0, 0] }), plate); }
  },
};
