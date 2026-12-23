import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { blade, block, cloth, clothRow, dome, isBladeEdge, join, loft, loft4, rock, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { maulAnims } from '../../clips/maul.ts';
import { ogreAnims, roaring } from '../../clips/monsters/giant.ts';
import { laid } from '../../clips/monsters/lie.ts';
import { eyes, horn, limb, OUTLINES } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { tufts } from '../beast-kit.ts';
import { bigFist, bigFoot, IRON, lump, OLDWOOD, ring, ROPE } from './kit.ts';

/** Giants. Drawn like people, not like ogres: what makes them big is everything they have on them that used to be somebody's house. */

const RIG = (more: readonly ExtraBone[]): RigSpec => ({
  hipY: 1.96, hipW: 0.42, thigh: 0.86, shin: 0.78, ankle: 0.3, toe: 0.5, heel: 0.24,
  spineY: 2.24, chestY: 2.8, neckY: 3.62, neckZ: 0.26, shoulderX: 0.96, shoulderY: 3.44, upperArm: 1.02, foreArm: 1.02,
  extras: [
    { name: 'skirtF', parent: 'hips', pos: [0, 2.14, 0.46], drive: { k: 'skirt', face: 'F', amount: 0.8 } }, { name: 'skirtB', parent: 'hips', pos: [0, 2.14, -0.44], drive: { k: 'skirt', face: 'B', amount: 0.8 } },
    { name: 'jaw', parent: 'head', pos: [0, 3.66, 0.34], drive: { k: 'jaw' } }, { name: 'rock', parent: 'handL', pos: [0.96, 1.4, 0], drive: { k: 'prop' } }, ...more,
  ],
});
interface Flesh { skin: string; dark: string; pale: string; blotch: string; nail: string; eye: string; brow: string }
function frame(b: Body, o: Flesh): void {
  const skin: Paint = { c: (f: Facet) => (f.ny > 0.6 ? o.dark : f.g % 11 === 0 ? o.blotch : o.skin), v: 0.08, top: 0.15 }, pale: Paint = { ...skin, c: (f) => (f.g % 13 === 0 ? o.blotch : o.pale) }, nail: Paint = { c: o.nail, v: 0.08, top: 0.2 };
  b.part('hips', loft([{ y: -0.4, rx: 0.36, rz: 0.34 }, { y: -0.08, rx: 0.6, rz: 0.5, sq: 0.2 }, { y: 0.28, rx: 0.56, rz: 0.46 }], { n: 11 }), skin);
  b.part('spine', loft([{ y: -0.12, rx: 0.56, rz: 0.48, z: 0.04 }, { y: 0.2, rx: 0.6, rz: 0.54, z: 0.08 }, { y: 0.56, rx: 0.66, rz: 0.5, z: 0.04 }], { n: 12 }), pale);
  b.part('chest', loft([{ y: -0.1, rx: 0.66, rz: 0.5, z: 0.04 }, { y: 0.2, rx: 0.82, rz: 0.56, z: 0.05, sq: 0.15 }, { y: 0.5, rx: 0.84, rz: 0.52, z: 0.03, sq: 0.2 }, { y: 0.74, rx: 0.6, rz: 0.42, z: 0.04 }, { y: 0.9, rx: 0.3, rz: 0.3, z: 0.1 }], { n: 13 }), skin);
  for (const s of [-1, 1]) b.part('chest', lump(5, 1, [0.36, 0.2, 0.14], [s * 0.34, 0.2, 0.52], [0.05, s * 0.25, s * 0.1]), pale);
  b.part('head', loft([{ y: -0.16, rx: 0.25, rz: 0.24, z: -0.02 }, { y: 0.06, rx: 0.3, rz: 0.32, z: 0.03 }, { y: 0.28, rx: 0.31, rz: 0.33, z: 0.01 }, { y: 0.5, rx: 0.26, rz: 0.29, z: -0.02 }, { y: 0.62, rx: 0.12, rz: 0.15, z: -0.04 }], { n: 11 }), skin);
  b.part('head', xf(block(0.52, 0.12, 0.16, { bev: 0.04, tx: 0.84, n: 8 }), { p: [0, 0.31, 0.27], r: [0.25, 0, 0] }), skin);
  b.part('head', join(...[-1, 1].map((s) => tube([[s * 0.04, 0.32, 0.36], [s * 0.15, 0.37, 0.34], [s * 0.27, 0.31, 0.24]], [0.03, 0.05, 0.014], 5))), { c: o.brow, v: 0.1 });
  eyes(b, [0, 0.215, 0.335], 0.13, 0.085, 0.05, { c: o.eye, glow: 0.55 }, 0.2); b.part('head', join(...[-1, 1].map((s) => xf(block(0.028, 0.04, 0.012), { p: [s * 0.125, 0.212, 0.356] }))), { c: '#1f191c', line: 0, v: 0 });
  b.part('head', join(tube([[0, 0.28, 0.32], [0.01, 0.14, 0.44], [0, 0.06, 0.47]], [0.05, 0.07, 0.09], 6), ...[-1, 1].map((s) => lump(9, 1, [0.05, 0.045, 0.06], [s * 0.07, 0.05, 0.4]))), { ...skin, c: o.blotch });
  for (const s of [-1, 1]) b.part('head', join(lump(2, 1, [0.045, 0.13, 0.085], [s * 0.32, 0.18, -0.02], [0, 0, s * -0.15])), skin);
  b.part('jaw', loft([{ y: -0.26, rx: 0.17, rz: 0.13, z: 0.05 }, { y: -0.14, rx: 0.27, rz: 0.24, z: 0.0 }, { y: 0.01, rx: 0.27, rz: 0.24, z: -0.01 }], { n: 9 }), skin); b.part('head', xf(block(0.34, 0.03, 0.1), { p: [0, 0.045, 0.3] }), { c: '#4a2a2a', line: 0, v: 0 });
  b.sides((s, n) => {
    b.part(`pad${n}`, lump(11 + s, 1, [0.32, 0.29, 0.34], [s * 0.0, -0.02, 0]), skin); b.part(`arm${n}`, limb(1.02, 0.29, 0.19, { bulge: 0.1, n: 9 }), skin); b.part(`fore${n}`, limb(1.02, 0.21, 0.16, { bulge: 0.42, at: 0.32, n: 9 }), skin);
    bigFist(b, s, n, 0.42, { ...skin, c: o.skin }, nail);
    b.part(`leg${n}`, limb(0.86, 0.35, 0.23, { bulge: 0.02, n: 9 }), skin); b.part(`shin${n}`, limb(0.78, 0.24, 0.17, { bulge: 0.2, at: 0.3, n: 9 }), skin); b.part(`shin${n}`, lump(5, 1, [0.15, 0.15, 0.09], [0, 0.0, 0.19]), skin);
    bigFoot(b, n, 0.3, 0.26, 0.66, { ...skin, c: o.skin }, nail, 5);
  });
}

const HILL_RIG = RIG([
  ...([[-0.2, 0.0], [0, 0.06], [0.2, 0.0]] as const).map(([x, z], i): ExtraBone => ({ name: `beard${i}`, parent: 'jaw', pos: [x, 3.5, 0.5 + z], drive: { k: 'cloth', stiff: 40 - i * 4, lift: 0.05, back: 0, min: -0.3, max: 0.7, flutter: 0.7 } })),
  { name: 'stone', parent: 'chest', pos: [0, 3.3, 0.5], drive: { k: 'cloth', stiff: 30, lift: 0.02, back: 0.05, min: 0, max: 0.6, wag: 0.05 } },
  { name: 'rag0', parent: 'handR', pos: [-0.96, 1.4, 1.5], drive: { k: 'cloth', stiff: 18, lift: 0.1, back: 0, min: -0.8, max: 1.2, flutter: 2.4 } }, { name: 'rag1', parent: 'handR', pos: [-0.96, 1.4, 2.7], drive: { k: 'cloth', stiff: 15, lift: 0.12, back: 0, min: -0.8, max: 1.2, flutter: 2.8 } },
]);
/** Wears a cottage and swings a mill. The people are all right; he put them down first. He says. */
export const hillGiant: CharacterDefinition = {
  rig: HILL_RIG, anim: laid(roaring(ogreAnims(HILL_RIG, { sp: 0.12, ch: 0.12, hd: -0.2 }, { slow: 1.22, death: 0.55 }), 0.5), 0.36), height: 4.8, radius: 1.35, rim: '#ffe4bd', rimStrength: 0.7,
  muzzle: { bone: 'handL', at: [0, -0.4, 0.1] }, glows: [],
  build(b) {
    frame(b, { skin: '#b98a68', dark: '#93694f', pale: '#cda283', blotch: '#b26a54', nail: '#cbb68f', eye: '#e8d9b4', brow: '#a98a5a' });
    // Kilt: a fairground tent. Stripes, pennants and all.
    const tent: Paint = { v: 0.08, fade: [-1.05, 0, 0.72], c: (f) => { const c = Math.floor(f.g / 2) % 9; return clothRow(f.g, 9) >= 4 ? '#8c6a48' : c % 2 ? '#e0cfa6' : '#a4433a'; } }, sheet = (w: number, len: number, seed: number): Poly => cloth({ w0: w, w1: w * 1.18, len, cols: 9, rows: 5, thick: 0.05, curl: 0.24, belly: 0.05, pleat: 0.03, hem: (u) => 0.16 * Math.abs(Math.sin(u * 7 + seed)) });
    b.part('skirtF', sheet(1.16, 0.82, 0), tent); b.part('skirtB', xf(sheet(1.24, 0.9, 1), { r: [0, Math.PI, 0] }), tent);
    b.part('hips', join(ring(0.61, 0.51, 0.06, 13, 6, [0, 0.2, 0]), ring(0.6, 0.5, 0.05, 13, 6, [0, 0.29, 0.01])), ROPE); b.part('hips', join(lump(4, 0.1, [1.1, 1, 0.8], [0.18, 0.24, 0.5]), tube([[0.18, 0.2, 0.52], [0.22, -0.1, 0.58], [0.2, -0.36, 0.56]], [0.045, 0.045, 0.03], 5)), ROPE);
    // Shirt of three sails and a tablecloth.
    b.part('chest', loft([{ y: -0.14, rx: 0.72, rz: 0.59, z: 0.05 }, { y: 0.2, rx: 0.86, rz: 0.61, z: 0.05, sq: 0.15 }, { y: 0.5, rx: 0.87, rz: 0.56, z: 0.03, sq: 0.2 }, { y: 0.72, rx: 0.6, rz: 0.43, z: 0.04 }], { n: 13 }), { v: 0.09, c: (f) => (f.g % 13 === 2 || f.g === 14 ? '#6f7f88' : f.g === 5 || f.g === 29 ? '#a4433a' : f.g % 5 === 0 ? '#c9b48c' : '#b7a27c') });
    b.part('chest', join(...[[0.3, 0.3], [0.36, 0.12], [-0.42, 0.36], [-0.36, 0.05]].map(([x, y]) => xf(block(0.13, 0.03, 0.02), { p: [x!, y!, 0.66 - Math.abs(x!) * 0.12], r: [0, x! * 0.6, x! * 2] }))), { c: '#5b4a3a', line: 0 });
    b.part('spine', loft([{ y: -0.06, rx: 0.61, rz: 0.55, z: 0.06 }, { y: 0.24, rx: 0.65, rz: 0.6, z: 0.08 }, { y: 0.54, rx: 0.7, rz: 0.57, z: 0.05 }], { n: 13 }), { v: 0.09, c: (f) => (f.g % 6 === 0 ? '#c9b48c' : '#b7a27c') });
    // Turf on the shoulders. It took root the summer he slept.
    const turf: Paint = { c: (f) => (f.ny > 0.35 ? (f.g % 3 ? '#8f9a4c' : '#a7a85a') : '#5b4836'), v: 0.12, top: 0.14 }; b.part('chest', join(lump(3, 1, [0.5, 0.16, 0.4], [-0.52, 0.72, -0.12], [-0.1, 0, 0.36], 0.12), lump(4, 1, [0.46, 0.15, 0.38], [0.54, 0.7, -0.1], [-0.1, 0, -0.36], 0.12), lump(6, 1, [0.42, 0.14, 0.26], [0.0, 0.8, -0.3], [-0.4, 0, 0], 0.12)), turf); b.part('chest', join(...[[-0.6, 0.86, -0.1], [0.58, 0.84, -0.14], [-0.44, 0.88, -0.3], [0.34, 0.86, -0.3]].map((p, i) => xf(tufts([[[0, 0, 0], [0.06, 0.2, 0.02], 0.03], [[0.03, 0, 0], [-0.05, 0.24, -0.03], 0.03], [[-0.03, 0, 0.02], [0.0, 0.17, 0.08], 0.03]]), { p: p as unknown as V3, r: [0, i, 0] }))), { c: '#a7a85a', v: 0.14 });
    // Millstone. It was the heaviest thing he owned and he wanted to look nice.
    b.part('chest', tube([[-0.4, 0.74, 0.2], [-0.24, 0.6, 0.52], [0, 0.52, 0.6], [0.24, 0.6, 0.52], [0.4, 0.74, 0.2]], [0.035, 0.035, 0.035, 0.035, 0.035], 5), ROPE); b.part('stone', xf(loft([{ y: -0.08, r: 0.34 }, { y: 0.08, r: 0.34 }], { n: 12 }), { p: [0, -0.24, 0.14], r: [Math.PI / 2, 0, 0] }), { c: (f) => (f.g % 3 ? '#a09a8c' : '#8d8778'), v: 0.1, top: 0.2 }); b.part('stone', join(xf(loft([{ y: 0, r: 0.07 }, { y: 0.012, r: 0.07 }], { n: 7 }), { p: [0, -0.24, 0.222], r: [Math.PI / 2, 0, 0] }), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.047; return tube([[Math.sin(a) * 0.1, -0.24 + Math.cos(a) * 0.1, 0.224], [Math.sin(a + 0.24) * 0.31, -0.24 + Math.cos(a + 0.24) * 0.31, 0.224]], [0.01, 0.014], 3); })), { c: '#5b564e', line: 0, v: 0 });

    const straw: Paint = { c: (f) => (f.g % 4 === 0 ? '#7d6840' : f.ny > 0.3 ? '#b59d62' : '#98814c'), v: 0.12, top: 0.16 }, hair: Paint = { c: (f) => (f.g % 3 ? '#c9a55e' : '#a98a4a'), v: 0.12 };
    // The roof: ridge from ear to ear, eaves a yard deep, chimney still warm if you believe him.
    b.part('head', loft4([{ y: 0.46, rx: 0.68, rz: 0.62, tz: 0.06 }, { y: 0.54, rx: 0.69, rz: 0.63, tz: 0.06 }, { y: 1.08, rx: 0.56, rz: 0.07 }]), straw); b.part('head', tube([[-0.6, 1.07, 0], [0, 1.04, 0], [0.6, 1.07, 0]], [0.085, 0.1, 0.085], 6), { c: '#7d6232', v: 0.12 });
    b.part('head', join(...Array.from({ length: 22 }, (_, i) => { const t = (i % 11) / 10, s = i < 11 ? 1 : -1; const l = s > 0 && Math.abs(t - 0.5) < 0.34 ? 0.45 : 1; return tube([[-0.64 + t * 1.28, 0.54 + s * 0.03, s * 0.6], [-0.65 + t * 1.3, 0.54 - 0.12 * l + s * 0.03, s * 0.68], [-0.66 + t * 1.32, 0.54 - (0.25 + (i % 3) * 0.05) * l + s * 0.03, s * 0.7]], [0.05, 0.055, 0.006], 4, 0.6); })), straw); b.part('head', join(...[-1, 1].map((s) => xf(cloth({ w0: 0.04, w1: 0.9, len: 0.44, cols: 4, rows: 3, thick: 0.03 }), { p: [s * 0.62, 0.97, 0], r: [0, (s * Math.PI) / 2, 0] }))), { c: '#dccdaa', v: 0.08 });
    b.part('head', join(...[-1, 1].flatMap((s) => [tube([[s * 0.645, 0.52, -0.44], [s * 0.645, 0.94, 0]], [0.03, 0.03], 4), tube([[s * 0.645, 0.52, 0.44], [s * 0.645, 0.94, 0]], [0.03, 0.03], 4), tube([[s * 0.645, 0.56, 0], [s * 0.645, 0.92, 0]], [0.025, 0.025], 4)])), { c: '#5b4232', v: 0.1 });
    b.part('head', xf(join(block(0.24, 0.56, 0.24, { bev: 0.02, y0: 0 }), block(0.3, 0.08, 0.3, { bev: 0.02, y0: 0.5 })), { p: [0.3, 0.8, -0.12], r: [0.06, 0, -0.16] }), { c: (f) => (f.g % 3 ? '#a0604a' : '#8a4f3e'), v: 0.12, top: 0.2 }); b.part('head', tube([[0.5, 0.56, 0.46], [0.42, 0.05, 0.3], [0.24, -0.26, 0.26], [0, -0.32, 0.3], [-0.24, -0.26, 0.26], [-0.42, 0.05, 0.3], [-0.5, 0.56, 0.46]], Array<number>(7).fill(0.026), 5), ROPE);
    b.part('jaw', loft([{ y: -0.42, rx: 0.2, rz: 0.12, z: 0.12 }, { y: -0.2, rx: 0.33, rz: 0.26, z: 0.04 }, { y: 0.0, rx: 0.33, rz: 0.25, z: 0.01 }], { n: 9 }), hair); b.part('head', join(...[-1, 1].map((s) => tube([[s * 0.02, 0.05, 0.42], [s * 0.18, 0.02, 0.38], [s * 0.3, -0.12, 0.26]], [0.05, 0.06, 0.012], 5))), hair);
    for (let i = 0; i < 3; i++) b.part(`beard${i}`, join(tube([[0, 0.1, 0], [0, -0.3, 0.02], [(i - 1) * 0.05, -0.7 - (i === 1 ? 0.16 : 0), 0]], [0.15, 0.13, 0.02], 6), tube([[0.08, 0.08, -0.02], [0.1, -0.24, 0.0], [0.1, -0.52, -0.02]], [0.1, 0.08, 0.01], 5)), hair); b.part('beard1', join(ring(0.13, 0.13, 0.035, 8, 5, [0, -0.4, 0.02])), { c: '#a4433a', v: 0.1 });
    b.sides((s, n) => { if (s > 0) b.part('foreL', join(...[-0.3, -0.42, -0.54].map((y, i) => loft([{ y: y - 0.05, r: 0.2 - i * 0.004, tx: 0.16 }, { y: y + 0.04, r: 0.21 - i * 0.004, tx: 0.16 }], { n: 9 }))), { c: '#cbbd98', v: 0.1 }); b.part(`shin${n}`, join(...[-0.16, -0.36, -0.56].map((y) => ring(0.235, 0.235, 0.026, 9, 4, [0, y, 0.01]))), ROPE); b.part(`shin${n}`, loft([{ y: -0.66, r: 0.21 }, { y: -0.3, r: 0.265 }, { y: -0.08, r: 0.27 }], { n: 9 }), { c: '#8d7a5e', v: 0.12 }); });

    // One sail of four. The miller is still looking.
    const spar = (x: number, y0: number, y1: number, r: number): Poly => tube([[x, y0, 0], [x, (y0 + y1) / 2, 0.01], [x, y1, 0]], [r, r, r * 0.8], 5);
    b.part('handR', toGrip(join(warp(block(0.2, 4.1, 0.2, { bev: 0.03, y0: -0.8, tx: 0.7, tz: 0.7 }), (x, y, z) => [x, y, z + Math.sin(y * 1.3) * 0.03]))), OLDWOOD);
    b.part('handR', toGrip(join(spar(-0.5, 0.8, 3.1, 0.04), spar(-0.92, 0.95, 2.95, 0.035), ...[0.86, 1.24, 1.62, 2.0, 2.38, 2.76, 3.08].map((y, i) => tube([[0.05, y, 0.02], [-0.5, y + 0.01, 0], [-0.94 + (i === 3 ? 0.3 : 0), y + (i === 3 ? 0.05 : 0), 0]], [0.034, 0.032, 0.026], 4)))), { c: (f) => (f.g % 3 ? '#8a6e50' : '#6f573f'), v: 0.12 });
    b.part('handR', toGrip(join(...[0.7, 0.55, -0.45].map((y) => xf(block(0.26, 0.07, 0.26, { bev: 0.015 }), { p: [0, y, 0] })))), IRON); const canvas = (w: number, h: number, hem: number): Poly => cloth({ w0: w, w1: w * 0.94, len: h, cols: 3, rows: 4, thick: 0.02, belly: 0.06, hem: (u) => hem * Math.sin(u * 6 + 1) });
    b.part('handR', toGrip(xf(canvas(0.86, 0.74, 0.12), { p: [-0.48, 3.08, 0.03] })), { c: (f) => (f.g % 5 === 0 ? '#a4433a' : '#d9c9a2'), v: 0.09 });
    for (const i of [0, 1]) b.part(`rag${i}`, join(xf(cloth({ w0: 0.36, w1: 0.2, len: 0.8 - i * 0.2, cols: 2, rows: 5, thick: 0.018, hem: (u) => 0.2 * u }), { p: [0, -0.28, 0], r: [0, 1.57, 0] })), { c: '#d9c9a2', v: 0.1 });
    b.part('rock', xf(rock(mulberry32(31), 0.62, { detail: 1, cuts: 8 }), { p: [0, -0.62, 0.12] }), { c: '#8d8576', v: 0.14, top: 0.26 });
  },
};

