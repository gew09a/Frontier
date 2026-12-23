import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { blade, block, cloth, dome, isBladeEdge, join, loft, rock, tube, warp, xf, type Facet, type Paint, type V3 } from '../../../materials/geo/index.ts';
import { toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { withPosture } from '../../clips/folk.ts';
import { maulAnims } from '../../clips/maul.ts';
import { gunAnims } from '../../clips/monsters/gun.ts';
import { swordShieldAnims } from '../../clips/swordshield.ts';
import { belt, horn, limb, OUTLINES } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { band } from '../costume.ts';
import { folk } from '../npcs.ts';
import { lump, OLDWOOD, ring, ROPE } from '../giants/kit.ts';
import { COAT_BONES, coatSkirts, coatTop, personRig, strip, without } from './kit.ts';

/** Skerrow wreckers. They put a lantern on the wrong rock and wait; what washes up is what they wear. */

const FOE = { rim: '#dcf0ff', rimStrength: 0.7, headScale: 1.1, glows: [] as string[] };
const BRASS: Paint = { c: (f) => (f.g % 5 === 0 ? '#6f8a6a' : '#b88c46'), v: 0.1, top: 0.24 }, HIDE: Paint = { c: PAL.leatherDark, v: 0.08 };
const KELP: Paint = { c: (f) => (f.g % 3 ? '#5c6b3a' : '#7a7f3f'), v: 0.14, line: 0.7 };
/** Jersey: hoops of two colours wherever the body has a row of facets to spare. */
const hoops = (a: string, c: string, step: number): Paint => ({ v: 0.07, c: (f: Facet) => (Math.floor((f.y + 10) / step) % 2 ? a : c) });
function jersey(b: Body, a: string, c: string, fat = 0): void {
  const p = hoops(a, c, 0.056), rows = (y0: number, y1: number, n: number, at: (t: number) => readonly [number, number, number]) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, [rx, rz, z] = at(t); return { y: y0 + (y1 - y0) * t, rx, rz, z }; });
  b.part('spine', loft(rows(-0.056, 0.168, 4, (t) => [0.19 + fat + t * 0.018, 0.16 + fat * 1.6 + t * 0.006, fat * 0.4]), { n: 10 }), p);
  b.part('chest', loft([...rows(-0.056, 0.224, 5, (t) => [0.215 + fat * 0.8 + Math.sin(t * 2.4) * 0.03, 0.17 + fat + Math.sin(t * 2.4) * 0.018 - t * 0.012, fat * 0.3 + 0.006]), { y: 0.3, rx: 0.14, rz: 0.125 }], { n: 10 }), p);
  b.sides((_s, n) => b.part(`arm${n}`, loft([-0.28, -0.224, -0.168, -0.112, -0.056, 0, 0.05].map((y, i) => ({ y, r: [0.078, 0.08, 0.084, 0.088, 0.093, 0.093, 0.05][i]! })), { n: 8 }), p));
}
const cutlass = (b: Body): void => {
  b.part('handR', toGrip(warp(blade([{ y: 0.07, l: 0.034, r: 0.034, t: 0.016 }, { y: 0.3, l: 0.046, r: 0.036, t: 0.016 }, { y: 0.56, l: 0.066, r: 0.034, t: 0.014 }, { y: 0.74, l: 0.062, r: 0.028, t: 0.012 }, { y: 0.92, l: -0.02, r: 0.026, t: 0.003 }]), (x, y, z) => [x + 0.14 * y * y, y, z])), { c: (f) => (isBladeEdge(f.g) ? PAL.cream : '#7d8488'), v: 0.06, top: 0.1 });
  b.part('handR', toGrip(join(loft([{ y: 0.05, rx: 0.09, rz: 0.07 }, { y: 0.075, rx: 0.095, rz: 0.075 }, { y: 0.095, rx: 0.03, rz: 0.03 }], { n: 8 }), tube([[-0.09, 0.06, 0], [-0.125, -0.03, 0], [-0.09, -0.12, 0], [0, -0.145, 0]], [0.03, 0.036, 0.03, 0.02], 5, 0.4))), BRASS);
  b.part('handR', toGrip(loft([{ y: -0.15, r: 0.03 }, { y: -0.12, r: 0.022 }, { y: 0.06, r: 0.024 }], { n: 6 })), HIDE);
};

