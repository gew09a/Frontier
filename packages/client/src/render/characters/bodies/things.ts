import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, cloth, dome, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import type { AnimSet } from '../animator.ts';
import type { CharacterDefinition } from '../body.ts';
import { clip, type Key } from '../clip.ts';
import { stillAnims } from '../clips/folk.ts';
import { horn } from '../parts.ts';
import type { ExtraBone, RigSpec } from '../rig.ts';
import { tufts } from './beast-kit.ts';
import { BONE } from './bone-kit.ts';
import { flame, flamePaint, kegPolys, stub } from './burrowkin.ts';
import { crate } from './carry.ts';
import { HERO_RIG } from './warrior.ts';

/**
 * What tales send people to fetch, mend or burn. Each stands in one colour the country round it does
 * not have, so it is found from 25 m. 'Dead' means somebody has just used it: what was taken is
 * gone, what was done to it shows, and it comes back when the server says so.
 */
const still = (extras: readonly ExtraBone[], deathMs = 600): Pick<CharacterDefinition, 'rig' | 'anim' | 'rim' | 'rimStrength' | 'muzzle' | 'glows'> => { const rig: RigSpec = { ...HERO_RIG, extras }; return { rig, anim: stillAnims(rig, deathMs), rim: '#fff0cc', rimStrength: 1.1, muzzle: { bone: 'root', at: [0, 0.4, 0] }, glows: [] }; };
const bone = (name: string, pos: V3, drive: ExtraBone['drive'], parent = 'root'): ExtraBone => ({ name, parent, pos, drive });
const wood: Paint = { c: PAL.wood, v: 0.12, top: 0.16 }, dark: Paint = { c: PAL.woodDark, v: 0.1 }, iron: Paint = { c: PAL.steelDark, v: 0.08, top: 0.24 }, earth: Paint = { c: (f) => (f.ny > 0.5 ? '#6b574a' : '#4f4039'), v: 0.16, top: 0.12 };
const stones = (list: readonly (readonly [number, number, number])[], seed: number, squash: V3 = [1.1, 0.7, 1]): Poly => join(...list.map(([x, z, r], i) => xf(rock(mulberry32(seed + i), r, { detail: 0, squash }), { p: [x, r * 0.3, z] })));

export const seedSack: CharacterDefinition = {
  ...still([bone('sack', [0, 0, 0], { k: 'gone', after: 0, secs: 0.18 })]), height: 0.95, radius: 0.55,
  build(b) {
    // Burlap, chewed at one corner, tied off with the red cord the mill uses.
    b.part('sack', loft([{ y: 0, rx: 0.3, rz: 0.26, sq: 0.3 }, { y: 0.14, rx: 0.36, rz: 0.32, sq: 0.25 }, { y: 0.4, rx: 0.32, rz: 0.28, x: 0.02, sq: 0.15 }, { y: 0.58, rx: 0.2, rz: 0.18, x: 0.05 }, { y: 0.66, rx: 0.09, rz: 0.08, x: 0.06 }, { y: 0.78, rx: 0.19, rz: 0.17, x: 0.08, tx: 0.2 }], { n: 10 }), { c: (f) => (f.g % 6 === 0 ? '#b59c6b' : '#cdb582'), v: 0.09, top: 0.16 });
    b.part('sack', join(xf(loft([{ y: -0.03, r: 0.105 }, { y: 0.03, r: 0.105 }], { n: 9 }), { p: [0.06, 0.665, 0], r: [0, 0, -0.1] }), tube([[0.14, 0.66, 0.06], [0.25, 0.56, 0.14], [0.27, 0.42, 0.18]], [0.02, 0.022, 0.012], 5), tube([[0.12, 0.66, 0.08], [0.16, 0.52, 0.2], [0.12, 0.4, 0.25]], [0.02, 0.022, 0.012], 5)), { c: '#b83a34', v: 0.08 });
    b.part('sack', xf(join(tube([[-0.07, 0, 0], [0, 0.11, 0], [0.07, 0, 0]], [0.013, 0.013, 0.013], 4), tube([[0, -0.1, 0], [0, 0.11, 0]], [0.013, 0.013], 4)), { p: [0, 0.3, 0.3], r: [-0.12, 0, 0] }), { c: '#6b4a34', line: 0 });
    // The spill stays when the sack has gone.
    b.part('root', join(xf(rock(mulberry32(6), 0.17, { detail: 1, cuts: 0, rough: 0.14, squash: [1.5, 0.3, 1.1] }), { p: [0.4, 0.03, 0.24] }), stones([[0.62, 0.36, 0.028], [0.56, 0.12, 0.024], [0.3, 0.44, 0.026], [0.7, 0.22, 0.02], [0.44, 0.5, 0.022]], 3)), { c: '#d9b75a', v: 0.16, line: 0.7 });
  },
};

