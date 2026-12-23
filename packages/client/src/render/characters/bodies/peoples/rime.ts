import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, cloth, dome, join, loft, rock, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { withPosture } from '../../clips/folk.ts';
import { drumAnims } from '../../clips/monsters/giant.ts';
import { spearAnims } from '../../clips/monsters/reach.ts';
import { belt, castGlow, horn, OUTLINES } from '../../parts.ts';
import type { ExtraBone } from '../../rig.ts';
import { tufts } from '../beast-kit.ts';
import { lump, ring, ROPE } from '../giants/kit.ts';
import { folk } from '../npcs.ts';
import { fringe, necklace, personRig, strip } from './kit.ts';

/**
 * People of the floe, up where Frosthollow runs out of land. Everything they own came out of a hole in
 * the ice and most of it argued. Round as barrels in their furs; nobody has counted what is under them.
 */
const FOE = { rim: '#eaf6ff', rimStrength: 0.95, headScale: 1.1, glows: [] as string[] };
const SEAL = '#6f7f90', PELT = '#dfe4e2', RUST = '#b5452f', DEEP = '#33455e', IVORY: Paint = { c: (f) => (f.ny > 0.3 ? '#f6ecd2' : f.g % 5 === 0 ? '#c9b48a' : '#e2d2a8'), v: 0.07, top: 0.16 };
const FUR: Paint = { c: (f) => (f.ny > 0.25 ? '#f7f8f2' : f.g % 3 ? '#cfd6d4' : '#aab6ba'), v: 0.08, top: 0.1 };
/** A roll of fur round a cuff, a hem, a face: lumps in a ring, no two alike. */
const roll = (n: number, y: number, rx: number, rz: number, r: number, seed = 3, z = 0): Poly => { const g = mulberry32(seed); return join(...Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return xf(rock(g, r * (0.88 + g() * 0.3), { detail: 0, cuts: 0, rough: 0.16 }), { p: [Math.sin(a) * rx, y + (i % 2 ? 0.012 : -0.012), Math.cos(a) * rz + z], r: [g() * 3, g() * 3, 0] }); })); };
/** Parka to the thigh with bands of cut hide, mittens, boots of the same. */
function parka(b: Body, skin: string): void {
  folk(b, { tunic: SEAL, trim: DEEP, sleeve: SEAL, legs: '#5a5048', skin, hair: '#221d22', boots: '#7b6a58', long: 0.2 });
  const hide: Paint = { v: 0.09, top: 0.16, c: (f: Facet) => { const j = Math.floor(f.g / 12); return j % 4 === 1 ? (f.g % 2 ? RUST : PELT) : j % 4 === 2 ? DEEP : f.g % 7 === 0 ? '#5f6e7e' : SEAL; } };
  b.part('hips', loft([{ y: -0.34, rx: 0.33, rz: 0.29 }, { y: -0.27, rx: 0.325, rz: 0.285 }, { y: -0.2, rx: 0.315, rz: 0.275 }, { y: -0.13, rx: 0.3, rz: 0.262 }, { y: 0.12, rx: 0.25, rz: 0.21 }], { n: 12, capBot: false }), hide, undefined); b.part('hips', roll(15, -0.35, 0.33, 0.29, 0.056, 4), FUR);
  b.part('spine', loft([{ y: -0.08, rx: 0.25, rz: 0.21 }, { y: 0.2, rx: 0.262, rz: 0.212 }], { n: 12 }), { c: (f) => (f.g % 7 === 0 ? '#5f6e7e' : SEAL), v: 0.09, top: 0.14 }); b.part('chest', loft([{ y: -0.06, rx: 0.265, rz: 0.212 }, { y: 0.06, rx: 0.29, rz: 0.225 }, { y: 0.12, rx: 0.292, rz: 0.225 }, { y: 0.18, rx: 0.285, rz: 0.215 }, { y: 0.28, rx: 0.22, rz: 0.17 }, { y: 0.35, rx: 0.13, rz: 0.13 }], { n: 12 }), hide);
  belt(b, 'hips', 0.09, 0.262, 0.222, 0.07, { c: '#7a4a32' });
  b.sides((s, n) => {
    b.part(`arm${n}`, loft([{ y: -0.3, r: 0.1 }, { y: -0.12, r: 0.118 }, { y: 0.05, r: 0.13 }], { n: 9 }), { c: (f) => (f.g % 6 === 0 ? '#5f6e7e' : SEAL), v: 0.09, top: 0.14 }); b.part(`fore${n}`, loft([{ y: -0.2, r: 0.094 }, { y: -0.12, r: 0.1 }, { y: 0.02, r: 0.096 }], { n: 9 }), { c: (f) => (f.g < 9 ? RUST : SEAL), v: 0.09, top: 0.14 }); b.part(`fore${n}`, roll(9, -0.21, 0.084, 0.084, 0.042, 6 + s), FUR);
    b.part(`shin${n}`, loft([{ y: -0.32, r: 0.108 }, { y: -0.1, r: 0.12 }, { y: 0.0, r: 0.115 }], { n: 9 }), { c: (f) => (f.g % 5 === 0 ? RUST : '#8a7a68'), v: 0.1 }); b.part(`shin${n}`, roll(9, 0.02, 0.105, 0.105, 0.045, 8 + s), FUR);
  });
  // Hood thrown up, ruff as wide as the shoulders: it stops the wind and a certain amount of iron.
  b.part('head', loft([{ y: -0.08, rx: 0.2, rz: 0.19, z: -0.02 }, { y: 0.1, rx: 0.225, rz: 0.225, z: -0.03 }, { y: 0.28, rx: 0.215, rz: 0.22, z: -0.035 }, { y: 0.4, rx: 0.12, rz: 0.14, z: -0.05 }], { n: 11, arc: [0.85, 5.43], thick: 0.03 }), { c: (f) => (f.g % 6 === 0 ? '#5f6e7e' : SEAL), v: 0.09, top: 0.16 }); const g = mulberry32(5);
  b.part('head', join(...Array.from({ length: 15 }, (_, i) => { const a = -2.75 + (i / 14) * 5.5, x = Math.sin(a), y = Math.cos(a); return horn([[x * 0.17, 0.15 + y * 0.2, 0.09], [x * 0.24, 0.15 + y * 0.28, 0.14], [x * (0.31 + g() * 0.05), 0.15 + y * (0.35 + g() * 0.05), 0.07]], 0.075, 5); })), FUR);
}

