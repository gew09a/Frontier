import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { blade, block, cloth, isBladeEdge, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { dualBladeAnims } from '../../clips/dual.ts';
import { withPosture } from '../../clips/folk.ts';
import { spearAnims } from '../../clips/monsters/reach.ts';
import { staffAnims } from '../../clips/staff.ts';
import { belt, castGlow, limb } from '../../parts.ts';
import { cowl } from '../costume.ts';
import { ring } from '../giants/kit.ts';
import { folk } from '../npcs.ts';
import { COAT_BONES, coatSkirts, coatTop, fringe, personRig, strip, without } from './kit.ts';

/**
 * The Unlit. They hold that every flame is a theft and go about returning it. Each wears the first
 * lantern he put out, over the head, with nothing in it but himself. The wood they were given for
 * their trouble has not seen a morning since.
 */
const FOE = { rim: '#c9c4ff', rimStrength: 0.85, headScale: 1.08, glows: [] as string[] };
const TIN: Paint = { c: (f) => (f.g % 7 === 0 ? '#5f5a44' : f.g % 7 === 3 ? '#a8965e' : '#877a4e'), v: 0.12, top: 0.26 }, DUSK = '#3b3a4c', NIGHT = '#262433', ASH: Paint = { c: '#8d8894', v: 0.09 }, PALE: Paint = { c: '#cfc8ff', glow: 0.9, line: 0, v: 0 };

/** A street lantern to be worn: sill, posts, low roof with a vent and a ring to hang it by. `w` is half its width. */
const lantern = (w: number, y0: number, y1: number, n = 6): Poly => join(
  loft([{ y: y0 - 0.03, r: w * 1.02 }, { y: y0, r: w * 1.12 }, { y: y0 + 0.03, r: w * 1.04 }], { n }),
  ...Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + Math.PI / n; return tube([[Math.sin(a) * w * 1.02, y0, Math.cos(a) * w * 1.02], [Math.sin(a) * w * 1.1, y1, Math.cos(a) * w * 1.1]], [0.016, 0.016], 4); }),
  loft([{ y: y1 - 0.02, r: w * 1.18 }, { y: y1 + 0.02, r: w * 1.42 }, { y: y1 + 0.05, r: w * 1.36 }, { y: y1 + 0.13, r: w * 0.62 }, { y: y1 + 0.15, r: w * 0.44 }, { y: y1 + 0.2, r: w * 0.42 }, { y: y1 + 0.215, r: w * 0.56 }, { y: y1 + 0.24, r: w * 0.3 }], { n }),
  xf(ring(0.045, 0.045, 0.012, 8, 4), { p: [0, y1 + 0.28, 0], r: [Math.PI / 2, 0, 0] }),
);
/** Its panes, smoked on the inside. */
const panes = (w: number, y0: number, y1: number, n = 6): Poly => loft([{ y: y0, r: w * 0.98 }, { y: y1, r: w * 1.05 }], { n, capTop: false, capBot: false });
const SOOT: Paint = { c: (f) => (f.g % 3 ? '#1b1924' : '#252231'), v: 0.06, top: 0.05 };
/** Stubs, and the wax that ran before somebody stopped it. */
const stubs = (b: Body, bone: string, list: readonly V3[], seed = 1): void => {
  const r = mulberry32(seed), h = list.map(() => 0.06 + r() * 0.08);
  b.part(bone, join(...list.flatMap((p, i) => [loft([{ y: -0.01, r: 0.036, }, { y: h[i]!, r: 0.028 }], { n: 6 }), tube([[0.028, h[i]!, 0], [0.036, h[i]! * 0.4, 0.01], [0.034, -0.05, 0.01]], [0.008, 0.012, 0.014], 4)].map((q) => xf(q, { p })))), { c: '#d8d0bb', v: 0.07, top: 0.14 });
  b.part(bone, join(...list.map((p, i) => tube([[p[0], p[1] + h[i]! - 0.005, p[2]], [p[0] + 0.006, p[1] + h[i]! + 0.03, p[2]]], [0.006, 0.004], 3))), { c: '#15121c', line: 0, v: 0 });
};