/** The hen is the one thing here with opinions. A walking body, so it breathes, looks round and pecks like one. */
const HEN: RigSpec = {
  hipY: 0.34, hipW: 0.075, thigh: 0.1, shin: 0.13, ankle: 0.05, toe: 0.09, heel: 0.05, spineY: 0.37, chestY: 0.42, neckY: 0.5, neckZ: 0.17, shoulderX: 0.13, shoulderY: 0.46, upperArm: 0.06, foreArm: 0.05,
  extras: [bone('jaw', [0, 0.73, 0.27], { k: 'jaw' }, 'head'), bone('wingR', [-0.14, 0.52, 0.06], { k: 'twitch', amount: 0.5, rate: 1.4 }, 'chest'), bone('wingL', [0.14, 0.52, 0.06], { k: 'twitch', amount: 0.5, rate: 1.1 }, 'chest'), bone('comb', [0, 0.82, 0.2], { k: 'cloth', stiff: 60, lift: 0, back: 0, min: -0.4, max: 0.4, flutter: 1.5 }, 'head')],
};
const henBase = stillAnims(HEN), z0 = { spRx: 0, chRx: 0, hdRx: 0, hdRy: 0, hdRz: 0, hipY: 0, hipRx: 0, jaw: 0 };
const peck = (n: number): readonly Key[] => [{ t: 0, ...z0 }, { t: 0.1, hipRx: 0.35, spRx: 0.2, chRx: 0.2, hdRx: -0.1 }, ...Array.from({ length: n }, (_, i): Key[] => { const t = 0.16 + (i / n) * 0.62, w = 0.62 / n; return [{ t, e: 'in3', hipRx: 0.62, spRx: 0.34, chRx: 0.62, hdRx: 0.5, hipY: -0.04, jaw: 0.4 }, { t: t + w * 0.42, e: 'out', hipRx: 0.4, spRx: 0.22, chRx: 0.26, hdRx: 0.0, hipY: -0.01, jaw: 0 }]; }).flat(), { t: 0.86, hipRx: 0, spRx: -0.05, chRx: -0.1, hdRx: -0.1, hdRy: 0.5 }, { t: 1, ...z0 }];
const henAnims: AnimSet = {
  ...henBase, idle: { breath: 1.4, rate: 5, sway: 3 }, flinch: 1,
  fidgets: { every: 1.1, clips: [clip(1500, peck(3), { out: 0.94 }), clip(900, [{ t: 0, ...z0 }, { t: 0.08, e: 'out', hdRy: 0.8, hdRz: 0.2 }, { t: 0.4, hdRy: 0.8, hdRz: 0.2 }, { t: 0.48, e: 'out', hdRy: -0.7, hdRz: -0.15 }, { t: 0.8, hdRy: -0.7, hdRz: -0.15 }, { t: 1, ...z0 }], { out: 0.94 }), clip(2100, peck(5), { out: 0.94 }), clip(1100, [{ t: 0, ...z0, fRy: 0, fRz: 0 }, ...[0.2, 0.36, 0.52].flatMap((t): Key[] => [{ t, fRy: 0.03, fRz: 0.08, spRx: 0.1, hdRx: 0.1 }, { t: t + 0.08, e: 'in', fRy: 0, fRz: -0.12, spRx: 0.12, hdRx: 0.15 }]), { t: 0.8, hipRx: 0.3, chRx: 0.4, hdRx: 0.3, fRz: 0 }, { t: 1, ...z0, fRy: 0, fRz: 0 }], { out: 0.94 })] },
  // Caught: one indignant flap, and it is under somebody's arm.
  death: clip(420, [{ t: 0, rootY: 0, squash: 0, jaw: 0, hdRx: 0 }, { t: 0.4, e: 'out', rootY: 0.34, squash: 0.2, jaw: 0.9, hdRx: -0.5 }, { t: 0.62, rootY: 0.3, squash: 0 }, { t: 0.64, e: 'lin', rootY: -6 }, { t: 1, rootY: -6 }], { out: 1 }),
};
export const lostHen: CharacterDefinition = {
  rig: HEN, anim: henAnims, rim: '#fff0cc', rimStrength: 1.1, height: 0.92, radius: 0.45, muzzle: { bone: 'head', at: [0, 0, 0.1] }, glows: [],
  build(b) {
    const white: Paint = { c: (f) => (f.ny < -0.35 ? '#b7a78c' : f.g % 5 === 0 ? '#cfc2a8' : '#ebe1ca'), v: 0.07, top: 0.1 };
    b.part('chest', xf(loft([{ y: -0.27, rx: 0.045, rz: 0.06, z: -0.07 }, { y: -0.16, rx: 0.13, rz: 0.14, z: -0.02 }, { y: 0.02, rx: 0.17, rz: 0.17 }, { y: 0.15, rx: 0.12, rz: 0.14, z: 0.01 }, { y: 0.22, rx: 0.05, rz: 0.06, z: 0.0 }], { n: 9 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.04, 0.0] }), white);
    // Tail like a hand of cards, one of them missing.
    b.part('chest', join(...[-0.5, -0.24, 0.02, 0.5].map((a, i) => xf(loft([{ y: 0, rx: 0.025, rz: 0.012 }, { y: 0.14, rx: 0.045, rz: 0.012 }, { y: 0.23 + (i % 2) * 0.03, rx: 0.02, rz: 0.008 }], { n: 5 }), { r: [-0.85, 0, a], p: [a * 0.05, 0.1, -0.24] }))), { c: '#8d6f55', v: 0.12 });
    b.part('head', loft([{ y: -0.1, rx: 0.085, rz: 0.09, z: -0.03 }, { y: 0.06, rx: 0.058, rz: 0.062, z: 0 }, { y: 0.17, rx: 0.052, rz: 0.058, z: 0.02 }, { y: 0.27, rx: 0.056, rz: 0.066, z: 0.035 }, { y: 0.33, rx: 0.025, rz: 0.03, z: 0.03 }], { n: 8 }), white);
    b.part('comb', join(...[-0.045, 0.0, 0.045].map((z, i) => xf(rock(mulberry32(i + 2), 0.036 + (i === 1 ? 0.01 : 0), { detail: 0, cuts: 0, squash: [0.5, 1.3, 0.9] }), { p: [0, 0.015, z] }))), { c: '#d23c30', v: 0.06 }); b.part('head', xf(rock(mulberry32(3), 0.03, { detail: 0, cuts: 0, squash: [0.6, 1.5, 0.6] }), { p: [0, 0.18, 0.09] }), { c: '#d23c30', v: 0.06 });
    b.part('head', horn([[0, 0.255, 0.08], [0, 0.25, 0.13], [0, 0.225, 0.165]], 0.026, 5), { c: '#d99a3a' }); b.part('jaw', horn([[0, 0.0, 0.0], [0, -0.006, 0.04], [0, -0.012, 0.062]], 0.016, 4), { c: '#b87d2c' });
    for (const s of [-1, 1]) { b.part('head', xf(block(0.012, 0.024, 0.024), { p: [s * 0.054, 0.265, 0.06] }), { c: '#1d1719', v: 0, line: 0 }); b.part('head', xf(block(0.008, 0.01, 0.01), { p: [s * 0.061, 0.272, 0.066] }), { c: '#ffe2a8', glow: 0.8, v: 0, line: 0 }); }
    b.sides((s, n) => {
      b.part(`wing${n}`, xf(loft([{ y: -0.17, rx: 0.012, rz: 0.03, z: -0.14 }, { y: -0.08, rx: 0.028, rz: 0.1, z: -0.07 }, { y: 0.03, rx: 0.03, rz: 0.09 }, { y: 0.07, rx: 0.01, rz: 0.03 }], { n: 7 }), { r: [0.5, 0, s * 0.14] }), { ...white, c: (f) => (f.y < -0.07 ? '#8d6f55' : '#ddd1b8') });
      b.part(`leg${n}`, loft([{ y: -0.1, r: 0.024 }, { y: 0.03, r: 0.05 }], { n: 6 }), white); b.part(`shin${n}`, tube([[0, 0, 0], [0, -0.13, 0]], [0.014, 0.012], 5), { c: '#d99a3a' });
      b.part(`foot${n}`, join(...[-0.6, 0, 0.6, Math.PI].map((a) => tube([[0, -0.01, 0], [Math.sin(a) * 0.05, -0.036, Math.cos(a) * 0.05], [Math.sin(a) * 0.09, -0.045, Math.cos(a) * 0.09]], [0.013, 0.012, 0.005], 4))), { c: '#d99a3a', v: 0.05 });
    });
  },
};

export const wolfSnare: CharacterDefinition = {
  ...still([bone('pole', [-0.42, 0.06, 0], { k: 'topple', rz: -1.02, after: 0.05, secs: 0.5 }), bone('loop', [0.02, 1.5, 0], { k: 'cloth', stiff: 16, lift: 0, back: 0.02, min: -0.4, max: 0.5, wag: 0.2, flutter: 1.5 }, 'pole'), bone('rag', [-0.32, 1.06, 0.02], { k: 'cloth', stiff: 20, lift: 0, back: 0.2, min: -0.4, max: 0.9, flutter: 3 }, 'pole'), bone('set', [0, 0, 0], { k: 'left', after: 0.45, secs: 0.2 })]), height: 1.7, radius: 0.7,
  build(b) {
    // Sapling whipped upright, wire swinging empty with a tuft of grey still in it.
    b.part('pole', tube([[0, -0.2, 0], [0.02, 0.4, 0], [0.1, 1.0, 0], [0.26, 1.36, 0], [0.44, 1.46, 0]], [0.05, 0.045, 0.035, 0.026, 0.018], 6), { c: '#8a6d4c', v: 0.12 }); b.part('pole', join(tube([[0.04, 0.6, 0], [-0.08, 0.76, 0.05]], [0.018, 0.006], 4), tube([[0.12, 1.06, 0], [0.12, 1.22, -0.08]], [0.014, 0.004], 4)), dark);
    const ring = (y: number, r: number, k: number): Poly => tube(Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * Math.PI * 2; return [Math.sin(a) * r, y - Math.cos(a) * r, 0]; }), Array(11).fill(k) as number[], 5), wire: Paint = { c: '#c9c2b4', v: 0.06, top: 0.3 };
    b.part('loop', join(tube([[0, 0.02, 0], [0.01, -0.34, 0]], [0.014, 0.014], 5), ring(-0.56, 0.2, 0.017)), wire); b.part('loop', tufts([[[0.13, -0.7, 0.01], [0.2, -0.8, 0.06], 0.04], [[0.1, -0.72, 0], [0.09, -0.85, -0.03], 0.035], [[0.16, -0.66, 0], [0.26, -0.69, -0.04], 0.03]]), { c: '#7a7068', v: 0.12 });
    b.part('rag', cloth({ w0: 0.2, w1: 0.15, len: 0.42, cols: 3, rows: 4, thick: 0.018, hem: (u) => 0.08 * Math.sin(u * 7) }), { c: '#c23a32', v: 0.1 });
    b.part('root', join(tube([[0.42, -0.1, 0.05], [0.4, 0.34, 0.0]], [0.045, 0.036], 5), tube([[0.4, 0.26, 0], [0.28, 0.2, 0.02]], [0.028, 0.014], 5)), { c: PAL.wood, v: 0.1 }); b.part('root', stones([[-0.5, 0.16, 0.13], [-0.36, -0.18, 0.12], [-0.56, -0.08, 0.1], [0.5, -0.14, 0.09]], 5), { c: '#857a6d', v: 0.12 }); b.part('root', xf(rock(mulberry32(4), 0.3, { detail: 1, cuts: 0, squash: [1.5, 0.12, 1.1] }), { p: [0.05, 0.0, 0.05] }), earth);
    // Set again: the noose lies open over the run, leaves scattered to hide it.
    b.part('set', join(xf(ring(0, 0.26, 0.017), { r: [Math.PI / 2, 0, 0], p: [0.06, 0.07, 0.06] })), wire); b.part('set', join(...[0, 1, 2, 3, 4, 5].map((i) => xf(xf(loft([{ y: -0.07, r: 0.004 }, { y: 0, rx: 0.045, rz: 0.01 }, { y: 0.07, r: 0.004 }], { n: 4 }), { r: [1.45, i, 0] }), { p: [0.05 + Math.sin(i * 1.1) * 0.25, 0.08, 0.05 + Math.cos(i * 1.1) * 0.22] }))), { c: PAL.leafWarm, v: 0.14, line: 0.6 });
  },
};

