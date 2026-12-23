import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Facet, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { titanAnims } from '../../clips/beast.ts';
import { lowAnims } from '../../clips/monsters/prowl.ts';
import { laid } from '../../clips/monsters/lie.ts';
import { eyes, horn, limb } from '../../parts.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { beastLeg, hideWeights, oldArrow, SCAR, trunk, tufts, weals } from '../beast-kit.ts';
import { bigFist, bigFoot, lump, ring } from '../giants/kit.ts';

/** Jadewater: what lies in the river, and what sits above it throwing things. */

const D = 0.42;
const MP: BeastPlan = {
  k: 'beast', hips: [D + 0.42, -0.72], spine: [D + 0.44, 0.0], neck: [D + 0.44, 0.72], head: [D + 0.46, 1.0],
  hind: { x: 0.36, z: -0.66, a: 0.34, b: 0.32, c: 0.16, ball: 0.06, lean: 0.5, splay: 0.8, out: 0.22 }, fore: { x: 0.36, z: 0.5, a: 0.32, b: 0.32, c: 0.14, ball: 0.06, lean: 0.2, splay: 0.8, out: 0.2 },
};
const TAIL = 6, TL = 0.36;
/** Mirejaw. The temple steps go down into the water, and it lies along the third one, being a step. */
export const mirejaw: CharacterDefinition = {
  rig: planSpec(MP, [
    { name: 'jaw', parent: 'head', pos: [0, D + 0.42, 1.0], drive: { k: 'jaw' } },
    ...Array.from({ length: TAIL }, (_, i): ExtraBone => ({ name: `tail${i}`, parent: i ? `tail${i - 1}` : 'hips', pos: [0, D + 0.42 - i * 0.01, -1.1 - i * TL], drive: { k: 'whip', amount: 0.42 + i * 0.05, rate: 1.1, lag: i * 0.55 } })),
  ]),
  anim: lowAnims({ k: 1, crouch: D, thick: 0.3, tall: 0.5 }, { slow: 1.1, rolls: true }), height: 0.95, radius: 1.25, rim: '#dff0b8', rimStrength: 0.8, muzzle: { bone: 'head', at: [0, 0, 0.9] }, glows: [],
  build(b) {
    const back = '#48533a', side = '#69744a', belly = '#c4b98a', stone = '#8f8d78', hide = hideWeights(b, [['hips', -0.62], ['spine', 0.0], ['spine', 0.42], ['chest', 0.84]]), skin: Paint = { v: 0.12, top: 0.18, c: (f: Facet) => (f.ny < -0.35 ? belly : f.ny > 0.5 ? back : f.g % 5 === 0 ? back : side) };
    b.part('root', trunk([{ z: -1.16, y: D + 0.42, w: 0.25, h: 0.22, sq: 0.3 }, { z: -0.8, y: D + 0.42, w: 0.4, h: 0.29, sq: 0.35 }, { z: -0.3, y: D + 0.42, w: 0.52, h: 0.34, sq: 0.35 }, { z: 0.2, y: D + 0.43, w: 0.52, h: 0.35, sq: 0.35 }, { z: 0.6, y: D + 0.44, w: 0.42, h: 0.3, sq: 0.3 }, { z: 0.88, y: D + 0.45, w: 0.33, h: 0.25, sq: 0.3 }, { z: 1.08, y: D + 0.46, w: 0.28, h: 0.2, sq: 0.3 }], 11), skin, hide);
    // Scutes: three rows of roof tiles, the middle ones carved. The temple gave out first; the crocodile kept the stones.
    const tile = (x: number, y: number, z: number, k: number, s: number) => xf(block(0.2 * k, 0.12 * k, 0.22 * k, { bev: 0.03, tx: 0.55, tz: 0.5 }), { p: [x, y, z], r: [-0.18, 0, s * -0.34] }), plate: Paint = { c: (f) => (f.ny > 0.4 ? '#5d6a45' : '#3b4531'), v: 0.12, top: 0.22 };
    for (let i = 0; i < 7; i++) { const z = -0.92 + i * 0.27, q = 1 - Math.abs(i - 3) * 0.06; for (const s of [-1, 0, 1]) b.part('root', tile(s * 0.24 * q, D + 0.77 - (s ? 0.05 : 0) - Math.abs(i - 3) * 0.012, z + (s ? 0.12 : 0), q * (s ? 0.9 : 1.1), s), s === 0 && i > 0 && i < 6 ? { c: (f) => (f.ny > 0.4 ? '#a7a68c' : stone), v: 0.1, top: 0.2 } : plate, hide); }
    for (const z of [-0.65, -0.11, 0.43]) b.part('root', join(xf(ring(0.055, 0.055, 0.014, 8, 4), { p: [0, D + 0.85, z] }), xf(block(0.018, 0.01, 0.13), { p: [0, D + 0.848, z] })), { c: '#4f8a6a', glow: 0.25, line: 0, v: 0 }, hide);
    b.part('head', trunk([{ z: -0.14, y: 0.02, w: 0.27, h: 0.17, sq: 0.35 }, { z: 0.06, y: 0.05, w: 0.29, h: 0.16, sq: 0.35 }, { z: 0.24, y: 0.02, w: 0.22, h: 0.11, sq: 0.4 }, { z: 0.6, y: -0.01, w: 0.145, h: 0.075, sq: 0.4 }, { z: 0.86, y: 0.0, w: 0.15, h: 0.08, sq: 0.4 }, { z: 0.98, y: -0.01, w: 0.1, h: 0.055, sq: 0.4 }], 10), { ...skin, c: (f) => (f.ny < -0.4 ? '#8a4a4a' : f.ny > 0.45 ? back : side) }); b.part('head', join(...[-1, 1].map((s) => lump(3, 0.045, [1, 0.8, 1], [s * 0.05, 0.075, 0.88]))), { c: back, v: 0.1 });
    for (const s of [-1, 1]) { b.part('head', lump(5, 1, [0.1, 0.1, 0.13], [s * 0.15, 0.17, 0.06]), { c: back, v: 0.1, top: 0.2 }); b.part('head', xf(rock(mulberry32(6), 0.058, { detail: 1, cuts: 0, rough: 0 }), { p: [s * 0.21, 0.18, 0.1] }), { c: '#e6c13a', glow: 0.75, line: 0, v: 0 }); b.part('head', xf(block(0.012, 0.085, 0.02), { p: [s * 0.264, 0.18, 0.112], r: [0, s * 0.2, 0] }), { c: '#14101a', line: 0, v: 0 }); }
    b.part('jaw', trunk([{ z: -0.12, y: -0.08, w: 0.25, h: 0.11, sq: 0.35 }, { z: 0.14, y: -0.07, w: 0.24, h: 0.09, sq: 0.35 }, { z: 0.6, y: -0.05, w: 0.125, h: 0.05, sq: 0.4 }, { z: 0.92, y: -0.045, w: 0.11, h: 0.04, sq: 0.4 }], 9), { v: 0.1, c: (f) => (f.ny > 0.5 ? '#a4585a' : f.ny > -0.2 ? side : belly) });
    const teeth: Paint = { c: PAL.cream, v: 0.05, line: 0.5, top: 0.1 }, row = (y: number, up: number, off: number): V3[][] => [-1, 1].flatMap((s) => Array.from({ length: 8 }, (_, i): V3[] => { const t = i / 7, z = 0.24 + t * 0.64 + off, w = 0.205 - t * 0.075 + (t > 0.8 ? 0.02 : 0), l = (0.07 + ((i * 5) % 3) * 0.022) * up; return [[s * w, y, z], [s * (w + 0.016), y + l * 0.5, z + 0.008], [s * (w + 0.008), y + l, z]]; }));
    b.part('head', join(...row(-0.02, -1, 0).map((p) => horn(p, 0.026, 4))), teeth); b.part('jaw', join(...row(-0.02, 1, 0.04).map((p) => horn(p, 0.024, 4))), teeth);
    for (let i = 0; i < TAIL; i++) {
      const a = 1 - i / TAIL, c = 1 - (i + 1) / TAIL, w = (t: number) => 0.045 + 0.2 * t, h = (t: number) => 0.075 + 0.15 * t;
      b.part(`tail${i}`, trunk([{ z: -TL - 0.04, y: 0, w: w(c), h: h(c), sq: 0.3 }, { z: -TL / 2, y: 0, w: w((a + c) / 2), h: h((a + c) / 2), sq: 0.3 }, { z: 0.05, y: 0, w: w(a), h: h(a), sq: 0.3 }], 8), skin); b.part(`tail${i}`, join(...[0.25, 0.75].map((t) => horn([[0, h(a) * 0.8, -TL * t + 0.05], [0, h(a) + 0.07, -TL * t], [0, h(a) + 0.13, -TL * t - 0.1]], 0.055, 4))), plate);
    }
    b.part('root', join(...[[-0.3, D + 0.72, -0.5], [0.34, D + 0.68, 0.24]].map((p, i) => xf(tufts([[[0, 0, 0], [0.12, 0.05, -0.16], 0.05], [[0.04, 0, 0.04], [0.18, -0.06, -0.02], 0.045], [[-0.03, 0, -0.04], [0.02, 0.08, -0.2], 0.04]]), { p: p as unknown as V3, r: [0, i * 2, 0] }))), { c: '#7f9a48', v: 0.14 }, hide);
    b.sides((_s, n) => {
      const paw: Paint = { c: side, v: 0.1 }, claw: Paint = { c: '#2b2a22', line: 0.6 }, leg: Paint = { v: 0.12, top: 0.18, c: (f) => (f.g % 4 === 0 ? back : side) };
      beastLeg(b, n, false, MP.hind, { top: [0.17, 0.19], knee: [0.11, 0.12], hock: [0.08, 0.085], low: [0.075, 0.08], upper: leg, lower: leg, paw, claw, foot: [0.24, 0.07, 0.3], rise: 0.08 }); beastLeg(b, n, true, MP.fore, { top: [0.15, 0.16], knee: [0.1, 0.11], hock: [0.08, 0.08], low: [0.075, 0.075], upper: leg, lower: leg, paw, claw, foot: [0.22, 0.07, 0.24], rise: 0.08 });
    });
  },
};