const MATE_RIG = personRig([strip('knot', 'head', [-0.12, 1.66, -0.14], { stiff: 22, back: 0.3, flutter: 2.4 }), strip('sash0', 'hips', [-0.2, 0.94, 0.04], { side: -0.1 })]);
/** Stripes, scarf, hatch lid, one leg by the ship's carpenter. */
export const pirateCutlass: CharacterDefinition = {
  ...FOE, rig: MATE_RIG, height: 1.95, radius: 0.5, muzzle: { bone: 'handR', at: [0, 0, 0.8] },
  anim: withPosture(MATE_RIG, swordShieldAnims(MATE_RIG), { spRx: 0.1, hdRz: 0.08, chRy: 0.1, rp: 0.6 }, { spRx: 0.2, chRx: 0.06, hdRx: -0.2, hipY: -0.12, rp: -1.1, ry: 0.1 }, { sway: 2.6, stride: 0.96, bob: 0.085, lift: 0.9 }),
  build(b) {
    const hurt = without(b, 'shinR', 'footR');
    folk(hurt, { tunic: '#d8cbb0', trim: '#c9b48c', sleeve: '#d8cbb0', legs: '#3f5560', skin: '#b87e58', hair: '#6b3a24', boots: '#3b3032', long: 0.06, beard: '#7d4428' });
    jersey(b, '#33485c', '#dccfb2');
    b.part('hips', join(band(0.09, 0.012, 0.215, 0.18, 0.05), band(0.12, -0.02, 0.21, 0.176, 0.04, 2)), { c: '#a83a34', v: 0.1 }); b.part('sash0', cloth({ w0: 0.09, w1: 0.13, len: 0.4, cols: 2, rows: 4, thick: 0.016, hem: (u) => 0.07 * u }), { c: '#a83a34', v: 0.1 });
    // Wide breeches, salt-stiff.
    b.sides((_s, n) => b.part(`leg${n}`, loft([{ y: -0.4, r: 0.135 }, { y: -0.2, r: 0.135 }, { y: 0.02, r: 0.12 }], { n: 8 }), { c: '#3f5560', v: 0.1 }));
    b.part('head', loft([{ y: 0.17, rx: 0.165, rz: 0.17, tz: 0.2 }, { y: 0.25, rx: 0.172, rz: 0.178, tz: 0.1 }, { y: 0.35, rx: 0.13, rz: 0.14, z: -0.01 }, { y: 0.4, rx: 0.05, rz: 0.06, z: -0.02 }], { n: 9 }), { c: (f) => (f.g % 4 === 1 ? '#e3d2a6' : '#a83a34'), v: 0.08 });
    b.part('knot', join(lump(2, 0.04, [1, 1, 1], [0, 0, 0]), xf(cloth({ w0: 0.05, w1: 0.09, len: 0.24, cols: 1, rows: 3, thick: 0.012, hem: (u) => 0.04 * u }), { r: [0, 2.6, 0] }), xf(cloth({ w0: 0.05, w1: 0.08, len: 0.17, cols: 1, rows: 3, thick: 0.012 }), { r: [0, 3.4, 0.2] })), { c: '#a83a34', v: 0.08 });
    b.part('head', xf(ring(0.032, 0.032, 0.009, 8, 4), { p: [-0.17, 0.1, 0.0], r: [0, 0, 1.57] }), BRASS); b.part('head', tube([[-0.13, 0.25, 0.1], [-0.07, 0.14, 0.17], [-0.1, 0.05, 0.14]], [0.005, 0.011, 0.005], 4), { c: '#8c4a40', line: 0 });
    // Peg. He has carved something rude on it.
    b.part('shinR', join(loft([{ y: -0.12, r: 0.075 }, { y: 0.02, r: 0.105 }, { y: 0.06, r: 0.09 }], { n: 8 })), HIDE); b.part('shinR', loft([{ y: -0.34, r: 0.034 }, { y: -0.1, r: 0.05 }], { n: 7 }), OLDWOOD); b.part('footR', loft([{ y: -0.13, r: 0.046 }, { y: -0.09, r: 0.042 }, { y: 0.03, r: 0.034 }], { n: 7 }), OLDWOOD); b.part('footR', loft([{ y: -0.13, r: 0.05 }, { y: -0.1, r: 0.048 }], { n: 7 }), { c: '#4f4a4e', top: 0.2 });
    cutlass(b);
    // Barrel lid, with the brand still on it and a fish-hook or two in the rope.
    b.part('handL', xf(dome(OUTLINES.round(0.31, 12), [{ s: 0.99, z: -0.02 }, { s: 1, z: 0.02 }, { s: 0.88, z: 0.035 }], 0.02), { p: [0.02, 0, 0.09] }), { v: 0.12, top: 0.14, c: (f) => (f.g >= 24 ? '#8a6a4a' : f.g % 2 ? '#6b5340' : '#7a5f46') });
    b.part('handL', join(...[-0.17, -0.06, 0.06, 0.17].map((x) => xf(block(0.012, 0.5 - Math.abs(x), 0.012), { p: [x + 0.02, 0, 0.128] }))), { c: '#4a382e', line: 0 }); b.part('handL', join(xf(block(0.54, 0.05, 0.03, { bev: 0.01 }), { p: [0.02, 0.1, 0.13], r: [0, 0, 0.05] }), xf(block(0.54, 0.05, 0.03, { bev: 0.01 }), { p: [0.02, -0.11, 0.13], r: [0, 0, -0.04] })), { c: '#4f4a4e', v: 0.12, top: 0.24 });
    b.part('handL', xf(ring(0.09, 0.09, 0.014, 9, 4), { p: [0.02, 0, 0.136], r: [1.57, 0, 0] }), { c: '#2f2622', line: 0 });
  },
};