export const fishingNet: CharacterDefinition = {
  ...still([bone('net', [0, 0, 0], { k: 'gone', after: 0.05, secs: 0.3 }), ...[[-0.52, 0.16, 0.34], [0.14, 0.18, 0.52], [0.6, 0.16, 0.2]].map((p, i) => bone(`cork${i}`, p as unknown as V3, { k: 'float', bob: 0.035, rate: 1.7 + i * 0.3 }, 'net'))]), height: 1.35, radius: 0.8,
  build(b) {
    // Two mooring posts; the lake has wound the net round them and will not say why.
    b.part('root', join(tube([[-0.5, -0.4, -0.1], [-0.44, 1.12, -0.06]], [0.085, 0.07], 7), tube([[0.46, -0.4, -0.16], [0.5, 0.82, -0.2]], [0.08, 0.066], 7)), { c: (f) => (f.y < 0.2 ? '#4a4f42' : '#75614b'), v: 0.14 }); b.part('root', join(...[[-0.44, 0.96, -0.065], [0.495, 0.68, -0.19]].map((p) => xf(join(loft([{ y: -0.05, r: 0.092 }, { y: 0.05, r: 0.092 }], { n: 8 })), { p: p as unknown as V3 }))), { c: '#b0a078', v: 0.1 });
    const pts = (t: number, h: number): V3 => [-0.46 + t * 0.95, (0.9 - 0.24 * t - 0.42 * Math.sin(t * Math.PI)) * (1 - h) + 0.05 * h, -0.02 + h * (0.42 + 0.16 * Math.sin(t * 7)) - 0.14 * t], strands: Poly[] = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; strands.push(tube([pts(t, 0), pts(Math.min(1, t + 0.05), 0.35), pts(Math.max(0, t - 0.04), 0.7), pts(t, 1)], [0.012, 0.012, 0.012, 0.012], 4)); }
    for (let j = 0; j <= 4; j++) strands.push(tube([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => pts(t, Math.min(1, j / 4 + 0.03 * Math.sin(t * 9 + j)))), [0.012, 0.013, 0.013, 0.013, 0.013, 0.012], 4));
    b.part('net', join(...strands), { c: '#c3b48a', v: 0.12, line: 0.8 });
    b.part('net', join(xf(rock(mulberry32(5), 0.2, { detail: 1, cuts: 0, rough: 0.2, squash: [1.4, 0.4, 0.8] }), { p: [-0.1, 0.12, 0.3] }), tube([[0.3, 0.32, 0.22], [0.36, 0.14, 0.34], [0.32, -0.02, 0.36]], [0.03, 0.036, 0.01], 5)), { c: '#5b6a45', v: 0.16 });
    for (let i = 0; i < 3; i++) { b.part(`cork${i}`, rock(mulberry32(8), 0.13, { detail: 1, cuts: 0, rough: 0.03 }), { c: (f) => (f.y > 0.02 ? '#cf4a34' : '#e6d8b4'), v: 0.05, top: 0.14 }); b.part(`cork${i}`, loft([{ y: 0.09, r: 0.034 }, { y: 0.16, r: 0.026 }], { n: 6 }), dark); }
    b.part('net', xf(join(loft([{ y: -0.15, r: 0.008 }, { y: -0.04, rx: 0.02, rz: 0.055 }, { y: 0.06, rx: 0.02, rz: 0.05 }, { y: 0.13, rx: 0.006, rz: 0.012 }, { y: 0.2, rx: 0.005, rz: 0.06 }], { n: 6 })), { p: [0.08, 0.36, 0.2], r: [0.3, 0.4, 1.2] }), { c: '#a9b3ae', v: 0.1, top: 0.24 });
  },
};

export const powderKeg: CharacterDefinition = {
  ...still([bone('flame', [0.07, 1.03, 0.05], { k: 'fire', dies: true }), bone('wet', [0, 0, 0], { k: 'left', after: 0.05, secs: 0.35 }), ...[0, 1, 2].map((i) => bone(`steam${i}`, [0.05, 0.9, 0.04], { k: 'smoke', h: 1.4, phase: i / 3 }))]), height: 1.25, radius: 0.6, rim: '#ffd9a0',
  build(b) {
    const main = kegPolys(0.33, 0.78), side = kegPolys(0.2, 0.46), red: Paint = { c: (f) => (f.g % 9 < 4 ? '#8b4a32' : '#7a412e'), v: 0.12, top: 0.18 };
    b.part('root', main.wood, red); b.part('root', main.iron, iron); b.part('root', xf(side.wood, { p: [-0.5, 0.2, 0.18], r: [Math.PI / 2, 0.5, 0] }), red); b.part('root', xf(side.iron, { p: [-0.5, 0.2, 0.18], r: [Math.PI / 2, 0.5, 0] }), iron);
    // Bung out, powder round it, and somebody has stood the candle there to see better.
    b.part('root', join(xf(rock(mulberry32(3), 0.12, { detail: 1, cuts: 0, squash: [1.3, 0.28, 1.1] }), { p: [-0.1, 0.78, 0.06] }), xf(rock(mulberry32(5), 0.2, { detail: 1, cuts: 0, squash: [1.5, 0.16, 1] }), { p: [0.34, 0.02, 0.34] }), tube([[-0.14, 0.78, 0.18], [-0.13, 0.62, 0.335], [-0.1, 0.3, 0.35], [0.0, 0.02, 0.38]], [0.03, 0.022, 0.018, 0.03], 5)), { c: '#2c2a30', v: 0.18, top: 0.3, line: 0.5 });
    b.part('root', xf(stub(0.052, 0.19, 5), { p: [0.07, 0.79, 0.05] }), { c: '#e0d2aa', v: 0.05, top: 0.14 }); b.part('root', tube([[0.07, 0.97, 0.05], [0.07, 1.02, 0.05]], [0.007, 0.006], 4), { c: '#2a2226', line: 0 }); b.part('flame', flame(1.7), flamePaint(1.7));
    b.part('root', xf(join(...[-0.8, 0.8].map((a) => xf(block(0.26, 0.05, 0.016, { bev: 0.006 }), { r: [0, 0, a] }))), { p: [0, 0.4, 0.335] }), { c: '#e2c25a', v: 0.05, line: 0 });
    b.part('wet', join(xf(loft([{ y: 0, r: 0.62 }, { y: 0.014, r: 0.58 }], { n: 11 }), { p: [0.05, 0.012, 0.1] }), xf(loft([{ y: 0, r: 0.29 }, { y: 0.02, r: 0.26 }], { n: 9 }), { p: [0, 0.79, 0] })), { c: '#4a5c66', v: 0.08, top: 0.5, line: 0.4 });
    for (const i of [0, 1, 2]) b.part(`steam${i}`, rock(mulberry32(20 + i), 0.2, { detail: 0, cuts: 0 }), { c: '#b9b3aa', line: 0, v: 0.04 });
  },
};

