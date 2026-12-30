import { PAL } from '../../../materials/palette.ts';
import { block, cloth, join, loft, rock, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { mulberry32 } from '@frontier/shared';
import type { Body, CharacterDefinition } from '../../body.ts';
import { SEAT } from '../../clips/ride.ts';
import { hoofAnims } from '../../clips/monsters/hoofed.ts';
import { laid } from '../../clips/monsters/lie.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import type { ExtraBone } from '../../rig.ts';
import { beastLeg, bigHead, ear, hideWeights, onHead, trunk, tufts } from '../beast-kit.ts';

/**
 * What people ride: a cob, not a racer. Deep in the chest, thick in the neck, big honest feet, and a face that has been
 * asked to do this before. Three of them, one body: a coat, a mane and what somebody has spent on the saddle.
 */
const H = 1.1, HEAD = [2.14, 1.06] as const;
const PLAN: BeastPlan = {
  k: 'beast', hips: [1.3, -0.52], spine: [1.32, 0], neck: [1.42, 0.5], head: HEAD,
  hind: { x: 0.175, z: -0.6, a: 0.45, b: 0.46, c: 0.32, ball: 0.09, lean: 0.32 },
  fore: { x: 0.165, z: 0.42, a: 0.42, b: 0.48, c: 0.26, ball: 0.09, lean: 0.08 },
};
const SEAT_AT = [0, 1.6, -0.04] as const;
const lock = (name: string, parent: string, pos: readonly [number, number, number], stiff: number, side = 0): ExtraBone => ({ name, parent, pos, drive: { k: 'cloth', stiff, lift: 0.05, back: 0.12, min: -0.2, max: 1.2, flutter: 1.2, side } });
const RIG = planSpec(PLAN, [
  { name: 'jaw', parent: 'head', pos: onHead(HEAD, H, 0, -0.06, 0.06), drive: { k: 'jaw' } },
  { name: 'earR', parent: 'head', pos: onHead(HEAD, H, -0.07, 0.11, -0.06), drive: { k: 'ear', side: -1, back: 0.6 } }, { name: 'earL', parent: 'head', pos: onHead(HEAD, H, 0.07, 0.11, -0.06), drive: { k: 'ear', side: 1, back: 0.6 } },
  { name: 'seat', parent: 'spine', pos: SEAT_AT, drive: { k: 'none' } },
  { name: 'tail0', parent: 'hips', pos: [0, 1.46, -0.92], drive: { k: 'cloth', stiff: 26, lift: 0.1, back: 0.25, min: 0.05, max: 1.3, flutter: 1.2, wag: 0.16 } },
  lock('mane0', 'chest', [0, 1.72, 0.46], 34, 0.1), lock('mane1', 'chest', [0, 2.0, 0.72], 40, 0.1), lock('fore0', 'head', onHead(HEAD, H, 0, 0.13, 0.0), 40),
  ...([-1, 1] as const).map((s): ExtraBone => ({ name: s < 0 ? 'stirR' : 'stirL', parent: 'seat', pos: [s * 0.3, SEAT_AT[1] - 0.08, SEAT_AT[2] + 0.08], drive: { k: 'cloth', stiff: 60, lift: 0.02, back: 0, min: -0.5, max: 0.6, side: s * 0.04 } })),
]);

interface Coat { back: string; flank: string; belly: string; points: string; mane: string; muzzle: string; /** A mark down the face. */ blaze?: string; socks?: string; /** Rings of light in a dark coat. */ dapple?: string }
interface Tack { rug: string; trim: string; leather: string; dark: string; metal: string; /** Hangs to the knees, for processions. */ long?: boolean; /** On the breast strap and the brow. */ studs?: boolean }

const RIBS = [
  { z: -0.94, y: 1.36, w: 0.06, h: 0.08 }, { z: -0.86, y: 1.3, w: 0.2, h: 0.22 }, { z: -0.62, y: 1.25, w: 0.3, h: 0.32 }, { z: -0.36, y: 1.23, w: 0.305, h: 0.315 }, { z: -0.08, y: 1.21, w: 0.32, h: 0.33 },
  { z: 0.2, y: 1.22, w: 0.31, h: 0.35 }, { z: 0.42, y: 1.27, w: 0.28, h: 0.35, lean: -0.2 }, { z: 0.6, y: 1.33, w: 0.21, h: 0.28, lean: -0.45 }, { z: 0.7, y: 1.4, w: 0.12, h: 0.18, lean: -0.6 },
] as const;
const ribAt = (z: number): { y: number; w: number; h: number } => { const i = Math.max(1, RIBS.findIndex((q) => q.z > z)), a = RIBS[i - 1]!, b = RIBS[i]!, t = (z - a.z) / (b.z - a.z), m = (p: number, q: number): number => p + (q - p) * t; return { y: m(a.y, b.y), w: m(a.w, b.w), h: m(a.h, b.h) }; };

function horse(body: Body, c: Coat): void {
  const b = bigHead(body, H), hide = hideWeights(b, [['hips', -0.5], ['spine', -0.05], ['spine', 0.3], ['chest', 0.56]]), r = mulberry32(7);
  const spots = c.dapple === undefined ? null : c.dapple, tone = (f: Facet): string => (f.ny > 0.5 ? c.back : f.ny < -0.5 ? c.belly : spots && f.z < 0.35 && (f.g * 7) % 5 < 2 ? spots : c.flank), fur: Paint = { v: 0.08, top: 0.18, c: tone };
  b.part('root', trunk(RIBS, 12), fur, hide);
  // Neck: a wedge with an arch to it, set on well back in the shoulder.
  b.part('root', tube([[0, 1.32, 0.3], [0, 1.52, 0.52], [0, 1.76, 0.7], [0, 1.98, 0.86], [0, 2.12, 1.0]], [0.29, 0.27, 0.222, 0.178, 0.135], 10), { v: 0.08, top: 0.16, c: (f) => (f.ny > 0.75 ? c.back : c.flank) }, hideWeights(b, [['spine', 0.3], ['chest', 0.54], ['chest', 0.9], ['head', 1.04]]));
  // Head: long, square in the jaw, soft at the end.
  b.part('head', trunk([{ z: -0.13, y: 0.03, w: 0.08, h: 0.1 }, { z: -0.04, y: 0.02, w: 0.112, h: 0.135 }, { z: 0.08, y: -0.02, w: 0.108, h: 0.135 }, { z: 0.22, y: -0.085, w: 0.082, h: 0.098 }, { z: 0.36, y: -0.15, w: 0.066, h: 0.076, sq: 0.25 }, { z: 0.46, y: -0.195, w: 0.07, h: 0.074, sq: 0.35 }, { z: 0.52, y: -0.22, w: 0.052, h: 0.05, sq: 0.4 }], 10),
    { v: 0.06, top: 0.16, c: (f) => (f.z > 0.4 ? c.muzzle : c.blaze && f.ny > 0.62 && Math.abs(f.x) < 0.05 ? c.blaze : f.ny > 0.5 ? c.back : c.flank) });
  b.part('jaw', trunk([{ z: -0.02, y: -0.04, w: 0.07, h: 0.06, sq: 0.2 }, { z: 0.14, y: -0.1, w: 0.052, h: 0.04, sq: 0.3 }, { z: 0.32, y: -0.18, w: 0.044, h: 0.032, sq: 0.35 }, { z: 0.4, y: -0.21, w: 0.034, h: 0.022, sq: 0.35 }], 8), { c: (f) => (f.z > 0.24 ? c.muzzle : c.flank), v: 0.05 });
  for (const s of [-1, 1]) {
    b.part('head', xf(rock(mulberry32(3), 0.026, { detail: 0, cuts: 0, rough: 0 }), { p: [s * 0.1, 0.035, 0.085] }), { c: '#1c151a', v: 0, line: 0 });
    b.part('head', xf(block(0.012, 0.01, 0.008), { p: [s * 0.12, 0.044, 0.094] }), { c: '#fff1d0', glow: 0.5, line: 0, v: 0 });
    b.part('head', xf(block(0.05, 0.022, 0.07, { bev: 0.006 }), { p: [s * 0.092, 0.072, 0.075], r: [0.35, s * 0.25, -s * 0.35] }), { c: c.back, v: 0.05 });
    b.part('head', xf(block(0.014, 0.022, 0.03, { bev: 0.005 }), { p: [s * 0.058, -0.17, 0.485], r: [0.3, s * 0.3, 0] }), { c: '#2a1d1c', v: 0, line: 0 });
  }
  // Mane: most of it thrown over to the off side, as if it had slept on it.
  const comb: [V3, V3, number][] = []; for (let i = 0; i < 9; i++) { const t = i / 8, y = 1.62 + t * 0.56, z = 0.3 + t * 0.62; comb.push([[0, y, z], [-0.07 - r() * 0.04, y + 0.08, z - 0.13], 0.085], [[-0.03, y + 0.02, z + 0.02], [-0.22 - r() * 0.04, y - 0.22 - r() * 0.08, z - 0.02], 0.085], [[0.03, y + 0.02, z], [0.2 + r() * 0.03, y - 0.1 - r() * 0.05, z - 0.05], 0.07]); }
  b.part('root', tufts(comb), { c: c.mane, v: 0.12, top: 0.2 }, hideWeights(b, [['spine', 0.25], ['chest', 0.5], ['chest', 0.86], ['head', 1.02]]));
  for (const [n, len] of [['mane0', 0.34], ['mane1', 0.3]] as const) b.part(n, tufts([[[-0.1, 0.02, 0], [-0.17, -len, 0.02], 0.06], [[-0.1, 0.03, 0.1], [-0.16, -len * 0.86, 0.12], 0.055], [[-0.1, 0, -0.1], [-0.18, -len * 0.8, -0.1], 0.055]]), { c: c.mane, v: 0.12, top: 0.18 });
  b.part('fore0', tufts([[[0, 0, -0.02], [0.02, -0.16, 0.13], 0.045], [[0.03, 0, -0.02], [0.05, -0.12, 0.1], 0.035], [[-0.03, 0, -0.02], [-0.03, -0.13, 0.11], 0.035]]), { c: c.mane, v: 0.1 });
  b.part('tail0', join(loft([{ y: -0.86, r: 0.012 }, { y: -0.66, rx: 0.075, rz: 0.06, z: -0.05 }, { y: -0.36, rx: 0.1, rz: 0.085, z: -0.1 }, { y: -0.12, rx: 0.075, rz: 0.07, z: -0.08 }, { y: 0.03, rx: 0.05, rz: 0.05, z: 0 }], { n: 8 }), tufts([[[0.04, -0.4, -0.1], [0.07, -0.78, -0.05], 0.05], [[-0.05, -0.34, -0.12], [-0.08, -0.7, -0.09], 0.05]])), { c: c.mane, v: 0.12, top: 0.16 });
  b.sides((s, n) => {
    const e = ear(0.075, 0.17, true), tilt = { r: [-0.1, s * 0.4, -s * 0.28] as V3 }; b.part(`ear${n}`, xf(e.outer, tilt), { c: c.flank, v: 0.06 }); b.part(`ear${n}`, xf(e.inner, tilt), { c: c.muzzle, v: 0.05, line: 0 });
    const low: Paint = { v: 0.07, c: c.socks ?? c.points }, paw: Paint = { c: '#3a2f2a', v: 0.06, top: 0.26 };
    beastLeg(b, n, false, PLAN.hind, { top: [0.17, 0.27], knee: [0.092, 0.125], hock: [0.058, 0.076], low: [0.052, 0.058], upper: { c: (f) => (f.y < -0.36 ? c.points : c.flank), v: 0.08 }, lower: low, paw, foot: [0.15, 0.09, 0.16], rise: 0.1 });
    beastLeg(b, n, true, PLAN.fore, { top: [0.15, 0.21], knee: [0.082, 0.095], hock: [0.06, 0.066], low: [0.053, 0.057], upper: { c: (f) => (f.y < -0.32 ? c.points : c.flank), v: 0.08 }, lower: low, paw, foot: [0.15, 0.09, 0.15], rise: 0.16 });
    // Feather over the hoof: he is a cob.
    for (const toe of [`toe${n}`, `toeF${n}`]) b.part(toe, tufts([[[0, 0.07, -0.02], [0, -0.05, -0.1], 0.055], [[0.035, 0.07, 0], [0.06, -0.05, -0.05], 0.045], [[-0.035, 0.07, 0], [-0.06, -0.05, -0.05], 0.045], [[0, 0.07, 0.02], [0, -0.04, 0.07], 0.04]]), { c: c.socks ?? c.points, v: 0.1 });
  });
}

/** Rug, saddle, stirrups where a foot will be (clips/ride.ts), and reins that bend with the neck. */
function tack(b: Body, t: Tack): void {
  const leather: Paint = { c: t.leather, v: 0.09, top: 0.22 }, dark: Paint = { c: t.dark, v: 0.09, top: 0.18 }, metal: Paint = { c: t.metal, v: 0.07, top: 0.3 }, [, sy, sz] = SEAT_AT;
  /** A sheet over the back, following the ribs, so far down on either side. */
  const over = (z0: number, z1: number, out: number, down: number, rows = 5, cols = 10): Poly => { const p = cloth({ w0: 1, w1: 1, len: 1, cols: rows, rows: cols, thick: 0, curl: 0 }), half = p.p.length / 2; let i = 0; return warp(p, (x, y) => { const inner = i >= half; i += 3; const q = ribAt(sz + z0 + (z1 - z0) * (x + 0.5)), a = (-y - 0.5) * 2 * down, o = out - (inner ? 0.014 : 0), fall = Math.max(0, Math.abs(a) - 1.5); return [Math.sin(Math.max(-1.5, Math.min(1.5, a))) * (q.w + o), q.y - sy + Math.cos(Math.max(-1.5, Math.min(1.5, a))) * (q.h + o) - fall * 0.4, z0 + (z1 - z0) * (x + 0.5)]; }); };
  b.part('seat', over(-0.5, 0.36, 0.05, t.long ? 2.5 : 1.95), { v: 0.08, top: 0.14, c: (f) => (f.z > 0.3 || f.z < -0.44 || f.y < (t.long ? -0.66 : -0.46) ? t.trim : t.rug) });
  b.part('seat', over(-0.3, 0.24, 0.078, 1.5, 3), leather);
  b.part('seat', loft([{ y: -0.08, rx: 0.17, rz: 0.27, z: -0.02, sq: 0.35 }, { y: 0.03, rx: 0.17, rz: 0.26, z: -0.02, sq: 0.35 }, { y: 0.06, rx: 0.12, rz: 0.19, z: -0.02, sq: 0.3 }], { n: 10 }), leather);
  b.part('seat', xf(loft([{ y: -0.1, rx: 0.18, rz: 0.045, sq: 0.4 }, { y: 0.06, rx: 0.17, rz: 0.04, sq: 0.4 }, { y: 0.13, rx: 0.09, rz: 0.026 }], { n: 9 }), { p: [0, 0.05, -0.27], r: [-0.4, 0, 0] }), leather);
  b.part('seat', xf(loft([{ y: -0.1, rx: 0.12, rz: 0.045, sq: 0.4 }, { y: 0.07, rx: 0.08, rz: 0.036 }, { y: 0.13, rx: 0.034, rz: 0.03 }], { n: 8 }), { p: [0, 0.03, 0.23], r: [0.34, 0, 0] }), leather);
  const g = ribAt(sz + 0.1), ringed = (k: number, z: number): V3[] => Array.from({ length: 9 }, (_, i) => { const a = -Math.PI * 0.5 - (i / 8) * Math.PI; const out = 0.015 + k * Math.cos(a) ** 2; return [Math.cos(a) * (g.w + out), g.y - sy + Math.sin(a) * (g.h + out), z] as V3; });
  // Girth, all the way under.
  b.part('seat', tube(ringed(0.085, 0.1), Array.from({ length: 9 }, () => 0.028), 4, 0.5), dark); b.part('seat', tube(ringed(0.085, 0.1).map(([x, y, z]) => [-x, y, z] as V3), Array.from({ length: 9 }, () => 0.028), 4, 0.5), dark);
  for (const s of [-1, 1]) {
    const n = s < 0 ? 'stirR' : 'stirL', foot: V3 = [s * (SEAT.out - 0.3), SEAT.cushion - SEAT.drop + 0.08, SEAT.ahead - 0.08];
    b.part(n, tube([[0, 0, 0], [foot[0] * 0.8, foot[1] * 0.45, foot[2] * 0.5], [foot[0], foot[1] + 0.15, foot[2]]], [0.026, 0.024, 0.022], 4, 0.45), dark);
    b.part(n, xf(join(tube([[0, 0.16, 0], [0.06, 0.1, 0], [0.07, 0, 0]], [0.013, 0.014, 0.014], 4), tube([[0, 0.16, 0], [-0.06, 0.1, 0], [-0.07, 0, 0]], [0.013, 0.014, 0.014], 4), xf(block(0.155, 0.02, 0.1, { bev: 0.006 }), { p: [0, -0.01, 0] })), { p: foot }), metal);
    // Breast strap, from the saddle round the shoulder.
    b.part('root', tube([[s * 0.33, 1.4, 0.2], [s * 0.3, 1.32, 0.5], [s * 0.17, 1.24, 0.68], [0, 1.2, 0.74]], [0.02, 0.022, 0.022, 0.022], 4, 0.6), dark, hideWeights(b, [['spine', 0.3], ['chest', 0.8]]));
    // Reins, from the bit to the hand on the pommel.
    const hand: V3 = [s * 0.04, sy + 0.2, sz + 0.42], bit: V3 = [s * 0.085 * H, HEAD[0] - 0.17 * H, HEAD[1] + 0.36 * H];
    b.part('root', tube([bit, [s * 0.17, 1.86, 1.12], [s * 0.2, 1.8, 0.8], hand], [0.012, 0.014, 0.014, 0.012], 4, 0.6), dark, hideWeights(b, [['seat', 0.42], ['chest', 0.74], ['head', 1.14]]));
    b.part('head', xf(loft([{ y: -0.01, r: 0.034 }, { y: 0.01, r: 0.034 }], { n: 7 }), { r: [0, 0, Math.PI / 2], p: [bit[0], bit[1] - HEAD[0], bit[2] - HEAD[1]] }), metal);
    b.part('head', tube([[s * 0.09 * H, -0.17 * H, 0.35 * H], [s * 0.115 * H, -0.05 * H, 0.18 * H], [s * 0.125 * H, 0.06 * H, 0.0], [0.03 * s, 0.17 * H, -0.05]], [0.013, 0.013, 0.013, 0.013], 4, 0.6), dark);
  }
  b.part('head', join(...[[0.08, 0.128, -0.02, 0.15], [0.33, 0.085, -0.137, 0.094]].map(([z, w, y, h]) => tube([[-w! * H, y! * H, z! * H], [-w! * 0.72 * H, (y! + h! * 0.78) * H, z! * H], [0, (y! + h!) * H, z! * H], [w! * 0.72 * H, (y! + h! * 0.78) * H, z! * H], [w! * H, y! * H, z! * H]], [0.013, 0.013, 0.013, 0.013, 0.013], 4, 0.6))), dark);
  if (!t.studs) return;
  b.part('head', xf(rock(mulberry32(2), 0.034, { detail: 0, cuts: 0, squash: [1, 1, 0.5] }), { p: [0, 0.135 * H, 0.1 * H] }), metal);
  b.part('root', xf(loft([{ y: -0.014, r: 0.065 }, { y: 0.014, r: 0.055 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [0, 1.2, 0.76] }), metal, hideWeights(b, [['spine', 0.3], ['chest', 0.8]]));
}

const ANIM = laid(hoofAnims({ k: 1.5, crouch: 0.012, thick: 0.3, tall: 1.25 }, { bow: [0.5, 0.35], rears: true, heavy: 1.1, graze: 1.55 }), 0.05, { hdRz: 0.7, chRz: 0.4, hdRx: 0.2 });
const wild = (c: Coat, rim: string): CharacterDefinition => ({ rig: RIG, anim: ANIM, height: 2.35, radius: 0.8, rim, rimStrength: 0.7, muzzle: { bone: 'head', at: [0, -0.1, 0.5] }, glows: [], build(b) { horse(b, c); } });
const ridden = (c: Coat, t: Tack, rim: string): CharacterDefinition => ({ rig: RIG, anim: ANIM, height: 2.35, radius: 0.8, rim, rimStrength: 0.7, muzzle: { bone: 'head', at: [0, -0.1, 0.5] }, glows: [], build(b) { horse(b, c); tack(b, t); } });

export const HORSES: Readonly<Record<string, CharacterDefinition>> = {
  mount_horse_brown: ridden({ back: '#5a3822', flank: '#7e5232', belly: '#96693f', points: '#3b2720', mane: '#2e2020', muzzle: '#5b443a', blaze: '#e9dcc3' }, { rug: '#7a6a4e', trim: '#5c4c36', leather: PAL.leather, dark: PAL.leatherDark, metal: '#8f8a80' }, '#ffe3b8'),
  mount_horse_grey: ridden({ back: '#8d9298', flank: '#b4b8ba', belly: '#d8d8d2', points: '#6a6d74', mane: '#eceae2', muzzle: '#7c7880', dapple: '#cdd0cf', socks: '#e8e6de' }, { rug: PAL.tealDark, trim: PAL.brass, leather: '#6b4630', dark: '#4a3024', metal: PAL.brass, studs: true }, '#e4f0f6'),
  mount_horse_black: ridden({ back: '#1f1d24', flank: '#2f2c35', belly: '#3a3640', points: '#1c1a20', mane: '#17151a', muzzle: '#3c3438', blaze: '#dcd8d2' }, { rug: PAL.crimsonDark, trim: '#d9a441', leather: '#3a2a26', dark: '#241a1a', metal: '#d9a441', long: true, studs: true }, '#d6dcf0'),
  // Nobody's: with nothing on them.
  wild_horse_bay: wild({ back: '#6a3a1e', flank: '#94552a', belly: '#b0713e', points: '#2c1d1a', mane: '#241a1a', muzzle: '#4a342c', blaze: '#efe2c8' }, '#ffe3b8'),
  wild_horse_dun: wild({ back: '#a8844e', flank: '#cfa968', belly: '#e2c890', points: '#4a382c', mane: '#3a2c26', muzzle: '#5e4a3c' }, '#fff0cc'),
  wild_horse_white: wild({ back: '#cfd0cc', flank: '#eeece4', belly: '#faf6ec', points: '#b8b6b4', mane: '#fffaf0', muzzle: '#9c9496' }, '#ffffff'),
  wild_horse_grey: wild({ back: '#7c848e', flank: '#a8b0b6', belly: '#cfd0ce', points: '#545a64', mane: '#e6e4dc', muzzle: '#6c6a72', dapple: '#c6ccce', socks: '#e8e6de' }, '#e4f0f6'),
  wild_horse_black: wild({ back: '#1f1d24', flank: '#35303a', belly: '#443c48', points: '#1c1a20', mane: '#1b181e', muzzle: '#3c3438', socks: '#dcd8d2' }, '#d6dcf0'),
  wild_horse_red: wild({ back: '#8a4420', flank: '#b8622c', belly: '#cf8248', points: '#8a4420', mane: '#ecc88e', muzzle: '#7a5040', blaze: '#f4e8d2', socks: '#f0e4d0' }, '#ffe0b0'),
};
