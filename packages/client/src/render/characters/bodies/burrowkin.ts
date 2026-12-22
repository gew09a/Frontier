import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { toGrip, type Body, type CharacterDefinition } from '../body.ts';
import { chandlerAnims, diggerAnims, tosserAnims } from '../clips/vermin.ts';
import { castGlow, fist, horn, limb } from '../parts.ts';
import type { ExtraBone, RigSpec } from '../rig.ts';
import { trunk, tufts } from './beast-kit.ts';

/**
 * Burrowkin: star-nosed, nearly blind, and in love with the one thing that lets them see at all.
 * They wear their candles until there is nothing left to stand them on. Wax runs down every one of
 * them; that, the pink star of the nose and a flame a hand above the head is the whole recipe.
 */
const FUR = '#63545a', FUR_DARK = '#443a41', PINK = '#b06f6c', WAX: Paint = { c: '#d8c9a2', v: 0.06, top: 0.16 };

const candle = (name: string, pos: V3): ExtraBone => ({ name, parent: 'head', pos, drive: { k: 'fire', dies: true } });
const SMALL: RigSpec = {
  hipY: 0.42, hipW: 0.14, thigh: 0.17, shin: 0.15, ankle: 0.09, toe: 0.15, heel: 0.06,
  spineY: 0.52, chestY: 0.72, neckY: 1.0, neckZ: 0.1, shoulderX: 0.25, shoulderY: 0.95, upperArm: 0.27, foreArm: 0.27,
  extras: [
    { name: 'skirtF', parent: 'hips', pos: [0, 0.46, 0.19], drive: { k: 'skirt', face: 'F', amount: 0.7 } }, { name: 'skirtB', parent: 'hips', pos: [0, 0.46, -0.18], drive: { k: 'skirt', face: 'B', amount: 0.7 } },
    { name: 'jaw', parent: 'head', pos: [0, 1.05, 0.14], drive: { k: 'jaw' } }, { name: 'nose', parent: 'head', pos: [0, 1.12, 0.38], drive: { k: 'twitch', amount: 0.3, rate: 3.1 } },
    candle('flame', [0.015, 1.5, 0.1]),
    { name: 'held', parent: 'handL', pos: [0.13, 0.41, 0.2], drive: { k: 'hang', stiff: 80, swing: 0 } }, { name: 'keg', parent: 'held', pos: [0.13, 0.41, 0.2], drive: { k: 'prop' } }, { name: 'rock', parent: 'handR', pos: [-0.25, 0.41, 0.06], drive: { k: 'prop', alt: true } },
    { name: 'fuse', parent: 'keg', pos: [0.13, 0.73, 0.2], drive: { k: 'fire' } },
  ],
};

export const flame = (k: number): Poly => loft([{ y: -0.015 * k, r: 0.01 * k }, { y: 0.02 * k, r: 0.032 * k }, { y: 0.055 * k, r: 0.034 * k }, { y: 0.1 * k, r: 0.018 * k, x: 0.004 * k }, { y: 0.16 * k, r: 0.001, x: -0.004 * k }], { n: 6 });
/** Pale at the wick, amber at the tip. `size` as given to flame(). */
export const flamePaint = (size: number, axis: 'y' | 'z' = 'y'): Paint => ({ c: (f) => { const h = f[axis] / size; return h < 0.045 ? '#fff0c4' : h < 0.085 ? '#ffd27a' : '#ff9a3c'; }, glow: 1, v: 0, top: 0, line: 0 });
/** A candle stub with its puddle and a few runs down whatever it was stuck to. */
export function stub(r: number, h: number, seed: number): Poly {
  const g = mulberry32(seed), runs = Array.from({ length: 4 }, (_, i) => { const a = i * 1.57 + g(), l = 0.03 + g() * 0.07, x = Math.sin(a), z = Math.cos(a); return tube([[x * r * 0.9, h * 0.8, z * r * 0.9], [x * r * 1.25, h * 0.2, z * r * 1.25], [x * r * 1.7, -l, z * r * 1.7]], [r * 0.18, r * 0.28, r * 0.24], 4); });
  return join(loft([{ y: -0.02, r: r * 1.7 }, { y: 0.02, r: r * 1.25 }, { y: h * 0.5, r: r * 0.96 }, { y: h, r }], { n: 7 }), ...runs);
}

