import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../body.ts';
import { stillAnims } from '../clips/folk.ts';
import { HERO_RIG } from './warrior.ts';

/** What one lays a hand on along the Skerrow coast: ropes with a stone for everybody, glass the sea has had, letters in nests, weather in bottles. */
const still = (): Pick<CharacterDefinition, 'rig' | 'anim' | 'rim' | 'rimStrength' | 'muzzle' | 'glows'> => ({ rig: HERO_RIG, anim: stillAnims(HERO_RIG, 600), rim: '#e6eef2', rimStrength: 0.9, muzzle: { bone: 'root', at: [0, 1, 0.2] }, glows: [] });
const wood: Paint = { c: '#8d745a', v: 0.14, top: 0.16 }, dark: Paint = { c: PAL.woodDark, v: 0.12, top: 0.14 }, hemp: Paint = { c: '#b9a27a', v: 0.12, top: 0.1 }, iron: Paint = { c: PAL.steelDark, v: 0.08, top: 0.22 }, brass: Paint = { c: '#8f7340', v: 0.12, top: 0.25 };
const stone: Paint = { c: '#8b8f92', v: 0.12, top: 0.2 }, paper: Paint = { c: '#e9e0c9', v: 0.05 }, tar: Paint = { c: '#4a4a46', v: 0.1, top: 0.16 }, wool: Paint = { c: '#8a7f8c', v: 0.08, top: 0.12 };
/** By half its width, height and depth. */
const slab = (w: number, h: number, d: number) => block(w * 2, h * 2, d * 2);
const pebble = (seed: number, r: number, p: V3, squash: V3 = [1.15, 0.72, 1]) => xf(rock(mulberry32(seed), r, { detail: 1, squash }), { p });
/** Round about, so many of something. */
const ring = <T>(n: number, f: (a: number, i: number) => T): T[] => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2, i));