const THRALL_RIG = personRig([strip('knot', 'head', [0, 1.62, -0.17], { stiff: 22, back: 0.2, flutter: 2 }), strip('chain', 'foreL', [0.25, 0.94, 0], { stiff: 20, flutter: 0.6 })]);
export const cultThrall: CharacterDefinition = {
  ...FOE, rig: THRALL_RIG, height: 2.08, radius: 0.5, muzzle: { bone: 'handR', at: [0, 0, 1.2] },
  anim: withPosture(THRALL_RIG, spearAnims(THRALL_RIG, { hunch: 0.2, sway: 2 }), { spRx: 0.24, chRx: 0.14, hdRx: 0.1, hdRz: 0.12, ry: -0.05 }, { spRx: 0.26, chRx: 0.12, hdRx: -0.16, hdRz: 0.1, rx: -0.36, ry: -0.02, rz: 0.0, rh: 0.34, rp: -0.12 }, { stride: 0.86, lift: 0.8, bob: 0.08, sway: 2 }),
  build(b) {
    folk(b, { tunic: '#6a6470', trim: '#4a4654', sleeve: '#77707c', legs: '#4c4854', skin: '#b39a8c', hair: '#4a4248', boots: '#3a343c', long: 0.52, bareHead: true });
    // Ash rubbed into the cloth, a rope, bare hands.
    b.part('chest', cowl(0.08), { c: DUSK, v: 0.1 }); b.part('chest', fringe(12, 0.14, [0.3, 0.22], 0.2, 0.045, { flare: 0.02, seed: 3, rag: 0.9 }), { c: DUSK, v: 0.1 });
    b.part('skirtF', fringe(7, -0.42, [0.16, 0.06], 0.24, 0.05, { from: -1.4, to: 1.4, flare: 0.02, seed: 5, rag: 1 }), { c: '#4a4654', v: 0.1 }); b.part('skirtB', fringe(7, -0.44, [0.16, 0.06], 0.24, 0.05, { from: 1.7, to: 4.5, flare: 0.02, seed: 6, rag: 1 }), { c: '#4a4654', v: 0.1 });
    // The glass has gone out of his. He was told that was an honour.
    b.part('head', lantern(0.205, -0.02, 0.37), TIN);
    // Blindfold, and soot where the eyes would be.
    b.part('head', loft([{ y: 0.145, rx: 0.155, rz: 0.166, z: 0.004 }, { y: 0.235, rx: 0.158, rz: 0.168, z: 0.002 }], { n: 10 }), { c: '#d6cfc2', v: 0.06 }); b.part('head', join(...[-1, 1].map((s) => join(xf(rock(mulberry32(3), 0.036, { detail: 0, cuts: 0, squash: [1, 1.1, 0.3] }), { p: [s * 0.062, 0.19, 0.162], r: [0, s * 0.35, 0] }), xf(block(0.012, 0.11, 0.008), { p: [s * 0.068, 0.12, 0.158], r: [0, s * 0.35, 0] })))), { c: '#1d1a24', line: 0, v: 0 });
    b.part('knot', join(...[-0.03, 0.03].map((x, i) => xf(cloth({ w0: 0.05, w1: 0.07, len: 0.3 - i * 0.07, cols: 1, rows: 3, thick: 0.012, hem: (u) => 0.04 * u }), { p: [x, 0.02, 0], r: [0, Math.PI, x * 6] }))), { c: '#d6cfc2', v: 0.06 });
    b.sides((s, n) => { b.part(`fore${n}`, loft([{ y: -0.24, r: 0.072 }, { y: -0.17, r: 0.075 }], { n: 7 }), { c: '#55505a', v: 0.1, top: 0.24 }); if (s < 0) b.part('foreR', join(...[0, 1, 2].map((i) => loft([{ y: -0.15 + i * 0.045, r: 0.062, tx: 0.2 }, { y: -0.12 + i * 0.045, r: 0.063, tx: 0.2 }], { n: 7 }))), ASH); });
    b.part('chain', join(...[0, 1, 2, 3].map((i) => xf(ring(0.022, 0.034, 0.009, 6, 4), { p: [0.05, -0.02 - i * 0.055, 0], r: [1.57, i * 1.57, 0] }))), { c: '#55505a', v: 0.1, top: 0.24 });
    // Lamplighter's pole, used the other way: hook for the bracket, cone for the flame.
    b.part('handR', toGrip(loft([{ y: -0.7, r: 0.022 }, { y: 1.2, r: 0.024 }], { n: 6 })), { c: PAL.woodDark, v: 0.1 });
    b.part('handR', toGrip(join(tube([[0, 1.18, 0], [0.02, 1.36, 0], [-0.08, 1.46, 0], [-0.2, 1.4, 0], [-0.22, 1.26, 0]], [0.026, 0.028, 0.028, 0.024, 0.003], 5), xf(loft([{ y: -0.12, r: 0.09 }, { y: -0.1, r: 0.082 }, { y: 0.06, r: 0.01 }], { n: 8 }), { p: [0.12, 1.32, 0] }), tube([[0.0, 1.3, 0], [0.08, 1.4, 0], [0.12, 1.37, 0]], [0.014, 0.014, 0.012], 4), hornTip())), TIN);
    stubs(b, 'chest', [[0.2, 0.29, 0.02], [0.27, 0.25, -0.02], [-0.22, 0.28, -0.03]], 4);
  },
};
function hornTip(): Poly { return loft([{ y: 1.2, r: 0.03 }, { y: 1.3, rx: 0.045, rz: 0.012 }, { y: 1.62, r: 0.002 }], { n: 4 }); }