const GUN_RIG: RigSpec = { ...personRig([
  strip('match0', 'head', [-0.24, 1.72, 0.1], { stiff: 20, flutter: 1 }), strip('match1', 'head', [0.24, 1.72, 0.06], { stiff: 18, flutter: 1 }),
  { name: 'flash', parent: 'handR', pos: [-0.29, 0.9, 1.12], drive: { k: 'prop' } }, { name: 'horn', parent: 'hips', pos: [0.28, 0.94, 0.08], drive: { k: 'hang', stiff: 24, swing: 0.2 } },
], { shoulderX: 0.29, shoulderY: 1.47, neckY: 1.52, chestY: 1.24 }) };
/** The swivel gun came off a revenue cutter. So, he says, did the revenue. */
export const pirateGunner: CharacterDefinition = {
  ...FOE, rig: GUN_RIG, height: 2.02, radius: 0.6, muzzle: { bone: 'handR', at: [0, 0, 1.15] }, anim: gunAnims(GUN_RIG),
  build(b) {
    const fat = 0.09;
    folk(b, { tunic: '#4c6a6a', trim: '#33484a', sleeve: '#b9a888', legs: '#54463e', skin: '#c08a66', hair: '#2f2628', boots: '#352c2c', long: 0.2, belly: fat, beard: '#3a2c2a' });
    // Tarred apron, scorched in the shape of a mistake.
    b.part('chest', loft([{ y: -0.1, rx: 0.3, rz: 0.29, z: 0.02 }, { y: 0.1, rx: 0.28, rz: 0.24, z: 0.025 }, { y: 0.2, rx: 0.22, rz: 0.19, z: 0.02 }], { n: 6, arc: [-0.8, 0.8], thick: 0.02 }), { c: '#4a3a34', v: 0.1 }); b.part('skirtF', loft([{ y: -0.42, rx: 0.27, rz: 0.13, z: 0.13 }, { y: -0.1, rx: 0.27, rz: 0.13, z: 0.13 }, { y: 0.06, rx: 0.25, rz: 0.12, z: 0.11 }], { n: 6, arc: [-1.2, 1.2], thick: 0.02 }), { c: (f) => (f.g % 7 === 0 ? '#2a2224' : '#4a3a34'), v: 0.1 });
    b.part('chest', join(...[-1, 1].map((s) => tube([[s * 0.17, 0.2, 0.2], [s * 0.2, 0.32, 0.04], [s * 0.1, 0.22, -0.18]], [0.02, 0.024, 0.02], 4, 0.5))), HIDE);
    // Cartridges across the chest: paper, twisted, blue.
    b.part('chest', band(0.06, 0.2, 0.31, 0.27, 0.045, -0.9, 0.01, 0.2), HIDE); b.part('chest', join(...[-0.9, -0.55, -0.2, 0.15, 0.5].map((a) => xf(loft([{ y: -0.05, r: 0.024 }, { y: 0.04, r: 0.024 }, { y: 0.07, r: 0.008 }], { n: 6 }), { p: [Math.sin(a) * 0.32, 0.06 + Math.sin(a - 0.9) * 0.2 + 0.03, Math.cos(a) * 0.29 + 0.01], r: [0, 0, -0.5] }))), { c: '#7f97a4', v: 0.1 });
    // Leather hood, smoked goggles, and lit match stuck in the brim where he can find it.
    b.part('head', loft([{ y: 0.16, rx: 0.17, rz: 0.17, z: -0.02 }, { y: 0.26, rx: 0.175, rz: 0.18, z: -0.01 }, { y: 0.36, rx: 0.12, rz: 0.13, z: -0.02 }, { y: 0.39, rx: 0.05, rz: 0.05, z: -0.02 }], { n: 9 }), { c: '#5b4032', v: 0.1 });
    b.part('head', loft([{ y: 0.235, rx: 0.27, rz: 0.28 }, { y: 0.255, rx: 0.27, rz: 0.28 }, { y: 0.28, rx: 0.18, rz: 0.19 }], { n: 10 }), { c: '#4a3329', v: 0.1, top: 0.18 });
    b.part('head', join(...[-1, 1].map((s) => xf(loft([{ y: 0, r: 0.052 }, { y: 0.05, r: 0.046 }], { n: 8 }), { p: [s * 0.066, 0.195, 0.14], r: [1.57, 0, s * -0.3] }))), BRASS); b.part('head', join(...[-1, 1].map((s) => xf(rock(mulberry32(3), 0.036, { detail: 0, cuts: 0, squash: [1, 1, 0.4] }), { p: [s * 0.082, 0.195, 0.19], r: [0, s * 0.3, 0] }))), { c: '#e08a3a', glow: 0.45, line: 0, v: 0 });
    b.part('head', tube([[-0.17, 0.2, 0.06], [-0.18, 0.2, -0.06], [0, 0.2, -0.17], [0.18, 0.2, -0.06], [0.17, 0.2, 0.06]], [0.018, 0.018, 0.018, 0.018, 0.018], 4), HIDE);
    for (const i of [0, 1]) { b.part(`match${i}`, tube([[0, 0.04, 0], [0.01, -0.08, 0], [-0.01, -0.2 + i * 0.05, 0.01]], [0.014, 0.014, 0.013], 4), ROPE); b.part(`match${i}`, xf(rock(mulberry32(i), 0.024, { detail: 0, cuts: 0 }), { p: [-0.01, -0.21 + i * 0.05, 0.01] }), { c: PAL.emberHot, glow: 1, line: 0, v: 0 }); }
    b.part('horn', join(tube([[0, 0.03, 0], [0.02, -0.08, 0.02]], [0.01, 0.01], 4), tube([[0.02, -0.08, -0.05], [0.03, -0.16, 0.0], [0.02, -0.18, 0.1], [0.0, -0.12, 0.18]], [0.055, 0.05, 0.034, 0.014], 7)), { c: (f) => (f.z > 0.1 ? '#4a3a34' : '#c9b48c'), v: 0.1, top: 0.2 });
    // Swivel gun: bronze, belled, with half its yoke.
    b.part('handR', toGrip(loft([{ y: -0.34, r: 0.03 }, { y: -0.3, r: 0.055 }, { y: -0.26, r: 0.05 }, { y: -0.2, r: 0.095 }, { y: -0.12, r: 0.1 }, { y: 0.3, r: 0.078 }, { y: 0.86, r: 0.062 }, { y: 1.0, r: 0.115 }, { y: 1.05, r: 0.12 }], { n: 9 })), BRASS);
    b.part('handR', toGrip(join(...[-0.1, 0.2, 0.52, 0.84].map((y) => loft([{ y: y - 0.022, r: 0.112 - y * 0.028 }, { y: y + 0.022, r: 0.112 - y * 0.028 }], { n: 9 })))), { c: '#8a6a38', v: 0.1, top: 0.24 }); b.part('handR', toGrip(xf(loft([{ y: 0, r: 0.088 }, { y: 0.012, r: 0.084 }], { n: 9 }), { p: [0, 1.045, 0] })), { c: '#15101a', line: 0, v: 0 });
    b.part('handR', toGrip(join(xf(block(0.05, 0.5, 0.16, { bev: 0.02, tz: 0.7 }), { p: [0.1, -0.2, 0] }), tube([[0.0, 0.42, 0.09], [0.12, 0.44, 0.1], [0.2, 0.44, 0.0], [0.12, 0.44, -0.1], [0.0, 0.42, -0.09]], [0.022, 0.024, 0.026, 0.024, 0.022], 5))), { c: '#4f4a4e', v: 0.12, top: 0.22 }); b.part('handR', toGrip(xf(block(0.09, 0.42, 0.09, { bev: 0.025 }), { p: [0.02, -0.52, 0], r: [0, 0, -0.16] })), OLDWOOD);
    const flame = join(loft([{ y: 0, r: 0.1 }, { y: 0.16, r: 0.24 }, { y: 0.3, r: 0.12 }, { y: 0.6, r: 0.01 }], { n: 7 }), ...[0, 1, 2, 3, 4].map((i) => horn([[Math.sin(i * 1.26) * 0.08, 0.05, Math.cos(i * 1.26) * 0.08], [Math.sin(i * 1.26) * 0.26, 0.18, Math.cos(i * 1.26) * 0.26], [Math.sin(i * 1.26) * 0.46, 0.26, Math.cos(i * 1.26) * 0.46]], 0.07, 4)));
    b.part('flash', xf(flame, { r: [Math.PI / 2, 0, 0] }), { c: (f) => (f.g % 3 ? '#ffd27a' : '#ff8a34'), glow: 1, line: 0, v: 0 });
  },
};