export const moonpetal: CharacterDefinition = {
  ...still([...[[0, 0.72, 0.02], [-0.26, 0.5, 0.14], [0.24, 0.46, -0.1]].map((p, i) => bone(`stem${i}`, [p[0]! * 0.4, 0.02, p[2]! * 0.4], { k: 'cloth', stiff: 14 + i * 3, lift: 0, back: 0, min: -0.4, max: 0.4, flutter: 2.4, wag: 0.07 })), ...[[0, 0.72, 0.02], [-0.26, 0.5, 0.14], [0.24, 0.46, -0.1]].map((p, i) => bone(`bloom${i}`, p as unknown as V3, { k: 'gone', after: 0.02 + i * 0.05, secs: 0.15 }, `stem${i}`)), bone('mote0', [0.1, 0.9, 0], { k: 'float', bob: 0.12, rate: 0.9, orbit: 0.22 }), bone('mote1', [-0.1, 0.7, 0], { k: 'float', bob: 0.1, rate: 1.2, orbit: 0.32 })]), height: 0.95, radius: 0.5, rim: '#cfe2ff', rimStrength: 1.4,
  build(b) {
    const leaf: Paint = { c: (f) => (f.ny > 0.3 ? '#7f9a94' : '#56706c'), v: 0.12, top: 0.2 };
    b.part('root', join(...Array.from({ length: 8 }, (_, i) => { const a = i * 0.785 + 0.2, l = 0.34 + (i % 2) * 0.1, s = Math.sin(a), c = Math.cos(a); return tube([[s * 0.03, 0.0, c * 0.03], [s * l * 0.5, 0.17 + (i % 2) * 0.07, c * l * 0.5], [s * l, 0.06, c * l]], [0.02, 0.055, 0.003], 5, 0.25); })), leaf); b.part('root', xf(rock(mulberry32(3), 0.2, { detail: 1, cuts: 0, squash: [1.2, 0.2, 1.1] }), { p: [0, 0, 0] }), earth);
    [[0, 0.72, 0.02, 1.25], [-0.26, 0.5, 0.14, 0.95], [0.24, 0.46, -0.1, 0.9]].forEach(([x, y, z, k], i) => {
      const o: V3 = [x! * 0.4, 0.02, z! * 0.4]; b.part(`stem${i}`, tube([[0, 0, 0], [x! * 0.45, (y! - o[1]) * 0.55, z! * 0.3], [x! - o[0], y! - o[1], z! - o[2]]], [0.016, 0.014, 0.012], 5), leaf);
      const petals: Poly[] = [], n = 6; for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2 + i, s = Math.sin(a), c = Math.cos(a); petals.push(tube([[s * 0.02, 0, c * 0.02], [s * 0.1, 0.05, c * 0.1], [s * 0.18, 0.02, c * 0.18]].map((q) => [q[0]! * k!, q[1]! * k!, q[2]! * k!] as V3), [0.02 * k!, 0.062 * k!, 0.004], 5, 0.3)); }
      // Pale as paper and the heart lit blue from inside: the only cold light in the zone that means well.
      b.part(`bloom${i}`, xf(join(...petals), { r: [0.35, 0, x! * -0.6] }), { c: (f) => (Math.hypot(f.x, f.z) > 0.12 * k! ? '#eef0fb' : '#c6d4f4'), glow: 0.42, v: 0.04, top: 0.1, line: 0.8 });
      b.part(`bloom${i}`, xf(rock(mulberry32(5), 0.046 * k!, { detail: 1, cuts: 0, rough: 0.05 }), { p: [0, 0.04 * k!, 0.012] }), { c: '#4d8dff', glow: 1, v: 0, line: 0 });
    });
    for (const i of [0, 1]) b.part(`mote${i}`, rock(mulberry32(7), 0.022, { detail: 0, cuts: 0 }), { c: '#a9c8ff', glow: 1, line: 0, v: 0 });
  },
};

export const eggSac: CharacterDefinition = {
  ...still([bone('sac', [0, 0, 0], { k: 'gone', after: 0.5, secs: 1.1 }), ...[[0, 0.52, 0.04], [-0.36, 0.3, 0.1], [0.34, 0.28, 0.12], [0.08, 0.98, -0.04]].map((p, i) => bone(`egg${i}`, p as unknown as V3, { k: 'twitch', amount: 0.34, rate: 1.5 + i * 0.35 }, 'sac')), bone('burnA', [0, 0.3, 0.1], { k: 'fire', after: 0, lasts: 7 }), bone('burnB', [-0.3, 0.16, 0.12], { k: 'fire', after: 0.3, lasts: 6 }), bone('burnC', [0.3, 0.16, 0.05], { k: 'fire', after: 0.5, lasts: 8 }), bone('char', [0, 0, 0], { k: 'left', after: 0.4, secs: 0.8 }), ...[0, 1, 2, 3].map((i) => bone(`smoke${i}`, [0.05, 0.7, 0], { k: 'smoke', h: 2.6, phase: i / 4 }))], 1200), height: 1.4, radius: 0.7, burns: true, rim: '#f0ffe0',
  build(b) {
    const silk: Paint = { c: (f) => (f.ny < -0.2 ? '#b8b29c' : '#e6e2d4'), v: 0.05, top: 0.12 }, inside: Paint = { c: (f) => (f.ny < 0.2 ? '#cfd79a' : '#e2e2cc'), glow: (f) => (f.ny < 0.2 ? 0.34 : 0), v: 0.06, top: 0.1 };
    // Hung in a dead stump: threads out to anything that would hold them.
    b.part('root', join(tube([[-0.1, -0.1, -0.24], [-0.16, 0.5, -0.24], [-0.1, 1.02, -0.2], [0.02, 1.34, -0.12]], [0.15, 0.1, 0.07, 0.02], 6), tube([[-0.14, 0.6, -0.24], [0.24, 0.9, -0.2], [0.42, 1.24, -0.1]], [0.07, 0.05, 0.012], 5)), { c: '#4d4038', v: 0.16, top: 0.16 });
    const eggs = [[0, 0.33], [1, 0.2], [2, 0.21], [3, 0.17]] as const;
    for (const [i, r] of eggs) { b.part(`egg${i}`, rock(mulberry32(i + 11), r, { detail: 1, cuts: 0, rough: 0.05, squash: [0.95, 1.15, 0.95] }), inside); b.part(`egg${i}`, join(...[0, 1, 2].map((j) => xf(tube(Array.from({ length: 9 }, (_, q): V3 => { const a = (q / 8) * Math.PI * 2; return [Math.sin(a) * r * 0.99, 0, Math.cos(a) * r * 0.99]; }), Array(9).fill(0.012) as number[], 3), { r: [0.5 + j * 0.9, j * 1.3 + i, 0.3], s: [1, 1.1, 1] }))), silk); for (const [x, y] of [[0.3, 0.2], [-0.35, -0.1]] as const) b.part(`egg${i}`, xf(rock(mulberry32(5), r * 0.24, { detail: 0, cuts: 0, squash: [0.9, 1.1, 0.4] }), { p: [x * r, y * r, r * 0.88], r: [0, x, 0] }), { c: '#4f3b42', line: 0, v: 0.05 }); }
    b.part('sac', join(...([[0, 0.8, 0], [-0.3, 0.42, 0.06], [0.28, 0.4, 0.08], [0.0, 0.22, 0.2], [-0.4, 0.2, 0.14], [0.4, 0.2, 0.16]] as const).flatMap(([x, y, z], i) => { const e: V3[] = [[-0.12 + x * 0.2, 1.05 - i * 0.05, -0.2], [x * 2.1 + 0.05, 0.0, z + 0.4 - (i % 2) * 0.5]]; return e.map((q) => tube([[x, y, z], [(x + q[0]) / 2, (y + q[1]) / 2 - 0.05, (z + q[2]) / 2], q], [0.022, 0.012, 0.008], 4)); })), silk);
    b.part('root', xf(rock(mulberry32(2), 0.6, { detail: 1, cuts: 0, squash: [1.1, 0.07, 0.95] }), { p: [0, 0.0, 0.12] }), { c: '#c9c5b6', v: 0.08 });
    for (const [n, k] of [['burnA', 5.2], ['burnB', 3.6], ['burnC', 4.2]] as const) b.part(n, join(flame(k), xf(flame(k * 0.7), { p: [0.12, -0.03, 0.05], r: [0, 0, -0.2] }), xf(flame(k * 0.6), { p: [-0.13, -0.04, 0.03], r: [0, 0, 0.25] })), flamePaint(k));
    b.part('char', join(xf(rock(mulberry32(8), 0.26, { detail: 0, squash: [1.2, 0.5, 1] }), { p: [0, 0.1, 0.08] }), stones([[-0.34, 0.14, 0.12], [0.34, 0.12, 0.13], [0.14, 0.4, 0.09]], 4), tube([[-0.05, 0.1, 0.1], [-0.12, 0.34, 0.12], [-0.02, 0.46, 0.1]], [0.03, 0.02, 0.004], 4), tube([[0.1, 0.1, 0.08], [0.2, 0.28, 0.1]], [0.026, 0.005], 4)), { c: (f) => (f.g % 6 === 0 ? '#8a3a28' : '#2a2428'), glow: (f) => (f.g % 6 === 0 ? 0.5 : 0), v: 0.16 });
    for (const i of [0, 1, 2, 3]) b.part(`smoke${i}`, rock(mulberry32(30 + i), 0.3, { detail: 0, cuts: 0, rough: 0.12 }), { c: '#5c5459', v: 0.04, line: 0 });
  },
};

