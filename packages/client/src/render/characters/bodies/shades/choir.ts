import { block, cloth, clothRow, join, loft, tube, warp, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../../body.ts';
import { phantomAnims } from '../../clips/phantom.ts';
import { castGlow } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { skirtWeights } from '../mage.ts';
import { GLOAM, solid, streamer, thinning, violet } from './kit.ts';

/**
 * Hollow choir. A village choir went into the Gloam to sing the light back. What came out is their
 * faces, still in rows, still singing, and one robe between them with nobody in the sleeves.
 */
interface Face { at: V3; k: number; turn: number; tilt: number; kind: 0 | 1 | 2 }
const FACES: readonly Face[] = [
  { at: [-0.25, 1.96, 0.22], k: 0.86, turn: -0.4, tilt: 0.12, kind: 1 }, { at: [0.27, 2.0, 0.2], k: 0.92, turn: 0.42, tilt: -0.1, kind: 2 }, { at: [-0.05, 2.34, 0.12], k: 0.8, turn: -0.1, tilt: 0.08, kind: 0 },
  { at: [-0.44, 2.24, 0.02], k: 0.72, turn: -0.75, tilt: 0.24, kind: 2 }, { at: [0.4, 2.33, 0.0], k: 0.7, turn: 0.7, tilt: -0.22, kind: 1 }, { at: [-0.33, 1.64, 0.2], k: 0.68, turn: -0.5, tilt: -0.16, kind: 0 }, { at: [0.36, 1.68, 0.17], k: 0.74, turn: 0.55, tilt: 0.18, kind: 0 }, { at: [0.12, 2.6, -0.04], k: 0.6, turn: 0.25, tilt: -0.1, kind: 2 },
];
const RIG: RigSpec = {
  hipY: 1.06, hipW: 0.1, thigh: 0.42, shin: 0.42, ankle: 0.1, toe: 0.14, heel: 0.06,
  spineY: 1.22, chestY: 1.42, neckY: 1.72, neckZ: 0.16, shoulderX: 0.34, shoulderY: 1.62, upperArm: 0.4, foreArm: 0.42,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.74, 0.24], drive: { k: 'jaw' } },
    ...(['F', 'B', 'R', 'L'] as const).map((f, i): ExtraBone => ({ name: `skirt${f}`, parent: 'hips', pos: [f === 'R' ? -0.12 : f === 'L' ? 0.12 : 0, 1.14, f === 'F' ? 0.12 : f === 'B' ? -0.12 : 0], drive: { k: 'cloth', stiff: 25 - i * 2, lift: f === 'B' ? 0.12 : 0.09, back: f === 'B' ? 0.08 : 0, min: -0.25, max: 1.1, flutter: 1.6 } })),
    { name: 'tail', parent: 'skirtB', pos: [0, 0.6, -0.3], drive: { k: 'cloth', stiff: 15, lift: 0.1, back: 0.08, min: -0.3, max: 1.1, flutter: 2.2 } },
    ...FACES.flatMap((f, i): ExtraBone[] => [{ name: `face${i}`, parent: 'chest', pos: f.at, drive: { k: 'float', bob: 0.03, rate: 0.9 + (i % 4) * 0.17, orbit: 0.025 } }, { name: `sing${i}`, parent: `face${i}`, pos: [f.at[0], f.at[1] - 0.06 * f.k, f.at[2] + 0.05], drive: { k: 'jaw' } }]),
    ...[0, 1, 2].map((i): ExtraBone => ({ name: `veil${i}`, parent: 'chest', pos: [(i - 1) * 0.26, 2.2 + (i % 2) * 0.24, -0.2], drive: { k: 'cloth', stiff: 18 + i * 3, lift: 0.11, back: 0.16, min: 0, max: 1.3, side: (i - 1) * 0.12, flutter: 2 } })),
    { name: 'glowC', parent: 'chest', pos: [0, 2.05, 0.62], drive: { k: 'glow' } },
  ],
};
const WAX: Paint = { v: 0.05, top: 0.18, c: (f) => (f.ny < -0.3 ? '#a59dc4' : f.g % 11 === 5 ? '#c4bcda' : '#e2dbef') }, VOID: Paint = { c: '#1b1728', v: 0, line: 0 };
/** One face on `bone`, its chin and lower lip on `mouth`. 0 a child, 1 an old man, 2 a woman. */
function face(b: Body, bone: string, mouth: string, k: number, kind: 0 | 1 | 2, turn: number, tilt: number, dy: number, dz: number): void {
  const t = { r: [0, turn, tilt] as V3 }, W = [1.08, 0.98, 0.94][kind]!, H = [0.9, 1.08, 1.02][kind]!, m = (p: V3): V3 => [p[0] * k * W, p[1] * k * H, p[2] * k];
  const put = (p: ReturnType<typeof loft>, paint: Paint) => b.part(bone, xf(xf(p, { s: [k * W, k * H, k] }), t), paint);
  // An open shell: from behind there is only the dark it is cut out of.
  put(loft([{ y: -0.07, rx: 0.115, rz: 0.1, z: -0.02 }, { y: 0.02, rx: 0.135, rz: 0.13, z: -0.02 }, { y: 0.12, rx: 0.135, rz: 0.13, z: -0.03 }, { y: 0.21, rx: 0.105, rz: 0.1, z: -0.04 }, { y: 0.25, rx: 0.04, rz: 0.05, z: -0.045 }], { n: 9, arc: [-1.65, 1.65], thick: 0.022 }), WAX);
  put(join(...[-1, 1].map((s) => xf(loft([{ y: -0.03, rx: 0.014, rz: 0.01 }, { y: 0.0, rx: 0.034, rz: 0.014 }, { y: 0.026, rx: 0.022, rz: 0.01 }], { n: 7 }), { p: [s * 0.055, 0.085, 0.098], r: [0, s * 0.42, -s * (kind === 1 ? 0.5 : 0.35)] }))), VOID);
  put(join(tube([[0, 0.12, 0.098], [0, 0.06, 0.125], [0, 0.03, 0.112]], [0.012, 0.018, 0.014], 5), ...[-1, 1].map((s) => tube([[s * 0.09, 0.14, 0.075], [s * 0.055, 0.15 + (kind === 1 ? -0.01 : 0.012), 0.104], [s * 0.02, 0.135, 0.108]], [0.006, 0.013, 0.008], 4))), WAX);
  put(xf(block(0.085, 0.05, 0.02, { bev: 0.008 }), { p: [0, -0.02, 0.092] }), VOID); put(xf(block(0.05, 0.03, 0.01, { bev: 0.004 }), { p: [0, -0.018, 0.088] }), violet);
  // Tears of wax under one eye; no two the same.
  put(tube([[0.055, 0.06, 0.104], [0.06, 0.02, 0.11], [0.058, -0.03, 0.1]], [0.003, 0.009, 0.005], 4), { c: '#8d84b4', v: 0, line: 0 });
  b.part(mouth, xf(xf(join(tube([m([-0.07, 0.02, 0.0]), m([-0.05, -0.03, 0.05]), m([0, -0.042, 0.07]), m([0.05, -0.03, 0.05]), m([0.07, 0.02, 0.0])], [0.02 * k, 0.03 * k, 0.034 * k, 0.03 * k, 0.02 * k], 6)), t), { p: [0, dy, dz] }), WAX);
}
export const hollowChoir: CharacterDefinition = {
  rig: RIG, height: 2.75, radius: 0.85, rim: '#d6c8ff', rimStrength: 1.2, muzzle: { bone: 'head', at: [0, 0, 0.3] }, castMuzzle: { bone: 'glowC', at: [0, 0, 0] }, glows: ['glowC'], castTint: GLOAM.violet,
  anim: { ...phantomAnims(RIG, { lunge: 0.4, slow: 1.15 }), idle: { breath: 1.4, rate: 1.1, sway: 1.2 }, flinch: 0.8 },
  build(b) {
    const robe: Paint = { v: 0.1, top: 0.26, c: (f) => (f.y < -0.6 ? '#7d72b0' : f.g % 10 === 4 ? '#3a3458' : '#4a4272') }, w = skirtWeights(b, 0.04, 0.36), tail = b.bone('tail'), white: Paint = { v: 0.08, top: 0.2, c: (f) => (f.y < 0.0 ? '#a99bd6' : '#cfc8e4') };
    // The dark they are cut from.
    b.part('chest', loft([{ y: -0.05, rx: 0.2, rz: 0.17 }, { y: 0.18, rx: 0.32, rz: 0.22, z: -0.02 }, { y: 0.48, rx: 0.42, rz: 0.24, z: -0.06 }, { y: 0.82, rx: 0.42, rz: 0.22, z: -0.1 }, { y: 1.1, rx: 0.27, rz: 0.17, z: -0.12 }, { y: 1.3, rx: 0.1, rz: 0.09, z: -0.13 }], { n: 11 }), solid);
    b.part('chest', join(...FACES.map((f) => tube([[f.at[0] * 0.5, f.at[1] - 1.42 - 0.06, -0.02], [f.at[0] * 0.8, f.at[1] - 1.42, f.at[2] * 0.5], [f.at[0], f.at[1] - 1.42 + 0.03, f.at[2] - 0.06]], [0.07, 0.055, 0.05], 5))), solid);
    b.part('hips', warp(loft([{ y: -0.78, rx: 0.3, rz: 0.31, z: -0.05 }, { y: -0.62, rx: 0.29, rz: 0.3, z: -0.04 }, { y: -0.3, rx: 0.235, rz: 0.23, z: -0.01 }, { y: 0.04, rx: 0.18, rz: 0.16 }, { y: 0.2, rx: 0.19, rz: 0.165 }], { n: 14, capBot: false }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.09 * Math.cos(a * 7) * Math.min(1, -y * 1.3); return [x * k, y - (y < -0.7 ? 0.14 * Math.max(0, Math.sin(a * 4 + 1)) : 0), z * k]; }), robe, (x, y, z) => (y > -0.46 || z > 0 ? w(x, y, z) : [[tail, 0.65], [b.bone('skirtB'), 0.35]]));
    // Surplice: the white is still nearly white.
    b.part('chest', warp(loft([{ y: -0.16, rx: 0.36, rz: 0.27, z: -0.01 }, { y: 0.06, rx: 0.33, rz: 0.24, z: -0.01 }, { y: 0.22, rx: 0.3, rz: 0.21, z: -0.02 }, { y: 0.32, rx: 0.18, rz: 0.15, z: 0.0 }], { n: 16 }), (x, y, z) => { const a = Math.atan2(x, z); return [x * (1 + 0.05 * Math.cos(a * 8)), y - (y < -0.1 ? 0.07 * Math.cos(a * 8) + 0.1 * Math.max(0, Math.cos(a)) : 0), z * (1 + 0.05 * Math.cos(a * 8))]; }), white);
    b.part('head', loft([{ y: -0.06, rx: 0.1, rz: 0.09, z: -0.02 }, { y: 0.12, rx: 0.15, rz: 0.13, z: -0.03 }, { y: 0.27, rx: 0.1, rz: 0.1, z: -0.06 }], { n: 8 }), solid);
    face(b, 'head', 'jaw', 1.32, 1, 0, 0.04, -0.03, 0.03);
    FACES.forEach((f, i) => face(b, `face${i}`, `sing${i}`, f.k, f.kind, f.turn, f.tilt, 0, 0));
    for (const i of [0, 1, 2]) b.part(`veil${i}`, join(streamer(0.18, 1.1 + (i % 2) * 0.3, i + 4, 0.2), xf(streamer(0.12, 0.8, i + 9, 0.24), { p: [0.12, 0.05, 0.02] })), thinning(0.0, -1.3));
    b.sides((_s, n) => {
      // Sleeves that hold themselves up.
      b.part(`arm${n}`, loft([{ y: -0.4, rx: 0.1, rz: 0.12 }, { y: -0.12, rx: 0.09, rz: 0.1 }, { y: 0.05, rx: 0.085, rz: 0.09 }], { n: 9 }), robe);
      b.part(`fore${n}`, warp(loft([{ y: -0.42, rx: 0.15, rz: 0.26, z: -0.09, tz: 0.4 }, { y: -0.2, rx: 0.12, rz: 0.17, z: -0.04 }, { y: 0.04, rx: 0.092, rz: 0.11 }], { n: 11, capBot: false }), (x, y, z) => [x, y - (z < -0.14 && y < -0.2 ? 0.26 : 0), z]), { v: 0.1, top: 0.22, c: (f) => (f.y < -0.4 ? '#cfc8e4' : '#4a4272') });
      b.part(`fore${n}`, loft([{ y: -0.4, rx: 0.12, rz: 0.21, z: -0.08, tz: 0.4 }, { y: -0.38, rx: 0.12, rz: 0.21, z: -0.08, tz: 0.4 }], { n: 9 }), { c: GLOAM.violet, glow: 0.5, v: 0, line: 0 });
    });
    // Hymn sheets, tucked where a belt would be.
    b.part('hips', join(...[0, 1, 2].map((i) => xf(cloth({ w0: 0.13, w1: 0.13, len: 0.2, cols: 2, rows: 3, thick: 0.006, curl: 0.02 }), { p: [-0.08 + i * 0.07, 0.14 - i * 0.03, 0.185 + i * 0.008], r: [-0.15, 0, 0.3 - i * 0.28] }))), { c: (f) => (clothRow(f.g, 2) === 1 ? '#8d84b4' : '#cfc8e4'), v: 0.06, line: 0.6 });
    castGlow(b, 'glowC', 0.2);
  },
};