const CAP_RIG: RigSpec = (() => {
  const up = 0.12, r = personRig([...COAT_BONES, strip('kelp0', 'chest', [-0.2, 1.3, -0.14], { stiff: 18, flutter: 2 }), strip('kelp1', 'handR', [-0.27, 0.86, 1.24], { stiff: 16, flutter: 1.4 }), ...[0, 1, 2].map((i): ExtraBone => ({ name: `link${i}`, parent: i ? `link${i - 1}` : 'handR', pos: [-0.27, 0.86 - i * 0.14, -0.62], drive: { k: 'cloth', stiff: 26 - i * 4, lift: 0.04, back: 0.1, min: -0.6, max: 0.9, wag: 0.1 } }))], { shoulderX: 0.27 });
  const y = (v: number): number => v + up;
  return { ...r, thigh: r.thigh + 0.06, shin: r.shin + 0.06, hipY: y(r.hipY), spineY: y(r.spineY), chestY: y(r.chestY), neckY: y(r.neckY), shoulderY: y(r.shoulderY), extras: r.extras!.map((e) => ({ ...e, pos: [e.pos[0], y(e.pos[1]), e.pos[2]] as V3 })) };
})();
/** Went down with three ships and came up with something from each. The left half of her never quite dried. */
export const pirateCaptain: CharacterDefinition = {
  ...FOE, rig: CAP_RIG, height: 2.26, radius: 0.6, rim: '#bff2ee', rimStrength: 0.95, muzzle: { bone: 'handR', at: [0, 0, 1.2] },
  anim: withPosture(CAP_RIG, maulAnims(CAP_RIG, { sp: 0.1, ch: 0.06, hd: -0.12 }), { rx: -0.42, ry: 0.32, rz: 0.12, rh: -0.1, rp: -2.55, rr: 0, re: 0.7, lx: 0.36, ly: -0.12, lz: -0.1, lh: 2.4, lp: 0, le: 0.6, spRx: 0, chRx: -0.02, hdRx: 0.04, hipY: 0, two: 0 }, { spRx: 0.16, chRx: 0.06, hdRx: -0.16, hipY: -0.1, rx: -0.3, ry: 0.0, rz: 0.36, rh: -0.6, rp: -1.0, rr: 0, re: 0.5, two: 1, twoAt: -0.42, lx: 0.4, ly: -0.1, lz: 0.36, lh: 0, le: 0.4 }, { stride: 1.02, bob: 0.06, sway: 1.8, lean: 0.22, twist: 0.36 }),
  build(b) {
    const coat = '#2f4a56', lining = '#7d2f38', wool: Paint = { c: (f) => (f.g % 9 === 0 ? '#4f6d6c' : coat), v: 0.11 };
    folk(b, { tunic: '#cfc3a4', trim: '#a89670', sleeve: coat, legs: '#3a3238', skin: '#a8765c', hair: '#8f8a86', boots: '#2b2428', long: 0.1 });
    coatTop(b, wool, { c: (f) => (f.nx * f.x + f.nz * f.z < 0 ? lining : '#263c48'), v: 0.09 }, { collarH: 0.5 }); coatSkirts(b, 0.86, { v: 0.11, c: (f) => (f.nz < 0 && f.g % 2 ? lining : coat) }, { hem: 0.09 });
    belt(b, 'hips', 0.08, 0.215, 0.18, 0.08, HIDE, { c: PAL.brass, top: 0.24 }); b.part('chest', join(...[0.02, 0.1, 0.18].flatMap((y) => [-1, 1].map((s) => lump(3, 0.02, [1, 1, 0.6], [s * 0.15, y, 0.19 - y * 0.06])))), BRASS);
    // Hair like rope in a current, the hat jammed on over it.
    b.part('head', join(...[-0.9, -0.5, 0.5, 0.9, 2.4, 3.14, 3.9].map((a, i) => tube([[Math.sin(a) * 0.14, 0.24, Math.cos(a) * 0.13 - 0.02], [Math.sin(a) * 0.2, 0.08, Math.cos(a) * 0.17 - 0.02], [Math.sin(a + 0.2) * 0.22, -0.1, Math.cos(a) * 0.17 - 0.03], [Math.sin(a) * 0.2, -0.26 - (i % 3) * 0.05, Math.cos(a) * 0.2 - 0.02]], [0.045, 0.05, 0.04, 0.008], 5))), { c: (f) => (f.g % 10 < 5 ? '#a39d96' : '#7c7876'), v: 0.1 });
    b.part('head', warp(loft([{ y: 0.25, rx: 0.33, rz: 0.34 }, { y: 0.275, rx: 0.33, rz: 0.34 }, { y: 0.31, rx: 0.18, rz: 0.19 }, { y: 0.43, rx: 0.15, rz: 0.16 }, { y: 0.47, rx: 0.08, rz: 0.1 }], { n: 15 }), (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, z); return r > 0.25 ? [x * (1 - 0.2 * Math.max(0, Math.cos(a * 1.5 + Math.PI))), y + 0.2 * Math.max(0, Math.cos(a * 3 + Math.PI)) ** 0.8, z * (1 - 0.14 * Math.max(0, Math.cos(a * 3 + Math.PI)))] : [x, y, z]; }), { c: '#232c38', v: 0.1, top: 0.22 });
    const star = join(...Array.from({ length: 5 }, (_, i) => { const a = i * 1.257; return horn([[0, 0, 0], [Math.sin(a) * 0.04, Math.cos(a) * 0.04, 0.006], [Math.sin(a) * 0.09, Math.cos(a) * 0.09, 0]], 0.026, 4); }));
    b.part('head', xf(star, { p: [-0.12, 0.42, 0.2], r: [-0.2, -0.5, 0.2] }), { c: '#d9774a', v: 0.08, top: 0.2 });
    // A limpet where the eye was. It has been there so long it is on the wanted posters.
    b.part('head', xf(loft([{ y: 0, r: 0.052 }, { y: 0.035, r: 0.026 }, { y: 0.045, r: 0.008 }], { n: 7 }), { p: [0.064, 0.19, 0.145], r: [1.4, 0.35, 0] }), { c: (f) => (f.g % 2 ? '#c9bfa4' : '#8f8770'), v: 0.1 }); b.part('head', xf(block(0.036, 0.016, 0.01), { p: [-0.062, 0.19, 0.166], r: [0, -0.3, -0.14] }), { c: '#e9fbe8', glow: 0.6, line: 0, v: 0 });
    // The wet half: barnacles, coral, and kelp that still grows.
    const r = mulberry32(5);
    b.part('chest', join(...Array.from({ length: 9 }, () => { const y = 0.0 + r() * 0.26, a = 0.7 + r() * 1.9, q = 0.018 + r() * 0.02; return xf(loft([{ y: 0, r: q }, { y: q * 1.3, r: q * 0.5 }], { n: 6 }), { p: [Math.sin(a) * 0.285, y, Math.cos(a) * 0.225], r: [0, 0, -1.4] }); })), { c: PAL.creamShade, v: 0.12, line: 0.6 });
    b.part('padL', join(...[[0.05, 0.08, 0.04, 0.24], [0.1, 0.05, -0.05, 0.2], [0.0, 0.1, -0.06, 0.16], [0.13, 0.02, 0.06, 0.15]].map(([x, y, z, h]) => join(horn([[x!, y! - 0.02, z!], [x! * 1.2, y! + h! * 0.5, z! * 1.1], [x! * 1.4 + 0.02, y! + h!, z! * 1.2]], 0.034, 5), horn([[x! * 1.1, y! + h! * 0.4, z!], [x! * 1.1 + 0.06, y! + h! * 0.6, z! + 0.03], [x! * 1.1 + 0.08, y! + h! * 0.8, z! + 0.03]], 0.02, 4)))), { c: (f) => (f.y > 0.2 ? '#f0a88a' : '#c95f52'), v: 0.1, top: 0.2 });
    b.part('kelp0', join(...[-0.06, 0.03].map((x, i) => tube([[x, 0.04, 0], [x + 0.03, -0.25, -0.03], [x - 0.02, -0.55 - i * 0.12, 0]], [0.03, 0.05, 0.006], 4, 0.3))), KELP);
    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.29, 0.1, 0.084), wool); b.part(`fore${n}`, loft([{ y: -0.2, rx: 0.105, rz: 0.11 }, { y: -0.08, rx: 0.1, rz: 0.105 }, { y: 0.02, rx: 0.08, rz: 0.08 }], { n: 8 }), wool); b.part(`fore${n}`, loft([{ y: -0.235, rx: 0.116, rz: 0.12 }, { y: -0.14, rx: 0.11, rz: 0.114 }], { n: 8 }), { c: lining, v: 0.1 });
      b.part(`shin${n}`, loft([{ y: -0.38, r: 0.09 }, { y: -0.08, r: 0.11 }, { y: 0.03, rx: 0.13, rz: 0.135, tz: 0.2 }], { n: 8 }), { c: '#2b2428', v: 0.08, top: 0.2 });
      if (s < 0) b.part('padR', xf(loft([{ y: -0.02, r: 0.13 }, { y: 0.03, r: 0.13 }, { y: 0.07, r: 0.07 }], { n: 9 }), { p: [-0.05, 0.05, 0], r: [0, 0, 0.35] }), BRASS), b.part('padR', join(...Array.from({ length: 9 }, (_, i) => { const a = i * 0.698; return tube([[-0.06 + Math.sin(a) * 0.12, 0.04, Math.cos(a) * 0.12], [-0.08 + Math.sin(a) * 0.13, -0.09, Math.cos(a) * 0.13]], [0.013, 0.012], 4); })), { c: PAL.brass, v: 0.1 });
    });
    // Best bower off the third ship, held by the shank.
    const iron: Paint = { c: (f) => (f.g % 6 === 0 ? '#8a5a42' : '#54565c'), v: 0.14, top: 0.24 };
    b.part('handR', toGrip(join(tube([[0, -0.58, 0], [0, 0.4, 0], [0, 1.18, 0]], [0.034, 0.04, 0.05], 6), xf(ring(0.085, 0.085, 0.02, 9, 5), { p: [0, -0.66, 0], r: [1.57, 0, 0] }), tube([[-0.44, 0.82, 0], [-0.4, 1.06, 0], [-0.22, 1.22, 0], [0, 1.27, 0], [0.22, 1.22, 0], [0.4, 1.06, 0], [0.44, 0.82, 0]], [0.01, 0.045, 0.062, 0.07, 0.062, 0.045, 0.01], 6), ...[-1, 1].map((s) => xf(block(0.13, 0.19, 0.045, { bev: 0.014, tx: 0.2 }), { p: [s * 0.4, 0.95, 0], r: [0, 0, s * -0.12] })))), iron);
    b.part('handR', toGrip(xf(block(0.075, 0.075, 0.74, { bev: 0.02 }), { p: [0, -0.42, 0] })), OLDWOOD);
    b.part('kelp1', join(tube([[0, 0.02, 0], [0.03, -0.18, 0.02], [0, -0.4, 0]], [0.04, 0.05, 0.006], 4, 0.3), tube([[0.05, 0.02, 0.02], [0.03, -0.14, 0.05], [0.06, -0.3, 0.02]], [0.03, 0.04, 0.006], 4, 0.3)), KELP);
    for (let i = 0; i < 3; i++) b.part(`link${i}`, join(...[0, 1].map((j) => xf(ring(0.03, 0.045, 0.012, 7, 4), { p: [0, -0.04 - j * 0.07, 0], r: [1.57, j * 1.57, 0] }))), iron);
  },
};
