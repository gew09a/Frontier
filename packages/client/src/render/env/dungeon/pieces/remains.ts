import { block, card, clump, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { vine } from '../../kit/curve.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { TAU, bronze, cutStone, dice, ivory, oakDark, rust, type Piece, type Where } from './common.ts';

/** The bell, the dead, and what grows when nobody weeds. */
const skullAt = (q: () => number, k = 0.13): Poly => xf(rock(q, k, { detail: 1, cuts: 1, rough: 0.04, squash: [0.84, 0.95, 1.1] }), { r: [0, q() * 6, 0] });
const longBone = (l: number): Poly => loft([{ y: 0, r: 0.045 }, { y: l * 0.12, r: 0.022 }, { y: l * 0.88, r: 0.02 }, { y: l, r: 0.04 }], { n: 6 });

/** Stacked by people with time: long bones end on, a course of skulls every so often. */
function boneWall(v: number, at: Where): Prop {
  const q = dice(v + 200), ends: Poly[] = [], skulls: Poly[] = [];
  for (let r = 0; r < 12; r++) { const y = 0.42 + r * 0.17; if (r === 3 || r === 8) { for (let i = 0; i < 12; i++) skulls.push(xf(skullAt(q, 0.125), { p: [-1.42 + i * 0.258 + (q() - 0.5) * 0.04, y + 0.03, 0.24 + q() * 0.05] })); continue; } for (let i = 0; i < 19; i++) ends.push(xf(rock(q, 0.075 + q() * 0.02, { detail: 0, cuts: 0, rough: 0.1 }), { p: [-1.5 + i * 0.166 + (r % 2) * 0.08, y, 0.22 + q() * 0.1] })); }
  return [part(join(xf(block(3.3, 0.36, 0.9, { bev: 0.04 }), { p: [0, 0.16, 0] }), xf(block(3.4, 0.2, 0.86, { bev: 0.05 }), { p: [0, 2.56, 0] }), ...[-1.62, 1.62].map((x) => xf(block(0.2, 2.2, 0.8, { y0: 0.3 }), { p: [x, 0, 0] }))), cutStone(at, 1)), part(xf(block(3.1, 2.1, 0.4, { y0: 0.34 }), { p: [0, 0, 0] }), { c: '#2b251d', v: 0.04, surf: 'earth' }), part(join(...ends), { ...ivory, c: (f) => (f.nz > 0.6 ? '#8d8067' : '#5d5341') }), part(join(...skulls), ivory)];
}
function boneHeap(v: number): Prop {
  const q = dice(v + 220), long: Poly[] = [], skulls: Poly[] = [];
  for (let i = 0; i < 26; i++) { const a = q() * TAU, d = Math.sqrt(q()) * 0.75; long.push(xf(longBone(0.36 + q() * 0.2), { p: [Math.sin(a) * d, (0.8 - d) * 0.6 * q() + 0.04, Math.cos(a) * d], r: [1.2 + q() * 0.7, q() * 6, 0] })); }
  for (let i = 0; i < 9; i++) { const a = q() * TAU, d = Math.sqrt(q()) * 0.7; skulls.push(xf(skullAt(q), { p: [Math.sin(a) * d, (0.8 - d) * 0.6 + 0.08, Math.cos(a) * d] })); }
  return [part(xf(rock(q, 0.72, { detail: 2, cuts: 0, rough: 0.15, squash: [1, 0.62, 1] }), { p: [0, 0, 0] }), { c: '#4d4535', v: 0.08, surf: 'earth' }), part(join(...long, ...skulls), ivory)];
}
/** Somebody who lay down here, and stayed. */
function bones(v: number): Prop {
  const q = dice(v + 240), ribs = Array.from({ length: 6 }, (_, i) => { const w = 0.17 - Math.abs(i - 2.5) * 0.015; return tube([[0, 0.05, -0.2 + i * 0.075], [w, 0.13, -0.2 + i * 0.075], [w * 0.7, 0.21, -0.19 + i * 0.075], [0.03, 0.22, -0.18 + i * 0.075]], [0.014, 0.013, 0.012, 0.008], 4); });
  return [part(join(...ribs, ...ribs.map((p) => xf(p, { s: [-1, 1, 1] })), tube([[0, 0.05, -0.36], [0.01, 0.05, 0.4]], [0.025, 0.022], 6), xf(skullAt(q, 0.125), { p: [0.06, 0.11, -0.52] }), xf(longBone(0.46), { p: [0.1, 0.05, 0.42], r: [1.52, 0.2, 0] }), xf(longBone(0.44), { p: [-0.1, 0.05, 0.42], r: [1.52, -0.35, 0] }), xf(longBone(0.4), { p: [0.24, 0.05, 0.86], r: [1.55, 0.5, 0] }), xf(longBone(0.34), { p: [0.2, 0.05, -0.2], r: [1.5, 1.0, 0] }), xf(longBone(0.32), { p: [-0.2, 0.05, -0.2], r: [1.5, -0.8, 0] })), ivory), part(warp(xf(block(0.7, 0.05, 1.1), { p: [0.1, 0.03, 0.2], r: [0, 0.3, 0] }), (x, y, z) => [x + 0.06 * Math.sin(z * 7), y + 0.05 * Math.max(0, Math.sin(x * 8 + z * 5)), z]), { c: '#3d3a34', v: 0.1, surf: 'cloth' })];
}
const skull = (v: number): Prop => [part(xf(skullAt(dice(v + 3), 0.15), { p: [0, 0.13, 0] }), ivory)];

/** Saint Orla's bell. It came down through two floors, stands on its lip, a little askew, and is cracked. */
function bell(): Prop {
  const R = 2.2, wall = [[0, 1], [0.12, 0.985], [0.34, 0.9], [0.8, 0.8], [1.6, 0.69], [2.5, 0.62], [3.1, 0.56], [3.5, 0.44], [3.72, 0.26], [3.8, 0.06]] as const;
  const skin = warp(loft(wall.map(([y, k]) => ({ y, r: R * k })), { n: 32 }), (x, y, z) => { const a = Math.atan2(x, z), crack = Math.max(0, 0.05 - Math.abs(a - 0.62 - 0.05 * Math.sin(y * 5))) * 20 * Math.max(0, 1 - y / 2.6); return [x * (1 - crack * 0.06), y, z * (1 - crack * 0.06)]; });
  const band = (y: number, k: number, t: number): Poly => loft([{ y: y - t, r: R * k + 0.02 }, { y: y - t * 0.5, r: R * k + 0.07 }, { y: y + t * 0.5, r: R * k + 0.07 }, { y: y + t, r: R * k + 0.02 }], { n: 32, capTop: false, capBot: false });
  const letters = Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * TAU, q = dice(i); return q() < 0.15 ? null : xf(block(0.1 + q() * 0.1, 0.24, 0.06), { r: [-0.09, a, 0], p: [Math.sin(a) * (R * 0.665 + 0.02), 1.86, Math.cos(a) * (R * 0.665 + 0.02)] }); }).filter((p): p is Poly => p !== null);
  const crown = join(...[0, 1, 2].map((i) => xf(tube([[-0.42, 3.7, 0], [-0.4, 4.2, 0], [0, 4.42, 0], [0.4, 4.2, 0], [0.42, 3.7, 0]], [0.1, 0.1, 0.11, 0.1, 0.1], 8), { r: [0, (i / 3) * Math.PI, 0] })));
  const tilt = (p: Poly): Poly => xf(p, { r: [0.055, 0, 0.075], p: [0, -0.12, 0] });
  const skinPaint: Paint = { c: (f) => { const n = Math.sin(f.x * 3.1 + f.y * 2.2) + Math.sin(f.z * 2.7 - f.y * 1.4); return n > 0.7 ? '#4f7464' : n > 0.1 ? '#5c6a4d' : '#6c5c3a'; }, v: 0.08, top: 0.2, fade: [0, 1.4, 0.6], surf: 'metal' };
  return [part(tilt(join(skin, band(0.62, 0.845, 0.09), band(1.5, 0.7, 0.05), band(2.24, 0.64, 0.05), band(3.12, 0.555, 0.07))), skinPaint), part(tilt(join(...letters)), { c: '#7fd0c4', glow: 0.7, v: 0.1, surf: 'none' }), part(tilt(crown), { ...bronze, c: '#5a5337' }),
    // Light leaks out where it does not quite touch the floor, and through the crack.
    part(tilt(join(loft([{ y: -0.02, r: R * 0.985 }, { y: 0.05, r: R * 0.97 }], { n: 28, capTop: false }), tube([[Math.sin(0.62) * R * 0.99, 0.1, Math.cos(0.62) * R * 0.99], [Math.sin(0.66) * R * 0.83, 0.8, Math.cos(0.66) * R * 0.83], [Math.sin(0.58) * R * 0.72, 1.5, Math.cos(0.58) * R * 0.72], [Math.sin(0.64) * R * 0.655, 2.2, Math.cos(0.64) * R * 0.655]], [0.05, 0.05, 0.035, 0.006], 5))), { c: '#8ff0e0', glow: 1, v: 0.02, surf: 'none' })];
}
/** The frame it hung in, broken over it. */
const bellFrame = (): Prop => [part(join(xf(block(0.5, 9.5, 0.55, { bev: 0.05 }), { r: [0.55, 0.2, 0.3], p: [3.6, 3.4, -2.2] }), xf(block(0.46, 8.4, 0.5, { bev: 0.05 }), { r: [-0.6, 0.5, -0.42], p: [-3.7, 3.0, 1.4] }), xf(block(0.42, 6.2, 0.44, { bev: 0.05 }), { r: [0, 0.3, 1.32], p: [-0.6, 5.3, 1.2] })), oakDark), part(join(...[-0.8, 0.8].map((x) => xf(block(0.6, 0.2, 0.62), { p: [3.6 + x * 0.4, 3.4 + x * 2.6, -2.2 - x * 1.4], r: [0.55, 0.2, 0.3] }))), rust)];
function chain(from: V3, to: V3, sag: number, n: number): Poly {
  return join(...Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, x = from[0] + (to[0] - from[0]) * t, y = from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), z = from[2] + (to[2] - from[2]) * t; return xf(tube([[-0.07, 0.12, 0], [-0.08, -0.12, 0], [0, -0.19, 0], [0.08, -0.12, 0], [0.07, 0.12, 0], [0, 0.19, 0], [-0.07, 0.12, 0]], [0.03, 0.03, 0.03, 0.03, 0.03, 0.03, 0.03], 4), { r: [0, i % 2 ? Math.PI / 2 : 0.2, 0], p: [x, y, z] }); }));
}
const chains = (_v: number, at: Where): Prop => (at.s < 0.8 ? [part(join(chain([-1, 0, 0], [-1.1, -4.4, 0.1], 0, 12), chain([1.2, 0, 0.3], [1.25, -3.2, 0.3], 0, 9)), rust)] : [part(join(chain([0.2, 4.1, 0], [3.4, 17, 2.2], 0.5, 38), chain([-0.3, 4.1, 0.1], [-2.4, 9, 1.8], 0.2, 14), chain([-2.4, 9, 1.8], [-2.5, 1.2, 1.9], 0, 18)), rust)]);

