import { mulberry32 } from '@frontier/shared';
import { join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { fistAnims } from '../../clips/monsters/giant.ts';
import { castGlow, horn } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { tufts } from '../beast-kit.ts';
import { lump, ring } from '../giants/kit.ts';

/** Greyfen and the high moors. Somebody went to a great deal of trouble to stand these up. */

const RIG: RigSpec = {
  hipY: 1.12, hipW: 0.46, thigh: 0.42, shin: 0.5, ankle: 0.2, toe: 0.24, heel: 0.2, spineY: 1.26, chestY: 1.62, neckY: 2.5, neckZ: 0.24, shoulderX: 1.12, shoulderY: 2.14, upperArm: 0.62, foreArm: 0.7,
  extras: [{ name: 'heart', parent: 'chest', pos: [0, 1.66, 0.02], drive: { k: 'pulse', amount: 0.12, rate: 1.7, beat: true } }, { name: 'rock', parent: 'handL', pos: [1.12, 0.82, 0], drive: { k: 'prop' } }, ...[0, 1, 2, 3].map((i): ExtraBone => ({ name: `chip${i}`, parent: 'root', pos: [Math.sin(i * 1.7) * (1.15 + i * 0.08), 0.7 + i * 0.5, Math.cos(i * 1.7) * (1.15 + i * 0.08)], drive: { k: 'orbit', rate: 0.35, bob: 0.1, tumble: 0.3 } }))],
};
/** A standing stone, `y0` to `y1`, hewn once and rained on since. */
export const menhir = (y0: number, y1: number, w: number, d: number, seed: number): Poly => { const g = mulberry32(seed), h = y1 - y0, j = (k: number): number => 1 + (g() - 0.5) * k; return loft([{ y: y0, rx: w * 0.86 * j(0.1), rz: d * 0.9, sq: 0.45 }, { y: y0 + h * 0.2, rx: w * j(0.12), rz: d * j(0.1), sq: 0.4, x: (g() - 0.5) * w * 0.12 }, { y: y0 + h * 0.6, rx: w * 0.94 * j(0.14), rz: d * 0.94, sq: 0.4, x: (g() - 0.5) * w * 0.2 }, { y: y0 + h * 0.9, rx: w * 0.8 * j(0.14), rz: d * 0.78, sq: 0.35, tx: (g() - 0.5) * 0.3 }, { y: y1, rx: w * 0.5, rz: d * 0.5, sq: 0.3 }], { n: 8 }); };
/** Three turns of a spiral, cut a finger deep, lying in the xy plane. */
export const spiral = (r: number, turns = 2.4): Poly => { const n = 22, p: V3[] = Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = t * turns * Math.PI * 2; return [Math.sin(a) * r * (0.1 + 0.9 * t), Math.cos(a) * r * (0.1 + 0.9 * t), 0]; }); return tube(p, p.map(() => r * 0.085), 3); };

