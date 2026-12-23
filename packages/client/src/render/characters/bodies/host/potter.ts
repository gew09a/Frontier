import { block, cloth, join, loft, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { hand, mask } from '../../../env/kit/host/parts.ts';
import type { CharacterDefinition } from '../../body.ts';
import { fistAnims } from '../../clips/monsters/giant.ts';
import { castGlow } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { bigFoot, bigHand, ring } from '../giants/kit.ts';
import { strip } from '../peoples/kit.ts';

/**
 * The Potter. He threw himself on his own wheel, a long time ago, and has been correcting it since. Everything about him
 * is a vessel, with the marks of fingers going round it; the fire is in the belly, where one would put it. The face was
 * finished last, with a thumb. His arms are white to the elbow, and that is where the hand comes from.
 */
const RIG: RigSpec = {
  hipY: 1.52, hipW: 0.5, thigh: 0.58, shin: 0.56, ankle: 0.27, toe: 0.42, heel: 0.3, spineY: 1.76, chestY: 2.36, neckY: 3.72, neckZ: 0.26, shoulderX: 1.24, shoulderY: 3.24, upperArm: 0.98, foreArm: 1.02,
  extras: [
    ...([-1, 1] as const).flatMap((s): ExtraBone[] => { const n = s < 0 ? 'R' : 'L'; return [{ name: `arm2${n}`, parent: 'chest', pos: [s * 0.86, 2.72, 0.42], drive: { k: 'echo', of: s < 0 ? 'armR' : 'armL', lag: 0.3, mul: 0.5, add: [-0.75, 0, s * 0.1] } }, { name: `fore2${n}`, parent: `arm2${n}`, pos: [s * 0.86, 2.02, 0.42], drive: { k: 'echo', of: s < 0 ? 'foreR' : 'foreL', lag: 0.36, mul: 0.6, add: [-0.7, 0, 0] } }]; }),
    strip('apron', 'hips', [0, 1.56, 0.66], { stiff: 14, back: 0.02, flutter: 0.6 }), strip('apronB', 'hips', [0, 1.56, -0.6], { stiff: 14, back: 0.1, flutter: 0.6 }),
    { name: 'belly', parent: 'spine', pos: [0, 2.1, 0.9], drive: { k: 'fire', dies: true } },
  ],
};
const WET: Paint = { c: (f) => (f.g % 7 === 2 ? '#8f6a56' : f.g % 5 === 1 ? '#654838' : f.ny > 0.6 ? '#8a6652' : '#795644'), v: 0.05, top: 0.16 }, SLIP: Paint = { c: (f) => (f.g % 6 === 1 ? '#cfc6b4' : '#ece5d6'), v: 0.04, top: 0.1 }, DRY: Paint = { c: (f) => (f.g % 3 ? '#b08a70' : '#9a745c'), v: 0.09, top: 0.12 }, BRICK: Paint = { c: (f) => (f.g % 4 === 1 ? '#84503c' : '#5e382c'), v: 0.09, top: 0.1 }, GLOW: Paint = { c: '#ff9436', glow: 1, v: 0, line: 0, top: 0 }, HOT: Paint = { c: '#ffd07a', glow: 1, v: 0, line: 0, top: 0 }, HIDE: Paint = { c: (f) => (f.g % 6 === 2 ? '#3a2b23' : '#4a382d'), v: 0.08 }, IRON: Paint = { c: '#3f3b3b', v: 0.1, top: 0.24 };
/** Thrown on a wheel: a stack of rings, every other one a little prouder, where the fingers were. */
const thrown = (keys: readonly (readonly [y: number, rx: number, rz: number, z?: number])[], rows: number, n: number, k = 0.022): Poly => {
  const at = (t: number): readonly [number, number, number, number] => { const q = Math.min(keys.length - 1.0001, t * (keys.length - 1)), i = Math.floor(q), f = q - i, a = keys[i]!, b = keys[i + 1]!, m = (j: number): number => (a[j] ?? 0) + ((b[j] ?? 0) - (a[j] ?? 0)) * f; return [m(0), m(1), m(2), m(3)]; };
  return loft(Array.from({ length: rows + 1 }, (_, i) => { const [y, rx, rz, z] = at(i / rows), w = i % 2 ? 1 + k : 1 - k; return { y, rx: rx * w, rz: rz * w, z }; }), { n });
};
const bottle = (r: number, h: number): Poly => loft([{ y: 0, r }, { y: h * 0.32, r: r * 1.04 }, { y: h * 0.55, r: r * 0.7 }, { y: h * 0.74, r: r * 0.42 }, { y: h * 0.96, r: r * 0.38 }, { y: h, r: r * 0.48 }], { n: 10 });

export const thePotter: CharacterDefinition = {
  rig: RIG, height: 5.1, radius: 1.7, rim: '#ffb884', rimStrength: 0.9, muzzle: { bone: 'head', at: [0, 0.3, 0.6] }, castMuzzle: { bone: 'belly', at: [0, 0, 0.2] }, glows: ['glowL', 'glowR'], castTint: '#ffa24a',
  anim: { ...fistAnims(RIG, { sp: 0.16, ch: 0.12, hd: -0.12 }, { slow: 1.35, thick: 0.72, flinch: 0.12, loose: 0.7 }), idle: { breath: 1.2, rate: 0.6, sway: 0.8 } },
  build(b) {
    b.part('hips', thrown([[-0.36, 0.56, 0.5], [0, 0.78, 0.68], [0.3, 0.72, 0.62]], 6, 14), WET);
    // The vessel. Its widest place is the belly; the shoulders are the lip, rolled outwards.
    b.part('spine', thrown([[-0.14, 0.72, 0.62], [0.2, 0.9, 0.82, 0.05], [0.62, 1.0, 0.86, 0.06]], 7, 18), WET);
    b.part('chest', thrown([[-0.06, 1.0, 0.86, 0.06], [0.4, 1.04, 0.84, 0.02], [0.86, 0.96, 0.72, -0.02], [1.1, 0.74, 0.58, 0]], 11, 18), WET); b.part('chest', loft([{ y: 1.04, rx: 0.72, rz: 0.56 }, { y: 1.16, rx: 0.9, rz: 0.7 }, { y: 1.26, rx: 0.94, rz: 0.74 }, { y: 1.31, rx: 0.86, rz: 0.66 }, { y: 1.2, rx: 0.6, rz: 0.46 }], { n: 18, capTop: false }), WET);
    // The door in it: an arch, four bars, a sill where things have run over.
    const arch = (w: number, h: number, z: number): Poly => { const pts: V3[] = [[-w, 0, z], ...[0, 1, 2, 3, 4, 5, 6].map((i): V3 => { const a = Math.PI - (i / 6) * Math.PI; return [Math.cos(a) * w, h - w + Math.sin(a) * w, z]; }), [w, 0, z]], q: Poly = { p: pts.flat() as number[], f: [], g: [] }; for (let i = 1; i + 1 < pts.length; i++) { q.f.push(0, i + 1, i); q.g.push(0); } return q; };
    b.part('belly', xf(arch(0.4, 0.82, 0), { p: [0, -0.32, 0.06], r: [-0.04, 0, 0] }), HOT); b.part('belly', join(...[-0.24, -0.08, 0.08, 0.24].map((x) => tube([[x, -0.34, 0.1], [x, 0.42 - x * x * 1.6, 0.08]], [0.03], 5)), tube([[-0.42, 0.02, 0.09], [0.42, 0.02, 0.09]], [0.028], 5)), IRON);
    b.part('belly', join(...Array.from({ length: 9 }, (_, i) => { const a = Math.PI - ((i + 0.5) / 9) * Math.PI; return xf(block(0.17, 0.19, 0.24, { bev: 0.02 }), { r: [0, 0, a + Math.PI / 2], p: [Math.cos(a) * 0.5, 0.1 + Math.sin(a) * 0.5, 0] }); }), ...[-1, 1].flatMap((s) => [-0.26, -0.06].map((y) => xf(block(0.18, 0.18, 0.24, { bev: 0.02 }), { p: [s * 0.5, y, 0] }))), xf(block(1.24, 0.14, 0.34, { bev: 0.02 }), { p: [0, -0.42, 0.04] })), BRICK); b.part('belly', loft([{ y: -0.95, rx: 0.02, rz: 0.03, z: 0.1 }, { y: -0.7, rx: 0.07, rz: 0.05, z: 0.13 }, { y: -0.44, rx: 0.16, rz: 0.06, z: 0.2 }, { y: -0.36, rx: 0.3, rz: 0.08, z: 0.14 }], { n: 7 }), GLOW);
    // Cracks from the door upwards. He has been fired too often.
    const crack = (pts: readonly (readonly [number, number])[], w: number): Poly => tube(pts.map(([x, y]): V3 => [x, y, Math.sqrt(Math.max(0.05, 1 - (x / 1.06) ** 2)) * (0.86 - Math.max(0, y - 0.4) * 0.22) + 0.03]), pts.map((_, i) => (i === pts.length - 1 ? 0.004 : w)), 4);
    b.part('chest', join(crack([[0.1, -0.02], [0.26, 0.2], [0.2, 0.42], [0.42, 0.66], [0.38, 0.86]], 0.022), crack([[-0.3, -0.04], [-0.46, 0.2], [-0.38, 0.36], [-0.6, 0.58]], 0.02), crack([[0.26, 0.2], [0.5, 0.26], [0.72, 0.44]], 0.014), crack([[-0.46, 0.2], [-0.72, 0.16]], 0.012)), GLOW);
    // The head: an egg of clay, and in the middle of it a thumb.
    b.part('head', loft([{ y: -0.3, rx: 0.3, rz: 0.28 }, { y: -0.06, rx: 0.3, rz: 0.3, z: 0.02 }, { y: 0.12, rx: 0.42, rz: 0.44, z: 0.04 }, { y: 0.42, rx: 0.5, rz: 0.52, z: 0.04 }, { y: 0.74, rx: 0.46, rz: 0.48, z: 0 }, { y: 0.98, rx: 0.3, rz: 0.32, z: -0.04 }, { y: 1.08, rx: 0.1, rz: 0.12, z: -0.06 }], { n: 16 }), WET);
    b.part('head', xf(loft([{ y: 0, rx: 0.3, rz: 0.4 }, { y: 0.05, rx: 0.27, rz: 0.36 }, { y: 0.02, rx: 0.2, rz: 0.28 }], { n: 16 }), { r: [Math.PI / 2 - 0.05, 0, 0], p: [0, 0.46, 0.5] }), { c: '#5a3f32', v: 0.04, line: 0 }); b.part('head', join(...[0.09, 0.15, 0.21, 0.265].map((r, i) => xf(ring(r, r * 1.35, 0.013, 16, 4), { r: [Math.PI / 2 - 0.05, 0, 0.1 * i], p: [0.012 * i, 0.46 - 0.012 * i, 0.565 - i * 0.004] }))), { c: '#8f6c58', v: 0.03, line: 0 }); b.part('head', xf(loft([{ y: 0, r: 0.045 }, { y: 0.02, r: 0.03 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [0.01, 0.47, 0.565] }), HOT);
    // Dried crust over brow and shoulders, and two ovens on the back that he never lets go cold.
    b.part('head', loft([{ y: 0.72, rx: 0.5, rz: 0.52 }, { y: 0.9, rx: 0.42, rz: 0.44, z: -0.02 }, { y: 1.12, rx: 0.14, rz: 0.16, z: -0.06 }], { n: 9 }), DRY);
    for (const [x, h, r] of [[-0.46, 1.9, 0.34], [0.42, 2.3, 0.38]] as const) { b.part('chest', xf(bottle(r, h), { p: [x, 0.36, -0.72], r: [-0.24, 0, x * 0.22] }), BRICK); b.part('chest', xf(loft([{ y: h - 0.02, r: r * 0.36 }, { y: h + 0.02, r: r * 0.34 }], { n: 8 }), { p: [x, 0.36, -0.72], r: [-0.24, 0, x * 0.22] }), GLOW); b.part('chest', xf(ring(r * 1.05, r * 1.05, 0.03, 10, 4, [0, h * 0.3, 0]), { p: [x, 0.36, -0.72], r: [-0.24, 0, x * 0.22] }), IRON); }
    // Apron, stiff with a thousand days' work, and the faces of those who were given one to keep.
    b.part('apron', cloth({ w0: 1.0, w1: 1.2, len: 1.12, cols: 6, rows: 6, thick: 0.04, curl: 0.2, belly: 0.05, hem: (u) => 0.08 * Math.sin(u * 7) }), HIDE); b.part('apron', join(xf(hand(0.52), { p: [-0.2, -0.86, 0.1] }), xf(hand(0.4), { p: [0.26, -0.62, 0.1], r: [0, 0, -0.35] })), { ...SLIP, line: 0 }); b.part('apronB', xf(cloth({ w0: 0.8, w1: 0.95, len: 0.95, cols: 5, rows: 5, thick: 0.04, curl: 0.16 }), { r: [0, Math.PI, 0] }), HIDE); b.part('hips', ring(0.8, 0.71, 0.05, 18, 5, [0, 0.12, 0]), { c: '#2c221d', v: 0.08 });
    for (const [i, a] of [-1.15, -0.78, 0.78, 1.15, 1.9, -1.9].entries()) for (const q of mask([Math.sin(a) * 0.86, -0.1 - (i % 2) * 0.1, Math.cos(a) * 0.78], 0.62, a, (i % 3 - 1) * 0.14)) b.part('hips', q.poly, { c: q.paint.c, v: 0.05, line: 1 });
    b.sides((s, n) => {
      b.part(`pad${n}`, b.mir(s, xf(loft([{ y: -0.34, rx: 0.36, rz: 0.4 }, { y: -0.04, rx: 0.44, rz: 0.48 }, { y: 0.2, rx: 0.36, rz: 0.4 }, { y: 0.32, rx: 0.14, rz: 0.18 }], { n: 11 }), { p: [0.04, 0.02, 0], r: [0, 0, -0.2] })), WET); b.part(`pad${n}`, b.mir(s, xf(loft([{ y: 0.06, rx: 0.46, rz: 0.5 }, { y: 0.26, rx: 0.36, rz: 0.4 }, { y: 0.38, rx: 0.1, rz: 0.12 }], { n: 8 }), { p: [0.05, 0.02, 0], r: [0, 0, -0.24] })), DRY);
      b.part(`arm${n}`, thrown([[-1.0, 0.22, 0.23], [-0.5, 0.29, 0.3], [-0.05, 0.31, 0.33]], 8, 11, 0.03), WET);
      // White to the elbow, thickest at the wrist, and cracked where it has dried.
      b.part(`fore${n}`, thrown([[-1.0, 0.3, 0.31], [-0.6, 0.33, 0.34], [-0.12, 0.27, 0.29], [0.06, 0.24, 0.25]], 9, 12, 0.03), SLIP); b.part(`fore${n}`, join(tube([[0.1, -0.9, 0.3], [0.16, -0.6, 0.31], [0.06, -0.4, 0.33], [0.12, -0.16, 0.28]], [0.012, 0.016, 0.014, 0.003], 4), tube([[-0.12, -0.8, 0.3], [-0.2, -0.52, 0.27]], [0.013, 0.003], 4)), { c: '#8d8270', line: 0 });
      bigHand(b, s, n, 0.78, SLIP, { c: '#cfc6b4', v: 0.04 }, 0.4); castGlow(b, n === 'L' ? 'glowL' : 'glowR', 0.4);
      // The other two are for the fine work.
      b.part(`arm2${n}`, thrown([[-0.72, 0.13, 0.13], [-0.3, 0.17, 0.17], [0.06, 0.19, 0.19]], 7, 9, 0.04), WET); b.part(`fore2${n}`, thrown([[-0.72, 0.11, 0.11], [-0.4, 0.15, 0.15], [0.05, 0.13, 0.13]], 7, 9, 0.04), SLIP); b.part(`fore2${n}`, join(xf(block(0.2, 0.22, 0.24, { bev: 0.05, n: 8 }), { p: [0, -0.78, 0] }), ...[-0.09, 0, 0.09].map((z) => tube([[0, -0.86, z], [s * 0.05, -1.0, z * 1.2], [-s * 0.02, -1.1, z * 1.1]], [0.045, 0.04, 0.02], 5)), tube([[-s * 0.08, -0.76, 0.1], [-s * 0.14, -0.9, 0.16]], [0.045, 0.025], 5)), SLIP);
      if (s < 0) b.part('fore2R', join(tube([[0, -1.02, -0.3], [0, -1.02, 0.36]], [0.03], 6), tube([[0, -1.02, 0.36], [0.1, -1.16, 0.5], [0, -1.24, 0.66], [-0.1, -1.16, 0.5], [0, -1.02, 0.36]], [0.016], 4)), IRON); else b.part('fore2L', join(tube([[0, -1.0, -0.1], [0, -1.0, 0.24]], [0.05], 6), xf(block(0.06, 0.3, 0.5), { p: [0, -1.08, 0.44] })), { c: '#6b5138', v: 0.1 });
      b.part(`leg${n}`, thrown([[-0.62, 0.34, 0.36], [-0.3, 0.42, 0.44], [0.06, 0.42, 0.44]], 6, 11, 0.03), WET); b.part(`shin${n}`, thrown([[-0.56, 0.36, 0.38], [-0.3, 0.44, 0.46], [0.08, 0.36, 0.38]], 7, 11, 0.03), WET); bigFoot(b, n, 0.27, 0.34, 0.66, WET, DRY, 3);
    });
  },
};
