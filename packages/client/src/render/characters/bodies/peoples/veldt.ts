import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, cloth, join, loft, rock, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { mountedAnims } from '../../clips/monsters/mounted.ts';
import { laid } from '../../clips/monsters/lie.ts';
import { castGlow, eyes, fist, horn, limb } from '../../parts.ts';
import type { BeastLeg } from '../../plans.ts';
import type { RiderPlan } from '../../plansMore.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { beastLeg, ear, hideWeights, trunk, tufts } from '../beast-kit.ts';
import { lump, ring, ROPE } from '../giants/kit.ts';
import { fringe, necklace, strip } from './kit.ts';

/**
 * The Saighe of the Amberveldt. Steppe antelope from the hooves to the brow, with a person's arms
 * and a person's grudges: long coat, low-hung nose that filters the dust, amber horns. They carry
 * the house on their own back, tent, poles and all, and have never owned a door.
 */
const HIND: BeastLeg = { x: 0.17, z: -0.6, a: 0.34, b: 0.36, c: 0.28, ball: 0.07, lean: 0.32 }, FORE: BeastLeg = { x: 0.16, z: 0.36, a: 0.32, b: 0.4, c: 0.2, ball: 0.07, lean: 0.1 };
const PLAN: RiderPlan = { k: 'rider', hips: [1.02, -0.55], spine: [1.04, 0], neck: [1.2, 0.4], head: [2.02, 0.52], hind: HIND, fore: FORE };
const HEADY = 2.02, HZ = 0.52;
const rig = (more: readonly ExtraBone[]): RigSpec => ({
  plan: PLAN, hipY: 1.02, hipW: 0.17, thigh: 0.34, shin: 0.36, ankle: 0.28, toe: 0, heel: 0, spineY: 1.04, chestY: 1.2, neckY: HEADY, neckZ: 0.1, shoulderX: 0.31, shoulderY: 1.86, shoulderZ: 0.06, upperArm: 0.34, foreArm: 0.34,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, HEADY + 0.03, HZ + 0.06], drive: { k: 'jaw' } }, { name: 'earR', parent: 'head', pos: [-0.13, HEADY + 0.17, HZ - 0.05], drive: { k: 'ear', side: -1, back: 0.7 } }, { name: 'earL', parent: 'head', pos: [0.13, HEADY + 0.17, HZ - 0.05], drive: { k: 'ear', side: 1, back: 0.7 } },
    { name: 'tail0', parent: 'hips', pos: [0, 1.1, -0.86], drive: { k: 'cloth', stiff: 40, lift: 0.04, back: 0.3, min: 0.1, max: 1.3, flutter: 1, wag: 0.18 } },
    strip('ropeR', 'spine', [-0.27, 1.12, -0.06], { stiff: 28, back: 0.1, side: -0.08, flutter: 0.8 }), strip('ropeL', 'spine', [0.27, 1.12, -0.06], { stiff: 26, back: 0.1, side: 0.08, flutter: 0.8 }), ...more,
  ],
});
interface Look { coat: string; back: string; pale: string; dark: string; cloth: string; trim: string }
function saighe(b: Body, c: Look, horns: number): void {
  const hide = hideWeights(b, [['hips', -0.52], ['spine', 0.0]]), fur: Paint = { v: 0.1, top: 0.16, c: (f: Facet) => (f.ny > 0.5 ? c.back : f.ny < -0.45 ? c.pale : c.coat) };
  b.part('root', trunk([{ z: -0.9, y: 1.02, w: 0.08, h: 0.11 }, { z: -0.8, y: 1.0, w: 0.2, h: 0.22 }, { z: -0.56, y: 0.99, w: 0.25, h: 0.27 }, { z: -0.24, y: 0.98, w: 0.23, h: 0.25 }, { z: 0.06, y: 0.97, w: 0.25, h: 0.27 }, { z: 0.34, y: 1.02, w: 0.26, h: 0.3 }, { z: 0.52, y: 1.08, w: 0.2, h: 0.24 }, { z: 0.6, y: 1.12, w: 0.1, h: 0.13 }], 11), fur, hide);
  // The coat hangs: a fringe down to the knees along both flanks and across the chest.
  const flank: [V3, V3, number][] = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = 0.44 - i * 0.14; flank.push([[s * 0.2, 0.9, z], [s * 0.235, 0.6 - (i % 2) * 0.08, z - 0.08], 0.09]); } for (let i = 0; i < 4; i++) flank.push([[(i - 1.5) * 0.09, 0.96, 0.52], [(i - 1.5) * 0.12, 0.62 - (i % 2) * 0.06, 0.54], 0.08]); b.part('root', tufts(flank, 4), { v: 0.13, c: (f) => (f.y < 0.7 ? c.dark : c.pale) }, hide);
  // Torso: neck of the animal and trunk of the man are the same piece.
  const col: Poly = loft([{ y: -0.16, rx: 0.24, rz: 0.24, z: -0.02 }, { y: 0.06, rx: 0.2, rz: 0.19, z: 0.02 }, { y: 0.28, rx: 0.205, rz: 0.165, z: 0.05 }, { y: 0.5, rx: 0.265, rz: 0.19, z: 0.06 }, { y: 0.64, rx: 0.25, rz: 0.17, z: 0.06 }, { y: 0.74, rx: 0.14, rz: 0.13, z: 0.07 }, { y: 0.86, rx: 0.1, rz: 0.11, z: 0.1 }], { n: 11 }); b.part('chest', col, { v: 0.1, top: 0.14, c: (f) => (f.nz > 0.4 ? c.pale : f.nz < -0.4 ? c.back : c.coat) });
  b.part('chest', tufts(Array.from({ length: 7 }, (_, i) => [[(i % 2 ? 0.03 : -0.03), 0.84 - i * 0.12, -0.04 - (i < 2 ? 0.02 : 0.08)], [(i % 2 ? 0.08 : -0.08), 0.76 - i * 0.13, -0.24 - (i > 3 ? 0.04 : 0)], 0.06] as const)), { c: c.dark, v: 0.12 });
  // Head: the nose is most of it. It hangs, it is ridged, and it is the reason they can breathe out here.
  b.part('head', trunk([{ z: -0.12, y: 0.14, w: 0.09, h: 0.1 }, { z: -0.02, y: 0.15, w: 0.135, h: 0.135 }, { z: 0.09, y: 0.14, w: 0.13, h: 0.125 }, { z: 0.17, y: 0.11, w: 0.1, h: 0.105 }], 9), { v: 0.08, top: 0.16, c: (f) => (f.ny > 0.45 ? c.back : c.coat) });
  b.part('head', tube([[0, 0.15, 0.13], [0, 0.13, 0.24], [0, 0.05, 0.31], [0, -0.05, 0.3]], [0.095, 0.105, 0.1, 0.085], 9), { v: 0.07, top: 0.14, c: (f) => (f.g % 27 > 17 ? '#8a6552' : f.g % 9 < 4 ? c.coat : c.pale) }); b.part('head', join(...[-1, 1].map((s) => xf(rock(mulberry32(4), 0.036, { detail: 0, cuts: 0, squash: [0.9, 1.1, 0.6] }), { p: [s * 0.042, -0.055, 0.345] }))), { c: '#2a1d1f', line: 0, v: 0 });
  b.part('head', join(...[0.17, 0.23, 0.28].map((z, i) => tube([[-0.09, 0.13 - i * 0.03, z], [0, 0.22 - i * 0.045, z + 0.02], [0.09, 0.13 - i * 0.03, z]], [0.012, 0.016, 0.012], 4))), { c: c.dark, line: 0, v: 0.05 });
  eyes(b, [0, 0.165, 0.15], 0.1, 0.05, 0.036, { c: '#ffcb58', glow: 0.7 }, 0.25); b.part('head', join(...[-1, 1].map((s) => xf(block(0.08, 0.026, 0.06, { bev: 0.008 }), { p: [s * 0.095, 0.205, 0.13], r: [0.2, s * 0.35, s * 0.3] }))), { c: c.dark, v: 0.08 });
  b.part('jaw', trunk([{ z: -0.04, y: -0.0, w: 0.075, h: 0.05 }, { z: 0.1, y: -0.04, w: 0.06, h: 0.036 }, { z: 0.18, y: -0.07, w: 0.045, h: 0.026 }], 7), { c: c.pale, v: 0.06 }); b.part('jaw', tufts([[[0, -0.06, 0.06], [0, -0.24, 0.1], 0.05], [[0.03, -0.05, 0.02], [0.05, -0.18, 0.04], 0.04], [[-0.03, -0.05, 0.02], [-0.05, -0.18, 0.04], 0.04]]), { c: c.dark, v: 0.1 });
  // Horns of amber, ringed, lit from inside when the sun is behind them.
  if (horns > 0) for (const s of [-1, 1]) { const path: V3[] = [], r: number[] = []; for (let i = 0; i <= 9; i++) { const t = i / 9; path.push([s * (0.06 + 0.09 * Math.sin(t * 2.6)) * 1.1, 0.24 + t * 0.62 * horns, -0.02 - 0.16 * Math.sin(t * 2.2)]); r.push((0.042 * (1 - t * 0.75)) * (i % 2 ? 1.16 : 0.9)); } r[9] = 0.003; b.part('head', tube(path, r, 6), { c: (f) => (f.y > 0.24 + 0.42 * horns ? '#ffd98a' : f.g % 12 < 6 ? '#e09a34' : '#b8702a'), v: 0.08, top: 0.2, glow: (f) => (f.y > 0.24 + 0.3 * horns ? 0.45 : 0.2) }); }
  b.part('tail0', loft([{ y: -0.34, r: 0.005 }, { y: -0.18, r: 0.07 }, { y: 0.02, r: 0.05 }], { n: 6 }), { c: c.dark, v: 0.1 });
  b.sides((s, n) => {
    const e = ear(0.1, 0.2, true), tilt = { r: [-0.3, s * 0.5, -s * 1.15] as V3 }; b.part(`ear${n}`, xf(e.outer, tilt), { c: c.coat, v: 0.08 }); b.part(`ear${n}`, xf(e.inner, tilt), { c: c.pale, v: 0.05, line: 0 });
    const look = (fore: boolean): Parameters<typeof beastLeg>[4] => ({ top: fore ? [0.12, 0.16] : [0.14, 0.21], knee: fore ? [0.07, 0.08] : [0.076, 0.1], hock: [0.044, 0.056], low: [0.042, 0.046], upper: { v: 0.1, c: (f) => (f.y < -0.24 ? c.dark : c.coat) }, lower: { v: 0.08, c: (f) => (f.y < -0.16 ? c.dark : c.pale) }, paw: { c: '#2f2526', v: 0.06, top: 0.3 }, foot: [0.15, 0.08, 0.15], hoof: true, rise: 0.1 });
    beastLeg(b, n, false, HIND, look(false)); const front: Body = { ...b, get triangles() { return b.triangles; }, part: (bone, poly, paint, w) => b.part(bone.replace(/^arm|^fore|^hand/, (m) => (m === 'arm' ? 'fa' : m === 'fore' ? 'fb' : 'fc')), poly, paint, w) }; beastLeg(front, n, true, FORE, look(true));
    b.part(`toeF${n}`, tufts([[[0, 0.1, 0], [0, -0.03, 0.09], 0.06], [[0.03, 0.1, -0.02], [0.05, -0.03, -0.07], 0.05], [[-0.03, 0.1, -0.02], [-0.05, -0.03, -0.07], 0.05]], 4), { c: c.pale, v: 0.1 }); b.part(`toe${n}`, tufts([[[0, 0.1, 0], [0, -0.03, 0.08], 0.05], [[0, 0.1, -0.02], [0, -0.03, -0.09], 0.06]], 4), { c: c.pale, v: 0.1 });
    b.part(`arm${n}`, limb(0.34, 0.095, 0.074), { c: c.coat, v: 0.08 }); b.part(`fore${n}`, limb(0.34, 0.076, 0.056), { c: c.coat, v: 0.08 }); b.part(`fore${n}`, tufts([[[0, -0.06, -0.05], [0, -0.24, -0.12], 0.05], [[s * 0.03, -0.12, -0.05], [s * 0.05, -0.3, -0.1], 0.04]]), { c: c.pale, v: 0.12 }); fist(b, s, n, 0.145, { c: c.dark, v: 0.06 });
  });
}
/** Saddle rug, bedding roll and the poles of a tent: everything a family needs, on somebody who has left it. */
function household(b: Body, c: Look, load: boolean): void {
  const sheet = (w: number): Poly => { const n = 10, out = cloth({ w0: 1, w1: 1, len: 1, cols: 7, rows: n, thick: 0, curl: 0 }), half = out.p.length / 2; let i = 0; return warp(out, (x, y) => { const inner = i >= half, a = (-y - 0.5) * 3.5; i += 3; const r = 1 - (inner ? 0.05 : 0); return [Math.sin(a) * 0.285 * r, 1.0 + Math.cos(a) * 0.3 * r - (Math.abs(a) > 1.5 ? (Math.abs(a) - 1.5) * 0.1 : 0), x * w - 0.16]; }); };
  b.part('root', sheet(0.72), { v: 0.08, c: (f) => { const row = Math.floor(f.g / 2 / 7), col = Math.floor(f.g / 2) % 7; return row === 0 || row >= 9 ? c.trim : col === 0 || col === 6 ? c.dark : (row + col) % 3 === 0 ? c.trim : c.cloth; } }, hideWeights(b, [['hips', -0.52], ['spine', 0.0]]));
  for (const n of ['ropeR', 'ropeL'] as const) { const s = n === 'ropeR' ? -1 : 1; b.part(n, join(tube([[0, 0.04, 0], [s * 0.03, -0.14, 0]], [0.014, 0.014], 4), ...[-0.02, 0.05].map((z, i) => tube([[s * 0.03, -0.14, z], [s * 0.035, -0.32 - i * 0.04, z]], [0.02, 0.03], 4))), { c: c.trim, v: 0.1 }); }
  if (!load) return;
  b.part('hips', xf(loft([{ y: -0.36, r: 0.13 }, { y: -0.33, r: 0.15 }, { y: 0.33, r: 0.15 }, { y: 0.36, r: 0.13 }], { n: 9 }), { r: [0, 0, Math.PI / 2], p: [0, 0.38, -0.14] }), { c: (f) => (Math.abs(f.x) > 0.34 ? c.pale : f.g % 9 < 4 ? c.cloth : '#8c7a5a'), v: 0.08 }); b.part('hips', join(...[-0.18, 0.18].map((x) => xf(ring(0.158, 0.158, 0.016, 9, 4), { r: [0, 0, Math.PI / 2], p: [x, 0.38, -0.14] }))), ROPE);
  b.part('hips', join(...[[-0.2, 0], [0.2, 0.05], [-0.24, 0.1]].map(([x, d]) => tube([[x!, 0.22, 0.42], [x! * 1.05, 0.34 + d!, -0.4], [x! * 1.1, 0.44 + d! * 1.6, -1.05]], [0.02, 0.024, 0.016], 5))), { c: PAL.wood, v: 0.12 });
}
const FOE = { rim: '#ffe7b0', rimStrength: 0.8, glows: [] as string[], height: 2.42, radius: 0.95 };