export const stolenCrate: CharacterDefinition = {
  ...still([bone('lid', [0, 0.74, -0.38], { k: 'topple', rx: -1.9, after: 0, secs: 0.32 }), bone('goods', [0, 0, 0], { k: 'gone', after: 0.2, secs: 0.3 })]), height: 1.15, radius: 0.65,
  build(b) {
    const c = crate(0.92, 0.72, 0.76); b.part('root', c.wood, { ...wood, c: (f) => (f.ny > 0.7 ? '#3a2c26' : PAL.wood) }); b.part('root', c.frame, dark);
    // Larkwell's lark burnt into the planks, and a red sash knotted over it like a joke.
    b.part('root', xf(join(xf(dome([[-0.15, 0], [-0.03, -0.05], [0.1, -0.02], [0.17, 0.04], [0.08, 0.05], [0.0, 0.03], [-0.06, 0.11], [-0.09, 0.03]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.012 }], 0.004), {})), { p: [-0.13, 0.42, 0.425] }), { c: '#e6d6ac', line: 0, v: 0.04 });
    b.part('lid', join(xf(block(0.98, 0.07, 0.4, { bev: 0.012 }), { p: [0, 0.03, 0.18] }), xf(block(0.98, 0.07, 0.38, { bev: 0.012 }), { p: [0, 0.035, 0.585] })), wood); b.part('lid', join(...[-0.32, 0.32].map((x) => xf(block(0.1, 0.05, 0.8, { bev: 0.01 }), { p: [x, 0.085, 0.38] }))), dark);
    const red: Paint = { c: '#c02c30', v: 0.1, top: 0.18 };
    b.part('lid', join(xf(block(0.2, 0.024, 0.84), { p: [0.22, 0.125, 0.38] }), xf(rock(mulberry32(4), 0.085, { detail: 0, cuts: 0, squash: [1.2, 0.7, 1] }), { p: [0.22, 0.13, 0.76] })), red); b.part('lid', xf(cloth({ w0: 0.18, w1: 0.26, len: 0.52, cols: 3, rows: 4, thick: 0.02, hem: (u) => 0.07 * Math.sin(u * 8) }), { p: [0.24, 0.12, 0.81], r: [0.03, 0.06, 0.06] }), red); b.part('lid', xf(cloth({ w0: 0.12, w1: 0.16, len: 0.32, cols: 2, rows: 3, thick: 0.018 }), { p: [0.1, 0.12, 0.82], r: [0.05, 0, -0.18] }), red);
    b.part('root', join(...[[0.62, 0.1, 0.1], [-0.6, 0.3, 0.08], [0.56, -0.3, 0.07]].map(([x, z, r], i) => xf(rock(mulberry32(i), r!, { detail: 0 }), { p: [x!, r! * 0.4, z!] }))), { c: '#c9b076', v: 0.14 });
    b.part('goods', xf(join(loft([{ y: 0, r: 0.06 }, { y: 0.16, r: 0.075 }, { y: 0.22, r: 0.03 }, { y: 0.29, r: 0.034 }], { n: 8 })), { p: [0.6, 0.0, 0.42] }), { c: '#3f7f7a', v: 0.08, top: 0.24 }); b.part('goods', xf(rock(mulberry32(6), 0.12, { detail: 1, cuts: 0, squash: [1.1, 0.8, 1] }), { p: [0.42, 0.08, 0.56] }), { c: '#cdb582', v: 0.1 });
  },
};

export const restlessGrave: CharacterDefinition = {
  ...still([bone('light', [0, 0.1, 0.35], { k: 'gone', after: 0.1, secs: 0.8 }), bone('hand', [0.16, 0.16, 0.62], { k: 'gone', after: 0.05, secs: 0.5 }), bone('claw', [0.16, 0.16, 0.62], { k: 'twitch', amount: 0.75, rate: 1.7 }, 'hand'), bone('clod', [-0.2, 0.26, 0.3], { k: 'twitch', amount: 0.3, rate: 2.3 }), bone('peace', [0, 0, 0], { k: 'left', after: 0.5, secs: 0.4 }), bone('glim', [-0.26, 0.31, -0.24], { k: 'fire', after: 0.7 })]), height: 1.35, radius: 0.85, rim: '#c4ffd8', rimStrength: 1.2,
  build(b) {
    const stone: Paint = { c: (f) => (f.ny > 0.5 ? '#9a978a' : '#7f7c76'), v: 0.12, top: 0.2 };
    // Heaped from below, not from above: that is the first thing anybody notices.
    b.part('root', xf(rock(mulberry32(6), 1, { detail: 2, cuts: 0, rough: 0.1, squash: [0.56, 0.24, 0.92] }), { p: [0, 0.02, 0.38] }), earth); b.part('root', join(stones([[-0.56, 0.1, 0.12], [0.58, 0.6, 0.13], [-0.5, 0.95, 0.1], [0.5, -0.1, 0.1], [0.3, 1.24, 0.11], [-0.24, 1.26, 0.09], [0.72, 0.24, 0.08], [-0.7, 0.55, 0.08]], 9)), { ...earth, v: 0.2 }); b.part('clod', join(xf(rock(mulberry32(12), 0.15, { detail: 0, squash: [1.2, 0.7, 1] }), {}), xf(rock(mulberry32(14), 0.1, { detail: 0 }), { p: [0.32, -0.02, 0.1] })), earth);
    b.part('root', xf(join(loft([{ y: -0.2, rx: 0.3, rz: 0.09, sq: 0.7 }, { y: 0.62, rx: 0.3, rz: 0.08, sq: 0.7 }, { y: 0.86, rx: 0.22, rz: 0.075, sq: 0.4 }, { y: 0.98, rx: 0.08, rz: 0.06 }], { n: 10 })), { p: [0.02, 0.1, -0.4], r: [-0.16, 0.08, 0.13] }), stone);
    b.part('root', xf(join(...[0, 1, 2].map((i) => block(0.3 - i * 0.06, 0.026, 0.02)).map((q, i) => xf(q, { p: [0, 0.62 - i * 0.1, 0.085] })), xf(block(0.03, 0.42, 0.02), { p: [0.11, 0.44, 0.084], r: [0, 0, 0.5] })), { p: [0.02, 0.1, -0.4], r: [-0.16, 0.08, 0.13] }), { c: '#4b4a4a', line: 0, v: 0.04 }); b.part('root', xf(rock(mulberry32(3), 0.12, { detail: 0, cuts: 0, squash: [1.4, 0.5, 0.7] }), { p: [-0.18, 0.92, -0.42], r: [0, 0, 0.4] }), { c: '#6d7a48', v: 0.16 });
    // Light through the cracks in the heap.
    b.part('light', join(tube([[-0.3, 0.13, 0.02], [-0.12, 0.155, 0.1], [0.02, 0.15, 0.02], [0.2, 0.135, 0.12], [0.34, 0.08, 0.06]], [0.01, 0.03, 0.022, 0.03, 0.008], 4), tube([[-0.08, 0.15, 0.08], [-0.14, 0.13, 0.3], [-0.05, 0.1, 0.48]], [0.026, 0.022, 0.006], 4), tube([[0.1, 0.145, 0.06], [0.14, 0.15, -0.16], [0.06, 0.12, -0.34]], [0.024, 0.02, 0.006], 4)), { c: '#8dffb4', glow: 1, v: 0.05, line: 0 });
    // And a hand, feeling for the edge.
    b.part('claw', join(tube([[0.0, -0.2, 0.0], [0.0, 0.04, 0.02], [0.02, 0.12, 0.05]], [0.026, 0.024, 0.034], 5), ...[-0.045, -0.015, 0.018, 0.05].map((x, i) => tube([[0.02 + x * 0.6, 0.13, 0.05], [0.02 + x * 1.6, 0.24 - Math.abs(i - 1.5) * 0.015, 0.09], [0.02 + x * 2.1, 0.22, 0.17], [0.02 + x * 2.1, 0.15, 0.19]], [0.016, 0.015, 0.012, 0.004], 4)), tube([[-0.02, 0.1, 0.04], [-0.08, 0.15, 0.09], [-0.09, 0.13, 0.15]], [0.015, 0.013, 0.004], 4)), BONE);
    // Said and done: raked flat, a candle, a sprig.
    b.part('peace', xf(stub(0.04, 0.1, 9), { p: [-0.26, 0.2, -0.24] }), { c: '#e0d2aa', v: 0.05 }); b.part('glim', flame(1.1), flamePaint(1.1)); b.part('peace', join(...[0, 1, 2, 3, 4].map((i) => tube([[0.02, 0.27, 0.3], [0.06 + (i - 2) * 0.05, 0.3, 0.45], [0.05 + (i - 2) * 0.1, 0.29, 0.6]], [0.008, 0.02, 0.003], 4))), { c: '#7f9a78', v: 0.14 });
  },
};

