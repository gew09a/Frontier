import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { blade, block, cloth, isBladeEdge, join, loft, rock, tube, warp, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { dualBladeAnims } from '../../clips/dual.ts';
import { withPosture } from '../../clips/folk.ts';
import { maulAnims } from '../../clips/maul.ts';
import { slingAnims } from '../../clips/monsters/reach.ts';
import { belt, horn } from '../../parts.ts';
import { cowl, LINEN, bandage, patch } from '../costume.ts';
import { ROPE } from '../giants/kit.ts';
import { folk } from '../npcs.ts';
import { burst, panel, personRig, strip } from './kit.ts';

/**
 * The Hedge Company. Robbers of the downs who stand in the fields all day with their arms out, and
 * nobody ever counts the scarecrows. They are quite good at standing still. It is the only thing
 * about them that is honest work.
 */
const SACK: Paint = { c: (f) => (f.g % 5 === 0 ? '#9c8254' : '#b89b66'), v: 0.1, top: 0.12 }, STRAW: Paint = { c: (f) => (f.g % 3 ? '#d9bd68' : '#b9964a'), v: 0.12, line: 0.7 }, STITCH: Paint = { c: '#33261f', v: 0.04, line: 0 };
const TEE = { spRx: 0, chRx: 0, hdRx: 0.34, hdRz: 0.24, hipY: 0, rx: -0.86, ry: 0.22, rz: 0.02, rh: 0, rp: 1.35, rr: 0, re: 0.45, lx: 0.86, ly: 0.2, lz: 0.02, lh: 0, lp: 1.35, lr: 0, le: 0.45, fRx: 0.05, fLx: -0.05, fRh: 0, fLh: 0 };
const FOE = { rim: '#ffe2b4', rimStrength: 0.65, headScale: 1.1, glows: [] as string[] };

/** Sack over the head, tied at the neck, with a face somebody enjoyed drawing. */
function sackHead(b: Body, grin: number): void {
  b.part('head', loft([{ y: -0.08, rx: 0.13, rz: 0.13 }, { y: -0.03, rx: 0.1, rz: 0.1 }, { y: 0.04, rx: 0.15, rz: 0.155, z: 0.015 }, { y: 0.16, rx: 0.185, rz: 0.185, z: 0.015 }, { y: 0.28, rx: 0.175, rz: 0.175 }, { y: 0.38, rx: 0.11, rz: 0.11 }, { y: 0.42, rx: 0.05, rz: 0.05 }], { n: 10 }), SACK);
  b.part('head', loft([{ y: -0.045, rx: 0.112, rz: 0.112 }, { y: -0.01, rx: 0.116, rz: 0.116 }], { n: 9 }), ROPE);
  // Holes, not eyes. What looks out of them is worse.
  for (const s of [-1, 1]) { b.part('head', xf(rock(mulberry32(s + 5), 0.043, { detail: 0, cuts: 0, rough: 0.2, squash: [1.1, 0.95, 0.4] }), { p: [s * 0.075, 0.195, 0.175], r: [0, s * 0.3, 0] }), STITCH); b.part('head', xf(block(0.022, 0.018, 0.01), { p: [s * 0.072, 0.195, 0.195] }), { c: '#f7e3a4', glow: 0.55, line: 0, v: 0 }); }
  const mouth: V3[] = [-1, -0.5, 0, 0.5, 1].map((u): V3 => [u * 0.115, 0.085 + grin * u * u + (u > 0 ? 0.012 : 0), 0.198 - u * u * 0.045]);
  b.part('head', join(tube(mouth, [0.007, 0.009, 0.009, 0.009, 0.007], 4), ...mouth.map((p) => tube([[p[0], p[1] - 0.026, p[2] + 0.001], [p[0] * 0.98, p[1] + 0.026, p[2] + 0.002]], [0.007, 0.007], 4))), STITCH);
}
const stuffed = (b: Body): void => {
  b.part('chest', xf(burst(9, 0.12, 0.15, 0.02, 4), { p: [0, 0.32, 0.01], r: [0, 0, 0] }), STRAW);
  b.sides((s, n) => { b.part(`fore${n}`, xf(burst(8, 0.06, 0.13, 0.018, s + 6), { p: [0, -0.17, 0] }), STRAW); b.part(`shin${n}`, xf(burst(8, 0.08, 0.14, 0.02, s + 9), { p: [0, -0.1, 0] }), STRAW); });
};
const strawHat = (b: Body, c = '#c9a552'): void => {
  b.part('head', warp(loft([{ y: 0.29, rx: 0.38, rz: 0.4 }, { y: 0.31, rx: 0.38, rz: 0.4 }, { y: 0.35, rx: 0.2, rz: 0.21 }, { y: 0.5, rx: 0.12, rz: 0.13 }, { y: 0.6, rx: 0.03, rz: 0.035, x: 0.06, z: -0.05 }], { n: 12 }), (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, z); return [x, y - (r > 0.3 ? 0.05 + 0.05 * Math.sin(a * 3 + 1) + (a > 0.6 && a < 1.3 ? -0.16 : 0) : 0), z]; }), { c: (f) => (f.g % 4 === 0 ? '#a8853c' : c), v: 0.12, top: 0.2 });
};
const sickle = (b: Body, bone: string, k: number): void => {
  const path: V3[] = [[0, 0.1, 0], [0.13, 0.2, 0], [0.24, 0.38, 0], [0.2, 0.6, 0], [0.04, 0.72, 0], [-0.13, 0.7, 0]].map((p) => [p[0]! * -k, p[1]! * k, 0]);
  b.part(bone, toGrip(tube(path, [0.02, 0.045, 0.06, 0.056, 0.04, 0.003].map((r) => r * k), 6, 0.22)), { c: (f) => (f.nx < -0.2 ? PAL.cream : '#85807c'), v: 0.07, top: 0.12 });
  b.part(bone, toGrip(loft([{ y: -0.16, r: 0.024 }, { y: -0.1, r: 0.028 }, { y: 0.1, r: 0.024 }], { n: 6 })), { c: PAL.wood, v: 0.1 });
};

