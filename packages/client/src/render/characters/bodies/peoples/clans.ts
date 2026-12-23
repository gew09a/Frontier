import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { blade, block, cloth, isBladeEdge, join, loft, rock, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { withPosture } from '../../clips/folk.ts';
import { greatswordAnims } from '../../clips/greatsword.ts';
import { staffAnims } from '../../clips/staff.ts';
import { laid } from '../../clips/monsters/lie.ts';
import { belt, castGlow, horn, limb } from '../../parts.ts';
import { tufts } from '../beast-kit.ts';
import { ROPE } from '../giants/kit.ts';
import { folk } from '../npcs.ts';
import { fringe, necklace, personRig, strip } from './kit.ts';

/** Clans of the Highmarch. Felt a finger thick, colours you can find a body by in the snow, and a grudge for every pass. */

const FOE = { rim: '#ffe9d2', rimStrength: 0.7, headScale: 1.1, glows: [] as string[] };
const RED = '#a5372c', CREAM = '#e2d3b0', BLACK = '#33292b', BLUE = '#3c6a86';
/** Woven zigzag over the rows and columns of a cloth. */
const zigzag = (cols: number, ground: string, a: string, c: string) => (f: Facet): string => { const row = Math.floor(f.g / 2 / cols), col = Math.floor(f.g / 2) % cols, k = (row + (col % 2)) % 4; return f.g >= cols * 2 * 12 ? BLACK : k === 0 ? a : k === 2 ? c : ground; };
/** Sheep turned inside out: a collar of fleece. */
const fleece = (n: number, y: number, rx: number, rz: number, seed = 3): Poly => { const r = mulberry32(seed); return join(...Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return xf(rock(r, 0.062 + r() * 0.02, { detail: 0, cuts: 0, rough: 0.12 }), { p: [Math.sin(a) * rx, y + (i % 2) * 0.02, Math.cos(a) * rz], r: [r() * 3, r() * 3, 0] }); })); };
const WOOL: Paint = { c: (f) => (f.ny > 0.2 ? '#e9ddc2' : '#b9a98a'), v: 0.09 };
const cloak = (b: Body, len: number, w: number, ground: string, a: string, c: string): void => b.part('cape0', xf(cloth({ w0: 0.46, w1: w, len, cols: 8, rows: 10, thick: 0.03, curl: 0.16, pleat: 0.012 }), { r: [0, Math.PI, 0] }), { v: 0.08, c: zigzag(8, ground, a, c) }, chain([b.bone('cape0'), b.bone('cape1')], [0.42, 0.48]));
/** Trousers bound from knee to boot. */
const bindings = (b: Body, c: string): void => b.sides((_s, n) => b.part(`shin${n}`, join(...[0, 1, 2, 3, 4].map((i) => loft([{ y: -0.29 + i * 0.058, r: 0.098 + i * 0.002, tx: i % 2 ? 0.3 : -0.3 }, { y: -0.262 + i * 0.058, r: 0.1 + i * 0.002, tx: i % 2 ? 0.3 : -0.3 }], { n: 7 }))), { c, v: 0.1 }));