/** A paper box on a plank, with a stub of candle in it. The lake at Stillmere has twelve of them on some evenings. */
export const lakeLantern: CharacterDefinition = {
  ...still([bone('box', [0, 0.06, 0], { k: 'cloth', stiff: 5, lift: 0, back: 0, min: -0.12, max: 0.12, flutter: 1.3, wag: 0.05 })]), height: 0.8, radius: 0.35,
  build(b) {
    b.part('root', xf(block(0.62, 0.05, 0.5, { bev: 0.015 }), { p: [0, 0.03, 0] }), wood);
    // Lit from inside: brightest low down, where the flame is, and four sticks to hold the paper.
    b.part('box', loft([{ y: 0, rx: 0.17, rz: 0.17, sq: 0.9 }, { y: 0.24, rx: 0.2, rz: 0.2, sq: 0.9 }, { y: 0.5, rx: 0.18, rz: 0.18, sq: 0.9 }], { n: 12 }), { c: (f) => (f.y < 0.3 ? '#ffd88a' : '#f6b45c'), glow: (f) => (f.y < 0.3 ? 1 : 0.75), v: 0.03, line: 0.6 });
    for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]] as const) b.part('box', tube([[x, 0, z], [x * 1.05, 0.54, z * 1.05]], [0.014, 0.012], 4), dark);
    b.part('box', xf(block(0.4, 0.03, 0.4, { bev: 0.01 }), { p: [0, 0.54, 0] }), dark);
  },
};

/** What one learns on: a post, a sack, a head, and a shield somebody has nailed to him. The same man as stands about in drill yards (env/kit/vale/street.ts), but this one feels it. */
export const practiceDummy: CharacterDefinition = {
  ...still([bone('top', [0, 0, 0], { k: 'gone', after: 0.15, secs: 0.35 }), bone('sack', [0, 0.7, 0], { k: 'cloth', stiff: 9, lift: 0, back: 0, min: -0.2, max: 0.2, flutter: 1.1, wag: 0.03 }, 'top')]), height: 2, radius: 0.5,
  build(b) {
    const sacking: Paint = { c: (f) => (f.ny > 0.4 ? '#b59a6c' : '#97805a'), v: 0.1, top: 0.14 }, straw: Paint = { c: '#dcb55a', v: 0.12, line: 0 };
    b.part('sack', xf(block(0.15, 1.1, 0.15, { y0: 0 }), { p: [0, 0.05, -0.05] }), dark);
    b.part('root', join(xf(block(0.16, 0.86, 0.16, { y0: 0 }), { r: [0.03, 0, -0.03] }), block(0.76, 0.12, 0.16, { y0: 0 }), block(0.16, 0.12, 0.76, { y0: 0 })), dark);
    b.part('sack', xf(loft([{ y: -0.72, r: 0.055 }, { y: 0.72, r: 0.05 }], { n: 6 }), { r: [0, 0, Math.PI / 2 + 0.05], p: [0, 0.7, 0] }), wood);
    b.part('sack', join(loft([{ y: 0.02, r: 0.17 }, { y: 0.25, rx: 0.3, rz: 0.24 }, { y: 0.65, rx: 0.33, rz: 0.25 }, { y: 0.86, r: 0.14 }], { n: 11 }), xf(rock(mulberry32(3), 0.18, { detail: 1, cuts: 0, rough: 0.05 }), { p: [0.01, 1.06, 0.02] })), sacking);
    // Two eyes and a mouth: some recruit had an afternoon off.
    b.part('sack', join(...[[-0.07, 1.1], [0.07, 1.1]].map(([x, y]) => xf(block(0.035, 0.035, 0.02), { p: [x!, y!, 0.185] })), xf(block(0.11, 0.018, 0.02), { p: [0.005, 0.99, 0.18], r: [0, 0, 0.12] })), { c: '#3a2a22', v: 0, line: 0 });
    b.part('sack', xf(dome(Array.from({ length: 14 }, (_, i) => { const a = (-i / 14) * Math.PI * 2; return [Math.sin(a) * 0.36, Math.cos(a) * 0.36] as const; }), [{ s: 1, z: 0 }, { s: 0.92, z: 0.05 }, { s: 0.25, z: 0.1 }], 0.03), { p: [-0.62, 0.62, 0.12], r: [0, -0.2, 0] }), { c: (f) => (Math.hypot(f.x + 0.62, f.y - 0.62) < 0.14 ? '#d8b25a' : '#8f3a2c'), v: 0.06 });
    b.part('sack', join(...([[0.18, 0.3, 0.2, 0.5], [-0.12, 0.58, 0.22, -0.3], [0.62, 0.66, 0.03, 1.2], [0.1, 1.02, 0.14, 0.8]] as const).flatMap(([x, y, z, a]) => [0, 1, 2].map((i) => tube([[x, y, z], [x + Math.sin(a + i * 0.6) * 0.14, y - 0.05, z + 0.1]], [0.012, 0.006], 3)))), straw);
  },
};