const MAN_RIG = personRig([strip('rag', 'hips', [-0.18, 0.95, 0.05], { side: -0.1 })]);
export const hedgeStrawman: CharacterDefinition = {
  ...FOE, rig: MAN_RIG, height: 2.02, radius: 0.5, muzzle: { bone: 'handR', at: [0, 0, 0.5] },
  anim: withPosture(MAN_RIG, dualBladeAnims(MAN_RIG, { sp: 0.24, ch: 0.12, hd: -0.3, crouch: 0.12 }), TEE, { spRx: 0.26, chRx: 0.12, hdRx: -0.3, hdRz: 0.14, hipY: -0.13, rx: -0.5, ry: 0.16, rz: 0.24, rh: -0.3, rp: -1.1, re: 0.7, lx: 0.4, ly: 0.02, lz: 0.42, lh: 0.2, lp: -0.6, le: 0.5, fRx: -0.07, fLx: 0.07, fRh: -0.4, fLh: 0.3 }),
  build(b) {
    folk(b, { tunic: '#6f6a55', trim: '#4e4a3e', sleeve: '#7f7660', legs: '#5e4c3c', skin: '#b08a68', hair: '#3a2d26', boots: '#4c3a2e', long: 0.34, bareHead: true });
    sackHead(b, 0.045); strawHat(b); stuffed(b);
    b.part('chest', cowl(0.07), { c: '#5b6a6a', v: 0.12 });
    patch(b, 'spine', [0.08, 0.08, 0.165], [0, 0.3, 0.12], 0.12, '#8d3f38'); patch(b, 'chest', [-0.12, 0.02, 0.18], [0, -0.4, -0.1], 0.1, '#5a6d78');
    b.part('hips', loft([{ y: 0.05, rx: 0.205, rz: 0.17 }, { y: 0.1, rx: 0.21, rz: 0.175 }], { n: 9 }), ROPE);
    b.part('rag', cloth({ w0: 0.14, w1: 0.1, len: 0.42, cols: 2, rows: 4, thick: 0.014, hem: (u) => 0.08 * u }), { c: '#8d3f38', v: 0.12 });
    sickle(b, 'handR', 1.05); sickle(b, 'handL', 0.85);
    b.sides((_s, n) => b.part(`fore${n}`, bandage(-0.27, -0.2, 0.064, 2), LINEN));
  },
};