/** Stone elemental: a dolmen that stood up. The dead were carried out of it first; it was particular about that. */
export const stoneElemental: CharacterDefinition = {
  rig: RIG, anim: { ...fistAnims(RIG, { sp: 0.04, ch: 0.02, hd: 0.04 }, { slow: 1.22, thick: 0.5, flinch: 0.25, loose: 0.7 }) }, height: 3.3, radius: 1.3, headScale: 1.3, rim: '#e8f6dc', rimStrength: 0.8, muzzle: { bone: 'heart', at: [0, 0, 0.5] }, glows: ['glowR', 'glowL'], castTint: '#9af0c0',
  build(b) {
    const stone: Paint = { v: 0.12, top: 0.2, c: (f) => (f.ny > 0.55 ? '#a3a698' : f.g % 5 === 0 ? '#6f7269' : f.g % 5 === 3 ? '#93968a' : '#83867c') }, dark: Paint = { c: '#5b5e58', v: 0.12, top: 0.18 }, moss: Paint = { c: (f) => (f.ny > 0.2 ? '#7f9a44' : '#566f34'), v: 0.14, top: 0.14 }, light: Paint = { c: '#a8ffd0', glow: 1, line: 0, v: 0, top: 0 }, glyph: Paint = { c: '#7df0b4', glow: 0.75, line: 0, v: 0, top: 0 };
    // The chamber: two uprights, a back stone, and in the doorway the light that was buried there.
    b.part('hips', join(lump(3, 1, [0.42, 0.18, 0.3], [0, 0.02, -0.02], [0, 0, 0.04], 0.1)), dark); b.part('chest', join(xf(menhir(-0.42, 0.5, 0.21, 0.3, 4), { p: [-0.44, 0, 0], r: [0, 0, -0.07] }), xf(menhir(-0.42, 0.5, 0.21, 0.3, 9), { p: [0.44, 0, 0], r: [0, 0, 0.08] })), stone); b.part('chest', menhir(-0.4, 0.44, 0.44, 0.1, 6), dark); b.part('chest', xf(menhir(-0.4, 0.44, 0.4, 0.09, 8), { p: [0, 0, -0.18] }), stone);
    b.part('heart', loft([{ y: -0.4, rx: 0.1, rz: 0.05, z: 0.14 }, { y: -0.12, rx: 0.17, rz: 0.08, z: 0.14 }, { y: 0.2, rx: 0.15, rz: 0.07, z: 0.14 }, { y: 0.4, rx: 0.06, rz: 0.04, z: 0.14 }], { n: 7 }), light);
    // Capstone. Forty people and a song, the first time.
    const cap = warp(loft([{ y: 0.46, rx: 0.98, rz: 0.46, sq: 0.3 }, { y: 0.56, rx: 1.18, rz: 0.58, sq: 0.35 }, { y: 0.72, rx: 1.14, rz: 0.56, sq: 0.35 }, { y: 0.84, rx: 0.86, rz: 0.4, sq: 0.25 }], { n: 13 }), (x, y, z) => [x, y + x * 0.07 + Math.sin(x * 3 + z * 4) * 0.03, z]); b.part('chest', cap, stone); b.part('chest', warp(loft([{ y: 0.78, rx: 0.94, rz: 0.46 }, { y: 0.89, rx: 0.8, rz: 0.36 }, { y: 0.92, rx: 0.4, rz: 0.2 }], { n: 12 }), (x, y, z) => [x + 0.04, y + x * 0.07 + Math.sin(x * 5) * 0.02, z - 0.04]), moss);
    b.part('chest', join(...[[-0.72, 0.8, 0.2], [-0.4, 0.86, -0.22], [0.62, 0.94, -0.1], [0.86, 0.9, 0.16], [-0.9, 0.76, -0.1], [0.3, 0.92, 0.22]].map(([x, y, z], i) => xf(tufts([[[0, 0, 0], [0.05, 0.2, 0.02], 0.03], [[0.03, 0, 0.02], [0.13, 0.15, 0.05], 0.026], [[-0.03, 0, 0], [-0.09, 0.17, -0.02], 0.026]], 3), { p: [x!, y!, z!], r: [0, i, 0] }))), { c: (f) => (f.g % 2 ? '#93b04e' : '#6d8a3c'), v: 0.12 }); b.part('chest', join(tube([[1.0, 0.62, 0.46], [1.03, 0.44, 0.52], [0.98, 0.28, 0.5]], [0.05, 0.036, 0.004], 4), tube([[-0.6, 0.58, 0.5], [-0.62, 0.36, 0.54], [-0.58, 0.2, 0.52]], [0.05, 0.034, 0.004], 4), tube([[-0.8, 0.56, 0.42], [-0.84, 0.42, 0.46]], [0.045, 0.004], 4)), moss);
    // Something has nested on it. It walks a little more carefully in spring.
    b.part('chest', join(...[0.13, 0.16, 0.14].map((r, i) => ring(r, r, 0.03, 9, 4, [0.66, 0.92 + i * 0.03, 0.02]))), { c: (f) => (f.g % 2 ? '#7a5f3e' : '#5d472f'), v: 0.16 }); b.part('chest', join(...[[0.62, 0.05], [0.7, 0.04], [0.66, -0.03]].map(([x, z]) => lump(2, 0.045, [0.85, 1.1, 0.85], [x!, 0.97, z!]))), { c: '#a8d4d8', v: 0.05, top: 0.12 });
    b.part('chest', join(xf(spiral(0.17), { p: [-0.44, 0.08, 0.305], r: [0, 0, 0.4] }), xf(spiral(0.14), { p: [0.45, 0.14, 0.3], r: [0, 0, 2] }), xf(spiral(0.09, 1.8), { p: [0.47, -0.18, 0.295] })), glyph);
    // A holed stone for a head. You were meant to look through it; it has got used to looking back.
    b.part('head', warp(ring(0.21, 0.19, 0.125, 11, 6), (x, y, z) => [x * (1 + 0.1 * Math.sin(z * 9)), 0.32 - z * 1.12, y * 1.15 + 0.02]), stone); b.part('head', loft([{ y: -0.04, rx: 0.15, rz: 0.12, sq: 0.3 }, { y: 0.1, rx: 0.2, rz: 0.13, sq: 0.3 }], { n: 7 }), stone); b.part('head', xf(rock(mulberry32(5), 0.09, { detail: 1, cuts: 0, rough: 0, squash: [1.05, 1.05, 0.5] }), { p: [0, 0.32, 0.03] }), light); b.part('head', join(tube([[-0.24, 0.52, 0.04], [0, 0.635, 0.06], [0.22, 0.53, 0.05]], [0.05, 0.085, 0.045], 5)), moss); b.part('head', join(...[-1, 1].map((s) => horn([[s * 0.13, 0.6, 0.0], [s * 0.2, 0.74, -0.02], [s * 0.18, 0.86, -0.06]], 0.05, 4))), stone);
    b.sides((s, n) => {
      b.part(`pad${n}`, lump(6 + s, 1, [0.22, 0.2, 0.24], [s * 0.04, -0.06, 0], [0, 0, 0], 0.12), stone); b.part(`arm${n}`, lump(9 + s, 1, [0.17, 0.27, 0.19], [0, -0.36, 0], [0, 0, 0], 0.1), stone);
      // Forearms are stones too tall for the hands to be needed; the hands came anyway.
      b.part(`fore${n}`, xf(menhir(-0.66, 0.1, 0.23, 0.25, 12 + s), { r: [0, 0, s * 0.03] }), stone); b.part(`fore${n}`, xf(spiral(0.13), { p: [s * 0.02, -0.3, 0.248] }), glyph); b.part(`fore${n}`, xf(spiral(0.13), { p: [s * 0.24, -0.32, 0], r: [0, s * 1.57, 0] }), glyph); b.part(`hand${n}`, join(lump(4, 1, [0.25, 0.2, 0.27], [0, -0.06, 0], [0, 0, 0], 0.12), lump(5, 1, [0.13, 0.13, 0.12], [-s * 0.1, -0.24, 0.13]), lump(6, 1, [0.13, 0.14, 0.12], [-s * 0.1, -0.25, -0.03]), lump(7, 1, [0.12, 0.12, 0.11], [-s * 0.08, -0.22, -0.18])), stone); castGlow(b, `glow${n}`, 0.3);
      b.part(`leg${n}`, lump(8 + s, 1, [0.24, 0.24, 0.24], [0, -0.16, 0], [0, 0, 0], 0.1), dark); b.part(`shin${n}`, xf(menhir(-0.56, 0.12, 0.27, 0.27, 15 + s), {}), stone); b.part(`foot${n}`, lump(5, 1, [0.32, 0.17, 0.38], [0, -0.06, 0.07], [0, 0, 0], 0.1), stone); b.part(`foot${n}`, join(lump(3, 1, [0.16, 0.05, 0.14], [s * 0.1, 0.09, -0.08])), moss);
    });
    for (let i = 0; i < 4; i++) b.part(`chip${i}`, lump(i + 30, 1, [0.12, 0.09, 0.1], [0, 0, 0], [0, 0, 0], 0.16), stone); b.part('rock', lump(40, 0.4, [1, 0.9, 1], [0, 0, 0], [0, 0, 0], 0.12), stone);
  },
};