/** Down from the eaves to a peg in the ground, and on it one stone for each who sleeps up there. */
const roofRope: CharacterDefinition = {
  ...still(), height: 2.3, radius: 0.35,
  build(b) {
    b.part('root', join(tube([[0, 0.1, 0.5], [0.05, 0.42, 0.44], [-0.03, 0.86, 0.3], [0.05, 1.3, 0.16], [-0.04, 1.8, 0.04], [0, 2.35, -0.12]], [0.021, 0.019, 0.019, 0.019, 0.019, 0.021], 5), tube([[0, 0.12, 0.5], [0.16, 0.03, 0.62], [0.06, 0.03, 0.8], [-0.14, 0.03, 0.72], [-0.1, 0.03, 0.56]], [0.019, 0.019, 0.019, 0.018, 0.012], 5)), hemp);
    b.part('root', xf(slab(0.05, 0.2, 0.05), { p: [0, 0.12, 0.5], r: [0.35, 0.2, 0] }), dark);
    b.part('root', join(...[0, 1, 2].map((i) => xf(loft([{ y: 0, r: 0.055 }, { y: 0.035, r: 0.06 }, { y: 0.07, r: 0.055 }], { n: 8 }), { p: [0, 0.18 + i * 0.05, 0.49 - i * 0.012], r: [0.2, i, 0.1] }))), hemp);
    for (const [y, z, s, r] of [[1.02, 0.22, 1, 0.13], [1.4, 0.13, -1, 0.11], [1.72, 0.05, 1, 0.12]] as const) { b.part('root', tube([[0, y + 0.16, z], [s * 0.09, y + 0.06, z + 0.02]], [0.012, 0.012], 4), hemp); b.part('root', pebble(Math.round(y * 100), r, [s * 0.13, y - 0.04, z + 0.02], [1, 0.85, 0.9]), stone); }
  },
};
/** Green. Brown is beer. */
const seaGlass: CharacterDefinition = {
  ...still(), height: 0.3, radius: 0.35,
  build(b) {
    b.part('root', join(...ring(9, (a, i) => pebble(300 + i, 0.06 + (i % 3) * 0.022, [Math.sin(a) * (0.16 + (i % 2) * 0.13), 0.02, Math.cos(a) * (0.16 + (i % 2) * 0.13)]))), stone);
    for (const [x, z, y, r, c] of [[0, 0, 0.09, 0.085, '#5fbf8f'], [0.13, 0.08, 0.06, 0.055, '#7fd0a4'], [-0.1, 0.11, 0.06, 0.06, '#4fae86']] as const) b.part('root', pebble(Math.round(r * 1000), r, [x, y, z], [1.3, 0.55, 0.9]), { c, v: 0.06, top: 0.4, glow: 0.22 });
  },
};
/** Small round leaves, and it is bitter. */
const scurvyGrass: CharacterDefinition = {
  ...still(), height: 0.4, radius: 0.35,
  build(b) {
    const leaves = ring(17, (a, i) => ({ a: a * 1.02, r: 0.07 + (i % 3) * 0.075, h: 0.15 - (i % 3) * 0.045 }));
    b.part('root', join(...leaves.map(({ a, r, h }) => tube([[Math.sin(a) * 0.02, 0, Math.cos(a) * 0.02], [Math.sin(a) * r * 0.6, h * 0.9, Math.cos(a) * r * 0.6], [Math.sin(a) * r, h, Math.cos(a) * r]], [0.009, 0.008, 0.006], 4))), { c: '#6b8f52', v: 0.12 });
    b.part('root', join(...leaves.map(({ a, r, h }) => xf(loft([{ y: 0, r: 0.012 }, { y: 0.01, r: 0.056 }, { y: 0.02, r: 0.034 }], { n: 8 }), { p: [Math.sin(a) * (r + 0.03), h - 0.004, Math.cos(a) * (r + 0.03)], r: [Math.cos(a) * 0.45, a, -Math.sin(a) * 0.45] }))), { c: '#4f7d46', v: 0.18, top: 0.22 });
    b.part('root', join(...ring(7, (a, i) => tube([[0, 0, 0], [Math.sin(a) * 0.05, 0.16, Math.cos(a) * 0.05], [Math.sin(a) * (0.07 + (i % 2) * 0.04), 0.27 + (i % 3) * 0.03, Math.cos(a) * (0.07 + (i % 2) * 0.04)]], [0.01, 0.008, 0.005], 4))), { c: '#6b8f52', v: 0.12 });
    b.part('root', join(...ring(7, (a, i) => xf(loft([{ y: 0, r: 0.008 }, { y: 0.012, r: 0.027 }, { y: 0.026, r: 0.016 }], { n: 6 }), { p: [Math.sin(a) * (0.07 + (i % 2) * 0.04), 0.265 + (i % 3) * 0.03, Math.cos(a) * (0.07 + (i % 2) * 0.04)] }))), { c: '#f1f2ea', v: 0.03 });
  },
};
const nest = (b: Body, R: number, h: number, seed: number, c: string): void => {
  const rnd = mulberry32(seed);
  b.part('root', loft([{ y: 0, r: R * 0.96 }, { y: h * 0.45, r: R * 1.08 }, { y: h * 0.86, r: R * 1.02 }, { y: h * 0.9, r: R * 0.86 }, { y: h * 0.5, r: R * 0.66 }, { y: h * 0.3, r: 0.03 }], { n: 16 }), { c, v: 0.3, top: 0.1 });
  for (let k = 0; k < 3; k++) b.part('root', join(...ring(11, (a) => { const r = R * (0.92 + rnd() * 0.2), y = (h * (k + 0.4)) / 3 + rnd() * 0.03, l = 0.42 + rnd() * 0.2; return tube([[Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a + l / 2) * r * 1.07, y + 0.03 * rnd(), Math.cos(a + l / 2) * r * 1.07], [Math.sin(a + l) * r * (0.98 + rnd() * 0.12), y - 0.02, Math.cos(a + l) * r * (0.98 + rnd() * 0.12)]], [0.016, 0.02, 0.008], 4); })), { c, v: 0.26, top: 0.24 });
};
/** Three in it. One leaves two. */
const gullNest: CharacterDefinition = {
  ...still(), height: 0.35, radius: 0.45,
  build(b) {
    nest(b, 0.3, 0.2, 41, '#a08f5c');
    for (const [x, z, a] of [[-0.09, 0.03, 0.4], [0.09, 0.06, -0.6], [0.01, -0.1, 1.4]] as const) b.part('root', xf(loft([{ y: -0.09, r: 0.01 }, { y: -0.05, r: 0.055 }, { y: 0, r: 0.066 }, { y: 0.06, r: 0.045 }, { y: 0.095, r: 0.008 }], { n: 14 }), { p: [x, 0.15, z], r: [Math.PI / 2 - 0.2, a, 0] }), { c: (f) => (f.g % 11 < 1 ? '#8f8c70' : '#eceadb'), v: 0.08, top: 0.12 });
  },
};
/** Sticks and wreckage outside. Inside, in several hands, letters. */
const letterNest: CharacterDefinition = {
  ...still(), height: 0.75, radius: 0.8,
  build(b) {
    nest(b, 0.62, 0.42, 57, '#6f5c46'); const rnd = mulberry32(9);
    b.part('root', join(...ring(15, (a, i) => { const r = 0.16 + (i % 3) * 0.15; return xf(slab(0.1, 0.004, 0.075), { p: [Math.sin(a) * r, 0.2 + (i % 4) * 0.035 + r * 0.3, Math.cos(a) * r], r: [Math.cos(a) * -0.6 + rnd() * 0.3, rnd() * 3, Math.sin(a) * 0.6 + rnd() * 0.3] }); })), paper);
    b.part('root', join(...[0, 1, 2].map((i) => xf(slab(0.11, 0.004, 0.08), { p: [Math.sin(i * 2.2) * 0.72, 0.4 + i * 0.05, Math.cos(i * 2.2) * 0.72], r: [1.1, i * 2.2, 0.3] }))), { c: '#ddd2b6', v: 0.05 });
  },
};
/** One corner of the canvas is up. They have been folded in four by somebody who was brought up properly. */
const tarpaulin: CharacterDefinition = {
  ...still(), height: 1, radius: 0.75,
  build(b) {
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) b.part('root', xf(slab(0.25, 0.055, 0.24), { p: [-0.27 + k * 0.54, 0.07 + i * 0.115, 0.1], r: [0, (i % 2 ? 1 : -1) * 0.03, 0] }), i % 2 ? wool : { ...wool, c: k ? '#6f7f8a' : '#93806a' });
    b.part('root', xf(slab(0.62, 0.02, 0.4), { p: [0, 0.56, -0.08], r: [-0.1, 0, 0.02] }), tar); b.part('root', xf(slab(0.62, 0.3, 0.018), { p: [0, 0.3, -0.46], r: [0.12, 0, 0] }), tar);
    b.part('root', join(xf(slab(0.018, 0.27, 0.34), { p: [-0.64, 0.29, -0.1], r: [0, 0, -0.08] }), xf(slab(0.018, 0.27, 0.3), { p: [0.64, 0.3, -0.14], r: [0, 0, 0.12] }), xf(slab(0.3, 0.018, 0.16), { p: [0.3, 0.66, 0.36], r: [-0.55, 0, -0.18] })), tar);
    b.part('root', join(pebble(81, 0.1, [-0.5, 0.63, 0.1]), pebble(82, 0.09, [-0.1, 0.62, -0.25]), pebble(83, 0.1, [0.5, 0.62, -0.2])), stone);
  },
};
/** Eleven stone, near enough. */
const roundStones: CharacterDefinition = {
  ...still(), height: 0.5, radius: 0.5,
  build(b) {
    for (const [i, [x, z, y, r]] of ([[-0.2, 0.06, 0.12, 0.19], [0.19, 0.12, 0.11, 0.17], [0.03, -0.2, 0.12, 0.18], [0.02, 0.02, 0.33, 0.16], [0.42, -0.14, 0.06, 0.1]] as const).entries()) b.part('root', pebble(120 + i, r, [x, y, z], [1.08, 0.8, 1]), i % 2 ? stone : { ...stone, c: '#a29f97' });
  },
};
/** A head of it, with straw round its neck. */
const kale: CharacterDefinition = {
  ...still(), height: 0.5, radius: 0.35,
  build(b) {
    for (let k = 0; k < 3; k++) b.part('root', join(...ring(7 - k, (a) => { const t = a + k * 0.5, r = 0.2 - k * 0.055; return xf(loft([{ y: 0, r: 0.02 }, { y: 0.09, r: 0.085 }, { y: 0.17, r: 0.075 }, { y: 0.22, r: 0.02 }], { n: 6 }), { p: [Math.sin(t) * r * 0.7, 0.08 + k * 0.05, Math.cos(t) * r * 0.7], r: [Math.cos(t) * (0.75 - k * 0.22), t, -Math.sin(t) * (0.75 - k * 0.22)], s: [1, 1, 0.35] }); })), { c: ['#3f6b4a', '#548257', '#7ba36b'][k]!, v: 0.16, top: 0.2 });
    b.part('root', join(...ring(12, (a, i) => tube([[Math.sin(a) * 0.12, 0.05, Math.cos(a) * 0.12], [Math.sin(a + 0.3) * (0.3 + (i % 3) * 0.05), 0.03, Math.cos(a + 0.3) * (0.3 + (i % 3) * 0.05)]], [0.009, 0.006], 4))), { c: '#c9b271', v: 0.14 });
  },
};
/** Where it struck, the sand has gone hard and stayed standing. There is still a little of it in there. */
const glassFinger: CharacterDefinition = {
  ...still(), height: 1.2, radius: 0.35,
  build(b) {
    const glass: Paint = { c: '#8fd0c4', v: 0.12, top: 0.4, glow: 0.3 };
    b.part('root', tube([[0, -0.1, 0], [0.05, 0.3, 0.02], [-0.05, 0.62, 0.04], [0.04, 0.9, -0.02], [0.02, 1.2, 0.03]], [0.085, 0.07, 0.056, 0.036, 0.008], 6), glass);
    b.part('root', join(tube([[0.03, 0.36, 0.02], [0.2, 0.56, 0.05], [0.23, 0.8, 0.02]], [0.045, 0.03, 0.006], 5), tube([[-0.04, 0.6, 0.03], [-0.2, 0.7, -0.05], [-0.25, 0.95, -0.04]], [0.036, 0.026, 0.006], 5), tube([[0.02, 0.2, 0], [-0.13, 0.32, 0.12], [-0.16, 0.46, 0.15]], [0.034, 0.022, 0.006], 5)), glass);
    b.part('root', join(...ring(6, (a, i) => pebble(150 + i, 0.07 + (i % 2) * 0.03, [Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17], [1.2, 0.5, 1]))), { c: '#cbb98f', v: 0.12, top: 0.14 });
  },
};
/** Empty, with the cork lying beside it, and a label in a very neat hand. */
const weatherBottle: CharacterDefinition = {
  ...still(), height: 0.7, radius: 0.35,
  build(b) {
    const lean: { p: V3; r: V3 } = { p: [0, 0.04, 0], r: [0.32, 0.3, -0.22] };
    b.part('root', xf(loft([{ y: 0, r: 0.13 }, { y: 0.03, r: 0.16 }, { y: 0.3, r: 0.165 }, { y: 0.4, r: 0.12 }, { y: 0.46, r: 0.05 }, { y: 0.6, r: 0.045 }, { y: 0.62, r: 0.06 }, { y: 0.65, r: 0.05 }], { n: 12 }), lean), { c: '#4d7f78', v: 0.05, top: 0.35, glow: 0.1 });
    b.part('root', xf(xf(slab(0.09, 0.075, 0.006), { p: [0, 0.2, 0.166] }), lean), paper);
    b.part('root', xf(join(...[0.03, 0.005, -0.02].map((y) => xf(slab(0.065, 0.005, 0.002), { p: [0, 0.2 + y, 0.173] }))), lean), { c: '#4a4038' });
    b.part('root', xf(loft([{ y: 0, r: 0.045 }, { y: 0.09, r: 0.036 }], { n: 8 }), { p: [0.26, 0.04, 0.16], r: [Math.PI / 2, 0.7, 0] }), { c: '#b08d5f', v: 0.12 });
    b.part('root', join(pebble(171, 0.1, [-0.2, 0.01, -0.12]), pebble(172, 0.08, [0.14, 0.01, -0.16])), { c: '#cbb98f', v: 0.12 });
  },
};
/** Pushed uphill, and it is not heavy. Two runners, brass handles, and a lid that somebody has sat on. */
const coffin: CharacterDefinition = {
  ...still(), height: 0.8, radius: 0.55,
  build(b) {
    // Broad at the shoulders, narrow at the feet, as one is: two blocks, laid down end to end.
    const long = (w: number, thick: number, y: number) => join(xf(block(w, 1.2, thick, { tx: 0.63, y0: 0 }), { p: [0, y, -0.35], r: [Math.PI / 2, 0, 0] }), xf(block(w, 0.5, thick, { tx: 0.58, y0: 0 }), { p: [0, y, -0.35], r: [-Math.PI / 2, 0, 0] }));
    b.part('root', long(0.68, 0.34, 0.42), wood); b.part('root', long(0.74, 0.05, 0.614), dark);
    b.part('root', join(...[-1, 1].flatMap((s) => [-0.3, 0.25].map((z) => tube([[s * 0.35, 0.46, z - 0.09], [s * 0.41, 0.4, z], [s * 0.35, 0.46, z + 0.09]], [0.013, 0.013, 0.013], 4)))), brass);
    b.part('root', join(...[-1, 1].map((s) => tube([[s * 0.24, 0.07, -0.95], [s * 0.24, 0.04, -0.3], [s * 0.24, 0.04, 0.6], [s * 0.24, 0.26, 1.05]], [0.032, 0.034, 0.034, 0.026], 5)), ...[-0.55, 0.35].map((z) => xf(slab(0.3, 0.03, 0.05), { p: [0, 0.18, z] })), ...[-0.55, 0.35].flatMap((z) => [-1, 1].map((s) => xf(slab(0.025, 0.07, 0.03), { p: [s * 0.24, 0.11, z] })))), dark);
    b.part('root', xf(slab(0.1, 0.004, 0.06), { p: [0.02, 0.645, -0.1], r: [0, 0.2, 0] }), paper);
  },
};
/** Keel up, on two pairs of shoulders. What one sees below it are boots; the second pair is the boat's own. */
const turnedBoat: CharacterDefinition = {
  ...still(), height: 2, radius: 0.9,
  build(b) {
    const at = (t: number): readonly [w: number, y: number] => [0.62 * Math.sqrt(Math.max(0, 1 - (t * t) ** 1.4)), 1.42 + 0.12 * t * t];
    for (let k = 0; k < 7; k++) b.part('root', join(...[-1, 1].map((s) => tube([-1, -0.75, -0.4, 0, 0.4, 0.75, 1].map((t): V3 => { const [w, y] = at(t); return [s * w * (1 - k * 0.145), y + k * 0.072 - k * k * 0.0025, t * (1.55 - k * 0.02)]; }), Array<number>(7).fill(0.078), 4))), k % 3 === 1 ? { c: '#3f5f73', v: 0.12, top: 0.18 } : { c: '#4c7085', v: 0.12, top: 0.18 });
    b.part('root', tube([-1.06, -0.7, 0, 0.7, 1.06].map((t): V3 => [0, 1.86 - Math.abs(t) ** 3 * 0.24, t * 1.5]), [0.05, 0.055, 0.06, 0.055, 0.05], 5), dark);
    b.part('root', join(...[-0.55, 0.5].map((z) => xf(slab(0.56, 0.02, 0.09), { p: [0, 1.46, z] }))), wood);
    // Whoever goes behind.
    for (const s of [-1, 1]) { b.part('root', tube([[s * 0.13, 1.35, -0.75], [s * 0.14, 0.75, -0.72], [s * 0.13, 0.2, -0.78 + s * 0.12]], [0.11, 0.09, 0.07], 6), { c: '#5a5146', v: 0.12 }); b.part('root', xf(slab(0.07, 0.07, 0.14), { p: [s * 0.13, 0.07, -0.72 + s * 0.12] }), { c: '#3a312a', v: 0.1, top: 0.16 }); }
  },
};
/** The lamp of the old light, on its iron foot: a drum of ground glass as high as a man, and a wick that sticks. */
const oldLamp: CharacterDefinition = {
  ...still(), height: 2.1, radius: 0.7,
  build(b) {
    b.part('root', loft([{ y: 0, r: 0.52 }, { y: 0.09, r: 0.5 }, { y: 0.14, r: 0.24 }, { y: 0.55, r: 0.2 }, { y: 0.62, r: 0.46 }, { y: 0.7, r: 0.48 }], { n: 12 }), iron);
    b.part('root', join(...[0.72, 0.92, 1.12, 1.32, 1.52].map((y, i) => xf(loft([{ y: 0, r: 0.4 }, { y: 0.09, r: 0.47 - Math.abs(i - 2) * 0.012 }, { y: 0.18, r: 0.4 }], { n: 14 }), { p: [0, y, 0] }))), { c: '#cfe0dc', v: 0.05, top: 0.35, glow: 0.12 });
    b.part('root', join(...ring(6, (a) => tube([[Math.sin(a) * 0.49, 0.68, Math.cos(a) * 0.49], [Math.sin(a) * 0.5, 1.2, Math.cos(a) * 0.5], [Math.sin(a) * 0.46, 1.74, Math.cos(a) * 0.46]], [0.022, 0.022, 0.022], 4))), brass);
    b.part('root', xf(loft([{ y: 0, r: 0.5 }, { y: 0.08, r: 0.47 }, { y: 0.22, r: 0.22 }, { y: 0.34, r: 0.12 }, { y: 0.4, r: 0.15 }, { y: 0.44, r: 0.05 }], { n: 12 }), { p: [0, 1.7, 0] }), brass);
  },
};
/** For Fridays: the big one, with crape over it. One wears it on the stomach. */
const bandDrum: CharacterDefinition = {
  ...still(), height: 0.8, radius: 0.4,
  build(b) {
    const lies = { p: [-0.19, 0.38, 0] as V3, r: [0, 0, -Math.PI / 2] as V3 };
    b.part('root', xf(loft([{ y: 0.03, r: 0.33 }, { y: 0.19, r: 0.345 }, { y: 0.35, r: 0.33 }], { n: 18 }), lies), { c: '#4e6b7a', v: 0.08, top: 0.18 });
    for (const y of [0, 0.34]) b.part('root', xf(loft([{ y, r: 0.355 }, { y: y + 0.045, r: 0.355 }], { n: 18 }), lies), dark);
    for (const y of [-0.004, 0.374]) b.part('root', xf(loft([{ y, r: 0.32 }, { y: y + 0.014, r: 0.3 }], { n: 18 }), lies), { c: '#dccfb0', v: 0.06, top: 0.1 });
    // The cords, to and fro between the hoops.
    b.part('root', join(...ring(18, (a, i) => tube([[i % 2 ? -0.17 : 0.17, 0.38 + Math.cos(a) * 0.35, Math.sin(a) * 0.35], [i % 2 ? 0.17 : -0.17, 0.38 + Math.cos(a + 0.35) * 0.35, Math.sin(a + 0.35) * 0.35]], [0.008, 0.008], 4))), hemp);
    // And the crape: over the top, and down on both sides.
    b.part('root', join(...[-1, 0, 1].map((k) => tube([-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((a, i): V3 => [k * 0.075 + (i % 2) * 0.012, 0.38 + Math.cos(a) * 0.365, Math.sin(a) * 0.365]), [0.012, 0.04, 0.044, 0.044, 0.04, 0.012], 5))), { c: '#26242a', v: 0.08, top: 0.1 });
  },
};
/** A hand and a half long, never painted, and for a girl of three. In its paper. */
const toyBoat: CharacterDefinition = {
  ...still(), height: 0.5, radius: 0.25,
  build(b) {
    const rib = (t: number): readonly [w: number, y: number] => [0.085 * Math.sqrt(Math.max(0, 1 - (t * t) ** 1.5)), 0.125 + 0.03 * t * t];
    for (let k = 0; k < 4; k++) b.part('root', join(...[-1, 1].map((s) => tube([-1, -0.6, 0, 0.6, 1].map((t): V3 => { const [w, y] = rib(t); return [s * w * (1 - k * 0.24), y - k * 0.026, t * (0.24 - k * 0.012)]; }), Array<number>(5).fill(0.021), 4))), { c: k === 0 ? '#c7a878' : '#d6ba8c', v: 0.08, top: 0.14 });
    b.part('root', xf(slab(0.07, 0.006, 0.16), { p: [0, 0.115, 0] }), wood);
    b.part('root', tube([[0, 0.1, 0.03], [0.004, 0.47, 0.02]], [0.011, 0.007], 5), wood); b.part('root', tube([[0, 0.17, 0.02], [0, 0.18, -0.19]], [0.006, 0.006], 4), wood);
    b.part('root', loft([{ y: 0.185, rx: 0.006, rz: 0.098, z: -0.085 }, { y: 0.325, rx: 0.014, rz: 0.055, z: -0.045 }, { y: 0.455, rx: 0.004, rz: 0.008, z: 0.004 }], { n: 8 }), { c: '#efe6d0', v: 0.05, top: 0.1 });
    b.part('root', join(...ring(5, (a, i) => xf(slab(0.095, 0.004, 0.1), { p: [Math.sin(a) * 0.1, 0.02 + (i % 2) * 0.012, Math.cos(a) * 0.17], r: [Math.cos(a) * -0.24, 0.3 * i, Math.sin(a) * 0.24] }))), { c: '#b79a6d', v: 0.08, top: 0.1 });
  },
};

export const COAST_THINGS: Readonly<Record<string, CharacterDefinition>> = {
  roof_rope: roofRope, sea_glass: seaGlass, scurvy_grass: scurvyGrass, gull_nest: gullNest, letter_nest: letterNest, tarpaulin, round_stones: roundStones, kale_head: kale, glass_finger: glassFinger, weather_bottle: weatherBottle, old_lamp: oldLamp, carried_coffin: coffin, turned_boat: turnedBoat, band_drum: bandDrum, toy_boat: toyBoat,
};
