import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { surgeAnims } from '../../clips/monsters/surge.ts';
import { ritualAnims } from '../../clips/ritual.ts';
import { laid } from '../../clips/monsters/lie.ts';
import { castGlow, horn } from '../../parts.ts';
import type { ExtraBone } from '../../rig.ts';
import { columnWeights, floating } from '../elementals/kit.ts';
import { fringe } from '../peoples/kit.ts';
import { ring } from './kit.ts';

/** The small gods of the wood. */

const HAIR: readonly ExtraBone[] = ([[-0.17, -0.07], [0.17, -0.07], [0, -0.17]] as const).flatMap(([x, z], i): ExtraBone[] => [
  { name: `hair${i}`, parent: 'head', pos: [x, 2.02, z], drive: { k: 'cloth', stiff: 22 - i * 2, lift: 0.1, back: i === 2 ? 0.12 : 0.02, min: -0.3, max: 1.2, side: x * 0.9, flutter: 1.8 } }, { name: `hair${i}b`, parent: `hair${i}`, pos: [x * 1.3, 1.45, z * 1.3], drive: { k: 'cloth', stiff: 16, lift: 0.05, back: 0.02, min: -0.4, max: 0.9, flutter: 2.4 } },
]);
const RIG = floating({ hip: 0.98, spine: 1.14, chest: 1.32, neck: 1.66, neckZ: 0.02, shX: 0.22, shY: 1.6, arm: 0.34, fore: 0.36, extras: [
  { name: 'skirtB', parent: 'hips', pos: [0, 1.0, 0], drive: { k: 'cloth', stiff: 26, lift: 0.1, back: 0.02, min: -0.3, max: 0.8, flutter: 1 } }, { name: 'heart', parent: 'chest', pos: [0, 1.42, 0.11], drive: { k: 'pulse', amount: 0.18, rate: 2.2, beat: true } }, { name: 'glowC', parent: 'chest', pos: [0, 2.35, 0.24], drive: { k: 'glow' } }, ...HAIR,
] });
/** Withies: uprights through hoops, like a basket. `at` gives the half width at a height. */
function basket(y0: number, y1: number, hoops: number, posts: number, at: (y: number) => number, r: number, gap = 0): Poly {
  const out: Poly[] = [];
  for (let i = 0; i < hoops; i++) { const y = y0 + ((y1 - y0) * i) / (hoops - 1), q = at(y); out.push(ring(q * (i % 2 ? 1.03 : 0.99), q * (i % 2 ? 1.03 : 0.99), r * (i % 3 === 0 ? 1.5 : 1), 11, 4, [0, y, 0])); }
  for (let i = 0; i < posts; i++) { const a = gap + ((Math.PI * 2 - gap * 2) * i) / (gap ? posts - 1 : posts); out.push(tube([0, 0.33, 0.66, 1].map((t): V3 => { const y = y0 + (y1 - y0) * t, q = at(y); return [Math.sin(a) * q, y, Math.cos(a) * q]; }), [r, r, r, r], 4)); }
  return join(...out);
}
/** Osier: woven, not grown. A light sits in the breast like a hen in a basket, and it is the basket you have to break. */
export const osier: CharacterDefinition = {
  rig: RIG, anim: laid({ ...ritualAnims(RIG), idle: { breath: 0.9, rate: 1.3, sway: 1.4 } }, 0.36), height: 2.16, radius: 0.55, rim: '#e8f7b0', rimStrength: 1,
  muzzle: { bone: 'handR', at: [0, -0.1, 0.1] }, castMuzzle: { bone: 'glowC', at: [0, 0, 0] }, glows: ['glowC', 'glowL', 'glowR'], castTint: '#c6f27a',
  build(b) {
    const withy: Paint = { c: (f) => (f.g % 5 === 0 ? '#8c6238' : f.g % 5 < 3 ? '#c49a5c' : '#a57c48'), v: 0.1, top: 0.14 }, green: Paint = { c: (f: Facet) => (f.ny > 0.3 ? '#c2cc6a' : f.g % 3 ? '#8fa24a' : '#6b8238'), v: 0.13, top: 0.16 }, lit: Paint = { c: (f) => (f.nz > 0.5 ? '#f6ffb0' : '#cfe86a'), glow: 1, v: 0, line: 0 };
    const skirt = (y: number): number => 0.19 + 0.36 * Math.max(0, -y) ** 0.8, w = columnWeights(b, [['skirtB', -0.5], ['hips', 0.0]]);
    const local = (_x: number, y: number, _z: number) => w(_x, y, _z);
    // Close weave down to the knee: over, under. Below that whoever made it ran out of evening.
    const N = 14, weave = (a: string, c: string): Paint => ({ v: 0.1, top: 0.12, c: (f) => ((Math.floor(f.g / N) + (f.g % N)) % 2 ? a : c) }), rows = (y0: number, y1: number, n: number, at: (y: number) => number, z = 0) => Array.from({ length: n + 1 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / n; return { y, r: at(y) + (i % 2 ? 0.012 : 0), z }; });
    b.part('hips', loft(rows(-0.6, 0.08, 8, skirt), { n: N, capBot: false }), weave('#c49a5c', '#8a6238'), local);
    b.part('hips', join(basket(-0.9, -0.58, 3, 13, (y) => skirt(y) * 1.01, 0.018), ring(skirt(-0.6) * 1.03, skirt(-0.6) * 1.03, 0.026, 12, 5, [0, -0.6, 0]), ring(0.205, 0.205, 0.026, 11, 5, [0, 0.06, 0])), withy, local);
    // The hem never got finished. Ends stick out, and some have taken root in nothing.
    b.part('skirtB', fringe(13, -0.84, [0.5, 0.5], 0.3, 0.03, { flare: 0.12, seed: 6, rag: 0.9 }), withy);
    b.part('spine', loft(rows(-0.12, 0.18, 4, (y) => 0.155 + 0.12 * Math.abs(y - 0.02)), { n: N }), weave('#c49a5c', '#8a6238'));
    // Breast: open in front, three bars across, and the light behind them.
    const breast = (y: number): number => 0.205 + 0.05 * Math.sin(y * 9) - 0.24 * Math.max(0, y - 0.18);
    b.part('chest', loft(rows(-0.03, 0.3, 5, breast), { n: N, arc: [0.72, Math.PI * 2 - 0.72], thick: 0.02 }), { v: 0.1, top: 0.12, c: (f) => (Math.floor(f.g / 2) % 2 ? '#c49a5c' : '#8a6238') });
    b.part('chest', join(...[0.03, 0.12, 0.21].map((y) => ring(breast(y) * 1.02, breast(y) * 1.02, 0.017, 12, 4, [0, y, 0]))), withy); b.part('chest', loft([{ y: -0.02, r: 0.12 }, { y: 0.24, r: 0.12 }], { n: 7 }), { c: '#3a3a26', line: 0, v: 0.05 }); b.part('chest', loft([{ y: 0.27, r: 0.12 }, { y: 0.36, r: 0.055 }], { n: 8 }), withy);
    b.part('heart', join(xf(rock(mulberry32(3), 0.095, { detail: 1, cuts: 0, rough: 0.08 }), {}), ...[0, 1, 2, 3].map((i) => horn([[Math.sin(i * 1.57) * 0.06, 0, Math.cos(i * 1.57) * 0.06], [Math.sin(i * 1.57 + 0.3) * 0.11, 0.07, Math.cos(i * 1.57 + 0.3) * 0.11], [Math.sin(i * 1.57 + 0.6) * 0.1, 0.16, Math.cos(i * 1.57 + 0.6) * 0.1]], 0.02, 4))), lit);

    // Mask of birch bark. It has two expressions: this one, and from the side.
    b.part('head', basket(-0.02, 0.3, 4, 8, (y) => 0.115 + 0.035 * Math.sin(y * 9), 0.014), withy); b.part('head', loft([{ y: 0.0, r: 0.07 }, { y: 0.14, r: 0.105 }, { y: 0.28, r: 0.07 }], { n: 8 }), { c: '#3a3a26', line: 0, v: 0.05 });
    b.part('head', loft([{ y: -0.15, rx: 0.03, rz: 0.16 }, { y: -0.02, rx: 0.12, rz: 0.19 }, { y: 0.14, rx: 0.175, rz: 0.205 }, { y: 0.3, rx: 0.155, rz: 0.19 }, { y: 0.4, rx: 0.07, rz: 0.14 }], { n: 7, arc: [-1.1, 1.1], thick: 0.022 }), { c: (f) => (f.g % 9 === 0 ? '#5a5048' : '#ece4d0'), v: 0.05, top: 0.08 });
    for (const s of [-1, 1]) { b.part('head', xf(block(0.085, 0.028, 0.02), { p: [s * 0.072, 0.17, 0.192], r: [0, s * 0.4, s * -0.22] }), lit); b.part('head', xf(block(0.016, 0.12, 0.012), { p: [s * 0.09, 0.09, 0.178], r: [0, s * 0.4, 0] }), { c: '#6d8a3c', line: 0, v: 0 }); }
    b.part('head', xf(block(0.05, 0.016, 0.012), { p: [0, 0.0, 0.19] }), { c: '#4c443c', line: 0, v: 0 });
    // Withies that would not be bent, still in leaf: hair, veil and cloak at once.
    b.part('head', join(...[[-0.05, -0.3], [0.06, 0.34], [-0.16, -0.9], [0.17, 0.95], [0, 0.02]].map(([x, l]) => tube([[x!, 0.28, -0.02], [x! * 1.4 + l! * 0.05, 0.46, -0.04], [x! * 1.8 + l! * 0.24, 0.62 + (l === 0.02 ? 0.12 : 0), -0.02]], [0.022, 0.017, 0.006], 4))), withy); b.part('head', xf(ring(0.125, 0.125, 0.022, 10, 4), { p: [0, 0.29, 0] }), withy);
    const leaves = (n: number, len: number, seed: number): Poly => { const r = mulberry32(seed); return join(...Array.from({ length: n }, (_, i) => { const y = -0.04 - (i / n) * len, s = i % 2 ? 1 : -1, x = (((i * 7) % 5) - 2) * 0.05; return horn([[x, y, (r() - 0.5) * 0.08], [x + s * 0.05, y - 0.05, (r() - 0.5) * 0.12], [x + s * 0.07, y - 0.15, (r() - 0.5) * 0.12]], 0.028, 3); })); };
    HAIR.forEach((e, i) => { const len = i % 2 ? 0.62 : 0.58; b.part(e.name, join(...[-0.07, 0, 0.07].map((x) => tube([[x * 0.6, 0.02, 0], [x * 1.1, -len * 0.5, 0.01], [x * 1.3, -len, 0]], [0.013, 0.012, 0.009], 3))), withy); b.part(e.name, leaves(i % 2 ? 13 : 11, len, i + 3), green); });
    b.part('chest', join(...[-1, 1].map((s) => xf(rock(mulberry32(s + 4), 1, { detail: 0, cuts: 0, rough: 0.2, squash: [0.12, 0.06, 0.11] }), { p: [s * 0.2, 0.3, -0.02], r: [0, 0, s * -0.4] }))), green);
    b.sides((s, n) => {
      const bundle = (len: number, r0: number): Poly => join(...[0, 1, 2, 3].map((i) => { const a = i * 1.57; return tube([[Math.sin(a) * r0, 0.02, Math.cos(a) * r0], [Math.sin(a + 0.9) * r0 * 1.2, -len * 0.5, Math.cos(a + 0.9) * r0 * 1.2], [Math.sin(a + 1.8) * r0 * 0.7, -len, Math.cos(a + 1.8) * r0 * 0.7]], [0.015, 0.016, 0.014], 4); }), ring(r0 * 1.25, r0 * 1.25, 0.011, 7, 4, [0, -len * 0.25, 0]), ring(r0 * 1.15, r0 * 1.15, 0.011, 7, 4, [0, -len * 0.72, 0]));
      b.part(`arm${n}`, bundle(0.34, 0.04), withy); b.part(`fore${n}`, bundle(0.36, 0.036), withy);
      b.part(`hand${n}`, join(...[-0.05, -0.015, 0.02, 0.055].map((z, i) => tube([[0, 0.02, z * 0.5], [s * 0.03, -0.1, z * 1.3], [s * 0.01, -0.24 + Math.abs(i - 1.5) * 0.03, z * 2]], [0.017, 0.014, 0.004], 4)), tube([[0, 0, 0.03], [-s * 0.05, -0.07, 0.08], [-s * 0.05, -0.14, 0.1]], [0.016, 0.013, 0.004], 4)), withy);
      b.part(`fore${n}`, leaves(6, 0.3, s + 7), green); castGlow(b, `glow${n}`, 0.08, [0, -0.14, 0.05]);
    });
    castGlow(b, 'glowC', 0.16);
  },
};

