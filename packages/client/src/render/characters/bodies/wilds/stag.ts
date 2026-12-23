import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { hoofAnims } from '../../clips/monsters/hoofed.ts';
import { laid } from '../../clips/monsters/lie.ts';
import { horn } from '../../parts.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import type { ExtraBone } from '../../rig.ts';
import { beastLeg, bigHead, coat, ear, hideWeights, oldArrow, onHead, trunk, tufts } from '../beast-kit.ts';

/** Stags. All neck and crown, on legs that look too thin until one of them hits you. */

const H = 1.2, HEAD = [1.78, 0.74] as const;
const PLAN: BeastPlan = {
  k: 'beast', hips: [1.14, -0.42], spine: [1.17, 0], neck: [1.22, 0.4], head: HEAD,
  hind: { x: 0.135, z: -0.46, a: 0.38, b: 0.42, c: 0.31, ball: 0.07, lean: 0.34 },
  fore: { x: 0.125, z: 0.33, a: 0.34, b: 0.44, c: 0.2, ball: 0.07, lean: 0.1 },
};
const extras = (more: readonly ExtraBone[]): readonly ExtraBone[] => [
  { name: 'jaw', parent: 'head', pos: onHead(HEAD, H, 0, -0.04, 0.04), drive: { k: 'jaw' } },
  { name: 'earR', parent: 'head', pos: onHead(HEAD, H, -0.085, 0.07, -0.05), drive: { k: 'ear', side: -1, back: 0.7 } }, { name: 'earL', parent: 'head', pos: onHead(HEAD, H, 0.085, 0.07, -0.05), drive: { k: 'ear', side: 1, back: 0.7 } },
  { name: 'tail0', parent: 'hips', pos: [0, 1.2, -0.68], drive: { k: 'cloth', stiff: 60, lift: -0.05, back: 0.3, min: 0.1, max: 1.8, flutter: 0.6, wag: 0.2 } },
  ...more,
];
const RIBBONS: readonly ExtraBone[] = [
  { name: 'rib0', parent: 'head', pos: onHead(HEAD, H, 0.32, 0.5, -0.16), drive: { k: 'cloth', stiff: 18, lift: 0.14, back: 0.05, min: -0.4, max: 1.4, flutter: 3 } },
  { name: 'rib1', parent: 'head', pos: onHead(HEAD, H, -0.4, 0.62, -0.14), drive: { k: 'cloth', stiff: 15, lift: 0.15, back: 0.05, min: -0.4, max: 1.4, flutter: 3.4 } },
  { name: 'rib2', parent: 'head', pos: onHead(HEAD, H, -0.2, 0.36, -0.14), drive: { k: 'cloth', stiff: 21, lift: 0.13, back: 0.05, min: -0.4, max: 1.4, flutter: 2.6 } },
];

type Path = readonly V3[];
/** Round antler, left side: one beam sweeping back and round, and tines that all point at you. */
const beam: Path = [[0.04, 0.1, -0.03], [0.13, 0.26, -0.12], [0.3, 0.46, -0.2], [0.42, 0.72, -0.16], [0.4, 0.98, -0.02]];
const TINES: readonly Path[] = [
  [[0.07, 0.16, -0.06], [0.12, 0.2, 0.1], [0.11, 0.34, 0.24]], [[0.18, 0.33, -0.15], [0.26, 0.36, 0.0], [0.27, 0.5, 0.12]], [[0.36, 0.57, -0.2], [0.44, 0.6, -0.06], [0.46, 0.74, 0.06]],
  [[0.42, 0.74, -0.15], [0.52, 0.86, -0.16], [0.56, 1.02, -0.1]], [[0.42, 0.78, -0.14], [0.36, 0.92, -0.24], [0.32, 1.06, -0.26]],
];
const antler = (k: number, thick: number): Poly => xf(join(tube(beam, [0.05, 0.042, 0.038, 0.032, 0.003].map((r) => r * thick), 6), ...TINES.map((t) => horn(t, 0.034 * thick, 5))), { s: k });
/** Broad antler: a shovel with fingers. */
const palm = (k: number): Poly => {
  const fingers: Poly[] = [];
  for (let i = 0; i < 6; i++) { const t = i / 5, x = 0.38 + t * 0.2, y = 0.3 + t * 0.52, z = 0.2 - t * 0.42; fingers.push(horn([[x - 0.02, y, z - 0.03], [x + 0.13, y + 0.08, z + 0.08 - t * 0.04], [x + 0.17, y + 0.24, z + 0.13 - t * 0.12]], 0.05, 5)); }
  return xf(join(
    tube([[0.04, 0.1, -0.03], [0.18, 0.2, -0.06], [0.32, 0.3, -0.04]], [0.06, 0.05, 0.055], 6),
    tube([[0.27, 0.24, 0.14], [0.35, 0.36, 0.06], [0.45, 0.58, -0.08], [0.53, 0.8, -0.24]], [0.05, 0.15, 0.19, 0.04], 6, 0.24),
    horn([[0.1, 0.16, -0.05], [0.18, 0.18, 0.12], [0.2, 0.32, 0.26]], 0.04, 5), ...fingers), { s: k });
};

