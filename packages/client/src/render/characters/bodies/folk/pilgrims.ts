import { cloth, warp } from '../../../materials/geo/index.ts';
import * as F from '../../clips/fidgets.ts';
import { cowl } from '../costume.ts';
import { block, bun, gown, join, lantern, loft, mulberry32, person, rock, toGrip, tube, xf, type Body, type Paint } from './kit.ts';

/**
 * Those who came to see a saint and are still on their way. Nobody's enemies, and one is to know it at thirty metres and in the dark: hats as wide as a table, cloaks
 * like bells, a staff taller than the man with a lamp at its end, and a bundle with everything one takes along. No habit, no weapon. (How pale they are is in toon.ts.)
 */
const LAMP = '#ffc06a', straw: Paint = { c: (f) => (f.g % 3 ? '#cdb47c' : '#b89c62'), v: 0.1, top: 0.2 }, felt: Paint = { c: (f) => (f.g % 3 ? '#8a6a4c' : '#775a40'), v: 0.1, top: 0.2 }, wool: Paint = { c: (f) => (f.y < -0.5 ? '#8f7050' : '#a8855c'), v: 0.1, top: 0.14, fade: [-1, 0.2, 0.7] }, rust: Paint = { c: (f) => (f.y < -0.5 ? '#7c4a38' : '#96593f'), v: 0.1, top: 0.14, fade: [-1, 0.2, 0.7] }, sack: Paint = { c: (f) => (f.g % 4 ? '#b9a27a' : '#9d8762'), v: 0.1, top: 0.16 }, ash: Paint = { c: '#8a7658', v: 0.1 };
/** Flat, and very wide; the wind that was has bent it. */
const hat = (r: number, seed: number) => warp(loft([{ y: 0.255, rx: r, rz: r * 0.98 }, { y: 0.272, rx: r, rz: r * 0.98 }, { y: 0.295, rx: 0.18, rz: 0.19 }, { y: 0.39, rx: 0.155, rz: 0.165 }, { y: 0.43, rx: 0.08, rz: 0.09 }], { n: 15 }), (x, y, z) => { const d = Math.hypot(x, z), a = Math.atan2(x, z); return [x, y - Math.max(0, d - 0.2) * (0.16 + 0.12 * Math.sin(a * 2 + seed)), z]; });
/** From the shoulders to the calves, open in front by a hand. */
function cloak(b: Body, paint: Paint, wide: number): void {
  b.part('chest', loft([{ y: -0.3, rx: 0.33 * wide, rz: 0.29 * wide }, { y: 0, rx: 0.3, rz: 0.25 }, { y: 0.17, rx: 0.27, rz: 0.2 }, { y: 0.29, rx: 0.15, rz: 0.14 }], { n: 12, capTop: false, capBot: false }), paint);
  for (const [bone, turn] of [['skirtF', 0], ['skirtB', Math.PI]] as const) b.part(bone, xf(cloth({ w0: 0.56, w1: 0.82 * wide, len: 0.82, cols: 6, rows: 5, thick: 0.02, curl: 0.2, flare: 0.16, hem: (u) => 0.05 * Math.sin(u * 9 + turn) }), { r: [0, turn, 0], p: [0, 0.16, 0] }), paint);
}
/** Taller than he is, with a crook; the lamp hangs from that. */
function staff(b: Body): void {
  b.part('handR', toGrip(tube([[0, -0.95, 0], [0.012, -0.2, 0.01], [-0.012, 0.6, 0], [0, 1.1, 0], [0.05, 1.32, 0], [0.16, 1.36, 0], [0.22, 1.26, 0]], [0.024, 0.026, 0.024, 0.022, 0.02, 0.018, 0.014], 6)), ash);
  lantern(b, LAMP, [0, 0, 0], 1.25);
}
const bundle = (b: Body, k: number, y = 0.1): void => {
  b.part('chest', xf(rock(mulberry32(14), 0.25 * k, { detail: 1, cuts: 0, rough: 0.12, squash: [1.15, 0.9, 0.7] }), { p: [0.02, y, -0.34] }), sack); b.part('chest', xf(loft([{ y: -0.32 * k, r: 0.08 }, { y: 0.32 * k, r: 0.08 }], { n: 7 }), { r: [0, 0, Math.PI / 2], p: [0, y + 0.25 * k, -0.33] }), rust);
  b.part('chest', join(...[-1, 1].map((s) => tube([[s * 0.13, 0.28, -0.2], [s * 0.18, 0.27, 0.06], [s * 0.15, 0.08, 0.22], [s * 0.2, -0.1, 0.02]], [0.02, 0.022, 0.022, 0.018], 4))), ash);
};
const STAFF_LAMP = { name: 'lamp', parent: 'handR', pos: [-0.25, 1.62, 0.98], drive: { k: 'hang', stiff: 18, swing: 0.5 } } as const;
/** Slow and with a stick: two steps, and the staff. */
const WALK = { stride: 0.7, bob: 0.05, sway: 2.6 } as const;