const LANCE = rig([strip('pennon', 'handR', [-0.31, 1.18, 1.9], { stiff: 16, flutter: 3, lift: 0.14, back: 0.3 }), strip('flag', 'hips', [-0.24, 2.1, -1.0], { stiff: 14, flutter: 3, lift: 0.14, back: 0.4 })]);
export const veldtLancer: CharacterDefinition = {
  ...FOE, rig: LANCE, anim: laid(mountedAnims(LANCE, { arms: 'lance' }), 0.16), muzzle: { bone: 'handR', at: [0, 0, 1.6] },
  build(b) {
    const c: Look = { coat: '#b98a4e', back: '#8a6238', pale: '#e3cfa0', dark: '#5a3f2c', cloth: '#9c3a2c', trim: '#e0b04a' }; saighe(b, c, 1); household(b, c, true);
    // Lamellar of horn, laced red.
    b.part('chest', join(...[0, 1, 2].flatMap((j) => Array.from({ length: 9 }, (_, i) => { const a = -1.9 + (i / 8) * 3.8, y = 0.34 + j * 0.11, rx = 0.235 + j * 0.022, rz = 0.19 + j * 0.01; return xf(block(0.082, 0.13, 0.022, { bev: 0.012, tx: 0.86 }), { p: [Math.sin(a) * rx, y, Math.cos(a) * rz + 0.055], r: [-0.12, a, 0] }); }))), { c: (f) => (f.g % 8 === 1 ? '#c9b48c' : '#7a5236'), v: 0.12, top: 0.24 }); b.part('chest', join(...[0.29, 0.4, 0.51].map((y) => xf(ring(0.255, 0.215, 0.012, 12, 4), { p: [0, y, 0.055] }))), { c: c.cloth, v: 0.08 });
    b.sides((s, n) => { b.part(`pad${n}`, b.mir(s, xf(join(...[0, 1, 2].map((i) => loft([{ y: -0.16 + i * 0.075, rx: 0.15 - i * 0.02, rz: 0.17 - i * 0.02, sq: 0.3 }, { y: -0.06 + i * 0.075, rx: 0.13 - i * 0.02, rz: 0.15 - i * 0.02, sq: 0.3 }], { n: 8 }))), { p: [0.05, 0.0, 0], r: [0, 0, -0.35] })), { c: (f) => (f.g % 10 === 9 ? c.cloth : '#7a5236'), v: 0.1, top: 0.24 }); b.part(`fore${n}`, loft([{ y: -0.28, r: 0.075 }, { y: -0.08, r: 0.092 }], { n: 8 }), { c: '#5a3f2c', v: 0.1 }); });
    b.part('head', loft([{ y: 0.2, rx: 0.145, rz: 0.15, z: -0.02 }, { y: 0.28, rx: 0.135, rz: 0.14, z: -0.02 }, { y: 0.34, rx: 0.07, rz: 0.08, z: -0.02 }], { n: 9 }), { c: '#7a5236', v: 0.1, top: 0.24 });
    b.part('handR', toGrip(tube([[0, -1.1, 0], [0.01, -0.2, 0], [-0.01, 0.8, 0], [0, 1.9, 0]], [0.022, 0.028, 0.028, 0.022], 6)), { c: PAL.wood, v: 0.1 }); b.part('handR', toGrip(join(loft([{ y: 1.86, r: 0.03 }, { y: 1.96, rx: 0.06, rz: 0.02 }, { y: 2.34, r: 0.002 }], { n: 4 }), horn([[0.03, 1.9, 0], [0.12, 1.98, 0], [0.13, 2.1, 0]], 0.03, 4))), { c: '#ffc968', glow: 0.35, v: 0.08, top: 0.2 }); b.part('handR', toGrip(loft([{ y: 1.7, r: 0.03 }, { y: 1.76, r: 0.08 }, { y: 1.88, r: 0.034 }], { n: 7 })), { c: c.cloth, v: 0.12 });
    b.part('pennon', cloth({ w0: 0.16, w1: 0.06, len: 0.5, cols: 2, rows: 5, thick: 0.012, hem: (u) => 0.12 * u }), { c: (f) => (f.g % 8 < 4 ? c.trim : c.cloth), v: 0.09 });
    b.part('hips', tube([[-0.24, 0.3, -0.3], [-0.24, 1.14, -0.46]], [0.02, 0.016], 5), { c: PAL.wood }); b.part('flag', cloth({ w0: 0.3, w1: 0.2, len: 0.7, cols: 3, rows: 6, thick: 0.012, hem: (u) => 0.14 * u }), { c: (f) => (Math.floor(f.g / 6) % 2 ? c.trim : c.cloth), v: 0.09 });
  },
};