/** Powder keg with its hoops, standing on y=0. */
export function kegPolys(r: number, h: number): { wood: Poly; iron: Poly; cord: Poly } {
  return {
    wood: loft([{ y: 0, r: r * 0.8 }, { y: h * 0.25, r: r * 0.97 }, { y: h * 0.5, r }, { y: h * 0.75, r: r * 0.97 }, { y: h, r: r * 0.8 }], { n: 9 }),
    iron: join(...[0.14, 0.4, 0.62, 0.87].map((t) => { const k = r * (1.04 - 0.62 * (t - 0.5) ** 2 * 1.2); return loft([{ y: h * t - 0.016, r: k }, { y: h * t + 0.016, r: k }], { n: 9 }); })),
    cord: tube([[0, h - 0.01, 0], [0.01, h + 0.05, 0.01], [-0.012, h + 0.1, 0], [0, h + 0.15, 0]], [0.013, 0.012, 0.011, 0.01], 5),
  };
}

interface Kin { vest: string; trim: string }
function kin(b: Body, o: Kin): void {
  const fur: Paint = { c: FUR, v: 0.12, top: 0.22 }, dark: Paint = { c: FUR_DARK, v: 0.1 }, claw: Paint = { c: '#cbb99a', v: 0.06, top: 0.2 }, pink: Paint = { c: PINK, v: 0.06 }, vest: Paint = { c: o.vest, v: 0.1 };
  b.part('hips', loft([{ y: -0.12, rx: 0.13, rz: 0.13 }, { y: 0, rx: 0.21, rz: 0.19 }, { y: 0.12, rx: 0.22, rz: 0.2 }], { n: 9 }), dark);
  // A sack of a body, widest at the belt.
  b.part('spine', loft([{ y: -0.06, rx: 0.22, rz: 0.2, z: 0.02 }, { y: 0.08, rx: 0.235, rz: 0.215, z: 0.03 }, { y: 0.22, rx: 0.225, rz: 0.195, z: 0.01 }], { n: 10 }), vest);
  b.part('chest', loft([{ y: -0.04, rx: 0.225, rz: 0.195, z: 0.01 }, { y: 0.12, rx: 0.235, rz: 0.19 }, { y: 0.24, rx: 0.17, rz: 0.15, z: 0.02 }, { y: 0.3, rx: 0.1, rz: 0.11, z: 0.05 }], { n: 10 }), { v: 0.11, c: (f) => (Math.abs(f.x) < 0.1 && f.nz > 0.2 ? FUR : o.vest) });
  b.part('spine', loft([{ y: -0.055, rx: 0.232, rz: 0.212, z: 0.02 }, { y: 0.0, rx: 0.24, rz: 0.22, z: 0.02 }], { n: 10 }), { c: '#6b5a40', v: 0.1 });
  b.part('skirtF', cloth({ w0: 0.28, w1: 0.26, len: 0.24, cols: 4, rows: 3, thick: 0.02, curl: 0.05, hem: (u) => 0.05 * Math.sin(u * 9) }), { c: o.trim, v: 0.12, fade: [-0.3, 0, 0.7] });
  b.part('skirtB', xf(cloth({ w0: 0.32, w1: 0.32, len: 0.26, cols: 4, rows: 3, thick: 0.02, curl: 0.06, hem: (u) => 0.06 * Math.sin(u * 8 + 1) }), { r: [0, Math.PI, 0] }), { c: o.vest, v: 0.12, fade: [-0.3, 0, 0.7] });
  // Patches, badly sewn.
  b.part('spine', xf(warp(block(0.1, 0.1, 0.014), (x, y, z) => [x, y, z - x * x * 1.8]), { p: [0.1, 0.1, 0.235], r: [0, 0.4, 0.2] }), { c: o.trim, v: 0.1, line: 0.5 });

  // Head: a cone with whiskers. No forehead, no chin, no manners.
  b.part('head', trunk([{ z: -0.13, y: 0.07, w: 0.1, h: 0.11 }, { z: -0.02, y: 0.1, w: 0.165, h: 0.16 }, { z: 0.1, y: 0.1, w: 0.145, h: 0.135 }, { z: 0.2, y: 0.095, w: 0.085, h: 0.085 }, { z: 0.27, y: 0.1, w: 0.05, h: 0.052 }], 9), fur);
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); b.part('nose', horn([[s * 0.02, c * 0.02, 0], [s * 0.055, c * 0.055, 0.03], [s * 0.085, c * 0.085, 0.045 + (i % 2) * 0.02]], 0.018, 4), pink); }
  b.part('nose', xf(rock(mulberry32(4), 0.042, { detail: 0, cuts: 0 }), {}), pink);
  for (const s of [-1, 1]) {
    // Eyes: seeds, sunk, with a gleam in them from the candle above.
    b.part('head', xf(block(0.03, 0.022, 0.018), { p: [s * 0.088, 0.15, 0.155], r: [0, s * 0.6, s * 0.35] }), { c: '#ffcf8a', glow: 0.85, v: 0, line: 0 });
    b.part('head', xf(block(0.075, 0.026, 0.04, { bev: 0.008 }), { p: [s * 0.086, 0.178, 0.14], r: [0.3, s * 0.5, s * 0.4] }), dark);
    b.part('head', xf(loft([{ y: -0.01, rx: 0.03, rz: 0.02 }, { y: 0.04, rx: 0.045, rz: 0.015 }, { y: 0.075, rx: 0.02, rz: 0.01 }], { n: 6 }), { p: [s * 0.14, 0.18, -0.02], r: [0.1, s * 0.5, -s * 0.9] }), pink);
    b.part('head', join(...[0, 1].map((i) => tube([[s * 0.05, 0.07 - i * 0.03, 0.22], [s * 0.16, 0.06 - i * 0.05, 0.24], [s * 0.25, 0.08 - i * 0.07, 0.2]], [0.006, 0.005, 0.001], 3))), { c: '#a89a86', line: 0.3 });
  }
  b.part('head', join(...[-1, 1].map((s) => xf(block(0.034, 0.075, 0.018, { bev: 0.006, tx: 0.8 }), { p: [s * 0.019, 0.02, 0.255], r: [-0.12, 0, 0] }))), { c: '#d9bf7c', v: 0.05 });
  b.part('jaw', xf(block(0.09, 0.03, 0.15, { bev: 0.01, tx: 0.8 }), { p: [0, -0.012, 0.04] }), dark);

  b.sides((s, n) => {
    b.part(`arm${n}`, limb(0.27, 0.085, 0.062), { c: o.vest, v: 0.1 });
    b.part(`fore${n}`, limb(0.27, 0.066, 0.075, { at: 0.7, bulge: 0.16 }), fur);
    b.part(`fore${n}`, loft([{ y: -0.24, r: 0.08 }, { y: -0.13, r: 0.083 }], { n: 7 }), { c: '#8d7d64', v: 0.12 });
    fist(b, s, n, 0.135, pink);
    // Spades for hands: five claws, and none of them clean.
    for (const x of [-0.05, 0, 0.05]) b.part(`hand${n}`, horn([[x, -0.06, 0.03], [x * 1.3, -0.12, 0.07], [x * 1.5, -0.17, 0.06]], 0.024, 4), claw);
    b.part(`leg${n}`, limb(0.17, 0.11, 0.085), dark);
    b.part(`shin${n}`, limb(0.15, 0.08, 0.06), fur);
    b.part(`foot${n}`, loft([{ y: -0.09, rx: 0.075, rz: 0.13, z: 0.05, sq: 0.4 }, { y: -0.03, rx: 0.07, rz: 0.1, z: 0.03, sq: 0.3 }, { y: 0.03, r: 0.055 }], { n: 7 }), pink);
    for (const x of [-0.04, 0, 0.04]) b.part(`foot${n}`, horn([[x, -0.06, 0.15], [x * 1.2, -0.055, 0.2], [x * 1.3, -0.085, 0.24]], 0.02, 4), claw);
    castGlow(b, `glow${n}`, 0.07);
  });
}

