import { mulberry32 } from '@frontier/shared';
import { blade, block, cloth, dome, isBladeEdge, join, loft, rock, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { bowAnims } from '../../clips/bow.ts';
import { withPosture } from '../../clips/folk.ts';
import { sabreAnims } from '../../clips/sabre.ts';
import { staffAnims } from '../../clips/staff.ts';
import { belt, castGlow } from '../../parts.ts';
import type { ExtraBone } from '../../rig.ts';
import { lump, ring, ROPE } from '../giants/kit.ts';
import { folk } from '../npcs.ts';
import { fringe, personRig, strip } from './kit.ts';

/**
 * The Glasswalkers of the Sunscar. Where lightning strikes a dune it leaves glass, and they walk after
 * the storms and dig it out. Faces behind polished plate, because the sun there has a temper too:
 * from far off you see a flash, and then nothing, and then rather a lot of them.
 */
const FOE = { rim: '#fff0c4', rimStrength: 0.85, headScale: 1.1, glows: [] as string[] };
const SAND = '#d8bd8a', CLAY = '#b5573a', NIGHT = '#2f3a5c', SALT = '#efe6cf', TEAL = '#4fb0a4';
/** Glass with the light inside it: three greens, brightest along the edge. */
const GLASS: Paint = { v: 0.05, top: 0.24, glow: 0.3, c: (f) => (f.g % 3 === 0 ? '#b8f4dc' : f.g % 3 === 1 ? '#5fc4ae' : '#2f8f88') }, PLATE: Paint = { v: 0.04, top: 0.3, c: (f) => (f.ny > 0.25 ? '#fff6d8' : f.nx > 0.3 ? '#a87e42' : f.ny < -0.3 ? '#8a6434' : '#e0b868') };
const stripes = (cols: number, a: string, c: string, d: string) => (f: Facet): string => { const r = Math.floor(f.g / 2 / cols) % 5; return r === 1 ? c : r === 3 ? d : a; };
/** Head wound in four cloths, a mirror over the eyes, and one end left long for the wind. */
function veil(b: Body, a: string, c: string, mirror: 'visor' | 'disc'): void {
  // Three turns, wide over the brow and pinched on top, the last one tucked in crooked.
  b.part('head', join(...[0, 1, 2].map((i) => { const k = 1 - i * 0.13, y = 0.235 + i * 0.062, t = i % 2 ? 0.24 : -0.2; return loft([{ y: y - 0.035, rx: 0.176 * k, rz: 0.19 * k, tx: t }, { y, rx: 0.232 * k, rz: 0.24 * k, z: -0.012, tx: t }, { y: y + 0.04, rx: 0.2 * k, rz: 0.21 * k, z: -0.016, tx: t }, { y: y + 0.07, rx: 0.11 * k, rz: 0.12 * k, z: -0.02 }], { n: 11 }); }), xf(tube([[0.05, 0, 0], [0.12, 0.06, -0.02], [0.17, 0.02, -0.06]], [0.03, 0.045, 0.006], 5, 0.6), { p: [0, 0.42, 0.02] })), { c: (f) => (f.y > 0.355 ? c : f.ny < -0.25 ? c : a), v: 0.09, top: 0.16 });
  // Mouth and throat covered, thin at the neck: what they breathe out they would like back.
  b.part('head', loft([{ y: -0.1, rx: 0.105, rz: 0.105, z: -0.01 }, { y: -0.03, rx: 0.112, rz: 0.13, z: 0.012 }, { y: 0.05, rx: 0.148, rz: 0.178, z: 0.02 }, { y: 0.14, rx: 0.166, rz: 0.192, z: 0.014 }, { y: 0.22, rx: 0.165, rz: 0.18, z: 0 }], { n: 10 }), { c: a, v: 0.1, top: 0.08 }); b.part('head', join(...[0.0, 0.052].map((y, i) => tube([[-0.15 - i * 0.012, y + 0.07, 0.02], [-0.06, y + 0.012, 0.17 + i * 0.012], [0.06, y, 0.17 + i * 0.012], [0.15 + i * 0.012, y + 0.05, 0.02]], [0.008, 0.013, 0.013, 0.008], 4))), { c, v: 0.08, line: 0.5 });
  if (mirror === 'visor') { b.part('head', loft([{ y: 0.085, rx: 0.165, rz: 0.2, z: 0.026 }, { y: 0.16, rx: 0.2, rz: 0.236, z: 0.026 }, { y: 0.235, rx: 0.196, rz: 0.22, z: 0.03 }], { n: 6, arc: [-1.2, 1.2], thick: 0.024 }), PLATE); b.part('head', loft([{ y: 0.152, rx: 0.202, rz: 0.238, z: 0.028 }, { y: 0.17, rx: 0.203, rz: 0.238, z: 0.028 }], { n: 6, arc: [-0.86, 0.86], thick: 0.012 }), { c: '#1f1a26', line: 0, v: 0, top: 0 }); }
  else { b.part('head', xf(dome(Array.from({ length: 12 }, (_, i): [number, number] => { const q = (i / 12) * 6.283; return [Math.cos(q) * 0.16, Math.sin(q) * 0.17]; }), [{ s: 0.96, z: 0 }, { s: 1, z: 0.02 }, { s: 0.7, z: 0.055 }], 0.02), { p: [0, 0.16, 0.175] }), PLATE); b.part('head', join(xf(block(0.2, 0.014, 0.01), { p: [0, 0.17, 0.243] }), xf(block(0.014, 0.12, 0.01), { p: [0, 0.13, 0.243] })), { c: '#1f1a26', line: 0, v: 0, top: 0 }); }
}
/** Robe in panels over loose trousers; shoulder cloth in stripes. */
function robes(b: Body, ground: string, a: string, c: string, long: number): void {
  folk(b, { tunic: ground, trim: a, sleeve: SALT, legs: NIGHT, skin: '#8a5a3e', hair: '#2a2024', boots: '#7a5236', long });
  b.part('chest', warp(loft([{ y: -0.04, rx: 0.34, rz: 0.25 }, { y: 0.14, rx: 0.31, rz: 0.225 }, { y: 0.26, rx: 0.22, rz: 0.18 }, { y: 0.34, rx: 0.13, rz: 0.13 }], { n: 13 }), (x, y, z) => [x, y - Math.max(0, z) * 0.35, z]), { v: 0.08, top: 0.14, c: (f) => { const j = Math.floor(f.g / 13); return j === 0 ? a : j === 1 ? ground : c; } }); b.part('chest', fringe(17, -0.08, [0.33, 0.24], 0.13, 0.024, { flare: 0.02, seed: 8, rag: 0.3 }), { c: a, v: 0.1, line: 0.6 });
  b.part('cape0', xf(cloth({ w0: 0.42, w1: 0.74, len: 0.92, cols: 7, rows: 10, thick: 0.022, curl: 0.14, pleat: 0.02, hem: (u) => 0.05 * Math.sin(u * 5) }), { r: [0, Math.PI, 0] }), { v: 0.08, c: stripes(7, ground, a, c) }, chain([b.bone('cape0'), b.bone('cape1')], [0.42, 0.48]));
  belt(b, 'hips', 0.08, 0.212, 0.18, 0.12, { c: (f) => (f.g % 2 ? a : c), v: 0.08 }); b.sides((s, n) => { b.part(`fore${n}`, join(...[-0.24, -0.2, -0.16].map((y) => ring(0.062, 0.062, 0.012, 8, 4, [0, y, 0]))), { c: '#d9a33a', v: 0.08, top: 0.3 }); b.part(`shin${n}`, join(...[0, 1, 2].map((i) => loft([{ y: -0.28 + i * 0.09, r: 0.094, tx: i % 2 ? 0.3 : -0.3 }, { y: -0.22 + i * 0.09, r: 0.098, tx: i % 2 ? 0.3 : -0.3 }], { n: 7 }))), { c: SALT, v: 0.1 }); void s; });
}
const FLOW: readonly ExtraBone[] = [strip('tie0', 'head', [0.06, 1.74, -0.17], { stiff: 14, back: 0.34, lift: 0.14, flutter: 2.6 }), strip('tie1', 'tie0', [0.06, 1.42, -0.17], { stiff: 12, back: 0.1, lift: 0.06, flutter: 3 })];
/** The long end of the head cloth, on two bones, tasselled. */
const flow = (b: Body, a: string, c: string): void => { b.part('tie0', cloth({ w0: 0.1, w1: 0.13, len: 0.7, cols: 2, rows: 8, thick: 0.012 }), { v: 0.08, c: (f) => (Math.floor(f.g / 4) % 4 === 1 ? c : a) }, chain([b.bone('tie0'), b.bone('tie1')], [0.32, 0.38])); b.part('tie1', join(...[-0.04, 0, 0.04].map((x) => tube([[x, -0.36, 0], [x * 1.3, -0.44, 0], [x * 1.5, -0.52, 0]], [0.012, 0.018, 0.003], 4))), { c, v: 0.1 }); };

const BLADE_RIG = personRig([...FLOW, strip('skin', 'hips', [0.24, 0.96, -0.02], { stiff: 30, flutter: 0.4 })]);
/** Carries his water where he can hear it. */
export const nomadBlade: CharacterDefinition = {
  ...FOE, rig: BLADE_RIG, height: 2.02, radius: 0.5, muzzle: { bone: 'handR', at: [0, 0, 1.0] },
  anim: withPosture(BLADE_RIG, sabreAnims(BLADE_RIG), { spRx: 0.03, hdRx: 0.02 }, { hipY: -0.12, spRx: 0.14, hdRx: -0.1 }, { sway: 1.3, bob: 0.05 }),
  build(b) {
    robes(b, CLAY, SALT, NIGHT, 0.46); veil(b, CLAY, SALT, 'visor'); flow(b, CLAY, SALT);
    b.part('skin', join(tube([[0, 0.02, 0], [0, -0.06, 0.01]], [0.008, 0.008], 4), loft([{ y: -0.3, rx: 0.06, rz: 0.05 }, { y: -0.22, rx: 0.095, rz: 0.075 }, { y: -0.12, rx: 0.07, rz: 0.055 }, { y: -0.05, rx: 0.024, rz: 0.024 }], { n: 8 })), { c: '#8a5c3a', v: 0.12, top: 0.18 });
    // A blade of storm glass, ground for a year. If it breaks he has two knives and a longer walk.
    b.part('handR', toGrip(tube([[0, -0.14, 0], [0.01, 0, 0], [0, 0.12, 0]], [0.024, 0.021, 0.024], 6)), { c: NIGHT, v: 0.1 }); b.part('handR', toGrip(join(lump(2, 0.036, [1, 1, 1], [0, -0.16, 0]), tube([[-0.09, 0.17, 0], [0, 0.13, 0], [0.09, 0.16, 0]], [0.014, 0.026, 0.014], 5))), { c: '#d9a33a', v: 0.08, top: 0.3 });
    b.part('handR', toGrip(warp(blade([{ y: 0.13, l: 0.045, r: -0.045, t: 0.02, b: 0.03 }, { y: 0.4, l: 0.06, r: -0.045, t: 0.02, b: 0.034 }, { y: 0.7, l: 0.085, r: -0.03, t: 0.018, b: 0.036 }, { y: 0.95, l: 0.075, r: 0.0, t: 0.014, b: 0.03 }, { y: 1.14, l: 0.0, r: 0.02, t: 0.004, b: 0.012 }]), (x, y, z) => [x + Math.max(0, y - 0.15) ** 2 * 0.2, y, z])), { ...GLASS, c: (f) => (isBladeEdge(f.g) ? '#dffff0' : f.y > 0.6 ? '#7fd6c0' : '#3f9f96') });
    b.part('hips', join(...[-0.06, 0.05].map((x, i) => xf(join(loft([{ y: -0.14, r: 0.004 }, { y: 0.0, rx: 0.026, rz: 0.014 }], { n: 4 })), { p: [x, 0.07, 0.2], r: [-0.1, 0, 0.5 - i * 0.2] }))), GLASS); b.part('hips', join(...[-0.06, 0.05].map((x, i) => xf(tube([[0, 0, 0], [0, 0.09, 0]], [0.016, 0.02], 5), { p: [x, 0.07, 0.2], r: [-0.1, 0, 0.5 - i * 0.2] }))), { c: NIGHT, v: 0.1 });
  },
};

const BOW_RIG = personRig([...FLOW, { name: 'string', parent: 'handL', pos: [0.25, 1.06, 0], drive: { k: 'string', axis: 'y', pull: 1 } }, { name: 'arrow', parent: 'handL', pos: [0.25, 1.06, 0], drive: { k: 'none' } }]);
/** Shoots glass. It is kinder than iron going in and a great deal worse coming out. */
export const nomadArcher: CharacterDefinition = {
  ...FOE, rig: BOW_RIG, height: 2.02, radius: 0.5, muzzle: { bone: 'handL', at: [0, 0, 0.2] },
  anim: withPosture(BOW_RIG, bowAnims(BOW_RIG), { spRx: 0.02 }, { spRx: 0.05 }, { sway: 1.2 }),
  build(b) {
    robes(b, SAND, TEAL, NIGHT, 0.42); veil(b, NIGHT, SAND, 'visor'); flow(b, NIGHT, TEAL);
    // Horn bow, bent the wrong way and glad to go back.
    const lim = (s: number): V3[] => [[0, -0.01, s * 0.05], [0, -0.07, s * 0.26], [0, -0.03, s * 0.5], [0, 0.12, s * 0.64], [0, 0.17, s * 0.74], [0, 0.11, s * 0.84]], hand = b.bone('handL'), str = b.bone('string'), wide = [0.03, 0.04, 0.034, 0.026, 0.02, 0.01];
    b.part('handL', join(tube(lim(1), wide, 6, 0.7), tube(lim(-1), wide, 6, 0.7)), { c: (f) => (f.g % 12 < 6 ? '#6b4632' : '#d9b47a'), v: 0.1, top: 0.18 }); b.part('handL', join(tube([[0, -0.01, -0.11], [0, -0.012, 0], [0, -0.01, 0.11]], [0.034, 0.042, 0.034], 6), ...[-0.4, 0.4].map((z) => tube([[0, -0.055, z * 0.9], [0, -0.04, z * 1.1]], [0.046, 0.046], 6))), { c: CLAY, v: 0.1 });
    for (const s of [-1, 1]) b.part('handL', tube([[0, 0.2, 0], [0, 0.16, s * 0.76]], [0.006, 0.006], 3), { c: SALT, v: 0, line: 0.35 }, (_x, _y, z) => (Math.abs(z) < 0.1 ? [[str, 1]] : [[hand, 1]]));
    b.part('arrow', join(tube([[0, 0, 0], [0, 0, 0.84]], [0.011, 0.011], 4), ...[0, 2.1, 4.2].map((r) => xf(block(0.008, 0.05, 0.13, { y0: 0.01 }), { p: [0, 0, 0.09], r: [0, 0, r] }))), { c: SALT, line: 0.6 }); b.part('arrow', xf(loft([{ y: 0.8, r: 0.014 }, { y: 0.86, r: 0.036 }, { y: 1.02, r: 0.002 }], { n: 4 }), { r: [Math.PI / 2, 0, 0] }), GLASS);
    // Quiver slung low behind, heads up, so everybody can see what they are getting.
    const tilt = { p: [0.1, 0.06, -0.24] as V3, r: [0.2, 0, -0.42] as V3 }; b.part('chest', xf(loft([{ y: -0.34, r: 0.055 }, { y: 0.1, r: 0.078 }, { y: 0.12, r: 0.084 }, { y: 0.16, r: 0.084 }], { n: 8 }), tilt), { c: (f) => (f.g > 15 ? '#d9a33a' : f.g % 4 === 0 ? CLAY : '#7a4a32'), v: 0.1, top: 0.16 }); b.part('chest', xf(join(...[[-0.03, 0.02], [0.03, 0.03], [0.0, -0.03], [0.045, -0.02], [-0.04, -0.03]].map(([x, z], i) => loft([{ y: 0.14, r: 0.01, x, z }, { y: 0.26 + i * 0.016, r: 0.01, x, z }, { y: 0.29 + i * 0.016, r: 0.026, x, z }, { y: 0.39 + i * 0.016, r: 0.002, x, z }], { n: 4 }))), tilt), GLASS);
    b.part('chest', xf(loft([{ y: -0.02, rx: 0.3, rz: 0.235, z: 0.0 }, { y: 0.02, rx: 0.3, rz: 0.235, z: 0.0 }], { n: 12 }), { p: [0, 0.1, 0], r: [0, 0, 0.62] }), { c: '#7a4a32', v: 0.1 });
  },
};

const SEER_RIG = personRig([...FLOW, { name: 'shade', parent: 'chest', pos: [0, 1.46, -0.22], drive: { k: 'cloth', stiff: 40, lift: 0.03, back: 0, min: -0.12, max: 0.14, flutter: 1 } }, ...[0, 1, 2, 3, 4].map((i): ExtraBone => strip(`rib${i}`, 'shade', [Math.sin((i - 2) * 0.75 + Math.PI) * 0.6, 2.5, -0.1 + Math.cos((i - 2) * 0.75 + Math.PI) * 0.5], { stiff: 18, flutter: 2.4 })), { name: 'burn', parent: 'handR', pos: [-0.25, 0.86, 1.34], drive: { k: 'pulse', amount: 0.3, rate: 3.2 } }, { name: 'glowS', parent: 'handR', pos: [-0.25, 0.86, 1.34], drive: { k: 'glow' } }]);
/** Owns a lens, a parasol, and the noon. */
export const nomadSeer: CharacterDefinition = {
  ...FOE, rig: SEER_RIG, height: 2.5, radius: 0.55, rim: '#fff4c8', rimStrength: 1, muzzle: { bone: 'glowS', at: [0, 0, 0] }, castMuzzle: { bone: 'glowS', at: [0, 0, 0] }, glows: ['glowS', 'glowL'], castTint: '#ffe08a',
  anim: withPosture(SEER_RIG, staffAnims(SEER_RIG), { spRx: 0.05, rx: -0.42, rz: 0.32 }, { spRx: 0.12, hdRx: -0.1 }, { stride: 0.92 }),
  build(b) {
    robes(b, SALT, TEAL, CLAY, 0.58); veil(b, SALT, TEAL, 'disc'); flow(b, TEAL, SALT);
    // Her own shade, carried on a frame. Everybody else in the desert has to make do with evening.
    b.part('shade', join(tube([[0, -0.3, 0.02], [0, 0.4, -0.06], [0, 0.98, 0.06]], [0.022, 0.022, 0.018], 6), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * 0.785; return tube([[0, 1.0, 0.06], [Math.sin(a) * 0.36, 1.04, 0.1 + Math.cos(a) * 0.36], [Math.sin(a) * 0.7, 0.92, 0.12 + Math.cos(a) * 0.66]], [0.01, 0.012, 0.008], 4); })), { c: '#7a5236', v: 0.12 });
    const top = xf(loft([{ y: 0, rx: 0.71, rz: 0.67 }, { y: 0.12, rx: 0.4, rz: 0.38 }, { y: 0.17, rx: 0.12, rz: 0.12 }, { y: 0.27, r: 0.012 }], { n: 16, capBot: false }), { p: [0, 0.915, 0.12] }); b.part('shade', top, { v: 0.07, top: 0.12, c: (f) => { const j = Math.floor(f.g / 16), k = Math.floor((f.g % 16) / 2); return j === 0 ? (k % 2 ? TEAL : SALT) : k % 2 ? SALT : CLAY; } }); b.part('shade', xf(loft([{ y: 0.0, rx: 0.68, rz: 0.64 }, { y: 0.1, rx: 0.38, rz: 0.36 }], { n: 16 }), { p: [0, 0.9, 0.12] }), { c: '#8a6a52', v: 0.06, line: 0 }); b.part('shade', xf(fringe(26, 0, [0.7, 0.66], 0.15, 0.034, { flare: 0, seed: 5, rag: 0.2 }), { p: [0, 0.92, 0.12] }), { c: (f) => (f.g % 3 ? CLAY : '#d9a33a'), v: 0.1, line: 0.6 });
    for (let i = 0; i < 5; i++) b.part(`rib${i}`, join(tube([[0, 0.02, 0], [0, -0.12, 0]], [0.005, 0.005], 3), xf(rock(mulberry32(i), 0.04, { detail: 0, cuts: 1, squash: [0.7, 1.4, 0.5] }), { p: [0, -0.16 - (i % 2) * 0.05, 0] })), GLASS);
    // Burning glass in a brass hoop. She does not throw anything. She only shows it to the sun.
    b.part('handR', toGrip(tube([[0, -0.86, 0], [0.012, 0, 0], [0, 0.98, 0]], [0.02, 0.024, 0.024], 7)), { c: '#6b4632', v: 0.1 }); const lens = xf(dome(Array.from({ length: 14 }, (_, i): [number, number] => { const a = (i / 14) * 6.283; return [Math.cos(a) * 0.25, Math.sin(a) * 0.25]; }), [{ s: 1, z: 0 }, { s: 0.7, z: 0.035 }, { s: 0.34, z: 0.05 }], 0.03), { p: [0, 1.34, -0.01] }); b.part('handR', toGrip(lens), { ...GLASS, glow: 0.45, c: (f) => (f.g % 5 === 0 ? '#e8fff4' : f.g % 2 ? '#a8ecd8' : '#7fd6c4') });
    b.part('handR', toGrip(join(xf(ring(0.27, 0.27, 0.026, 16, 5), { p: [0, 1.34, 0], r: [1.57, 0, 0] }), tube([[-0.16, 1.1, 0], [0, 0.98, 0], [0.16, 1.1, 0]], [0.012, 0.034, 0.012], 5), ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = -1.8 + i * 0.6; return xf(loft([{ y: 0.27, rx: 0.024, rz: 0.012 }, { y: 0.36 + (i % 2) * 0.04, r: 0.003 }], { n: 4 }), { p: [0, 1.34, 0], r: [0, 0, a] }); }))), { c: (f) => (f.g % 5 ? '#d9a33a' : '#a8742a'), v: 0.08, top: 0.3 }); b.part('burn', lump(3, 0.05, [1, 1, 1], [0, 0, 0]), { c: '#fff6c8', glow: 1, line: 0, v: 0 }); b.part('handR', toGrip(join(...[0.7, 0.78].map((y) => ring(0.03, 0.03, 0.014, 7, 4, [0, y, 0])))), ROPE);
    castGlow(b, 'glowS', 0.2); castGlow(b, 'glowL', 0.09);
  },
};