type Seat = readonly [bone: 'chest' | 'handR' | 'handL', x: number, y: number, z: number, rate: number, size: number, hue: number];
const SEATS: readonly Seat[] = [['chest', 0.42, 0.1, 0, 1.9, 1.15, 0], ['chest', -0.3, 0.36, 0.3, -1.6, 0.9, 1], ['chest', 0.1, -0.24, -0.46, 2.3, 1, 2], ['chest', -0.5, -0.1, -0.1, 1.5, 0.8, 0], ['handR', 0.2, 0.05, 0.1, 2.6, 0.95, 1], ['handR', -0.18, 0.2, -0.1, -2.2, 0.8, 0], ['handL', 0.2, 0, 0.12, -2.5, 1, 2], ['handL', -0.16, 0.18, -0.14, 2.1, 0.75, 1]];
const AT = { chest: [0, 1.28, 0], handR: [-0.38, 0.72, 0], handL: [0.38, 0.72, 0] } as const;
const SWARM = floating({ hip: 0.96, spine: 1.08, chest: 1.28, neck: 1.42, shX: 0.38, shY: 1.4, arm: 0.34, fore: 0.34, extras: SEATS.flatMap(([bone, x, y, z, rate], i): ExtraBone[] => [
  { name: `imp${i}`, parent: bone, pos: [AT[bone][0] + x, AT[bone][1] + y, AT[bone][2] + z], drive: { k: 'orbit', rate, bob: 0.12 } }, ...(['R', 'L'] as const).map((n): ExtraBone => ({ name: `w${i}${n}`, parent: `imp${i}`, pos: [AT[bone][0] + x, AT[bone][1] + y + 0.03, AT[bone][2] + z], drive: { k: 'twitch', amount: 1.1, rate: 9 + i } })),
]) });
/** Sprites: eight small people with one bad mood between them. Beat one off and the other seven close the ring. */
export const spriteSwarm: CharacterDefinition = {
  rig: SWARM, anim: surgeAnims(SWARM, { end: 'gutter', hover: 1.6, lean: 0.5, breath: 2, rate: 2.6, flinch: 1.6 }), height: 1.75, radius: 0.6, rim: '#f0ffd0', rimStrength: 0.9,
  muzzle: { bone: 'chest', at: [0, 0, 0.4] }, glows: ['glowL', 'glowR'], castTint: '#d8ff9a',
  build(b) {
    const HUES = [['#f4ffb4', '#b6dc4a', '#5e7a30'], ['#ffe9a4', '#f0a848', '#7d4a2c'], ['#d6fff0', '#6ed0b4', '#2f6b62']] as const;
    // What they fly round: a seed head, blown but holding.
    b.part('chest', join(...Array.from({ length: 11 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 11, a = i * 2.4, q = Math.sqrt(1 - y * y); return tube([[0, 0, 0], [Math.sin(a) * q * 0.13, y * 0.13, Math.cos(a) * q * 0.13], [Math.sin(a) * q * 0.17, y * 0.17, Math.cos(a) * q * 0.17]], [0.008, 0.006, 0.026], 4); })), { c: '#f4f1d8', v: 0.05, glow: 0.5, line: 0.4 }); b.part('chest', xf(rock(mulberry32(3), 0.06, { detail: 0, cuts: 0 }), {}), { c: '#e6ff8a', glow: 1, line: 0, v: 0 });
    SEATS.forEach(([, , , , rate, k, h], i) => {
      const [hot, mid, dark] = HUES[h]!, d = Math.sign(rate), at = `imp${i}`;
      // They look where they are going: along the ring.
      const turn = (p: Poly): Poly => xf(p, { r: [0, (d * Math.PI) / 2, 0], s: k * 1.25 });
      b.part(at, turn(join(loft([{ y: -0.16, r: 0.006, z: -0.09 }, { y: -0.08, r: 0.03, z: -0.03 }, { y: 0.0, r: 0.034 }, { y: 0.045, r: 0.02 }], { n: 5 }), ...[-1, 1].map((s) => tube([[s * 0.02, 0.015, 0.01], [s * 0.05, -0.03, 0.05], [s * 0.03, -0.02, 0.1]], [0.01, 0.008, 0.004], 3)))), { c: mid, glow: 0.45, v: 0.06, line: 0.8 });
      b.part(at, turn(xf(rock(mulberry32(i), 0.05, { detail: 0, cuts: 0, rough: 0.05, squash: [1, 1.05, 1] }), { p: [0, 0.085, 0.01] })), { c: hot, glow: 0.95, line: 0.6, v: 0 });
      b.part(at, turn(join(...[-1, 1].map((s) => xf(block(0.018, 0.01, 0.01), { p: [s * 0.02, 0.085, 0.056], r: [0, 0, s * -0.4] })))), { c: '#2a2418', line: 0, v: 0 });
      b.part(at, turn(join(horn([[0, 0.12, 0], [0, 0.18, -0.03], [0, 0.2, -0.1]], 0.026, 4), horn([[0, -0.1, -0.05], [0, -0.17, -0.1], [0, -0.2, -0.19]], 0.018, 3))), { c: dark, v: 0.08, line: 0.7 });
      for (const [n, s] of [['R', -1], ['L', 1]] as const) b.part(`w${i}${n}`, turn(join(tube([[s * 0.012, 0, -0.01], [s * 0.1, 0.09, -0.06], [s * 0.21, 0.13, -0.09]], [0.008, 0.05, 0.004], 4, 0.14), tube([[s * 0.012, -0.01, -0.01], [s * 0.08, -0.02, -0.06], [s * 0.15, -0.07, -0.09]], [0.008, 0.035, 0.004], 4, 0.14))), { c: '#f7ffe6', glow: 0.35, v: 0.04, line: 0.5 });
    });
    castGlow(b, 'glowL', 0.09); castGlow(b, 'glowR', 0.09);
  },
};