export const pilgrim = person({
  look: { tunic: '#a8855c', trim: '#c9a86c', sleeve: '#a8855c', legs: '#6d543c', skin: '#c79a78', hair: '#8a7f70', beard: '#a39a8a', long: 0.4 }, relax: { spRx: 0.12, chRx: 0.08, hdRx: 0.04, rx: -0.55, rz: 0.3, re: 0.55, lx: 0.1, lz: 0.16, le: 0.25 }, gait: WALK, fidgets: [F.lookUp, F.hitch, F.lookUp], every: 6, height: 2.05, bones: [STAFF_LAMP],
  dress(b) { cloak(b, wool, 1.1); b.part('chest', cowl(0.1, 1.05), rust); b.part('head', hat(0.52, 1), straw); b.part('head', xf(loft([{ y: -0.015, r: 0.05 }, { y: 0.02, r: 0.035 }], { n: 7 }), { p: [0, 0.35, 0.175], r: [1.2, 0, 0] }), { c: '#efe3c6', v: 0.03 }); staff(b); bundle(b, 0.85); },
});
export const pilgrimWife = person({
  look: { tunic: '#96593f', trim: '#c9a86c', sleeve: '#96593f', legs: '#6d543c', skin: '#cfa184', hair: '#6f4f38', long: 0.3 }, relax: { spRx: 0.1, chRx: 0.06, hdRx: 0.06, rx: -0.5, rz: 0.28, re: 0.6, lx: -0.5, ly: 0.2, lz: 0.2, le: 1.2 }, gait: { ...WALK, stride: 0.66 }, fidgets: [F.lookUp, F.hitch], every: 7, height: 1.95, bones: [STAFF_LAMP],
  dress(b) { gown(b, 0.84, 0.36, rust); cloak(b, rust, 1); b.part('head', bun(0.14, -0.16), { c: '#6f4f38', v: 0.1 }); b.part('head', hat(0.46, 4), felt); b.part('head', loft([{ y: 0.292, rx: 0.186, rz: 0.196 }, { y: 0.33, rx: 0.178, rz: 0.188 }], { n: 12 }), { c: '#d8b35c', v: 0.06 }); staff(b);
    // A loaf in a cloth. It is still warm; it has been for two years.
    b.part('handL', xf(rock(mulberry32(5), 0.15, { detail: 1, cuts: 0, rough: 0.06, squash: [1.2, 0.8, 1] }), { p: [0, 0.02, 0.1] }), sack); },
});
/** With all of it on his back: he is the one who carries for the others. */
export const pilgrimPorter = person({
  look: { tunic: '#7f6a4a', trim: '#b89c62', sleeve: '#8d7651', legs: '#5d4a38', skin: '#b98b68', hair: '#4d4034', long: 0.36 }, relax: { spRx: 0.26, chRx: 0.12, hdRx: -0.16, rx: -0.6, rz: 0.3, re: 0.6, lx: -0.2, lz: 0.3, le: 0.9 }, gait: { ...WALK, sway: 3.2 }, fidgets: [F.hitch, F.hitch, F.lookUp], every: 5, height: 2.1, bones: [STAFF_LAMP],
  dress(b) { cloak(b, { ...wool, c: (f) => (f.y < -0.5 ? '#6f5c40' : '#8a7350') }, 0.95); b.part('head', hat(0.44, 7), felt); staff(b); bundle(b, 1.35, 0.16); b.part('chest', xf(block(0.5, 0.1, 0.34, { bev: 0.03 }), { p: [0, 0.6, -0.36], r: [0, 0, 0.06] }), rust); b.part('chest', xf(loft([{ y: -0.1, r: 0.1 }, { y: 0.05, r: 0.13 }, { y: 0.07, r: 0.05 }], { n: 9 }), { p: [0.34, -0.02, -0.4] }), { c: '#6f665c', v: 0.08, top: 0.3 }); },
});