interface Hide { back: string; flank: string; belly: string; neck: string; legs: string; }
function deer(b: ReturnType<typeof bigHead>, c: Hide, mane: number): void {
  const hide = hideWeights(b, [['hips', -0.38], ['spine', 0.0], ['spine', 0.24], ['chest', 0.46]]), fur = coat(c.back, c.flank, c.belly, { up: 0.5 });
  b.part('root', trunk([
    { z: -0.72, y: 1.12, w: 0.06, h: 0.1 }, { z: -0.63, y: 1.1, w: 0.18, h: 0.2 }, { z: -0.42, y: 1.09, w: 0.225, h: 0.25 }, { z: -0.2, y: 1.08, w: 0.195, h: 0.205 }, { z: 0.05, y: 1.06, w: 0.225, h: 0.255 },
    { z: 0.28, y: 1.09, w: 0.24, h: 0.305 }, { z: 0.44, y: 1.15, w: 0.195, h: 0.265, lean: -0.3 }, { z: 0.54, y: 1.24, w: 0.12, h: 0.17, lean: -0.6 },
  ], 10), fur, hide);
  // The neck is a mast: thick with rut at the bottom, hung with a beard of coarse hair in front.
  b.part('root', tube([[0, 1.1, 0.24], [0, 1.3, 0.44], [0, 1.52, 0.58], [0, 1.72, 0.68], [0, 1.82, 0.74]], [0.21, 0.205 * mane, 0.155 * mane, 0.112, 0.095], 9), { v: 0.1, top: 0.16, c: (f) => (f.nz > 0.35 || f.ny < -0.3 ? c.neck : c.flank) }, hideWeights(b, [['spine', 0.3], ['chest', 0.46], ['chest', 0.6], ['head', 0.72]]));
  const hair: [V3, V3, number][] = [];
  for (let i = 0; i < 9; i++) { const t = i / 8, s = (i % 3) - 1, y = 0.02 + t * 0.32, z = 0.12 + t * 0.2; hair.push([[s * 0.07, y, z], [s * 0.12, y - 0.2 * mane, z + 0.06 - Math.abs(s) * 0.05], 0.055]); }
  b.part('chest', tufts(hair), { c: c.neck, v: 0.14 });
  b.part('chest', tufts([[[0.1, 0.1, 0.02], [0.2, 0.0, -0.1], 0.06], [[-0.1, 0.1, 0.02], [-0.2, 0.0, -0.1], 0.06], [[0.08, 0.3, 0.12], [0.16, 0.18, 0.02], 0.05], [[-0.08, 0.3, 0.12], [-0.16, 0.18, 0.02], 0.05]]), { c: c.neck, v: 0.12 });

  b.part('head', trunk([{ z: -0.1, y: 0.02, w: 0.06, h: 0.07 }, { z: -0.02, y: 0.025, w: 0.092, h: 0.1 }, { z: 0.07, y: 0.015, w: 0.085, h: 0.085 }, { z: 0.16, y: -0.015, w: 0.06, h: 0.062, sq: 0.3 }, { z: 0.27, y: -0.045, w: 0.046, h: 0.045, sq: 0.35 }, { z: 0.32, y: -0.055, w: 0.04, h: 0.036, sq: 0.35 }], 8), { v: 0.07, top: 0.16, c: (f) => (f.ny < -0.4 ? c.belly : f.z > 0.2 ? c.neck : c.flank) });
  b.part('head', xf(block(0.066, 0.05, 0.03, { bev: 0.012 }), { p: [0, -0.045, 0.325] }), { c: '#211a1e', v: 0, top: 0.35 });
  for (const s of [-1, 1]) {
    b.part('head', xf(rock(mulberry32(3), 0.021, { detail: 0, cuts: 0, rough: 0 }), { p: [s * 0.083, 0.05, 0.072] }), { c: '#1c151a', v: 0, line: 0 });
    b.part('head', xf(block(0.012, 0.009, 0.006), { p: [s * 0.1, 0.056, 0.08] }), { c: '#ffe9bd', glow: 0.8, line: 0, v: 0 });
    b.part('head', xf(block(0.05, 0.02, 0.06, { bev: 0.006 }), { p: [s * 0.072, 0.083, 0.06], r: [0.2, s * 0.3, -s * 0.3] }), { c: c.back, v: 0.05 });
  }
  b.part('jaw', trunk([{ z: 0, y: -0.02, w: 0.05, h: 0.03, sq: 0.3 }, { z: 0.14, y: -0.045, w: 0.038, h: 0.022, sq: 0.35 }, { z: 0.24, y: -0.055, w: 0.03, h: 0.016, sq: 0.35 }], 7), { c: c.belly, v: 0.05 });
  b.part('tail0', loft([{ y: -0.2, r: 0.008 }, { y: -0.1, rx: 0.05, rz: 0.03 }, { y: 0.03, rx: 0.045, rz: 0.035 }], { n: 6 }), { c: (f) => (f.nz < 0 ? c.back : PAL.cream), v: 0.06 });
  b.part('hips', join(...[-1, 1].map((s) => xf(rock(mulberry32(4), 0.1, { detail: 0, cuts: 0, squash: [0.5, 1, 0.5] }), { p: [s * 0.075, -0.05, -0.25] }))), { c: PAL.creamShade, v: 0.06 });
  b.sides((s, n) => {
    const e = ear(0.1, 0.17, true), tilt = { r: [-0.25, s * 0.5, -s * 1.05] as V3 };
    b.part(`ear${n}`, xf(e.outer, tilt), { c: c.flank, v: 0.08 }); b.part(`ear${n}`, xf(e.inner, tilt), { c: c.belly, v: 0.05, line: 0 });
    const paw: Paint = { c: '#2c2426', v: 0.06, top: 0.3 }, low: Paint = { c: (f) => (f.ny > 0.6 ? c.flank : c.legs), v: 0.08 };
    beastLeg(b, n, false, PLAN.hind, { top: [0.14, 0.22], knee: [0.076, 0.105], hock: [0.04, 0.06], low: [0.037, 0.042], upper: { c: (f) => (f.y < -0.3 ? c.legs : c.flank), v: 0.09 }, lower: low, paw, foot: [0.13, 0.075, 0.13], hoof: true, rise: 0.08 });
    beastLeg(b, n, true, PLAN.fore, { top: [0.12, 0.18], knee: [0.066, 0.078], hock: [0.045, 0.05], low: [0.038, 0.041], upper: { c: (f) => (f.y < -0.26 ? c.legs : c.flank), v: 0.09 }, lower: low, paw, foot: [0.125, 0.075, 0.12], hoof: true, rise: 0.14 });
    b.part(`toeF${n}`, xf(rock(mulberry32(5), 0.04, { detail: 0, cuts: 0 }), { p: [0, 0.03, -0.03] }), { c: c.legs, v: 0.08 }); b.part(`toe${n}`, xf(rock(mulberry32(5), 0.04, { detail: 0, cuts: 0 }), { p: [0, 0.03, -0.03] }), { c: c.legs, v: 0.08 });
  });
}
const horned: Paint = { c: (f) => (f.y > 0.95 || f.z > 0.12 ? PAL.cream : f.y > 0.4 ? '#a88d68' : '#7c5f45'), v: 0.1, top: 0.2 };