const HUNT_RIG = personRig([strip('line', 'handR', [-0.25, 0.86, 0.72], { stiff: 14, flutter: 0.8 }), strip('catch0', 'hips', [-0.27, 0.94, 0.02], { stiff: 26, flutter: 0.5 }), strip('catch1', 'hips', [-0.22, 0.94, -0.12], { stiff: 24, flutter: 0.5 })]);
export const rimeHunter: CharacterDefinition = {
  ...FOE, rig: HUNT_RIG, height: 2.05, radius: 0.55, muzzle: { bone: 'handR', at: [0, 0, 1.1] },
  anim: withPosture(HUNT_RIG, spearAnims(HUNT_RIG, { throws: true }), { spRx: 0.05, hdRx: -0.02 }, { spRx: 0.12, hdRx: -0.12, hipY: -0.1 }, { sway: 2.2, bob: 0.06, stride: 0.95 }),
  build(b) {
    parka(b, '#9c6a50');
    // Goggles of walrus tooth, a slit to see through. In spring the snow blinds people. He has been saving up.
    b.part('head', loft([{ y: 0.12, rx: 0.15, rz: 0.17, z: 0.026 }, { y: 0.165, rx: 0.172, rz: 0.196, z: 0.026 }, { y: 0.215, rx: 0.155, rz: 0.176, z: 0.026 }], { n: 7, arc: [-1.05, 1.05], thick: 0.022 }), IVORY); b.part('head', join(...[-1, 1].map((s) => xf(block(0.1, 0.014, 0.012), { p: [s * 0.08, 0.168, 0.206], r: [0, s * 0.42, 0] }))), { c: '#17141c', line: 0, v: 0, top: 0 }); b.part('head', join(...[-0.06, 0, 0.06].map((x) => xf(block(0.012, 0.04, 0.01), { p: [x, 0.02 - Math.abs(x) * 0.1, 0.165] }))), { c: DEEP, line: 0, v: 0.04 });
    // Harpoon: ash, then ivory, then a hook of iron traded for a whole whale.
    b.part('handR', toGrip(tube([[0, -0.8, 0], [0.01, 0, 0], [0, 0.72, 0]], [0.02, 0.025, 0.023], 6)), { c: PAL.wood, v: 0.1 }); b.part('handR', toGrip(tube([[0, 0.68, 0], [0, 0.9, 0], [0, 1.12, 0]], [0.028, 0.03, 0.018], 7)), { ...IVORY, c: (f) => (f.g % 14 < 7 ? '#e9dcb8' : '#c9b48a') }); b.part('handR', toGrip(join(loft([{ y: 1.08, rx: 0.03, rz: 0.012 }, { y: 1.16, rx: 0.05, rz: 0.014 }, { y: 1.36, r: 0.002 }], { n: 4 }), horn([[0.03, 1.16, 0], [0.09, 1.1, 0], [0.12, 1.02, 0]], 0.026, 4), horn([[-0.03, 1.22, 0], [-0.07, 1.17, 0], [-0.09, 1.1, 0]], 0.022, 4))), { c: '#6f7480', v: 0.08, top: 0.3 });
    b.part('line', join(tube([[0, 0.02, 0], [0.02, -0.16, 0.02], [0.0, -0.34, -0.06]], [0.008, 0.008, 0.008], 4), ...[0, 1, 2].map((i) => ring(0.075 - i * 0.006, 0.05, 0.011, 9, 4, [0, -0.4 - i * 0.022, -0.06]))), ROPE); b.part('line', lump(3, 0.055, [1, 1.2, 1], [0.0, -0.17, 0.02]), { c: RUST, v: 0.08, top: 0.16 });
    // Dinner, twice.
    for (const [n, k] of [['catch0', 1], ['catch1', 0.8]] as const) { b.part(n, tube([[0, 0.02, 0], [0, -0.08, 0]], [0.006, 0.006], 3), ROPE); b.part(n, join(tube([[0, -0.06, 0], [0.01, -0.13 * k, 0.01], [0, -0.26 * k, 0], [0, -0.36 * k, 0]], [0.022, 0.056 * k, 0.045 * k, 0.012], 6, 0.5), tube([[0, -0.34 * k, 0], [0, -0.45 * k, 0]], [0.012, 0.06 * k], 4, 0.16)), { c: (f) => (f.nz < -0.1 ? '#dfe6e4' : f.g % 5 === 0 ? '#2f5568' : '#5f8fa0'), v: 0.08, top: 0.3 }); }
    // Snowshoes on his back; the shield of a man who mostly runs.
    for (const s of [-1, 1]) { const rim: V3[] = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 6.283; return [Math.sin(a) * 0.12, Math.cos(a) * 0.27 + (Math.cos(a) < -0.5 ? -0.06 : 0), 0]; }), at = { p: [s * 0.1, 0.06, -0.27] as V3, r: [0.12, 0, s * 0.42] as V3 }; b.part('chest', xf(tube(rim, rim.map(() => 0.016), 5), at), { c: PAL.wood, v: 0.1 }); b.part('chest', xf(join(...[-0.14, -0.04, 0.06, 0.16].map((y) => tube([[-0.11, y, 0], [0.11, y + 0.02, 0]], [0.006, 0.006], 3)), ...[-0.05, 0.05].map((x) => tube([[x, -0.24, 0], [x, 0.24, 0]], [0.006, 0.006], 3))), at), { c: '#c9b48a', line: 0.4, v: 0.06 }); }
  },
};