const BLADE_RIG = personRig([...COAT_BONES, strip('veil', 'head', [0, 1.5, -0.2], { stiff: 24, back: 0.12, flutter: 1.6 })]);
export const cultBlade: CharacterDefinition = {
  ...FOE, rig: BLADE_RIG, height: 2.12, radius: 0.5, muzzle: { bone: 'handR', at: [0, 0, 0.6] },
  anim: withPosture(BLADE_RIG, dualBladeAnims(BLADE_RIG, { sp: 0.18, ch: 0.08, hd: -0.2, crouch: 0.1 }), { rx: -0.12, ry: 0.1, rz: 0.36, rh: 1.1, rp: -1.1, re: 0.7, lx: 0.12, ly: 0.06, lz: 0.4, lh: -1.1, lp: -1.1, le: 0.7, spRx: 0, chRx: 0, hdRx: 0.12, hipY: 0 }, { spRx: 0.18, chRx: 0.08, hdRx: -0.2, hipY: -0.1, rx: -0.42, ry: 0.12, rz: 0.36, rh: 0.6, rp: -0.9, lx: 0.4, ly: -0.04, lz: 0.44, lh: -0.5, lp: -0.3 }, { stride: 1.08 }),
  build(b) {
    const c: Paint = { c: DUSK, v: 0.1 }, lining = '#5b2f52';
    folk(without(b, 'head'), { tunic: '#4c4a5e', trim: NIGHT, sleeve: DUSK, legs: '#2f2d3c', skin: '#c2b2ae', hair: '#1e1a24', boots: '#26222c', long: 0.12, bareHead: true });
    coatTop(b, c, { c: NIGHT, v: 0.08 }, { collarH: 0.44, open: 0.3 }); coatSkirts(b, 0.82, { v: 0.1, c: (f) => (f.nz < 0 && f.g % 2 ? lining : DUSK) }, { hem: 0.05 });
    belt(b, 'hips', 0.09, 0.212, 0.176, 0.07, { c: '#2a2530' }, TIN); b.part('chest', join(...[0.02, 0.1, 0.18].map((y) => xf(block(0.2, 0.02, 0.012), { p: [0, y, 0.19 - y * 0.03] }))), TIN);
    // Smoked glass on all sides. A crack in the front pane is all he needs to see by, and all you see of him.
    b.part('head', lantern(0.2, -0.03, 0.34), TIN); b.part('head', panes(0.2, -0.02, 0.35), SOOT); b.part('head', join(tube([[-0.11, 0.24, 0.168], [-0.04, 0.17, 0.176], [0.02, 0.2, 0.177], [0.1, 0.13, 0.17]], [0.004, 0.012, 0.01, 0.003], 4), tube([[0.02, 0.2, 0.177], [0.05, 0.27, 0.176]], [0.007, 0.002], 4)), PALE);
    b.part('veil', xf(cloth({ w0: 0.26, w1: 0.34, len: 0.42, cols: 4, rows: 4, thick: 0.014, curl: 0.09, pleat: 0.012, hem: (u) => 0.06 * Math.sin(u * 7) }), { r: [0, Math.PI, 0] }), { c: NIGHT, v: 0.09 });
    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.29, 0.094, 0.078), c); b.part(`fore${n}`, loft([{ y: -0.24, r: 0.07 }, { y: -0.02, r: 0.076 }, { y: 0.03, r: 0.06 }], { n: 8 }), { c: '#2a2530', v: 0.08 }); b.part(`fore${n}`, join(...[-0.2, -0.12, -0.04].map((y) => loft([{ y: y - 0.014, r: 0.077 }, { y: y + 0.014, r: 0.078 }], { n: 8 }))), TIN);
      b.part(`pad${n}`, b.mir(s, xf(loft([{ y: -0.12, rx: 0.13, rz: 0.15, sq: 0.2 }, { y: 0.0, rx: 0.12, rz: 0.14, sq: 0.2 }, { y: 0.16, rx: 0.02, rz: 0.03 }], { n: 7 }), { p: [0.04, 0.03, 0], r: [0, 0, -0.55] })), TIN);
      // One half of a pair of shears each: the ring stays on the thumb.
      b.part(`hand${n}`, toGrip(warp(blade([{ y: 0.05, l: 0.02, r: 0.036, t: 0.016 }, { y: 0.2, l: 0.03, r: 0.044, t: 0.016 }, { y: 0.55, l: 0.02, r: 0.05, t: 0.012 }, { y: 0.86, l: 0.0, r: 0.012, t: 0.002 }]), (x, y, z) => [x * s - s * 0.05 * Math.sin(y * 3.4), y, z])), { c: (f) => (isBladeEdge(f.g) ? '#dcd8ea' : '#6d6a7c'), v: 0.06, top: 0.1 });
      b.part(`hand${n}`, toGrip(join(xf(ring(0.07, 0.085, 0.018, 9, 4), { p: [s * 0.05, -0.16, 0], r: [1.57, 0, 0] }), tube([[s * 0.02, -0.08, 0], [0, 0.0, 0], [0, 0.08, 0]], [0.02, 0.022, 0.024], 5), xf(loft([{ y: -0.02, r: 0.03 }, { y: 0.02, r: 0.03 }], { n: 7 }), { p: [0, 0.13, 0], r: [1.57, 0, 0] }))), TIN);
    });
  },
};