/** The candle, stuck to the crown of the head by itself. Wax has found the brows and one ear. */
function headCandle(b: Body): void {
  b.part('head', xf(stub(0.052, 0.2, 7), { p: [0.015, 0.265, 0.0] }), WAX);
  b.part('head', join(tube([[0.04, 0.26, 0.06], [0.07, 0.2, 0.13], [0.075, 0.12, 0.16]], [0.022, 0.026, 0.018], 5), tube([[-0.05, 0.26, 0.04], [-0.12, 0.18, 0.07], [-0.15, 0.09, 0.07]], [0.022, 0.026, 0.016], 5), tube([[0.0, 0.26, -0.06], [0.02, 0.18, -0.14], [0.01, 0.08, -0.15]], [0.024, 0.028, 0.016], 5)), WAX);
  b.part('head', tube([[0.015, 0.45, 0], [0.015, 0.5, 0]], [0.006, 0.005], 4), { c: '#2a2226', line: 0 });
  b.part('flame', flame(1.25), flamePaint(1.25));
}

const base = { rim: '#ffc27a', rimStrength: 0.9, glows: ['glowL'] };

export const burrowkin: CharacterDefinition = {
  ...base, rig: SMALL, anim: diggerAnims(SMALL), height: 1.62, muzzle: { bone: 'handL', at: [0, 0, 0.1] },
  build(b) {
    kin(b, { vest: '#705c46', trim: '#8c7550' }); headCandle(b);
    // Pick: a stolen shaft, a head forged by somebody who had only heard of picks.
    b.part('handR', toGrip(tube([[0, -0.44, 0], [0.012, -0.1, 0], [-0.01, 0.3, 0], [0.005, 0.62, 0]], [0.024, 0.028, 0.026, 0.03], 5)), { c: PAL.woodDark, v: 0.1 });
    b.part('handR', toGrip(tube([[-0.34, 0.45, 0], [-0.2, 0.56, 0], [0, 0.6, 0], [0.18, 0.57, 0], [0.3, 0.5, 0]], [0.003, 0.034, 0.046, 0.036, 0.016], 5)), { c: (f) => (Math.abs(f.x) > 0.24 ? '#a39a8d' : '#6d5f58'), v: 0.12, top: 0.24 });
    b.part('handR', toGrip(loft([{ y: 0.5, r: 0.042 }, { y: 0.56, r: 0.044 }], { n: 6 })), { c: '#8d7d64' });
    // Coil of rope and a tin cup at the belt.
    b.part('hips', xf(join(...[0, 1, 2].map((i) => xf(tube(Array.from({ length: 8 }, (_, j): V3 => { const a = (j / 7) * Math.PI * 2; return [Math.sin(a) * 0.075, Math.cos(a) * 0.085, i * 0.018]; }), Array(8).fill(0.013) as number[], 4), {}))), { p: [-0.21, 0.02, 0.08], r: [0, -1.2, 0] }), { c: '#9c8a63', v: 0.1, line: 0.6 });
    b.part('hips', xf(loft([{ y: -0.05, r: 0.035 }, { y: 0.04, r: 0.045 }], { n: 7 }), { p: [0.22, 0.0, 0.08], r: [0.3, 0, 0.2] }), { c: PAL.steelDark, top: 0.24 });
  },
};