const HAND = 1.86 - 0.68;
const ARCH = rig([{ name: 'string', parent: 'handL', pos: [0.31, HAND + 0.2, 0.46], drive: { k: 'string', axis: 'y', pull: 1 } }, { name: 'arrow', parent: 'handL', pos: [0.31, HAND + 0.2, 0.46], drive: { k: 'none' } }]);
export const veldtArcher: CharacterDefinition = {
  ...FOE, rig: ARCH, anim: laid(mountedAnims(ARCH, { arms: 'bow' }), 0.16), muzzle: { bone: 'handL', at: [0, 0, 0.1] },
  build(b) {
    const c: Look = { coat: '#a58560', back: '#6f5740', pale: '#dccdaa', dark: '#443530', cloth: '#3f6f73', trim: '#e6d3a0' }; saighe(b, c, 0.72); household(b, c, false);
    // Travelling robe, one arm out of the sleeve.
    b.part('chest', loft([{ y: 0.1, rx: 0.235, rz: 0.215, z: 0.03 }, { y: 0.34, rx: 0.25, rz: 0.205, z: 0.055 }, { y: 0.54, rx: 0.285, rz: 0.21, z: 0.06 }, { y: 0.68, rx: 0.2, rz: 0.16, z: 0.07 }], { n: 12 }), { v: 0.09, c: (f) => (f.x > 0.1 && f.y > 0.44 ? c.trim : f.g % 12 === 3 ? c.trim : c.cloth) }); b.part('chest', xf(ring(0.255, 0.225, 0.034, 12, 5), { p: [0, 0.24, 0.045] }), { c: '#a5433a', v: 0.1 }); b.part('chest', fringe(14, 0.12, [0.235, 0.215], 0.22, 0.04, { flare: 0.05, seed: 3, z: 0.03, rag: 0.3 }), { c: c.cloth, v: 0.1 });
    b.part('armL', limb(0.32, 0.112, 0.095), { c: c.cloth, v: 0.1 }); b.part('foreL', loft([{ y: -0.16, rx: 0.11, rz: 0.12 }, { y: 0.02, rx: 0.09, rz: 0.09 }], { n: 8 }), { c: c.cloth, v: 0.1 });
    // Fox-fur cap between the horns; quiver on the saddle side.
    b.part('head', loft([{ y: 0.19, rx: 0.15, rz: 0.16, z: -0.02 }, { y: 0.26, rx: 0.16, rz: 0.165, z: -0.02 }, { y: 0.34, rx: 0.07, rz: 0.08, z: -0.02 }], { n: 9 }), { c: '#b8622e', v: 0.1, top: 0.2 }); b.part('head', tufts([[[0.02, 0.3, -0.12], [0.06, 0.1, -0.3], 0.07], [[-0.03, 0.3, -0.12], [-0.02, 0.06, -0.28], 0.06]]), { c: (f) => (f.y < 0.14 ? c.trim : '#b8622e'), v: 0.1 });
    const qv = { p: [-0.28, 0.06, 0.12] as V3, r: [0.9, 0, 0.2] as V3 }; b.part('hips', xf(loft([{ y: -0.4, r: 0.06 }, { y: 0.18, r: 0.09 }], { n: 7 }), qv), { c: '#6f5036', v: 0.1 }); b.part('hips', xf(join(...[[-0.03, 0.02], [0.03, 0.0], [0, -0.035], [0.04, 0.04]].map(([x, z]) => tube([[x!, 0.1, z!], [x!, 0.34, z!], [x!, 0.42, z!]], [0.008, 0.008, 0.03], 4))), qv), { c: c.trim, v: 0.1, line: 0.6 });
    // Recurve of horn and sinew: short, thick, folded back on itself.
    const lim = (s: number): V3[] => [[0, -0.01, s * 0.05], [0, -0.05, s * 0.24], [0, 0.03, s * 0.42], [0, 0.16, s * 0.52], [0, 0.13, s * 0.64]], hand = b.bone('handL'), str = b.bone('string');
    b.part('handL', join(tube(lim(1), [0.03, 0.036, 0.03, 0.024, 0.014], 6, 0.7), tube(lim(-1), [0.03, 0.036, 0.03, 0.024, 0.014], 6, 0.7), tube([[0, -0.01, -0.09], [0, -0.012, 0], [0, -0.01, 0.09]], [0.034, 0.042, 0.034], 6)), { c: (f) => (f.g % 6 < 3 ? '#e09a34' : '#5a3a2a'), v: 0.1, top: 0.2 });
    for (const s of [-1, 1]) b.part('handL', tube([[0, 0.2, 0], [0, 0.15, s * 0.6]], [0.007, 0.007], 3), { c: PAL.cream, v: 0, line: 0.35 }, (_x, _y, z) => (Math.abs(z) < 0.1 ? [[str, 1]] : [[hand, 1]]));
    b.part('arrow', join(tube([[0, 0, 0], [0, 0, 0.8]], [0.011, 0.011], 4), xf(loft([{ y: 0.78, r: 0.034 }, { y: 0.92, r: 0.002 }], { n: 4 }), { r: [Math.PI / 2, 0, 0] })), { c: PAL.wood, line: 0.6 });
  },
};
const SING = rig([strip('beads', 'handR', [-0.31, 1.18, 1.2], { stiff: 18, flutter: 2 }), { name: 'glowH', parent: 'handR', pos: [-0.31, 1.18, 1.36], drive: { k: 'glow' } }, strip('veil', 'head', [0, 2.3, 0.4], { stiff: 22, back: 0.16, flutter: 1.6 })]);
export const veldtSinger: CharacterDefinition = {
  ...FOE, rig: SING, height: 2.7, anim: laid(mountedAnims(SING, { arms: 'staff' }), 0.16), rim: '#ffe9a8', rimStrength: 1, muzzle: { bone: 'handR', at: [0, 0, 1.3] }, glows: ['glowH', 'glowL'], castTint: '#ffc65a',
  build(b) {
    const c: Look = { coat: '#cbb48c', back: '#a58a62', pale: '#f0e6cc', dark: '#7a604a', cloth: '#6c4a6f', trim: '#e6b04a' }; saighe(b, c, 1.36); household(b, c, false);
    b.part('chest', loft([{ y: 0.3, rx: 0.33, rz: 0.27, z: 0.05 }, { y: 0.48, rx: 0.33, rz: 0.25, z: 0.055 }, { y: 0.66, rx: 0.24, rz: 0.19, z: 0.06 }, { y: 0.76, rx: 0.14, rz: 0.14, z: 0.075 }], { n: 13 }), { v: 0.09, c: (f) => (f.g < 13 ? (f.g % 2 ? c.trim : c.cloth) : f.g < 26 ? c.cloth : c.trim) }); b.part('chest', fringe(17, 0.32, [0.32, 0.26], 0.3, 0.03, { flare: 0.02, seed: 4, z: 0.05, rag: 0.3 }), { c: c.trim, v: 0.1, line: 0.7 });
    for (const [n, y] of [[9, 0.6], [11, 0.5]] as const) b.part('chest', necklace(n, 0.14, 0.03, { x: 0.18, y: y + 0.06, z: 0.31 }), { c: (f) => (f.g % 3 ? '#ffb84a' : '#e07a2a'), v: 0.08, glow: 0.3 });
    // A lattice between the horns, hung with amber: every song has a bead, and the beads click along.
    const span = (y: number, w: number): Poly => tube([[-w, y, -0.13], [0, y + 0.03, -0.15], [w, y, -0.13]], [0.01, 0.012, 0.01], 4); b.part('head', join(span(0.56, 0.14), span(0.74, 0.15), span(0.92, 0.12)), { c: c.dark, v: 0.08 }); b.part('head', join(...[[0.05, 0.56, 0.1], [-0.05, 0.56, 0.13], [0.07, 0.74, 0.12], [-0.02, 0.74, 0.16], [-0.09, 0.74, 0.1], [0, 0.92, 0.14]].flatMap(([x, y, l]) => [tube([[x!, y! + 0.02, -0.14], [x!, y! - l! + 0.03, -0.14]], [0.005, 0.005], 3), lump(3, 0.026, [1, 1.3, 1], [x!, y! - l!, -0.14])])), { c: '#ffb84a', glow: 0.5, v: 0.08, line: 0.6 });
    b.part('veil', xf(cloth({ w0: 0.2, w1: 0.3, len: 0.6, cols: 4, rows: 5, thick: 0.012, curl: 0.08, hem: (u) => 0.06 * Math.sin(u * 8) }), { r: [0, Math.PI, 0] }), { c: (f) => (Math.floor(f.g / 8) % 3 === 2 ? c.trim : c.cloth), v: 0.09 });
    b.sides((_s, n) => { b.part(`fore${n}`, join(...[-0.06, -0.12, -0.24].map((y) => ring(0.082, 0.082, 0.014, 9, 4, [0, y, 0]))), { c: c.trim, v: 0.08, top: 0.24 }); castGlow(b, `glow${n}`, 0.1); });
    // Staff: a horn that grew too long for its owner, with the sun caught in the bend.
    b.part('handR', toGrip(tube([[0, -0.86, 0], [0.02, -0.1, 0], [-0.02, 0.6, 0], [0.02, 1.0, 0], [0.18, 1.24, 0], [0.18, 1.5, 0], [0.0, 1.62, 0], [-0.14, 1.52, 0]], [0.02, 0.028, 0.032, 0.036, 0.034, 0.028, 0.02, 0.004], 7)), { c: (f) => (f.g % 14 < 7 ? '#8a6238' : '#6b4a2e'), v: 0.1, top: 0.2 }); b.part('handR', toGrip(xf(rock(mulberry32(5), 0.1, { detail: 1, cuts: 4 }), { p: [0.02, 1.36, 0] })), { c: '#ffb23a', glow: 0.8, v: 0.06 });
    b.part('beads', join(...[0, 1, 2, 3].map((i) => lump(i, 0.026, [1, 1.2, 1], [0.01, -0.06 - i * 0.075, 0])), tube([[0, 0.05, 0], [0.01, -0.34, 0]], [0.006, 0.006], 3)), { c: '#ffb84a', glow: 0.35, v: 0.08 }); castGlow(b, 'glowH', 0.17);
  },
};