/** The hen's bones, half as big again, and a neck she looks down along. */
const G = 1.5, GOOSE: RigSpec = {
  ...HEN, ...Object.fromEntries((['hipY', 'hipW', 'thigh', 'shin', 'ankle', 'toe', 'heel', 'spineY', 'chestY', 'neckY', 'neckZ', 'shoulderX', 'shoulderY', 'upperArm', 'foreArm'] as const).map((k) => [k, (HEN[k] as number) * G])),
  extras: (HEN.extras ?? []).filter((e) => e.name !== 'comb').map((e): ExtraBone => ({ ...e, pos: e.name === 'jaw' ? [0, 1.46, 0.5] : [e.pos[0] * G, e.pos[1] * G, e.pos[2] * G] })),
};
/** Forty, in a row, round as plates. The last one is his own idea. */
const PUFFS = 40, PUFF_EVERY = 0.13;
export const fortyPuffs: CharacterDefinition = {
  ...still(Array.from({ length: PUFFS }, (_, i) => bone(`puff${i}`, [0, 1.5, 0], { k: 'puff', at: 0.5 + i * PUFF_EVERY + (i === PUFFS - 1 ? 0.5 : 0), secs: 9, h: 40, size: i === PUFFS - 1 ? 2.3 : 1 }))), height: 30, radius: 0.5, rim: '#fff4e2', rimStrength: 0.5,
  build(b) {
    for (let i = 0; i < PUFFS; i++) b.part(`puff${i}`, rock(mulberry32(300 + (i % 5)), 0.62, { detail: i === PUFFS - 1 ? 2 : 1, cuts: 0, rough: 0.03, squash: [1.12, i === PUFFS - 1 ? 0.95 : 0.7, 1.12] }), { c: (f) => (f.ny > -0.2 ? '#f6f1e8' : '#ddd5ca'), v: 0.03, line: 0.15 });
  },
};
/** Fern, wet through, in a hollow behind the rocks where the sun does not get to it. */
export const dampBracken: CharacterDefinition = {
  ...still([bone('sack', [0, 0, 0], { k: 'gone', after: 0, secs: 0.18 })]), height: 0.75, radius: 0.55,
  build(b) {
    const frond = (a: number, len: number, up: number): Poly => { const at = (t: number): V3 => [Math.sin(a) * len * t, up * Math.sin(Math.PI * Math.min(1, t * 0.72)), Math.cos(a) * len * t]; return join(tube([at(0), at(0.35), at(0.7), at(1)], [0.02, 0.016, 0.011, 0.003], 3), ...[0.3, 0.45, 0.6, 0.75, 0.9].map((t) => { const p = at(t), w = 0.19 * (1.12 - t); return xf(block(w * 2, 0.012, 0.075), { p, r: [0.25 - t * 0.7, a, 0] }); })); };
    const rows = [0, 1, 2, 3, 4, 5, 6].map((i) => frond(i * 0.9 + 0.2, 0.62 + (i % 3) * 0.09, 0.42 + (i % 2) * 0.12)), low = [0, 1, 2, 3].map((i) => frond(i * 1.6 + 0.7, 0.5, 0.2));
    b.part('sack', join(...rows), { c: (f) => (f.ny > 0.3 ? '#6f8a45' : '#4c6534'), v: 0.16, top: 0.2 });
    b.part('sack', join(...low), { c: '#8a7a3e', v: 0.14 });
    b.part('root', stones([[0.3, 0.2, 0.05], [-0.24, 0.26, 0.06], [0.04, -0.32, 0.055]], 63), { c: '#6b6964', v: 0.1 });
  },
};
/** Two leaves out of a notebook, written on both sides, and the flint somebody has laid on them. */
export const looseLeaf: CharacterDefinition = {
  ...still([bone('leaves', [0, 0, 0], { k: 'gone', after: 0, secs: 0.2 })]), height: 0.3, radius: 0.45,
  build(b) {
    // A sheet that has been damp: it lies on its middle and has lifted its corners.
    const sheet = (w: number, l: number, y: number, a: number, lift: number): Poly => xf(warp(block(w, 0.008, l, { n: 5 }), (x, yy, z) => [x, yy + y + lift * (x / w * 2) ** 2 * Math.abs(z / l * 2) + lift * 0.4 * Math.sin(z * 9 + x * 5), z]), { r: [0, a, 0] });
    b.part('leaves', join(sheet(0.34, 0.46, 0.03, 0.5, 0.10), xf(sheet(0.33, 0.45, 0.045, -0.35, 0.13), { p: [0.2, 0, 0.09] })), { c: (f) => (f.ny > 0.2 ? '#d8cda9' : '#a3966f'), v: 0.05, glow: 0.1 });
    // Lines of a small, careful hand.
    b.part('leaves', join(...[-0.14, -0.08, -0.02, 0.04, 0.1].map((z, i) => xf(block(0.22 - (i % 2) * 0.05, 0.004, 0.011), { p: [0.2 + z * -0.34, 0.066, 0.09 + z * 0.94], r: [0, -0.35, 0] }))), { c: '#4b4236', v: 0.05 });
    b.part('root', xf(rock(mulberry32(77), 0.095, { detail: 1, cuts: 7, rough: 0.05, squash: [1.3, 0.75, 1] }), { p: [0.03, 0.075, -0.02], r: [0, 0.6, 0] }), { c: (f) => (f.g % 4 === 0 ? '#b9b3a4' : '#33343a'), v: 0.08, top: 0.2 });
  },
};
/** A coat on the ground, and a hat where a hat would be. What is laid on him stays on him. */
export const lyingCoat: CharacterDefinition = {
  ...still([bone('stones', [0, 0, 0], { k: 'left', after: 0.05, secs: 0.5 })]), height: 0.6, radius: 0.9,
  build(b) {
    const coat: Paint = { c: (f) => (f.ny > 0.7 ? '#7a5f43' : f.g % 5 === 0 ? '#4b3827' : '#604a34'), v: 0.08, top: 0.12 };
    b.part('root', xf(rock(mulberry32(21), 0.4, { detail: 1, cuts: 0, rough: 0.07, squash: [0.78, 0.46, 1.75] }), { p: [0, 0.1, 0] }), coat);
    // The skirts of it, spread out, and one sleeve that has slipped.
    b.part('root', join(xf(rock(mulberry32(22), 0.4, { detail: 0, cuts: 0, rough: 0.1, squash: [1.15, 0.12, 1.5] }), { p: [0.04, 0.03, -0.12] }), tube([[0.24, 0.16, 0.34], [0.46, 0.08, 0.2], [0.58, 0.05, -0.02]], [0.1, 0.085, 0.07], 6)), { c: '#54402d', v: 0.08 });
    b.part('root', xf(loft([{ y: 0, r: 0.27 }, { y: 0.03, r: 0.28 }, { y: 0.045, r: 0.15 }, { y: 0.17, r: 0.125 }, { y: 0.2, r: 0.04 }], { n: 10 }), { p: [-0.02, 0.17, 0.78], r: [0.34, 0, 0.08] }), { c: '#8a6b3f', v: 0.08, top: 0.14 });
    b.part('root', tube([[-0.16, 0.24, 0.5], [0.02, 0.3, 0.52], [0.18, 0.22, 0.5], [0.3, 0.06, 0.62]], [0.05, 0.055, 0.05, 0.035], 6), { c: '#b83a34', v: 0.1 });
    b.part('root', join(...[-0.12, 0.13].map((x) => join(xf(block(0.065, 0.13, 0.07), { p: [x, 0.13, -0.82], r: [0.1, 0, x] }), xf(block(0.068, 0.022, 0.085), { p: [x, 0.02, -0.8], r: [0, x, 0] })))), { c: '#2f2620', v: 0.06 });
    b.part('stones', join(...([[-0.18, 0.28, 0.46, 0.17], [0.16, 0.3, 0.4, 0.16], [0.0, 0.36, 0.12, 0.19], [-0.24, 0.2, 0.04, 0.17], [0.25, 0.22, 0.02, 0.16], [0.02, 0.34, -0.26, 0.18], [-0.2, 0.2, -0.4, 0.16], [0.2, 0.2, -0.42, 0.17], [0.0, 0.24, -0.62, 0.14], [0.02, 0.5, 0.0, 0.13]] as const)
      .map(([x, y, z, r], i) => xf(rock(mulberry32(40 + i), r, { detail: 0, cuts: 1, rough: 0.12, squash: [1.1, 0.75, 1] }), { p: [x, y, z] }))), { c: (f) => (f.ny > 0.5 ? '#9a978f' : '#74726d'), v: 0.12, top: 0.14 });
  },
};