export const fusetosser: CharacterDefinition = {
  ...base, rig: SMALL, anim: tosserAnims(SMALL), height: 1.62, rim: '#ffa860', muzzle: { bone: 'handR', at: [0, -0.05, 0.08] }, castMuzzle: { bone: 'keg', at: [0, 0.24, 0] },
  build(b) {
    kin(b, { vest: '#84463c', trim: '#4b3f45' }); headCandle(b);
    // Three more on his back, in a cradle of rope, two hands below a naked flame.
    const k = kegPolys(0.125, 0.3), at: { p: V3; r: V3 }[] = [{ p: [-0.13, 0.0, -0.3], r: [0.1, 0, 0.12] }, { p: [0.14, 0.02, -0.3], r: [0.1, 0, -0.1] }, { p: [0.0, 0.29, -0.31], r: [0.05, 0, 1.4] }];
    for (const [i, t] of at.entries()) { const q = i === 2 ? { ...t, p: [0.16, 0.36, -0.31] as V3 } : t; b.part('chest', xf(k.wood, q), { c: i === 1 ? '#7a5a3e' : '#694a38', v: 0.12, top: 0.16 }); b.part('chest', xf(k.iron, q), { c: PAL.steelDark, top: 0.2 }); b.part('chest', xf(k.cord, q), { c: PAL.creamShade, line: 0.5 }); }
    b.part('chest', join(...[-1, 1].map((s) => tube([[s * 0.12, 0.24, 0.13], [s * 0.18, 0.22, -0.1], [s * 0.2, 0.05, -0.36], [s * 0.1, -0.1, -0.3], [s * 0.18, -0.12, 0.0], [s * 0.13, 0.05, 0.19]], [0.016, 0.018, 0.016, 0.016, 0.016, 0.016], 4))), { c: '#9c8a63', v: 0.1, line: 0.6 });
    // Painted warning, for those who can read.
    b.part('chest', xf(block(0.09, 0.014, 0.014), { p: [-0.12, 0.17, -0.43], r: [0.1, 0, 0.8] }), { c: '#c9583c', line: 0 }); b.part('chest', xf(block(0.09, 0.014, 0.014), { p: [-0.12, 0.17, -0.43], r: [0.1, 0, -0.8] }), { c: '#c9583c', line: 0 });
    handful(b);
    // Fingers have been lost at this. One hand is mostly bandage.
    b.part('handL', loft([{ y: -0.09, r: 0.066 }, { y: 0.0, r: 0.082 }, { y: 0.09, r: 0.07 }], { n: 7 }), { c: '#b8a988', v: 0.1 });
  },
};