const RAID_RIG = personRig([strip('plaitR', 'head', [-0.08, 1.46, 0.14], { stiff: 26, back: -0.1, flutter: 0.6 }), strip('plaitL', 'head', [0.08, 1.46, 0.14], { stiff: 24, back: -0.1, flutter: 0.6 })], { shoulderX: 0.29, shoulderY: 1.46 });
export const clanRaider: CharacterDefinition = {
  ...FOE, rig: RAID_RIG, height: 2.12, radius: 0.55, muzzle: { bone: 'handR', at: [0, 0, 1.0] },
  anim: withPosture(RAID_RIG, greatswordAnims(RAID_RIG), { spRx: 0.06, hdRx: 0.04 }, { spRx: 0.16, chRx: 0.04, hdRx: -0.14, hipY: -0.11, rx: -0.38, ry: 0.06, rz: 0.24, rh: -0.3, rp: -1.3 }, { sway: 1.6, bob: 0.07 }),
  build(b) {
    folk(b, { tunic: '#75654e', trim: RED, sleeve: '#8a7a60', legs: '#55483e', skin: '#c08a68', hair: '#b06a38', boots: '#4a382c', long: 0.3, beard: '#b8703c' });
    bindings(b, CREAM); cloak(b, 0.94, 0.86, RED, CREAM, BLACK); b.part('chest', fleece(13, 0.27, 0.25, 0.19), WOOL);
    // Boiled hide with horn plates sewn on.
    b.part('chest', loft([{ y: -0.05, rx: 0.232, rz: 0.19 }, { y: 0.1, rx: 0.262, rz: 0.205, z: 0.01 }, { y: 0.22, rx: 0.235, rz: 0.175 }], { n: 11 }), { c: '#5b4232', v: 0.1 }); b.part('chest', join(...[-1.5, -0.5, 0.5, 1.5].flatMap((i) => [0.0, 0.1].map((y) => xf(block(0.085, 0.085, 0.022, { bev: 0.012, tx: 0.8 }), { p: [i * 0.092, y + (Math.abs(i) > 1 ? 0.01 : 0), 0.212 - i * i * 0.018], r: [-0.08, i * 0.32, 0] })))), { c: (f) => (f.g % 3 ? '#cdb98e' : '#a08a62'), v: 0.1, top: 0.2 });
    belt(b, 'hips', 0.08, 0.215, 0.18, 0.1, { c: RED }, { c: PAL.brassDark, top: 0.24 });
    // Tall felt cap, flap up; plaits in the beard with a bead for each winter he would rather forget.
    b.part('head', loft([{ y: 0.2, rx: 0.178, rz: 0.188 }, { y: 0.3, rx: 0.17, rz: 0.18 }, { y: 0.5, rx: 0.13, rz: 0.135, x: 0.02 }, { y: 0.62, rx: 0.07, rz: 0.075, x: 0.06, z: -0.03 }, { y: 0.64, rx: 0.02, rz: 0.02, x: 0.07, z: -0.03 }], { n: 10 }), { c: (f) => (f.y > 0.42 && f.y < 0.54 ? CREAM : f.g % 10 === 4 ? BLACK : BLUE), v: 0.09, top: 0.16 }); b.part('head', fleece(11, 0.22, 0.17, 0.18, 7), WOOL);
    for (const n of ['plaitR', 'plaitL'] as const) { b.part(n, tube([[0, 0.05, -0.02], [0, -0.1, 0.02], [0, -0.26, 0], [0, -0.33, 0]], [0.04, 0.036, 0.026, 0.012], 5), { c: (f) => (f.g % 10 < 5 ? '#b8703c' : '#96552c'), v: 0.1 }); b.part(n, xf(rock(mulberry32(2), 0.026, { detail: 0, cuts: 0 }), { p: [0, -0.27, 0] }), { c: BLUE, v: 0.08 }); }
    // Blue clay, two fingers wide.
    b.part('head', join(xf(block(0.27, 0.026, 0.012), { p: [0, 0.168, 0.166] }), xf(block(0.03, 0.08, 0.012), { p: [0, 0.12, 0.2] })), { c: BLUE, line: 0, v: 0.05 }); b.sides((s, n) => { b.part(`fore${n}`, join(...[-0.12, -0.16, -0.2].map((y) => loft([{ y: y - 0.01, r: 0.064 }, { y: y + 0.01, r: 0.065 }], { n: 7 }))), { c: BLUE, line: 0, v: 0.05 }); void s; });
    // Long axe: a door-breaker's head on a flagpole of ash.
    b.part('handR', toGrip(tube([[0, -0.62, 0], [0.01, -0.1, 0], [-0.01, 0.5, 0], [0, 1.1, 0]], [0.024, 0.027, 0.027, 0.025], 6)), { c: PAL.wood, v: 0.1 });
    const head = warp(xf(blade([{ y: -0.4, l: 0.34, r: -0.24, t: 0.004, b: 0.05 }, { y: -0.2, l: 0.4, r: -0.06, t: 0.018, b: 0.1 }, { y: -0.06, l: 0.42, r: 0.05, t: 0.03, b: 0.11 }, { y: 0.08, l: 0.4, r: 0.05, t: 0.026, b: 0.1 }, { y: 0.24, l: 0.3, r: -0.16, t: 0.004, b: 0.05 }]), { p: [-0.02, 0.9, 0] }), (x, y, z) => [x * (x < -0.1 ? 1 : 0.9), y, z]);
    b.part('handR', toGrip(head), { c: (f) => (isBladeEdge(f.g) && f.x < -0.12 ? '#f3ead2' : '#8f8c8c'), v: 0.08, top: 0.14 }); b.part('handR', toGrip(join(loft([{ y: 0.8, r: 0.042 }, { y: 1.0, r: 0.042 }], { n: 6 }), horn([[0.02, 0.9, 0], [0.12, 0.92, 0], [0.2, 0.86, 0]], 0.035, 4))), { c: '#5a565b', v: 0.1, top: 0.22 }); b.part('handR', toGrip(join(...[-0.1, 0.0, 0.1].map((y) => loft([{ y: y + 0.3, r: 0.034 }, { y: y + 0.36, r: 0.034 }], { n: 6 })))), { c: RED, v: 0.1 });
  },
};