/** People of the downs tie a ribbon to him for a wish. Getting close enough is the wish. */
export const stag: CharacterDefinition = {
  rig: planSpec(PLAN, extras(RIBBONS)), anim: laid(hoofAnims({ k: 1.33, crouch: 0.05, thick: 0.2, tall: 1.05 }, { bow: [0.8, 0.62], rears: true, graze: 1.75 }), 0.05, { hdRz: 0.95, chRz: 0.45, hdRx: 0.2 }), height: 2.6, radius: 0.75, rim: '#ffe6bd', rimStrength: 0.7,
  muzzle: { bone: 'head', at: [0, 0.4, 0.3] }, glows: [],
  build(body) {
    const b = bigHead(body, H);
    deer(b, { back: '#5b3a2b', flank: '#8d5d3b', belly: '#c9aa80', neck: '#5d4034', legs: '#5f4336' }, 1.1);
    for (const s of [-1, 1] as const) b.part('head', b.mir(s, antler(1, 1.15)), horned);
    const strip = (len: number, w: number): Poly => cloth({ w0: w, w1: w * 0.8, len, cols: 1, rows: 5, thick: 0.01, hem: (u) => u * 0.05 });
    body.part('rib0', strip(0.42, 0.06), { c: '#b3333a', v: 0.1, line: 0.7 }); body.part('rib1', strip(0.5, 0.055), { c: '#3d7d8a', v: 0.1, line: 0.7 }); body.part('rib2', strip(0.34, 0.06), { c: PAL.cream, v: 0.1, line: 0.7 });
    const hide = hideWeights(b, [['hips', -0.38], ['spine', 0.0], ['spine', 0.24], ['chest', 0.46]]), o = oldArrow([0.13, 1.24, -0.32], [0.5, 0.72, -0.42], 0.26);
    b.part('root', o.shaft, { c: PAL.woodDark }, hide); b.part('root', o.feathers, { c: PAL.cream, v: 0.1 }, hide);
  },
};