const VOICE_RIG = personRig([
  strip('veilB', 'head', [0, 1.72, -0.2], { stiff: 24, back: 0.06, flutter: 1.2, max: 0.7 }), strip('stoleR', 'chest', [-0.13, 1.28, 0.2], { stiff: 26, back: -0.05, flutter: 1 }), strip('stoleL', 'chest', [0.13, 1.28, 0.2], { stiff: 26, back: -0.05, flutter: 1 }),
  { name: 'dark', parent: 'handR', pos: [-0.25, 0.44, 1.1], drive: { k: 'hang', stiff: 26, swing: 0.3 } }, { name: 'hole', parent: 'dark', pos: [-0.25, 0.24, 1.1], drive: { k: 'pulse', amount: 0.14, rate: 1.7 } }, { name: 'glowD', parent: 'dark', pos: [-0.25, 0.24, 1.1], drive: { k: 'glow' } },
  ...[0, 1, 2].map((i) => ({ name: `mote${i}`, parent: 'dark', pos: [-0.25 + Math.sin(i * 2.1) * 0.24, 0.24 + i * 0.06 - 0.06, 1.1 + Math.cos(i * 2.1) * 0.24] as V3, drive: { k: 'orbit', rate: 1.6 + i * 0.4, bob: 0.04 } as const })),
]);
/** Speaks for the dark. It has asked for somebody better, but not out loud. */
export const cultVoice: CharacterDefinition = {
  ...FOE, rig: VOICE_RIG, height: 2.3, radius: 0.55, rim: '#cdbcff', rimStrength: 1.05, muzzle: { bone: 'dark', at: [0, -0.2, 0] }, glows: ['glowD', 'glowL'], castTint: '#b9a2ff',
  anim: withPosture(VOICE_RIG, staffAnims(VOICE_RIG), { spRx: 0, hdRx: 0.06, rx: -0.42, ry: 0.0, rz: 0.3, rp: -1.52, lx: 0.1, ly: 0.02, lz: 0.4, lh: -0.6, lp: -0.6, le: 0.5 }, { hdRx: 0, rz: 0.34 }, { stride: 0.8, bob: 0.035, sway: 0.6, lean: 0.12 }),
  build(b) {
    const robe: Paint = { v: 0.1, c: (f) => (f.y < -0.55 ? '#4d4763' : f.g % 6 === 0 ? '#433f58' : DUSK) };
    folk(without(b, 'head'), { tunic: DUSK, trim: NIGHT, sleeve: DUSK, legs: NIGHT, skin: '#b7aeb8', hair: '#1e1a24', boots: NIGHT, long: 0.1, bareHead: true });
    const F = b.bone('skirtF'), K = b.bone('skirtB'), h = b.bone('hips');
    b.part('hips', warp(loft([{ y: -0.84, rx: 0.4, rz: 0.4 }, { y: -0.5, rx: 0.32, rz: 0.31 }, { y: -0.15, rx: 0.25, rz: 0.22 }, { y: 0.12, rx: 0.2, rz: 0.17 }], { n: 16, capTop: false }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.06 * Math.sin(a * 8) * Math.min(1, -y + 0.1); return [x * k, y, z * k]; }), { ...robe, fade: [-0.9, 0.1, 0.72] }, (_x, y, z) => { const t = Math.min(1, Math.max(0, (0.02 - y) / 0.35)), f = Math.min(1, Math.max(0, 0.5 + z * 3)); return [[h, 1 - t], [F, t * f], [K, t * (1 - f)]]; });
    b.part('chest', loft([{ y: 0.0, rx: 0.34, rz: 0.25 }, { y: 0.16, rx: 0.3, rz: 0.22 }, { y: 0.3, rx: 0.17, rz: 0.16 }, { y: 0.37, rx: 0.12, rz: 0.12 }], { n: 12 }), { c: NIGHT, v: 0.09 }); b.part('chest', loft([{ y: -0.015, rx: 0.352, rz: 0.262 }, { y: 0.02, rx: 0.348, rz: 0.258 }], { n: 12 }), TIN);
    belt(b, 'hips', 0.1, 0.208, 0.18, 0.06, { c: '#5b2f52' });
    for (const [n, s] of [['stoleR', -1], ['stoleL', 1]] as const) { b.part(n, cloth({ w0: 0.1, w1: 0.12, len: 0.86, cols: 2, rows: 6, thick: 0.014, hem: (u) => 0.05 * u * s }), { v: 0.08, c: (f) => (Math.floor(f.g / 4) === 5 ? '#a8965e' : '#5b2f52') }); b.part(n, join(...[-0.22, -0.42, -0.62].map((y) => join(xf(loft([{ y: -0.04, r: 0.03 }, { y: 0.05, r: 0.002 }], { n: 6 }), { p: [0, y, 0.012] })))), TIN); }
    // The chandelier of the last chapel in the wood, with the chapel's lantern hung inside it. Nobody has ever described the face.
    b.part('head', lantern(0.215, -0.03, 0.36), TIN); b.part('head', panes(0.215, -0.02, 0.37), SOOT); b.part('head', join(...[-1, 1].map((s) => xf(block(0.052, 0.012, 0.012), { p: [s * 0.075, 0.2, 0.196], r: [0, 0, s * 0.16] }))), PALE);
    const R = 0.47, spots = Array.from({ length: 8 }, (_, i): V3 => { const a = (i / 8) * Math.PI * 2 + 0.39; return [Math.sin(a) * R, 0.36, Math.cos(a) * R]; });
    b.part('head', join(ring(R, R, 0.026, 16, 5, [0, 0.33, 0]), ring(R * 0.93, R * 0.93, 0.014, 16, 4, [0, 0.29, 0]), ...spots.map(([x, y, z]) => xf(loft([{ y: -0.03, r: 0.02 }, { y: 0, r: 0.05 }, { y: 0.012, r: 0.05 }], { n: 6 }), { p: [x, y, z] })), ...[0, 1, 2, 3].map((i) => { const a = i * 1.571 + 0.785; return tube([[Math.sin(a) * R, 0.35, Math.cos(a) * R], [Math.sin(a) * R * 0.5, 0.5, Math.cos(a) * R * 0.5], [Math.sin(a) * 0.05, 0.6, Math.cos(a) * 0.05]], [0.011, 0.011, 0.011], 4); })), TIN); stubs(b, 'head', spots, 12);
    // Behind him, from ring to waist: the veil that used to hang before the altar.
    const veil = (len: number): Poly => loft([{ y: -len, rx: R * 1.1, rz: R * 1.05 }, { y: -len * 0.5, rx: R * 0.98, rz: R * 0.98 }, { y: 0.0, rx: R * 0.99, rz: R * 0.99 }], { n: 9, arc: [Math.PI - 1.15, Math.PI + 1.15], thick: 0.012 });
    b.part('veilB', xf(warp(veil(0.92), (x, y, z) => [x, y - (y < -0.7 ? 0.08 * Math.cos(x * 20) : 0), z]), { p: [0, 0.05, 0.2] }), { v: 0.08, c: (f) => (f.y < -0.6 ? '#6c6484' : '#403c54') });
    stubs(b, 'chest', [[0.3, 0.12, 0.02], [0.24, 0.2, 0.07], [0.25, 0.18, -0.08], [-0.3, 0.12, 0.0], [-0.24, 0.2, 0.06], [-0.24, 0.19, -0.08]], 9);
    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.29, 0.092, 0.084), { c: DUSK, v: 0.1 }); b.part(`fore${n}`, warp(loft([{ y: -0.25, rx: 0.11, rz: 0.18, z: -0.05, tz: 0.5 }, { y: -0.1, rx: 0.095, rz: 0.12, z: -0.02 }, { y: 0.03, rx: 0.076, rz: 0.076 }], { n: 9 }), (x, y, z) => [x, y - (z < -0.1 && y < -0.1 ? 0.2 : 0), z]), { c: (f) => (f.ny < -0.7 ? '#14121b' : f.y < -0.24 ? '#5b2f52' : DUSK), v: 0.1 });
      castGlow(b, `glow${n}`, 0.09, [0, 0.02, 0.1]); void s;
    });
    // Staff with an arm, and on the arm a lantern that gives nothing back.
    b.part('handR', toGrip(join(loft([{ y: -0.92, r: 0.022 }, { y: 0.9, r: 0.026 }, { y: 1.3, r: 0.018 }], { n: 6 }), xf(ring(0.06, 0.06, 0.014, 9, 4), { p: [0, 1.36, 0], r: [1.57, 0, 0] }), tube([[0, 0.96, 0], [0.0, 1.12, 0.1], [0, 1.12, 0.24], [0.0, 1.06, 0.3]], [0.018, 0.02, 0.018, 0.012], 5))), { c: '#38313c', v: 0.1, top: 0.24 });
    b.part('dark', join(tube([[0, 0.06, 0], [0, -0.04, 0]], [0.01, 0.01], 4), loft([{ y: -0.1, r: 0.13 }, { y: -0.03, r: 0.03 }], { n: 7 }), loft([{ y: -0.36, r: 0.12 }, { y: -0.32, r: 0.13 }], { n: 7 }), ...[0, 1, 2, 3].map((i) => tube([[Math.sin(i * 1.57 + 0.4) * 0.12, -0.33, Math.cos(i * 1.57 + 0.4) * 0.12], [Math.sin(i * 1.57 + 0.4) * 0.14, -0.21, Math.cos(i * 1.57 + 0.4) * 0.14], [Math.sin(i * 1.57 + 0.4) * 0.115, -0.09, Math.cos(i * 1.57 + 0.4) * 0.115]], [0.012, 0.014, 0.012], 4))), TIN);
    b.part('hole', xf(rock(mulberry32(3), 0.085, { detail: 1, cuts: 0, rough: 0.03 }), {}), { c: '#07060c', line: 0, v: 0, top: 0 }); b.part('hole', xf(ring(0.105, 0.105, 0.01, 11, 4), { r: [1.3, 0.3, 0] }), { c: '#b9a2ff', glow: 0.95, line: 0, v: 0 });
    for (let i = 0; i < 3; i++) b.part(`mote${i}`, xf(rock(mulberry32(i), 0.018, { detail: 0, cuts: 0 }), {}), { c: '#ffe3a0', glow: 1, line: 0, v: 0 });
    castGlow(b, 'glowD', 0.15);
  },
};