const STREAMERS = [0, 1, 2, 3, 4], S = (i: number): number => 1.16 + (i % 2) * 0.1;
const SEER_RIG = personRig([
  ...STREAMERS.map((i) => ({ name: `flag${i}`, parent: 'handR', pos: [-0.25 + Math.cos(i * 1.05 - 2.1) * 0.0, 0.86 + 0.0, S(i)] as V3, drive: { k: 'cloth' as const, stiff: 14 + i * 2, lift: 0.14, back: 0.24 + i * 0.05, min: -0.8, max: 1.5, side: (i - 2) * 0.26, flutter: 3 } })), strip('beard', 'head', [0, 1.42, 0.2], { stiff: 26, back: -0.06, flutter: 1 }),
]);
/** Reads the weather in a goat. The goat was against it. */
export const clanSeer: CharacterDefinition = {
  ...FOE, rig: SEER_RIG, height: 2.35, radius: 0.5, rim: '#e4f0ff', rimStrength: 0.9, muzzle: { bone: 'handR', at: [0, 0, 1.3] }, castMuzzle: { bone: 'handR', at: [0, 0, 1.3] }, glows: ['glowL'], castTint: '#9fdcff',
  anim: laid(withPosture(SEER_RIG, staffAnims(SEER_RIG), { spRx: 0.16, chRx: 0.1, hdRx: -0.16, rx: -0.42, rz: 0.3 }, { spRx: 0.18, hdRx: -0.2 }, { stride: 0.88, sway: 1.3 }), 0.1),
  build(b) {
    folk(b, { tunic: '#5f5a50', trim: BLUE, sleeve: '#7f7664', legs: '#4c443c', skin: '#b07f62', hair: '#cfc6b4', boots: '#43342a', long: 0.5 });
    bindings(b, '#7a93a0'); cloak(b, 1.02, 1.0, BLUE, CREAM, RED); b.part('chest', loft([{ y: 0.0, rx: 0.33, rz: 0.25 }, { y: 0.18, rx: 0.28, rz: 0.21 }, { y: 0.31, rx: 0.14, rz: 0.14 }], { n: 12 }), { v: 0.09, c: (f) => (f.g < 12 ? (f.g % 2 ? CREAM : RED) : BLUE) }); b.part('chest', fringe(16, 0.02, [0.32, 0.24], 0.16, 0.026, { flare: 0.03, seed: 4, rag: 0.4 }), { c: CREAM, v: 0.1, line: 0.7 });
    b.part('chest', necklace(7, 0.12, 0.026, { x: 0.16, y: 0.24, z: 0.26, long: 1.6 }), { c: PAL.bone, v: 0.08 });
    // Goat skull over the brow, horns longer than her arms.
    const bone: Paint = { c: (f) => (f.ny > 0.4 ? '#efe4c8' : '#cbbb95'), v: 0.07, top: 0.14 };
    b.part('head', loft([{ y: 0.11, rx: 0.045, rz: 0.05, z: 0.27, sq: 0.3 }, { y: 0.17, rx: 0.062, rz: 0.08, z: 0.235, sq: 0.3 }, { y: 0.27, rx: 0.13, rz: 0.13, z: 0.12, sq: 0.2 }, { y: 0.36, rx: 0.155, rz: 0.16, z: 0.03 }, { y: 0.42, rx: 0.1, rz: 0.11, z: 0.0 }], { n: 9 }), bone); for (const s of [-1, 1]) b.part('head', xf(rock(mulberry32(4), 0.038, { detail: 0, cuts: 0, squash: [0.6, 1, 1] }), { p: [s * 0.118, 0.285, 0.165] }), { c: '#241c1c', line: 0, v: 0 });
    b.part('head', join(...[-1, 1].map((s) => tube([[s * 0.07, 0.4, 0.05], [s * 0.13, 0.58, 0.0], [s * 0.24, 0.74, -0.12], [s * 0.38, 0.78, -0.28], [s * 0.5, 0.7, -0.38], [s * 0.56, 0.58, -0.4]], [0.052, 0.046, 0.04, 0.032, 0.02, 0.003], 7))), { c: (f) => (f.g % 14 < 7 ? '#8a7355' : '#6b5743'), v: 0.1, top: 0.24 });
    b.part('head', join(...[-1, 1].map((s) => tube([[s * 0.24, 0.72, -0.12], [s * 0.25, 0.58, -0.1], [s * 0.24, 0.46, -0.1]], [0.012, 0.016, 0.022], 4))), { c: RED, v: 0.1 });
    b.part('head', xf(block(0.27, 0.05, 0.012), { p: [0, 0.185, 0.16] }), { c: BLUE, line: 0, v: 0.05 }); b.part('head', join(...[-1, 1].map((s) => xf(block(0.036, 0.018, 0.01), { p: [s * 0.062, 0.19, 0.169], r: [0, s * 0.3, 0] }))), { c: '#eaf6ff', glow: 0.7, line: 0, v: 0 });
    b.part('beard', tufts([[[0, 0.05, -0.05], [0.0, -0.3, 0.02], 0.06], [[0.05, 0.06, -0.06], [0.08, -0.2, 0.0], 0.045], [[-0.05, 0.06, -0.06], [-0.08, -0.22, 0.0], 0.045]]), { c: '#d8cfbd', v: 0.08 });
    b.sides((s, n) => { b.part(`fore${n}`, limb(0.24, 0.09, 0.1, { n: 8 }), { c: '#7f7664', v: 0.1 }); b.part(`fore${n}`, loft([{ y: -0.25, r: 0.108 }, { y: -0.19, r: 0.106 }], { n: 8 }), { c: s > 0 ? RED : BLUE, v: 0.08 }); castGlow(b, `glow${n}`, 0.09); });
    // Pole of the pass: a hoop, a bell, and a strip of cloth for everyone who asked about tomorrow.
    b.part('handR', toGrip(tube([[0, -0.94, 0], [0.015, -0.2, 0], [-0.015, 0.5, 0], [0, 1.18, 0]], [0.024, 0.028, 0.027, 0.024], 6)), { c: PAL.woodDark, v: 0.12 }); const hoop: V3[] = Array.from({ length: 11 }, (_, i) => { const a = -2.6 + (i / 10) * 5.2; return [Math.sin(a) * 0.17, 1.36 + Math.cos(a) * 0.17, 0]; });
    b.part('handR', toGrip(tube(hoop, hoop.map((_, i) => (i % 10 === 0 ? 0.012 : 0.022)), 5)), { c: '#8a7355', v: 0.1 }); b.part('handR', toGrip(join(tube([[0, 1.52, 0], [0, 1.42, 0]], [0.008, 0.008], 4), loft([{ y: 1.3, r: 0.055 }, { y: 1.33, r: 0.046 }, { y: 1.41, r: 0.02 }], { n: 7 }))), { c: PAL.brass, v: 0.08, top: 0.26 }); b.part('handR', toGrip(join(...[1.12, 1.2].map((y) => loft([{ y: y - 0.02, r: 0.036 }, { y: y + 0.02, r: 0.036 }], { n: 6 })))), ROPE);
    const hues = [RED, CREAM, BLUE, '#c98f3a', BLACK];
    STREAMERS.forEach((i) => b.part(`flag${i}`, cloth({ w0: 0.05, w1: 0.075, len: 0.46 + (i % 3) * 0.12, cols: 1, rows: 5, thick: 0.01, hem: (u) => 0.05 * u }), { c: hues[i]!, v: 0.1, line: 0.7 }));
  },
};