const MOSS: readonly ExtraBone[] = ([[0.44, 0.36, 0.02, 20], [-0.5, 0.5, -0.06, 17], [0.55, 0.62, -0.16, 15], [-0.34, 0.26, 0.08, 22]] as const).map(([x, y, z, st], i): ExtraBone => ({ name: `moss${i}`, parent: 'head', pos: onHead(HEAD, H, x, y, z), drive: { k: 'cloth', stiff: st, lift: 0.1, back: 0, min: -0.5, max: 1.2, flutter: 1.6, wag: 0.08 } }));
/** Older than the paths through the wood. Moss hangs where the velvet was, and something in the moss is lit. */
export const elderStag: CharacterDefinition = {
  rig: planSpec(PLAN, extras(MOSS)), anim: laid(hoofAnims({ k: 1.33, crouch: 0.04, thick: 0.22, tall: 1.05 }, { bow: [0.78, 0.66], rears: true, heavy: 1.2, graze: 1.7 }), 0.06, { hdRz: 0.95, chRz: 0.45, hdRx: 0.2 }), height: 2.6, radius: 0.85, rim: '#d5f0c8', rimStrength: 0.95,
  muzzle: { bone: 'head', at: [0, 0.4, 0.3] }, glows: [],
  build(body) {
    const b = bigHead(body, H), hide = hideWeights(b, [['hips', -0.38], ['spine', 0.0], ['spine', 0.24], ['chest', 0.46]]), r = mulberry32(12);
    deer(b, { back: '#3f4238', flank: '#66614f', belly: '#a79f82', neck: '#8d8a74', legs: '#4a463e' }, 1.32);
    for (const s of [-1, 1] as const) b.part('head', b.mir(s, palm(1)), { c: (f) => (f.y > 0.72 ? '#cdbf9e' : f.g % 4 === 0 ? '#6f7a4a' : '#8b7a5e'), v: 0.12, top: 0.22 });
    const moss: Paint = { c: (f) => (f.ny > 0.45 ? '#7f8a45' : f.g % 3 ? '#5c6a3a' : '#49552f'), v: 0.14, top: 0.24 };
    b.part('root', join(...([[0.02, 1.34, 0.18, 0.17, 0.05], [0.09, 1.29, -0.06, 0.13, 0.05], [-0.09, 1.28, -0.24, 0.13, 0.045], [0.05, 1.29, -0.46, 0.12, 0.045], [0, 1.52, 0.44, 0.1, 0.05]] as const).map(([x, y, z, w, h]) => xf(rock(r, 1, { detail: 1, cuts: 0, rough: 0.14, squash: [w, h, w * 1.1] }), { p: [x, y, z], r: [0, r() * 3, -x * 2] }))), moss, hide);
    for (let i = 0; i < 4; i++) {
      const len = [0.4, 0.5, 0.36, 0.3][i]!;
      body.part(`moss${i}`, join(...[-0.05, 0, 0.055].map((x, j) => horn([[x, 0.02, 0], [x * 1.4, -len * (0.5 + j * 0.07), 0.01], [x * 1.2, -len * (0.8 + j * 0.1), 0]], 0.035, 4))), moss);
      if (i < 3) body.part(`moss${i}`, xf(rock(mulberry32(i), 0.028, { detail: 0, cuts: 0 }), { p: [0.02, -len * 0.62, 0.02] }), { c: '#e6ff9a', glow: 0.95, line: 0, v: 0 });
    }
  },
};