const moss = (v: number): Prop => { const q = dice(v + 260); return [part(join(...Array.from({ length: 9 }, () => { const a = q() * TAU, d = Math.sqrt(q()) * 1.2; return xf(rock(q, 0.3 + q() * 0.42, { detail: 2, cuts: 0, rough: 0.12, squash: [1.3, 0.16, 1.2] }), { p: [Math.sin(a) * d, 0, Math.cos(a) * d] }); })), { c: (f) => (f.g % 3 ? '#4a5a34' : '#5f6b3a'), v: 0.1, top: 0.2, surf: 'turf' }), part(join(...Array.from({ length: 5 }, () => { const a = q() * TAU, d = q() * 1.1; return card('tussock', [Math.sin(a) * d, 0, Math.cos(a) * d], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)], 0.6, 0.45); })), { c: '#5d6a3b', v: 0.1, surf: 'leaf', flatUp: true })]; };
const roots = (v: number): Prop => { const q = dice(v + 270); return [part(join(...Array.from({ length: 8 }, (_, i) => { const x = -1.6 + i * 0.45, l = 1.6 + q() * 2.6; return vine([[x, 0.4, 0], [x + (q() - 0.5) * 0.5, -l * 0.3, 0.16], [x + (q() - 0.5) * 0.8, -l * 0.7, 0.1], [x + (q() - 0.5), -l, 0.05]], [0.08, 0.06, 0.035, 0.008], 5, 3); })), { c: '#3a2f26', v: 0.08, surf: 'bark' })]; };
const reeds = (v: number): Prop => { const q = dice(v + 280), stems: Poly[] = [], heads: Poly[] = []; for (let i = 0; i < 16; i++) { const a = q() * TAU, d = Math.sqrt(q()) * 0.85, h = 1.3 + q() * 0.9, x = Math.sin(a) * d, z = Math.cos(a) * d, lx = (q() - 0.5) * 0.4, lz = (q() - 0.5) * 0.4; stems.push(tube([[x, 0, z], [x + lx * 0.4, h * 0.6, z + lz * 0.4], [x + lx, h, z + lz]], [0.018, 0.014, 0.006], 4)); if (i % 2) heads.push(xf(loft([{ y: -0.14, r: 0.022 }, { y: 0, r: 0.036 }, { y: 0.14, r: 0.02 }], { n: 6 }), { p: [x + lx * 0.86, h * 0.93, z + lz * 0.86] })); } return [part(join(...stems), { c: '#59613a', v: 0.12, surf: 'leaf', sway: (_x, y) => y * 0.03 }), part(join(...heads), { c: '#4b3626', v: 0.08, surf: 'bark', sway: () => 0.05 }), part(join(...Array.from({ length: 5 }, () => { const a = q() * TAU, d = q() * 0.8; return card('tussock', [Math.sin(a) * d, 0, Math.cos(a) * d], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)], 1.0, 1.05); })), { c: '#535f36', v: 0.1, surf: 'leaf', flatUp: true, sway: (_x, y) => y * 0.03 })]; };
const cobweb = (v: number): Prop => { const q = dice(v + 290), lines: Poly[] = [], C: V3 = [0, 0, 0.1]; for (let i = 0; i <= 6; i++) { const a = (i / 6) * 1.5 - 0.75, l = 1.0 + q() * 0.5; lines.push(tube([C, [Math.sin(a) * l, -Math.cos(a) * l * 0.9, 0.5 * Math.cos(a)]], [0.006, 0.004], 3)); } for (let r = 1; r < 5; r++) lines.push(tube(Array.from({ length: 7 }, (_, i): V3 => { const a = (i / 6) * 1.5 - 0.75, l = r * 0.24 * (1 - 0.1 * Math.cos(i * Math.PI)); return [Math.sin(a) * l, -Math.cos(a) * l * 0.9, 0.1 + 0.32 * (l / 1.2) * Math.cos(a)]; }), Array.from({ length: 7 }, () => 0.004), 3)); return [part(join(...lines), { c: '#8f9494', v: 0.05, surf: 'none', sway: (_x, y) => Math.max(0, -y) * 0.02 })]; };
const ivy = (v: number): Prop => { const q = dice(v + 310), stems = Array.from({ length: 6 }, (_, i): V3[] => { const x = -1.3 + i * 0.5; return [[x, -0.1, 0.06], [x + (q() - 0.5) * 0.5, 1.3, 0.08], [x + (q() - 0.5) * 0.9, 2.6, 0.07], [x + (q() - 0.5) * 1.3, 3.4 + q() * 1.2, 0.05]]; }); return [part(join(...stems.map((p) => vine(p, [0.045, 0.035, 0.025, 0.008], 4, 3))), { c: '#3b3126', surf: 'bark' }), part(join(...stems.flatMap((p) => p.slice(1).map((at) => clump(q, 'broadleaf', [at[0], at[1], at[2] + 0.1], [0.5, 0.6, 0.12], 7, 0.62)))), { c: (f) => (f.g % 3 ? '#3e4f2d' : '#54653a'), v: 0.1, surf: 'leaf' })]; };
function deadTree(v: number): Prop {
  const q = dice(v + 320), limbs: Poly[] = [vine([[0, -0.2, 0], [0.15, 1.6, 0.1], [-0.1, 3.2, 0.2], [0.3, 4.9, 0.1]], [0.3, 0.22, 0.15, 0.05], 8, 4)];
  for (let i = 0; i < 9; i++) { const y = 1.7 + i * 0.36, a = i * 2.4 + q(), l = 1.8 - i * 0.12; limbs.push(vine([[0.05, y, 0.1], [Math.sin(a) * l * 0.5, y + 0.4, Math.cos(a) * l * 0.5], [Math.sin(a + 0.3) * l, y + 0.5 + q() * 0.7, Math.cos(a + 0.3) * l]], [0.1, 0.06, 0.012], 5, 3)); }
  return [part(join(...limbs), { c: '#3f362c', v: 0.06, surf: 'bark' })];
}
/** Flat, a finger thick: what ran, and what was splashed. Soaked in, so never as dark as a hole. */
function stainOn(v: number): Prop {
  const q = dice(v + 260), spot = (r: number, x: number, z: number, y: number): Poly => { const f = q() * 6; return xf(warp(loft([{ y, r }, { y: y + 0.004, r: r * 0.96 }], { n: 14 }), (px, py, pz) => { const a = Math.atan2(px, pz), k = 1 + 0.16 * Math.sin(a * 3 + f) + 0.1 * Math.sin(a * 5 + f * 2); return [px * k, py, pz * k]; }), { p: [x, 0, z] }); };
  const inner = [spot(0.42, 0, 0, 0.01), spot(0.26, 0.4, 0.2, 0.011)], outer = [spot(0.62, 0.02, 0.03, 0.004), spot(0.4, 0.42, 0.22, 0.005), spot(0.24, -0.5, 0.36, 0.004)];
  for (let k = 0; k < 9; k++) { const a = q() * TAU, d = 0.7 + q() * 0.6; outer.push(spot(0.03 + q() * 0.07, Math.sin(a) * d, Math.cos(a) * d, 0.004)); }
  return [part(join(...outer), { c: v ? '#3b3842' : '#5a3433', v: 0.04, top: 0, surf: 'none' }), part(join(...inner), { c: v ? '#2a2833' : '#4a2628', v: 0.04, top: 0, surf: 'none' })];
}
const rope = (): Prop => [part(tube([[0, 0, 0], [0.05, -2.2, 0.03], [-0.03, -4.4, 0]], [0.03, 0.03, 0.03], 5), { c: '#64553c', surf: 'cloth' }), part(xf(cloth({ w0: 0.1, w1: 0.16, len: 0.24, cols: 2, rows: 2 }), { p: [-0.03, -4.36, 0] }), { c: '#64553c', surf: 'cloth' })];

export const REMAINS: Readonly<Record<string, Piece>> = {
  bone_wall: { variants: 2, bake: true, build: boneWall }, bone_heap: { variants: 2, build: boneHeap }, bones: { variants: 2, hide: 34, build: bones }, skull: { hide: 24, build: skull },
  bell: { bake: true, build: bell }, bell_frame: { bake: true, build: bellFrame }, chains: { bake: true, build: chains }, moss: { variants: 2, build: moss }, roots: { bake: true, build: roots }, reeds: { variants: 3, hide: 60, build: reeds }, cobweb: { variants: 2, hide: 26, build: cobweb }, ivy: { variants: 2, bake: true, build: ivy }, tree_dead: { variants: 2, bake: true, build: deadTree }, stain: { variants: 2, build: stainOn }, rope: { build: rope },
};