/** A pot on three sticks, and nothing in it. Somebody has kept the outside very clean. */
export const cookPot: CharacterDefinition = {
  ...still([bone('pot', [0, 1.42, 0], { k: 'twitch', amount: 0.03, rate: 0.5 })]), height: 1.5, radius: 0.55,
  build(b) {
    const feet = [0.2, 2.3, 4.4].map((a) => [Math.sin(a) * 0.66, 0, Math.cos(a) * 0.66] as V3);
    b.part('root', join(...feet.map((p, i) => tube([p, [p[0] * 0.04, 1.5, p[2] * 0.04], [-p[0] * 0.14, 1.66 + i * 0.03, -p[2] * 0.14]], [0.034, 0.03, 0.024], 6))), { c: '#6d5238', v: 0.12, top: 0.1 });
    b.part('pot', join(xf(loft([{ y: 0.24, r: 0.1 }, { y: 0.29, r: 0.27 }, { y: 0.46, r: 0.39 }, { y: 0.66, r: 0.36 }, { y: 0.74, r: 0.41 }, { y: 0.78, r: 0.4 }], { n: 12 }), { p: [0, -1.42, 0] }), tube([[-0.38, -0.68, 0], [-0.3, -0.36, 0], [0, -0.22, 0], [0.3, -0.36, 0], [0.38, -0.68, 0]], [0.018, 0.018, 0.02, 0.018, 0.018], 5), tube([[0, -0.22, 0], [0, 0.08, 0]], [0.016, 0.016], 4)), { c: (f) => (f.ny > 0.6 ? '#7d8189' : '#4a4d55'), v: 0.06, top: 0.16 });
    // As far down as one can see. That is the bottom.
    b.part('pot', xf(loft([{ y: 0, r: 0.355 }, { y: 0.012, r: 0.35 }], { n: 12 }), { p: [0, -0.665, 0] }), { c: '#15131a', line: 0, v: 0 });
    b.part('root', stones([[0.3, 0.12, 0.09], [0.12, 0.34, 0.08], [-0.22, 0.26, 0.085], [-0.34, -0.06, 0.08], [-0.14, -0.32, 0.09], [0.2, -0.28, 0.08]], 61), { c: '#6b6964', v: 0.1 });
    b.part('root', xf(rock(mulberry32(70), 0.2, { detail: 0, cuts: 0, rough: 0.2, squash: [1.3, 0.25, 1.2] }), { p: [0, 0.02, 0] }), { c: '#b9b4ab', v: 0.12 });
  },
};

/** The one prisoner of Wethercross. She has the better bed. */
export const goose: CharacterDefinition = {
  rig: GOOSE, anim: { ...henAnims, idle: { breath: 1.1, rate: 3, sway: 2 } }, rim: '#fff6e0', rimStrength: 1.1, height: 1.55, radius: 0.5, muzzle: { bone: 'head', at: [0, 0, 0.16] }, glows: [],
  build(b) {
    const white: Paint = { c: (f) => (f.ny < -0.35 ? '#a9a69c' : f.g % 6 === 0 ? '#d7d5cb' : '#f3f0e6'), v: 0.06, top: 0.1 }, grey: Paint = { c: (f) => (f.g % 3 === 0 ? '#8d8a86' : '#a5a29b'), v: 0.1, top: 0.1 }, orange: Paint = { c: '#e8892c', v: 0.05 };
    // Built like a boat, and carried like one.
    b.part('chest', xf(loft([{ y: -0.5, rx: 0.05, rz: 0.06, z: -0.12 }, { y: -0.3, rx: 0.17, rz: 0.17, z: -0.06 }, { y: 0.02, rx: 0.25, rz: 0.25 }, { y: 0.24, rx: 0.19, rz: 0.22, z: 0.02 }, { y: 0.36, rx: 0.08, rz: 0.1, z: 0.05 }], { n: 10 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.05, 0] }), white);
    b.part('chest', join(...[-0.4, -0.13, 0.13, 0.4].map((a) => xf(loft([{ y: 0, rx: 0.04, rz: 0.016 }, { y: 0.18, rx: 0.06, rz: 0.016 }, { y: 0.27, rx: 0.02, rz: 0.01 }], { n: 5 }), { r: [-1.2, 0, a], p: [a * 0.08, 0.13, -0.42] }))), white);
    b.part('head', tube([[0, -0.16, -0.05], [0, 0.08, 0.06], [0, 0.34, 0.03], [0, 0.58, 0.06], [0, 0.7, 0.12]], [0.12, 0.085, 0.062, 0.06, 0.05], 8), white);
    b.part('head', xf(rock(mulberry32(4), 0.1, { detail: 1, cuts: 0, rough: 0.03, squash: [0.85, 0.85, 1.25] }), { p: [0, 0.73, 0.16] }), white);
    b.part('head', horn([[0, 0.735, 0.24], [0, 0.72, 0.34], [0, 0.69, 0.42]], 0.052, 6), orange); b.part('jaw', horn([[0, 0, 0], [0, -0.012, 0.09], [0, -0.03, 0.15]], 0.032, 5), { c: '#c96f1e', v: 0.05 });
    for (const s of [-1, 1]) { b.part('head', xf(block(0.014, 0.034, 0.034), { p: [s * 0.083, 0.755, 0.2] }), { c: '#1d1719', v: 0, line: 0 }); b.part('head', xf(block(0.01, 0.012, 0.012), { p: [s * 0.091, 0.763, 0.208] }), { c: '#ffe2a8', glow: 0.8, v: 0, line: 0 }); }
    b.sides((s, n) => {
      b.part(`wing${n}`, xf(loft([{ y: -0.36, rx: 0.016, rz: 0.05, z: -0.26 }, { y: -0.16, rx: 0.045, rz: 0.16, z: -0.14 }, { y: 0.05, rx: 0.05, rz: 0.15 }, { y: 0.13, rx: 0.016, rz: 0.05 }], { n: 7 }), { r: [0.6, 0, s * 0.12] }), grey);
      b.part(`leg${n}`, loft([{ y: -0.15, r: 0.036 }, { y: 0.05, r: 0.08 }], { n: 6 }), white); b.part(`shin${n}`, tube([[0, 0, 0], [0, -0.195, 0]], [0.024, 0.022], 6), orange);
      b.part(`foot${n}`, join(xf(block(0.13, 0.016, 0.16, { bev: 0.006 }), { p: [0, -0.06, 0.07] }), ...[-0.5, 0, 0.5].map((a) => tube([[0, -0.02, 0], [Math.sin(a) * 0.15, -0.062, Math.cos(a) * 0.17]], [0.02, 0.009], 4))), orange);
    });
  },
};

/** What a spark makes of dry heather: a ring of black, and three tongues that lean on each other. Gone at a blow, and it smokes about it. `big`: the one nobody came to in time. */
const heathFire = (big: number): CharacterDefinition => ({
  ...still([
    ...([['a', 0, 0, 0, 0], ['b', 0.2, 0.04, 0.1, 0.4], ['c', -0.18, 0.02, 0.12, 0.7], ['d', 0.02, 0, -0.2, 0.2]] as const).map(([n, x, y, z]): ExtraBone => bone(`fire${n}`, [x * big, y, z * big], { k: 'fire', dies: true })),
    ...[0, 1, 2].map((i): ExtraBone => bone(`smoke${i}`, [(i - 1) * 0.12 * big, 0.5 * big, 0], { k: 'smoke', h: 1.5 * big, phase: i / 3 })),
  ]), height: 1.05 * big, radius: 0.5,
  build(b) {
    b.part('root', xf(rock(mulberry32(41), 0.62 * big, { detail: 1, cuts: 0, rough: 0.12, squash: [1.15, 0.05, 1] }), { p: [0, 0.01, 0] }), { c: '#2c2427', v: 0.12, line: 0.4 });
    b.part('root', join(...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + (i % 3) * 0.2, r = (0.3 + (i % 2) * 0.16) * big; return tube([[Math.sin(a) * r, 0, Math.cos(a) * r], [Math.sin(a) * r * 1.25, 0.2 * big, Math.cos(a) * r * 1.25], [Math.sin(a + 0.3) * r * 1.5, 0.34 * big, Math.cos(a + 0.3) * r * 1.5]], [0.022, 0.016, 0.006], 4); })), { c: '#3b2a26', v: 0.14, line: 0.5 });
    b.part('root', xf(rock(mulberry32(43), 0.3 * big, { detail: 1, cuts: 0, squash: [1.2, 0.2, 1.1] }), { p: [0, 0.04, 0] }), { c: '#ff7a2c', glow: 0.8, v: 0.06, line: 0 });
    for (const [n, k] of [['a', 6.4], ['b', 4.4], ['c', 5], ['d', 4]] as const) b.part(`fire${n}`, flame(k * big), flamePaint(k * big));
    for (const i of [0, 1, 2]) b.part(`smoke${i}`, rock(mulberry32(50 + i), 0.16 * big, { detail: 0, cuts: 0, rough: 0.12 }), { c: '#6a5f60', v: 0.04, line: 0 });
  },
});
export const smallFire = heathFire(1), blaze = heathFire(1.9);