/** What the hands hold while throwing: a keg with a live fuse, or a plain rock. Both hidden until needed. */
function handful(b: Body, k = 1): void {
  const g = kegPolys(0.15 * k, 0.34 * k);
  for (const [poly, paint] of [[g.wood, { c: '#7a5a3e', v: 0.12, top: 0.16 }], [g.iron, { c: PAL.steelDark, top: 0.2 }], [g.cord, { c: PAL.creamShade, line: 0.5 }]] as const) b.part('keg', xf(poly, { p: [0, -0.17 * k, 0] }), paint);
  b.part('fuse', flame(1.6 * k), flamePaint(1.6 * k));
  b.part('rock', xf(rock(mulberry32(12), 0.12, { detail: 0, cuts: 4 }), { p: [0, 0, 0.06] }), { c: '#857a72', v: 0.14, top: 0.24 });
}

const HEAD_K = 1.5;
const LORD: RigSpec = {
  hipY: 0.6, hipW: 0.19, thigh: 0.26, shin: 0.22, ankle: 0.12, toe: 0.2, heel: 0.08,
  spineY: 0.74, chestY: 1.0, neckY: 1.36, neckZ: 0.16, shoulderX: 0.4, shoulderY: 1.3, upperArm: 0.36, foreArm: 0.35,
  extras: [
    { name: 'skirtF', parent: 'hips', pos: [0, 0.66, 0.27], drive: { k: 'skirt', face: 'F', amount: 0.7 } }, { name: 'skirtB', parent: 'hips', pos: [0, 0.66, -0.26], drive: { k: 'skirt', face: 'B', amount: 0.7 } },
    { name: 'jaw', parent: 'head', pos: [0, 1.42, 0.3], drive: { k: 'jaw' } }, { name: 'nose', parent: 'head', pos: [0, 1.52, 0.6], drive: { k: 'twitch', amount: 0.26, rate: 2.6 } },
    ...[0, 1, 2, 3, 4, 5, 6].map((i): ExtraBone => { const [x, y, z] = CROWN(i); return candle(`flame${i}`, [x * HEAD_K, 1.36 + (y + 0.035) * HEAD_K, 0.16 + z * HEAD_K]); }),
    { name: 'glim', parent: 'handR', pos: [-0.4, 0.59, 1.2], drive: { k: 'fire', dies: true } },
    { name: 'held', parent: 'handL', pos: [0.24, 0.59, 0.28], drive: { k: 'hang', stiff: 80, swing: 0 } }, { name: 'keg', parent: 'held', pos: [0.24, 0.59, 0.28], drive: { k: 'prop' } }, { name: 'rock', parent: 'handR', pos: [-0.4, 0.59, 0.1], drive: { k: 'prop', alt: true } }, { name: 'fuse', parent: 'keg', pos: [0.24, 1.01, 0.28], drive: { k: 'fire' } },
  ],
};