const HAND = 1.43 - 0.57;
const SLING_RIG = personRig([{ name: 'stone', parent: 'handR', pos: [-0.25, HAND, 0.7], drive: { k: 'prop' } }]);
export const hedgeSlinger: CharacterDefinition = {
  ...FOE, rig: SLING_RIG, height: 1.96, radius: 0.5, muzzle: { bone: 'handR', at: [0, 0, 0.7] },
  anim: withPosture(SLING_RIG, slingAnims(SLING_RIG), { ...TEE, prop: 1, hdRz: -0.26, rp: 1.5, rx: -0.84 }, { prop: 1, spRx: 0.1, chRx: 0, hdRx: -0.1, hdRz: -0.1, hipY: -0.1, rx: -0.44, ry: 0.06, rz: 0.12, rh: 0.1, rp: 1.3, re: 0.6, lx: 0.24, ly: 0.1, lz: 0.46, lp: -0.2, le: 0.4, fRx: -0.06, fLx: 0.05, fRh: -0.5, fLh: 0 }),
  build(b) {
    folk(b, { tunic: '#8a6a3f', trim: '#6b4e30', sleeve: '#a08457', legs: '#4c4a45', skin: '#b08a68', hair: '#3a2d26', boots: '#4c3a2e', long: 0.22, bareHead: true });
    sackHead(b, -0.03); stuffed(b);
    // Bird's nest for hair, and in it a bird that knows better than to leave.
    b.part('head', xf(burst(14, 0.15, 0.2, 0.024, 12, -1), { p: [0, 0.32, 0] }), STRAW); b.part('head', xf(burst(10, 0.18, 0.13, 0.022, 15), { p: [0, 0.38, -0.01] }), STRAW);
    b.part('head', join(xf(rock(mulberry32(3), 0.06, { detail: 0, cuts: 0, squash: [0.9, 1, 1.3] }), { p: [0.02, 0.45, 0] }), xf(rock(mulberry32(3), 0.04, { detail: 0, cuts: 0 }), { p: [0.02, 0.51, 0.06] }), horn([[0.02, 0.44, -0.05], [0.02, 0.46, -0.13], [0.02, 0.49, -0.18]], 0.03, 4)), { c: '#2d2a33', v: 0.12, top: 0.3 }); b.part('head', horn([[0.02, 0.51, 0.09], [0.02, 0.505, 0.12], [0.02, 0.49, 0.16]], 0.018, 4), { c: '#c98f3a' });
    // Satchel of field stones, the round ones.
    b.part('hips', xf(block(0.2, 0.18, 0.1, { bev: 0.03, tx: 1.1 }), { p: [0.21, -0.02, 0.06], r: [0, 1.1, 0.1] }), { c: PAL.leather, v: 0.1 }); b.part('hips', join(...[[0.22, 0.1, 0.1], [0.24, 0.11, 0.02], [0.18, 0.1, 0.05]].map((p, i) => xf(rock(mulberry32(i), 0.042, { detail: 0, cuts: 0 }), { p: p as unknown as V3 }))), { c: '#8d8576', v: 0.12, top: 0.2 });
    b.part('chest', tube([[-0.2, 0.26, 0.04], [-0.06, 0.12, 0.195], [0.12, -0.08, 0.18], [0.2, -0.22, 0.08]], [0.022, 0.026, 0.026, 0.02], 4, 0.5), { c: PAL.leatherDark });
    patch(b, 'spine', [-0.09, 0.02, 0.16], [0, -0.35, 0.1], 0.13, '#4f6a5c');
    b.part('handR', join(tube([[0, 0, 0.02], [0.015, 0, 0.35], [0.03, 0, 0.62]], [0.012, 0.01, 0.02], 4), tube([[0, 0, 0.02], [-0.015, 0, 0.35], [-0.03, 0, 0.62]], [0.012, 0.01, 0.02], 4), xf(rock(mulberry32(5), 0.07, { detail: 0, cuts: 0, squash: [1, 0.4, 1.2] }), { p: [0, -0.035, 0.69] })), { c: PAL.leatherDark, v: 0.08, line: 0.7 });
    b.part('stone', xf(rock(mulberry32(8), 0.07, { detail: 1, cuts: 0, rough: 0.1 }), { p: [0, 0.01, 0] }), { c: '#9a9283', v: 0.1, top: 0.24 });
  },
};