const APE: RigSpec = {
  hipY: 0.98, hipW: 0.3, thigh: 0.4, shin: 0.34, ankle: 0.18, toe: 0.3, heel: 0.14,
  spineY: 1.12, chestY: 1.5, neckY: 2.0, neckZ: 0.32, shoulderX: 0.74, shoulderY: 1.92, upperArm: 0.72, foreArm: 0.74,
  extras: [{ name: 'jaw', parent: 'head', pos: [0, 1.98, 0.42], drive: { k: 'jaw' } }, { name: 'rock', parent: 'handL', pos: [0.74, 0.46, 0], drive: { k: 'prop' } }, ...[-1, 0, 1].map((i): ExtraBone => ({ name: `vine${i + 1}`, parent: 'chest', pos: [i * 0.36, 1.62, 0.42 - Math.abs(i) * 0.12], drive: { k: 'cloth', stiff: 26 + i * 3, lift: 0.06, back: 0, min: -0.4, max: 0.8, flutter: 1, wag: 0.06 } }))],
};
/** Giant ape. Grey down the back, gold on the brow: the crown is from the sunken temple and it has never once been contested. */
export const giantApe: CharacterDefinition = {
  rig: APE, anim: laid(titanAnims(APE, { sp: 0.5, ch: 0.2, hd: -0.62, quad: { x: 0.74, y: 0.2, z: 0.86 } }), 0.26), height: 2.25, radius: 1.1, rim: '#ffe9c4', rimStrength: 0.75, muzzle: { bone: 'head', at: [0, 0, 0.4] }, glows: [],
  build(b) {
    const fur: Paint = { v: 0.12, top: 0.18, c: (f) => (f.ny > 0.45 ? '#5a4c46' : f.g % 6 === 0 ? '#2d2529' : '#40363a') }, silver: Paint = { v: 0.12, top: 0.18, c: (f) => (f.ny > 0.2 ? '#b3aba2' : f.g % 3 ? '#8b8480' : '#6d6766') }, hide: Paint = { c: (f) => (f.g % 7 === 0 ? '#4b3e40' : '#6b585a'), v: 0.08, top: 0.18 }, gold: Paint = { c: (f) => (f.g % 6 === 0 ? '#6d9a7c' : '#d3a03c'), v: 0.1, top: 0.26 };
    b.part('hips', loft([{ y: -0.26, rx: 0.26, rz: 0.26 }, { y: -0.02, rx: 0.4, rz: 0.36 }, { y: 0.2, rx: 0.4, rz: 0.36 }], { n: 10 }), fur); b.part('spine', loft([{ y: -0.1, rx: 0.4, rz: 0.36 }, { y: 0.16, rx: 0.46, rz: 0.42, z: 0.05 }, { y: 0.42, rx: 0.56, rz: 0.44, z: 0.03 }], { n: 11 }), { ...fur, c: (f) => (f.nz > 0.45 ? '#6b585a' : f.nz < -0.4 ? '#8b8480' : '#40363a') });
    b.part('chest', loft([{ y: -0.12, rx: 0.56, rz: 0.44, z: 0.03 }, { y: 0.12, rx: 0.7, rz: 0.5, z: 0.04, sq: 0.2 }, { y: 0.36, rx: 0.72, rz: 0.46, z: 0.02, sq: 0.2 }, { y: 0.54, rx: 0.46, rz: 0.34, z: 0.06 }], { n: 13 }), fur); for (const s of [-1, 1]) b.part('chest', lump(5, 1, [0.32, 0.22, 0.14], [s * 0.28, 0.14, 0.44], [0, s * 0.25, s * 0.1]), hide);
    // Silver saddle, shaggy at the edges.
    b.part('chest', join(lump(3, 1, [0.6, 0.32, 0.24], [0, 0.34, -0.32], [0.5, 0, 0], 0.1), lump(4, 1, [0.5, 0.3, 0.2], [0, 0.02, -0.4], [0.1, 0, 0], 0.1)), silver); b.part('chest', tufts(Array.from({ length: 11 }, (_, i) => { const s = (i - 5) / 5; return [[s * 0.6, 0.24 - Math.abs(s) * 0.05, -0.36 + Math.abs(s) * 0.12], [s * 0.72, -0.1 - (i % 2) * 0.1, -0.56 + Math.abs(s) * 0.14], 0.12] as const; }), 4), silver);
    b.part('head', loft([{ y: -0.12, rx: 0.2, rz: 0.2, z: -0.02 }, { y: 0.04, rx: 0.25, rz: 0.25, z: 0.0 }, { y: 0.2, rx: 0.24, rz: 0.26, z: -0.02 }, { y: 0.38, rx: 0.16, rz: 0.22, z: -0.08 }, { y: 0.5, rx: 0.06, rz: 0.12, z: -0.12 }], { n: 10 }), fur); b.part('head', loft([{ y: -0.06, rx: 0.15, rz: 0.1, z: 0.2 }, { y: 0.03, rx: 0.17, rz: 0.13, z: 0.2 }, { y: 0.12, rx: 0.16, rz: 0.1, z: 0.19 }, { y: 0.2, rx: 0.17, rz: 0.07, z: 0.18 }], { n: 9 }), hide);
    b.part('head', xf(block(0.42, 0.09, 0.15, { bev: 0.035, tx: 0.86, n: 8 }), { p: [0, 0.2, 0.21], r: [0.3, 0, 0] }), hide); eyes(b, [0, 0.135, 0.27], 0.085, 0.05, 0.03, { c: '#ffb84a', glow: 0.75 }, 0.2); b.part('head', join(...[-1, 1].map((s) => tube([[s * 0.02, 0.09, 0.3], [s * 0.06, 0.06, 0.32], [s * 0.05, 0.03, 0.31]], [0.018, 0.026, 0.014], 5))), { c: '#4b3e40', v: 0.06 });
    b.part('jaw', loft([{ y: -0.2, rx: 0.13, rz: 0.1, z: 0.02 }, { y: -0.1, rx: 0.2, rz: 0.17, z: 0.0 }, { y: 0.0, rx: 0.19, rz: 0.17, z: -0.01 }], { n: 9 }), hide); b.part('jaw', xf(block(0.26, 0.03, 0.2), { p: [0, 0.0, 0.03] }), { c: '#8e3a44', line: 0, v: 0.04 }); const teeth: Paint = { c: PAL.cream, v: 0.03, line: 0.5 };
    b.part('jaw', join(...[-1, 1].map((s) => horn([[s * 0.1, 0.0, 0.13], [s * 0.115, 0.07, 0.15], [s * 0.105, 0.14, 0.135]], 0.03, 5)), ...[-0.05, 0, 0.05].map((x) => xf(block(0.04, 0.045, 0.024, { bev: 0.008 }), { p: [x, 0.025, 0.155] }))), teeth); b.part('head', join(...[-1, 1].map((s) => horn([[s * 0.075, -0.05, 0.27], [s * 0.08, -0.1, 0.285], [s * 0.075, -0.16, 0.27]], 0.026, 5))), teeth); b.part('head', join(...[-1, 1].map((s) => lump(2, 1, [0.035, 0.07, 0.055], [s * 0.25, 0.1, -0.02]))), hide);
    // Crown, worn like a headband because it was made for a smaller king. A jade drop between the eyes.
    b.part('head', loft([{ y: 0.24, rx: 0.262, rz: 0.29, z: -0.02 }, { y: 0.31, rx: 0.25, rz: 0.28, z: -0.03 }], { n: 12 }), gold); b.part('head', join(...[-1.1, -0.55, 0, 0.55, 1.1].map((a, i) => { const h = 0.28 - Math.abs(i - 2) * 0.05; return xf(loft([{ y: 0, rx: 0.06, rz: 0.02 }, { y: h * 0.6, rx: 0.045, rz: 0.018 }, { y: h, rx: 0.004, rz: 0.006 }], { n: 4 }), { p: [Math.sin(a) * 0.255, 0.29, Math.cos(a) * 0.28 - 0.025], r: [-0.2, a, 0] }); })), gold); b.part('head', xf(rock(mulberry32(3), 0.05, { detail: 0, cuts: 0, squash: [0.8, 1.2, 0.5] }), { p: [0, 0.285, 0.275] }), { c: '#5fd6a0', glow: 0.55, v: 0 });
    for (let i = 0; i < 3; i++) { b.part(`vine${i}`, tube([[0, 0.05, 0], [0.02, -0.16, 0.02], [0, -0.36 - (i === 1 ? 0.1 : 0), 0]], [0.026, 0.024, 0.016], 5), { c: '#5d6b38', v: 0.14 }); b.part(`vine${i}`, tufts([[[0, -0.06, 0.01], [0.08, -0.12, 0.05], 0.03], [[0, -0.18, 0.01], [-0.08, -0.25, 0.04], 0.03], [[0, -0.3, 0.0], [0.05, -0.42, 0.03], 0.03]], 3), { c: '#83984a', v: 0.14 }); } b.part('chest', tube([[-0.54, 0.4, 0.12], [-0.4, 0.14, 0.44], [0, 0.08, 0.52], [0.4, 0.14, 0.44], [0.54, 0.4, 0.12]], [0.03, 0.034, 0.034, 0.034, 0.03], 5), { c: '#5d6b38', v: 0.14 });
    b.part('chest', weals([-0.14, 0.24, 0.56], [-0.34, 0.02, 0.52], [0.06, 0.02, 0], 3, 0.02), SCAR);
    b.sides((s, n) => {
      b.part(`pad${n}`, lump(9 + s, 1, [0.3, 0.27, 0.31], [s * 0.02, 0, 0], [0, 0, 0], 0.07), fur); b.part(`arm${n}`, limb(0.72, 0.25, 0.17, { bulge: 0.12, n: 9 }), fur); b.part(`fore${n}`, limb(0.74, 0.19, 0.17, { bulge: 0.4, at: 0.45, n: 9 }), fur); b.part(`fore${n}`, tufts([[[s * 0.12, -0.2, -0.14], [s * 0.2, -0.56, -0.28], 0.11], [[0, -0.16, -0.18], [0, -0.5, -0.34], 0.12], [[-s * 0.1, -0.22, -0.14], [-s * 0.14, -0.52, -0.26], 0.1]], 4), fur);
      bigFist(b, s, n, 0.36, hide, { c: '#2d2529', v: 0.05 }); b.part(`leg${n}`, limb(0.4, 0.27, 0.18, { n: 9 }), fur); b.part(`shin${n}`, limb(0.34, 0.19, 0.14, { n: 8, bulge: 0.12 }), fur); bigFoot(b, n, 0.18, 0.18, 0.4, hide, { c: '#2d2529', v: 0.05 });
      if (s > 0) b.part('foreL', join(...[-0.52, -0.6].map((y) => ring(0.205, 0.205, 0.03, 10, 5, [0, y, 0]))), gold);
    });
    b.part('rock', xf(rock(mulberry32(31), 0.42, { detail: 1, cuts: 8 }), { p: [0, -0.4, 0.1] }), { c: (f) => (f.ny > 0.5 ? '#7d8a45' : '#8f8d78'), v: 0.14, top: 0.24 }); const o = oldArrow([0.3, 0.44, -0.44], [0.2, 0.8, -0.5], 0.28); b.part('chest', o.shaft, { c: PAL.woodDark }); b.part('chest', o.feathers, { c: '#5fa08a', v: 0.1 });
  },
};