/** Seven candles, tallest in the middle: top of each wick, in the small head's own space. */
function CROWN(i: number): V3 { const a = (i - 3) * 0.52, h = 0.44 - Math.abs(i - 3) * 0.035 + (i % 2) * 0.03; return [Math.sin(a) * 0.15, h, Math.cos(a) * 0.06 - 0.05]; }

export const tallowick: CharacterDefinition = {
  ...base, rig: LORD, anim: chandlerAnims(LORD), height: 2.18, rim: '#ffb45e', rimStrength: 1.05, muzzle: { bone: 'handL', at: [0, 0, 0.14] }, castMuzzle: { bone: 'keg', at: [0, 0.3, 0] },
  build(body) {
    // The same people, one and a half times over and grown fat on it.
    const grow: Body = { ...body, get triangles() { return body.triangles; }, part(bone, poly, paint, w) { body.part(bone, xf(poly, { s: bone === 'head' || bone === 'jaw' || bone === 'nose' ? HEAD_K : /^(hips|spine|chest|skirt)/.test(bone) ? [1.62, 1.36, 1.55] : 1.36 }), paint, w); } };
    kin(grow, { vest: '#5c4a43', trim: '#96343a' });
    const b = body, wax: Paint = { ...WAX, c: (f) => (f.ny < -0.2 ? '#b8a57c' : '#d8c9a2') }, r = mulberry32(23);
    // Crown: not worn, grown. Years of stubs melted into one another.
    b.part('head', xf(join(loft([{ y: 0.2, rx: 0.17, rz: 0.17, z: -0.02 }, { y: 0.26, rx: 0.165, rz: 0.15, z: -0.03 }, { y: 0.31, rx: 0.12, rz: 0.1, z: -0.03 }], { n: 10 }), ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const [x, y, z] = CROWN(i); return xf(stub(0.032 + (i % 3) * 0.005, y - 0.27, i + 3), { p: [x, 0.27, z] }); })), { s: HEAD_K }), wax);
    for (let i = 0; i < 7; i++) { const [x, y, z] = CROWN(i); b.part('head', xf(tube([[x, y - 0.01, z], [x, y + 0.03, z]], [0.005, 0.004], 4), { s: HEAD_K }), { c: '#2a2226', line: 0 }); b.part(`flame${i}`, flame(1.35 + (i % 2) * 0.25), flamePaint(1.45)); }
    b.part('head', xf(join(...[-0.13, -0.08, 0.04, 0.1, 0.14].map((x, i) => tube([[x, 0.24, 0.08], [x * 1.05, 0.17, 0.14], [x * 1.05, 0.1 - (i % 2) * 0.05, 0.15]], [0.018, 0.022, 0.012], 5))), { s: HEAD_K }), wax);
    // Mantle of tallow over the shoulders, set hard in long drips: a king's ermine, if you squint.
    b.part('chest', warp(loft([{ y: 0.02, rx: 0.5, rz: 0.4 }, { y: 0.16, rx: 0.48, rz: 0.37 }, { y: 0.3, rx: 0.36, rz: 0.29 }, { y: 0.4, rx: 0.2, rz: 0.2, z: 0.05 }], { n: 16 }), (x, y, z) => { const a = Math.atan2(x, z); return [x, y - (y < 0.05 ? 0.13 * Math.max(0, Math.sin(a * 5 + 1)) + 0.07 * Math.max(0, Math.sin(a * 11)) : 0), z]; }), wax);
    b.part('chest', join(...Array.from({ length: 9 }, (_, i) => { const a = i * 0.7 + 0.3, x = Math.sin(a), z = Math.cos(a), l = 0.12 + r() * 0.16; return tube([[x * 0.46, 0.08, z * 0.37], [x * 0.49, -0.02, z * 0.39], [x * 0.49, -0.04 - l, z * 0.39]], [0.036, 0.04, 0.012], 5); })), wax);
    b.sides((s, n) => {
      b.part(`pad${n}`, b.mir(s, warp(loft([{ y: -0.2, rx: 0.15, rz: 0.19, x: 0.03 }, { y: -0.04, rx: 0.19, rz: 0.22 }, { y: 0.1, rx: 0.15, rz: 0.18, x: -0.04 }, { y: 0.17, rx: 0.05, rz: 0.08, x: -0.1 }], { n: 10 }), (x, y, z) => [x, y - (y < -0.15 ? 0.1 * Math.max(0, Math.sin(Math.atan2(x, z) * 4)) : 0), z])), wax);
      b.part(`pad${n}`, b.mir(s, join(tube([[0.17, -0.02, 0.05], [0.2, -0.14, 0.06], [0.19, -0.3, 0.06]], [0.03, 0.035, 0.01], 5), tube([[0.1, -0.04, -0.17], [0.12, -0.16, -0.2], [0.11, -0.28, -0.19]], [0.03, 0.034, 0.01], 5))), wax);
    });
    // Chain of office: snuffers, all taken off chandlers who will not be needing them.
    b.part('chest', tube([[-0.3, 0.22, 0.24], [-0.16, 0.02, 0.4], [0, -0.06, 0.43], [0.16, 0.02, 0.4], [0.3, 0.22, 0.24]], [0.018, 0.018, 0.018, 0.018, 0.018], 5), { c: PAL.brassDark, top: 0.24 });
    b.part('chest', join(...[[-0.16, -0.02, 0.41], [0, -0.1, 0.44], [0.16, -0.02, 0.41]].map((p) => xf(loft([{ y: -0.12, r: 0.05 }, { y: -0.02, r: 0.03 }, { y: 0.02, r: 0.006 }], { n: 7 }), { p: p as unknown as V3 }))), { c: PAL.brass, v: 0.08, top: 0.24 });
    // The great candlestick, torn off an altar. Iron, three prongs, one of them lit.
    b.part('handR', toGrip(tube([[0, -0.6, 0], [0, 0.1, 0], [0, 0.78, 0]], [0.034, 0.036, 0.044], 7)), { c: '#4b4348', v: 0.1, top: 0.26 });
    b.part('handR', toGrip(join(...[-0.44, -0.05, 0.3, 0.62].map((y) => loft([{ y: y - 0.035, r: 0.035 }, { y, r: 0.066 }, { y: y + 0.035, r: 0.035 }], { n: 7 })), loft([{ y: 0.76, r: 0.05 }, { y: 0.84, r: 0.2 }, { y: 0.88, r: 0.21 }, { y: 0.9, r: 0.06 }], { n: 9 }), ...[0, 2.1, 4.2].map((a) => horn([[Math.sin(a) * 0.17, 0.84, Math.cos(a) * 0.17], [Math.sin(a) * 0.27, 0.92, Math.cos(a) * 0.27], [Math.sin(a) * 0.29, 1.08, Math.cos(a) * 0.29]], 0.04, 5)))), { c: '#5d5357', v: 0.12, top: 0.28 });
    b.part('handR', toGrip(xf(stub(0.09, 0.24, 11), { p: [0, 0.9, 0] })), wax);
    b.part('glim', xf(flame(2.4), { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.0] }), flamePaint(2.4, 'z'));
    handful(b, 1.3);
    b.part('head', xf(tufts([[[0.12, 0.02, 0.0], [0.2, -0.08, -0.1], 0.05], [[-0.12, 0.02, 0.0], [-0.2, -0.08, -0.1], 0.05]]), { s: HEAD_K }), { c: '#7b7072', v: 0.1 });
  },
};