const FROST_RIG = RIG([
  { name: 'cape0', parent: 'chest', pos: [0, 3.5, -0.42], drive: { k: 'cloth', stiff: 34, lift: 0.05, back: 0.12, min: 0.05, max: 0.8 } }, { name: 'cape1', parent: 'cape0', pos: [0, 2.5, -0.42], drive: { k: 'cloth', stiff: 24, lift: 0.03, back: 0.05, min: -0.2, max: 0.7, flutter: 1.2 } },
  ...([[-0.62, 0.12], [-0.36, 0.44], [0.36, 0.44], [0.62, 0.12]] as const).map(([x, z], i): ExtraBone => ({ name: `shield${i}`, parent: 'hips', pos: [x, 2.12, z], drive: { k: 'cloth', stiff: 30 + i * 3, lift: 0.04, back: 0.04, min: -0.25, max: 0.7, side: x * 0.24, flutter: 0.4, wag: 0.04 } })),
]);
/** The sea froze round his boat, so he walked, and wore it. The beard has not thawed in his lifetime. */
export const frostGiant: CharacterDefinition = {
  rig: FROST_RIG, anim: laid({ ...maulAnims(FROST_RIG, { sp: 0.14, ch: 0.12, hd: -0.22 }), idle: { breath: 1.6, rate: 1.1, sway: 1.1 }, flinch: 0.35 }, 0.56), height: 4.7, radius: 1.35, rim: '#cfeaff', rimStrength: 1,
  muzzle: { bone: 'handL', at: [0, -0.4, 0.1] }, glows: [],
  build(b) {
    frame(b, { skin: '#7c96a8', dark: '#56708a', pale: '#93abb8', blotch: '#64809a', nail: '#c9d6d8', eye: '#bff0ff', brow: '#d5e6ec' });
    const ice: Paint = { c: (f) => (f.ny > 0.35 || f.g % 5 === 0 ? '#eefaff' : f.g % 5 < 3 ? '#a9d9ec' : '#6fb1d2'), v: 0.06, top: 0.14, glow: 0.2 }, fur: Paint = { c: (f) => (f.ny > 0.35 ? '#8f96a0' : f.g % 3 ? '#5a5f6c' : '#474b58'), v: 0.12, top: 0.16 }, hide: Paint = { c: '#4b4650', v: 0.1 };
    b.part('hips', loft([{ y: -0.16, rx: 0.64, rz: 0.54 }, { y: 0.1, rx: 0.63, rz: 0.53 }, { y: 0.24, rx: 0.6, rz: 0.5 }], { n: 12 }), hide); b.part('skirtF', join(xf(tufts(Array.from({ length: 11 }, (_, i) => { const x = ((i % 6) - 2.5) * 0.17 + (i > 5 ? 0.08 : 0), y = i > 5 ? -0.34 : -0.04; return [[x, y, 0.04], [x * 1.1, y - 0.42, 0.14], 0.13] as const; }), 5), {})), fur); b.part('skirtB', xf(tufts(Array.from({ length: 11 }, (_, i) => { const x = ((i % 6) - 2.5) * 0.19 + (i > 5 ? 0.08 : 0), y = i > 5 ? -0.36 : -0.04; return [[x, y, 0.04], [x * 1.1, y - 0.46, 0.12], 0.14] as const; }), 5), { r: [0, Math.PI, 0] }), fur);
    b.part('hips', ring(0.65, 0.55, 0.05, 13, 6, [0, 0.16, 0]), ROPE);
    // Round shields on the belt, a crew's worth. Red, white, white, red.
    for (let i = 0; i < 4; i++) { const yaw = [-1.25, -0.4, 0.4, 1.25][i]!, on = { p: [Math.sin(yaw) * 0.14, -0.3, Math.cos(yaw) * 0.16] as V3, r: [0, yaw, 0] as V3 }; b.part(`shield${i}`, xf(dome(OUTLINES.round(0.33, 10), [{ s: 0.98, z: -0.02 }, { s: 1, z: 0.015 }, { s: 0.84, z: 0.04 }], 0.02), on), { v: 0.1, top: 0.14, c: (f) => (f.g < 20 ? '#5f5a5e' : (f.g + i) % 2 ? '#a4433a' : '#d8cfb8') }); b.part(`shield${i}`, xf(dome(OUTLINES.round(0.08, 7), [{ s: 1, z: 0.04 }, { s: 0.7, z: 0.1 }], 0.01), on), IRON); }
    // Mantle of a white bear and a long, tired cloak.
    b.part('chest', tufts(Array.from({ length: 17 }, (_, i) => { const a = -2.7 + (i / 16) * 5.4, s = Math.sin(a), c = Math.cos(a); return [[s * 0.62, 0.72 - Math.abs(s) * 0.02, c * -0.36], [s * 1.02, 0.44 + (i % 2) * 0.08, c * -0.62], 0.17] as const; }), 5), { ...fur, c: (f) => (f.ny > 0.2 ? '#e8edf0' : f.g % 3 ? '#b7c4ce' : '#93a4b4') });
    b.part('cape0', xf(cloth({ w0: 1.2, w1: 1.7, len: 2.1, cols: 9, rows: 8, thick: 0.05, curl: 0.34, pleat: 0.045, hem: (u) => 0.3 * Math.sin(u * 9) }), { r: [0, Math.PI, 0] }), { v: 0.11, fade: [-2.3, 0, 0.7], c: (f) => (clothRow(f.g, 9) >= 6 ? '#8fb6cc' : '#3e4a5e') }, chain([b.bone('cape0'), b.bone('cape1')], [1.0, 1.1]));
    b.part('chest', join(tube([[-0.62, 0.6, 0.34], [-0.1, 0.3, 0.64], [0.44, -0.04, 0.58]], [0.06, 0.07, 0.06], 5, 0.5), tube([[0.62, 0.6, 0.34], [0.1, 0.3, 0.64], [-0.44, -0.04, 0.58]], [0.06, 0.07, 0.06], 5, 0.5)), hide); b.part('chest', lump(5, 1, [0.14, 0.14, 0.08], [0, 0.26, 0.68], [0, 0, 0], 0.12), IRON);
    // The prow. It looks where he looks, only crosser.
    const prowWood: Paint = { c: (f) => (f.g % 4 === 0 ? '#8c5a3a' : '#5f463a'), v: 0.12, top: 0.22 };
    b.part('padL', join(tube([[-0.1, -0.16, 0.06], [0.12, 0.2, 0.14], [0.22, 0.56, 0.14], [0.24, 0.86, 0.3], [0.24, 0.9, 0.56]], [0.3, 0.27, 0.17, 0.14, 0.12], 8), tube([[0.24, 0.92, 0.5], [0.24, 0.86, 0.74], [0.24, 0.78, 0.9]], [0.13, 0.1, 0.05], 7), tube([[0.24, 0.8, 0.5], [0.24, 0.68, 0.66], [0.24, 0.64, 0.78]], [0.08, 0.055, 0.03], 6)), prowWood); b.part('padL', join(...[0, 1, 2, 3, 4].map((i) => horn([[0.2 + i * 0.008, 0.3 + i * 0.15, 0.0 + i * 0.055], [0.21, 0.42 + i * 0.15, -0.14 + i * 0.05], [0.21, 0.56 + i * 0.13, -0.18 + i * 0.05]], 0.06, 4))), { c: '#a4433a', v: 0.1 });
    b.part('padL', join(...[-1, 1].map((s) => lump(3, 0.035, [1, 1, 0.8], [0.24 + s * 0.105, 0.94, 0.56]))), { c: '#ffd98a', glow: 0.5, line: 0.6 }); b.part('padL', join(...[0, 1, 2].map((i) => horn([[0.24, 0.79 - i * 0.012, 0.62 + i * 0.08], [0.24, 0.75, 0.625 + i * 0.08], [0.24, 0.715, 0.62 + i * 0.08]], 0.02, 4))), { c: PAL.cream }); b.part('padL', tufts([[[0.24, 0.6, 0.76], [0.24, 0.36, 0.78], 0.03], [[0.2, 0.5, 0.2], [0.2, 0.2, 0.24], 0.04], [[0.06, 0.12, 0.3], [0.08, -0.2, 0.34], 0.05]]), ice);
    b.part('padR', lump(4, 1, [0.4, 0.26, 0.42], [-0.06, 0.08, 0], [0, 0, 0.3], 0.1), { ...fur, c: (f) => (f.ny > 0.2 ? '#e8edf0' : '#b7c4ce') }); b.part('padR', join(...[[-0.1, 0.24, 0.1], [-0.24, 0.18, -0.06], [-0.02, 0.26, -0.14]].map(([x, y, z], i) => horn([[x!, y! - 0.04, z!], [x! * 1.2, y! + 0.18, z! * 1.1], [x! * 1.5, y! + 0.36 - i * 0.05, z! * 1.2]], 0.075, 5))), ice);
    // Beard: one icicle with smaller ones trying to join it.
    b.part('jaw', join(horn([[0, -0.1, 0.24], [0.02, -0.7, 0.36], [0, -1.24, 0.34]], 0.24, 7), ...[[-0.2, 0.7], [0.21, 0.8], [-0.1, 0.94], [0.12, 0.6], [-0.28, 0.42], [0.29, 0.46]].map(([x, l]) => horn([[x!, -0.08, 0.22 - Math.abs(x!) * 0.3], [x! * 1.05, -l! * 0.55, 0.32 - Math.abs(x!) * 0.3], [x!, -l!, 0.3 - Math.abs(x!) * 0.3]], 0.12, 6))), ice); b.part('head', join(...[-1, 1].map((s) => tube([[s * 0.02, 0.05, 0.42], [s * 0.2, 0.0, 0.38], [s * 0.36, -0.2, 0.28]], [0.05, 0.065, 0.008], 5))), ice);
    b.part('head', loft([{ y: 0.38, rx: 0.33, rz: 0.36, z: -0.01 }, { y: 0.48, rx: 0.32, rz: 0.35, z: -0.01 }], { n: 12 }), IRON); b.part('head', join(...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 6.283, h = 0.34 + (i % 3) * 0.13 + (Math.cos(a) < -0.5 ? 0.12 : 0); return horn([[Math.sin(a) * 0.27, 0.42, Math.cos(a) * 0.3 - 0.01], [Math.sin(a) * 0.34, 0.42 + h * 0.6, Math.cos(a) * 0.37 - 0.03], [Math.sin(a) * 0.36, 0.42 + h, Math.cos(a) * 0.38 - 0.06]], 0.085, 5); })), ice);
    b.sides((_s, n) => { b.part(`fore${n}`, loft([{ y: -0.86, r: 0.19 }, { y: -0.5, r: 0.25 }, { y: -0.3, r: 0.28 }], { n: 9 }), hide); b.part(`fore${n}`, join(...[-0.44, -0.62, -0.8].map((y) => ring(0.24 + (y + 0.8) * 0.1, 0.24 + (y + 0.8) * 0.1, 0.028, 9, 4, [0, y, 0]))), IRON); b.part(`shin${n}`, tufts(Array.from({ length: 9 }, (_, i) => { const a = i * 0.7; return [[Math.sin(a) * 0.22, -0.08, Math.cos(a) * 0.22], [Math.sin(a) * 0.31, -0.5, Math.cos(a) * 0.31], 0.11] as const; }), 4), fur); b.part(`shin${n}`, join(...[-0.24, -0.42].map((y) => ring(0.29, 0.29, 0.024, 9, 4, [0, y, 0]))), ROPE); });
    // Axe of lake ice, hafted on a mast. Something is frozen into the blade. It was a pike.
    b.part('handR', toGrip(tube([[0, -1.3, 0], [0.02, -0.3, 0], [-0.02, 0.8, 0], [0, 2.5, 0]], [0.075, 0.08, 0.08, 0.085], 7)), OLDWOOD); b.part('handR', toGrip(join(...[-1.1, 0.1, 1.5, 2.3].map((y) => loft([{ y: y - 0.06, r: 0.1 }, { y: y + 0.06, r: 0.1 }], { n: 8 })))), IRON);
    const edge = (s: number): Poly => warp(xf(blade([{ y: -0.62, l: 0.06, r: 0, t: 0.02 }, { y: -0.34, l: 0.7, r: 0.04, t: 0.1 }, { y: 0, l: 0.8, r: 0.1, t: 0.15 }, { y: 0.34, l: 0.66, r: 0.04, t: 0.1 }, { y: 0.72, l: 0.42, r: -0.2, t: 0.02 }]), { p: [-0.02, 1.95, 0], s: [s, 1, 1] }), (x, y, z) => [x, y, z]); b.part('handR', toGrip(edge(1)), { ...ice, c: (f) => (isBladeEdge(f.g) && f.x < -0.3 ? '#f4fcff' : f.g % 6 === 1 ? '#7fc0de' : '#a9d9ec') });
    b.part('handR', toGrip(join(horn([[0.06, 1.98, 0], [0.4, 2.04, 0], [0.7, 1.86, 0]], 0.13, 6), horn([[0, 2.4, 0], [0.02, 2.75, 0], [0, 3.05, 0]], 0.09, 5))), ice); b.part('handR', toGrip(xf(tube([[0, -0.24, 0], [0, 0, 0], [0, 0.2, 0], [0, 0.32, 0]], [0.012, 0.055, 0.04, 0.06], 6, 0.4), { p: [-0.36, 1.92, 0.12], r: [0, 0, 0.5] })), { c: '#5f7a6a', line: 0, v: 0.08, glow: 0.1 });
    b.part('rock', xf(rock(mulberry32(31), 0.62, { detail: 1, cuts: 9 }), { p: [0, -0.62, 0.12] }), ice);
  },
};