const RIBBONS = [0, 1, 2, 3, 4], CALL_RIG = personRig([...RIBBONS.map((i): ExtraBone => ({ name: `sky${i}`, parent: 'head', pos: [(i - 2) * 0.16, 1.98 + (i % 2) * 0.12, -0.14], drive: { k: 'cloth', stiff: 9 + i, lift: 0.16, back: 0.5 + (i % 2) * 0.18, min: -0.3, max: 1.5, side: (i - 2) * 0.14, flutter: 3.4 } })), { name: 'glowH', parent: 'head', pos: [0, 2.1, 0.1], drive: { k: 'glow' } }]);
/** Whoever dies up there goes into the lights. She knows most of them by name and can ask one to come down. */
export const rimeCaller: CharacterDefinition = {
  ...FOE, rig: CALL_RIG, height: 2.5, radius: 0.6, rim: '#d8fff0', rimStrength: 1.05, muzzle: { bone: 'handR', at: [0, 0, 0.4] }, castMuzzle: { bone: 'glowH', at: [0, 0, 0] }, glows: ['glowH', 'glowR'], castTint: '#7df0c8',
  anim: withPosture(CALL_RIG, drumAnims(CALL_RIG, { sp: 0.1, ch: 0.06, hd: -0.12 }), {}, {}, { sway: 1.8, stride: 0.92 }),
  build(b) {
    parka(b, '#8a5c46'); b.part('chest', necklace(8, 0.13, 0.024, { x: 0.18, y: 0.22, z: 0.24, long: 2 }), IVORY); b.part('chest', fringe(14, 0.06, [0.3, 0.235], 0.3, 0.036, { from: 1.1, to: 5.18, flare: 0.05, seed: 6 }), { c: (f) => (f.g % 3 ? DEEP : RUST), v: 0.1, line: 0.7 });
    b.part('cape0', xf(cloth({ w0: 0.44, w1: 0.74, len: 0.84, cols: 7, rows: 7, thick: 0.03, curl: 0.16, hem: (u) => 0.08 * Math.abs(Math.sin(u * 6)) }), { r: [0, Math.PI, 0] }), { v: 0.12, c: (f) => (f.g % 14 < 2 ? '#aab6ba' : f.g % 5 === 0 ? '#c9d2d0' : PELT) }, chain([b.bone('cape0'), b.bone('cape1')], [0.42, 0.42]));
    // Mask of driftwood, half laughing. Reindeer horn over it, hung with bone.
    b.part('head', xf(dome([[0, -0.2], [0.09, -0.15], [0.15, -0.02], [0.15, 0.12], [0.08, 0.2], [-0.08, 0.2], [-0.15, 0.12], [-0.15, -0.02], [-0.09, -0.15]], [{ s: 0.98, z: 0 }, { s: 1, z: 0.03 }, { s: 0.66, z: 0.075 }], 0.02), { p: [0, 0.12, 0.165] }), { c: (f) => (f.x < 0 ? '#e8e4d8' : '#7a8a98'), v: 0.07, top: 0.14 }); b.part('head', join(...[-1, 1].map((s) => xf(block(0.066, s < 0 ? 0.03 : 0.018, 0.02), { p: [s * 0.062, 0.165, 0.235], r: [0, s * 0.3, s * -0.25] })), xf(tube([[-0.07, 0.02, 0], [-0.02, -0.02, 0.012], [0.05, 0.03, 0]], [0.008, 0.02, 0.006], 4), { p: [0, 0.03, 0.225] })), { c: '#17141c', line: 0, v: 0, top: 0 }); b.part('head', xf(tube([[0, 0.05, 0], [0.012, 0, 0.034], [0, -0.05, 0.012]], [0.012, 0.022, 0.014], 5), { p: [0, 0.12, 0.235] }), { c: '#c9c4b4', v: 0.05 }); b.part('head', join(...[0, 1, 2].map((i) => xf(block(0.06, 0.012, 0.01), { p: [-0.09, 0.09 - i * 0.026, 0.228], r: [0, -0.5, 0.1] }))), { c: RUST, line: 0, v: 0.04 });
    const antler = (s: number): Poly => { const main: V3[] = [[s * 0.08, 0.38, 0.0], [s * 0.2, 0.52, -0.08], [s * 0.38, 0.68, -0.1], [s * 0.46, 0.9, 0.0], [s * 0.4, 1.08, 0.1]], tine = (a: V3, c: V3, d: V3): Poly => horn([a, c, d], 0.03, 5); return join(tube(main, [0.04, 0.036, 0.034, 0.026, 0.005], 6), tine([s * 0.12, 0.44, -0.03], [s * 0.14, 0.52, 0.1], [s * 0.1, 0.6, 0.2]), tine([s * 0.3, 0.61, -0.1], [s * 0.3, 0.76, -0.2], [s * 0.24, 0.88, -0.26]), tine([s * 0.42, 0.76, -0.07], [s * 0.54, 0.82, 0.02], [s * 0.6, 0.94, 0.06]), tine([s * 0.46, 0.9, 0.0], [s * 0.56, 1.0, -0.06], [s * 0.6, 1.12, -0.06])); }; b.part('head', join(antler(1), antler(-1)), { c: (f) => (f.y > 0.9 ? '#efe4c8' : '#a58a66'), v: 0.1, top: 0.2 }); b.part('head', join(...[[-0.4, 0.68], [0.36, 0.66], [0.46, 0.86]].flatMap(([x, y], i) => [tube([[x!, y!, -0.08], [x!, y! - 0.13, -0.06]], [0.005, 0.005], 3), lump(i, 0.026, [0.7, 1.7, 0.6], [x!, y! - 0.17, -0.06])])), IVORY);
    // The lights themselves, or as much of them as would come.
    RIBBONS.forEach((i) => b.part(`sky${i}`, warp(cloth({ w0: 0.05, w1: 0.13, len: 0.95 + (i % 3) * 0.2, cols: 2, rows: 9, thick: 0.008, hem: (u) => 0.08 * u }), (x, y, z) => [x + Math.sin(y * 6 + i) * 0.05, y, z + Math.cos(y * 5 + i) * 0.03]), { c: (f) => (f.y > -0.3 ? '#b8ffe0' : f.y > -0.62 ? '#5fe0b0' : f.y > -0.86 ? '#58a8e0' : '#8f7ae0'), glow: 0.75, v: 0.04, top: 0, line: 0.5 }));
    // Drum: gut over a hoop, one whale on it and one very small boat.
    b.part('handL', xf(join(loft([{ y: -0.045, r: 0.3 }, { y: 0.045, r: 0.3 }], { n: 16, capTop: false, capBot: false })), { p: [0, 0, 0.1], r: [1.57, 0, 0] }), { c: PAL.wood, v: 0.1, top: 0.16 }); b.part('handL', xf(dome(OUTLINES.round(0.29, 16), [{ s: 1, z: 0 }, { s: 0.6, z: 0.006 }], 0.01), { p: [0, 0, 0.13] }), { c: (f) => (f.g % 7 === 0 ? '#e2d6ba' : '#efe6cf'), v: 0.03, top: 0.04 }); b.part('handL', join(tube([[-0.15, 0.02, 0.15], [-0.02, 0.07, 0.152], [0.1, 0.03, 0.15], [0.17, 0.09, 0.15]], [0.02, 0.055, 0.03, 0.004], 5, 0.16), tube([[-0.05, -0.12, 0.15], [0.0, -0.14, 0.15], [0.05, -0.12, 0.15]], [0.004, 0.014, 0.004], 4, 0.3)), { c: RUST, line: 0, v: 0.04 }); b.part('handL', xf(roll(18, 0, 0.31, 0.31, 0.032, 9), { p: [0, 0, 0.1], r: [1.57, 0, 0] }), FUR);
    b.part('handR', toGrip(join(tube([[0, -0.12, 0], [0, 0.36, 0]], [0.017, 0.015], 6))), IVORY); b.part('handR', toGrip(lump(4, 0.06, [1, 1.25, 1], [0, 0.4, 0])), FUR); castGlow(b, 'glowH', 0.24, [0, 0.4, 0]); castGlow(b, 'glowR', 0.1); b.part('chest', tufts([[[0.2, 0.3, 0.05], [0.33, 0.36, -0.06], 0.05], [[-0.2, 0.3, 0.05], [-0.33, 0.36, -0.06], 0.05]]), FUR);
  },
};