const REEVE_RIG = personRig([
  strip('tailR', 'hips', [-0.16, 0.98, -0.02], { side: -0.05, back: 0.04 }), strip('tailL', 'hips', [0.16, 0.98, -0.02], { side: 0.05, back: 0.04 }), strip('tailB', 'hips', [0, 0.98, -0.15], { back: 0.1, stiff: 24 }),
  { name: 'flame', parent: 'head', pos: [0, 1.66, 0], drive: { k: 'fire', dies: true } },
], { shoulderX: 0.29, thigh: 0.42, shin: 0.4, hipY: 0.94, spineY: 1.08, chestY: 1.27, neckY: 1.58, shoulderY: 1.51, extras: undefined });
// personRig places the shared bones for a shorter man: raise them with the rest.
const RAISED = { ...REEVE_RIG, extras: REEVE_RIG.extras!.map((e) => (/^(skirt|cape)/.test(e.name) ? { ...e, pos: [e.pos[0], e.pos[1] + 0.08, e.pos[2]] as V3 } : e)) };
/** He collects. The turnip was the last tenant's idea of a rent; the candle in it is his own. */
export const hedgeReeve: CharacterDefinition = {
  ...FOE, rig: RAISED, height: 2.36, radius: 0.6, rim: '#ffcf8a', rimStrength: 0.8, muzzle: { bone: 'handR', at: [0, 0, 1.0] }, burns: false,
  anim: withPosture(RAISED, maulAnims(RAISED, { sp: 0.14, ch: 0.08, hd: -0.16 }), { rx: -0.46, ry: 0.0, rz: 0.24, rh: 0.4, rp: -1.5, rr: 0, re: 0.3, lx: 0.4, ly: -0.18, lz: 0.16, two: 0, hdRz: 0.12, spRx: 0.06, chRx: 0.02, hdRx: 0.0, hipY: -0.02 }, { spRx: 0.18, chRx: 0.08, hdRx: -0.2, hipY: -0.1, rx: -0.3, ry: 0.0, rz: 0.36, rh: -0.6, rp: -0.9, rr: 0, re: 0.5, two: 1, twoAt: -0.42, lx: 0.4, ly: -0.1, lz: 0.36 }, { stride: 1, bob: 0.06, sway: 1.2, lean: 0.24, twist: 0.36 }),
  build(b) {
    const coat = '#4d4a46', dark = '#37333a', cloth_: Paint = { c: coat, v: 0.11 };
    folk(b, { tunic: '#7d6d4c', trim: '#5b4c36', sleeve: coat, legs: '#3f3a3a', skin: '#a9835f', hair: '#2f2628', boots: '#382c28', long: 0.16, bareHead: true });
    b.part('chest', loft([{ y: -0.05, rx: 0.225, rz: 0.18, open: 0.4 }, { y: 0.12, rx: 0.27, rz: 0.205, z: 0.01, open: 0.46 }, { y: 0.26, rx: 0.24, rz: 0.17, open: 0.44 }, { y: 0.33, rx: 0.15, rz: 0.14, open: 0.4 }], { n: 12, arc: [0.4, 5.88], thick: 0.03 }), cloth_);
    b.part('spine', loft([{ y: -0.08, rx: 0.215, rz: 0.18, open: 0.3 }, { y: 0.18, rx: 0.225, rz: 0.178, open: 0.38 }], { n: 12, arc: [0.4, 5.88], thick: 0.028 }), cloth_);
    b.part('chest', loft([{ y: 0.24, rx: 0.19, rz: 0.17, open: 0.6 }, { y: 0.36, rx: 0.22, rz: 0.2, tz: -0.3, open: 0.7 }, { y: 0.46, rx: 0.25, rz: 0.23, tz: -0.4, open: 0.9 }], { n: 10, arc: [0.6, 5.68], thick: 0.026 }), { c: dark, v: 0.09 });
    for (const [n, yaw, w] of [['tailR', -1.35, 0.3], ['tailL', 1.35, 0.3], ['tailB', Math.PI, 0.42]] as const) b.part(n, panel(w, w * 1.5, 0.8, yaw, { hem: 0.12, rows: 6, seed: yaw }), { c: (f) => (f.y < -0.62 ? dark : coat), v: 0.11, fade: [-0.95, 0, 0.7] });
    belt(b, 'hips', 0.08, 0.215, 0.18, 0.06, { c: PAL.leatherDark }, { c: PAL.brass, top: 0.2 });
    // Turnip: white below, purple above, carved while drunk, lit from inside.
    b.part('head', warp(loft([{ y: -0.15, r: 0.02 }, { y: -0.08, r: 0.06 }, { y: 0.02, rx: 0.17, rz: 0.17 }, { y: 0.14, rx: 0.24, rz: 0.23 }, { y: 0.26, rx: 0.23, rz: 0.22 }, { y: 0.35, rx: 0.15, rz: 0.145 }, { y: 0.38, rx: 0.06, rz: 0.06 }], { n: 11 }), (x, y, z) => [x * (1 + 0.05 * Math.sin(y * 20)), y, z]), { c: (f) => (f.y > 0.2 ? '#8a5a78' : f.y > 0.12 ? '#c9a3a8' : '#e0d3b4'), v: 0.08, top: 0.18 });
    const lit: Paint = { c: '#ffc65a', glow: 1, line: 0, v: 0, top: 0 };
    for (const s of [-1, 1]) b.part('head', xf(loft([{ y: -0.045, rx: 0.055, rz: 0.02 }, { y: 0.0, rx: 0.045, rz: 0.02 }, { y: 0.06, rx: 0.004, rz: 0.01, x: s * -0.02 }], { n: 4 }), { p: [s * 0.095, 0.19, 0.205], r: [-0.05, s * 0.42, s * -0.3] }), lit);
    b.part('head', join(...[-3, -2, -1, 0, 1, 2, 3].map((i) => xf(block(0.036, 0.05 + (i % 2 ? 0.03 : 0), 0.02), { p: [i * 0.034, 0.055 + i * i * 0.006 + (i % 2 ? 0.012 : 0), 0.19 - i * i * 0.0065], r: [0.2, i * 0.13, 0] }))), lit);
    b.part('head', xf(burst(8, 0.05, 0.24, 0.022, 3, -1), { p: [0, 0.36, 0] }), { c: '#6d7a3a', v: 0.14 });
    b.part('head', loft([{ y: 0.32, rx: 0.36, rz: 0.36, tz: 0.06 }, { y: 0.34, rx: 0.36, rz: 0.36, tz: 0.06 }, { y: 0.37, rx: 0.2, rz: 0.2 }, { y: 0.62, rx: 0.19, rz: 0.19, x: 0.03 }, { y: 0.64, rx: 0.12, rz: 0.12, x: 0.03 }], { n: 12 }), { c: dark, v: 0.09, top: 0.24 });
    b.part('head', loft([{ y: 0.37, rx: 0.208, rz: 0.208 }, { y: 0.43, rx: 0.206, rz: 0.206 }], { n: 12 }), { c: '#8d3f38', v: 0.1 }); b.part('head', join(...[0.4, 0.75, 1.1].map((a) => horn([[Math.sin(a) * 0.2, 0.4, Math.cos(a) * 0.2], [Math.sin(a) * 0.24, 0.54, Math.cos(a) * 0.24], [Math.sin(a + 0.2) * 0.26, 0.68, Math.cos(a + 0.2) * 0.26]], 0.026, 4))), STRAW);
    b.part('flame', loft([{ y: 0, r: 0.04 }, { y: 0.06, r: 0.05 }, { y: 0.16, r: 0.002 }], { n: 5 }), lit);
    b.part('chest', xf(burst(9, 0.12, 0.17, 0.022, 4), { p: [0, 0.34, 0.02] }), STRAW); b.sides((s, n) => b.part(`fore${n}`, xf(burst(8, 0.07, 0.14, 0.02, s + 6), { p: [0, -0.2, 0] }), STRAW));
    // The ledger, and the keys to doors he has not been let in by.
    b.part('hips', xf(block(0.16, 0.2, 0.06, { bev: 0.012 }), { p: [0.23, -0.06, 0.05], r: [0, 1.3, 0.1] }), { c: '#6d2f2c', v: 0.08 }); b.part('hips', xf(block(0.15, 0.18, 0.045), { p: [0.236, -0.06, 0.05], r: [0, 1.3, 0.1] }), { c: PAL.cream, line: 0 });
    // Scythe.
    b.part('handR', toGrip(tube([[0.02, -0.8, 0], [-0.02, -0.3, 0], [0.02, 0.3, 0], [0.0, 0.9, 0], [0.03, 1.12, 0]], [0.024, 0.028, 0.028, 0.026, 0.03], 6)), { c: PAL.wood, v: 0.12 });
    b.part('handR', toGrip(join(tube([[0, 0.12, 0], [0.12, 0.14, 0.02]], [0.02, 0.022], 5), loft([{ y: 1.04, r: 0.04 }, { y: 1.14, r: 0.042 }], { n: 6 }))), { c: PAL.steelDark, v: 0.08, top: 0.2 });
    b.part('handR', toGrip(warp(xf(blade([{ y: 0, l: 0.05, r: 0.05, t: 0.016 }, { y: 0.25, l: 0.07, r: 0.05, t: 0.014 }, { y: 0.6, l: 0.065, r: 0.03, t: 0.012 }, { y: 0.98, l: 0.0, r: 0.012, t: 0.003 }]), { r: [0, 0, Math.PI / 2], p: [0.03, 1.1, 0] }), (x, y, z) => [x, y + 0.02 - 0.34 * (x < 0 ? x * x : 0), z])), { c: (f) => (isBladeEdge(f.g) ? PAL.cream : '#77757a'), v: 0.06, top: 0.12 });
    void chain;
  },
};
