import { block, join, loft, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { PAL } from '../../../materials/palette.ts';
import type { Body, CharacterDefinition } from '../../body.ts';
import { SEAT } from '../../clips/ride.ts';
import { dragonAnims } from '../../clips/dragon.ts';
import { horn } from '../../parts.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import type { FlightStyle } from '../../wings/style.ts';
import { beastLeg } from '../beast-kit.ts';
import { dragonHead, ridge } from './head.ts';
import { along, hide, serpent, type Station } from './skin.ts';
import { skinWing, tailLeaf } from './wing.ts';

/**
 * The riding wyvern. Two legs and two wings, and on the ground it goes on all four of them, wrists
 * down, the long fingers folded up behind the elbows. Whoever rides it looks at its back for hours:
 * so the back has the ridge, the saddle has the work in it, and the tail ends in a rudder.
 */
const HEAD: readonly [number, number] = [2.7, 2.66];
const PLAN: BeastPlan = {
  k: 'beast', hips: [1.6, -1.0], spine: [1.62, -0.35], neck: [1.84, 1.02], head: HEAD,
  hind: { x: 0.31, z: -1.02, a: 0.62, b: 0.64, c: 0.36, ball: 0.1, lean: 0.5 },
  fore: { x: 0.72, z: 0.5, a: 0.72, b: 0.74, c: 0.2, ball: 0.12, lean: 0.1 },
  flyer: {
    neck: [[2.03, 1.42], [2.25, 1.8], [2.47, 2.2]],
    tail: [[1.58, -1.4], [1.55, -1.98], [1.51, -2.56], [1.47, -3.14], [1.43, -3.72], [1.39, -4.3], [1.36, -5.0]],
    wing: { at: [0.33, 1.88, 0.2], elbow: [0.64, -0.32], wrist: [0.9, 0.42], fingers: [[2.62, -0.5], [2.3, -1.55], [1.35, -2.25], [0.3, -2.3]], knee: 0.52, walks: true },
  },
};
const FLIGHT: FlightStyle = {
  rate: 0.92, amp: 0.82, glide: 13, rear: 0.62, heave: 0.16, rise: 0.13, tuck: [0.42, -0.62], dangle: 0.62, centre: [1.72, -0.1],
  fold: { arm: [0.35, 0.3, -0.9], fore: [0.3, -0.5, 0.8], hand: [0.2, 0.52, -0.83], face: [0.94, 0.3, 0.12], fan: 0.03 },
  tail: [-0.1, -0.03, 0.03, 0.06, 0.08, 0.08], whip: 42, girth: [0.28, 0.06],
};
const SEAT_AT = [0, 2.19, 0.78] as const;
const RIG = planSpec(PLAN, [
  { name: 'jaw', parent: 'head', pos: [0, HEAD[0] - 0.05, HEAD[1] + 0.08], drive: { k: 'jaw' } },
  { name: 'glowM', parent: 'head', pos: [0, HEAD[0] - 0.03, HEAD[1] + 0.72], drive: { k: 'glow' } },
  // Where a rider sits; it faces the way the back does.
  { name: 'seat', parent: 'spine', pos: SEAT_AT, drive: { k: 'none' } },
  ...([-1, 1] as const).map((s) => ({ name: s < 0 ? 'stirR' : 'stirL', parent: 'seat', pos: [s * 0.33, SEAT_AT[1] - 0.06, SEAT_AT[2] + 0.1] as const, drive: { k: 'cloth', stiff: 60, lift: 0.02, back: 0, min: -0.5, max: 0.6, side: s * 0.04 } as const })),
]);

const BACK: readonly Station[] = [
  { z: -5.05, y: 1.36, w: 0.015, h: 0.018 }, { z: -4.6, y: 1.38, w: 0.048, h: 0.052 }, { z: -4.0, y: 1.42, w: 0.078, h: 0.088 }, { z: -3.4, y: 1.46, w: 0.108, h: 0.122 }, { z: -2.8, y: 1.5, w: 0.142, h: 0.162 },
  { z: -2.25, y: 1.535, w: 0.185, h: 0.212 }, { z: -1.75, y: 1.565, w: 0.24, h: 0.28 }, { z: -1.35, y: 1.59, w: 0.31, h: 0.355 }, { z: -1.0, y: 1.605, w: 0.355, h: 0.4 }, { z: -0.6, y: 1.62, w: 0.325, h: 0.375, d: 0.95 },
  { z: -0.15, y: 1.65, w: 0.345, h: 0.405, d: 1.05 }, { z: 0.28, y: 1.7, w: 0.385, h: 0.45, d: 1.14 }, { z: 0.68, y: 1.76, w: 0.345, h: 0.42, d: 1.12 }, { z: 1.03, y: 1.86, w: 0.25, h: 0.335, d: 1.05 },
  { z: 1.4, y: 2.035, w: 0.192, h: 0.262 }, { z: 1.78, y: 2.25, w: 0.16, h: 0.218 }, { z: 2.16, y: 2.46, w: 0.142, h: 0.19 }, { z: 2.5, y: 2.625, w: 0.134, h: 0.172 }, { z: 2.74, y: 2.71, w: 0.128, h: 0.15 },
];
const JOINTS = (b: Body) => along(b, [...[5, 4, 3, 2, 1, 0].map((i) => [`t${i}`, ...PLAN.flyer!.tail[i + 1]!] as const), ['hips', -0.02 + 1.6, -1.38], ['spine', 1.63, -0.62], ['chest', 1.84, 1.02], ['n1', 2.03, 1.42], ['n2', 2.25, 1.8], ['n3', 2.47, 2.2], ['head', ...HEAD]]);

interface Coat { back: string; flank: string; shade: string; belly: string; scute: string; ridge: string; skin: string; edge: string; under: string; eye: string }

function wyvernBody(b: Body, c: Coat): void {
  const w = JOINTS(b), N = 10, horny: Paint = { c: (f) => (f.g % 3 ? '#cdb891' : '#a8906c'), v: 0.08, top: 0.18 }, dark: Paint = { c: c.ridge, v: 0.1, top: 0.2 }, claw: Paint = { c: '#2b2528', v: 0.06, top: 0.25 };
  b.part('root', serpent(BACK, N), hide(N, c.back, c.flank, c.belly, { shade: c.shade, at: [0.3, 0.7], v: 0.09, mark: (f, r) => (r > 0.7 ? (Math.floor(f.g / N) % 2 ? c.scute : c.belly) : r > 0.3 && r < 0.5 && Math.floor(f.g / N) % 3 === 0 ? c.back : null) }), w);
  // Belly plates standing off the throat and the breast, each over the next.
  b.part('root', join(...[[1.02, 0.24, 0.35], [1.22, 0.21, 0.3], [1.42, 0.185, 0.27], [1.62, 0.17, 0.24], [1.82, 0.155, 0.222], [2.02, 0.145, 0.205], [2.22, 0.135, 0.192]].map(([z, wd, h]) => {
    const i = BACK.findIndex((s) => s.z > z!), a = BACK[i - 1]!, e = BACK[i]!, t = (z! - a.z) / (e.z - a.z), y = a.y + (e.y - a.y) * t, tilt = Math.atan2(e.y - a.y, e.z - a.z);
    return xf(loft([{ y: -0.1, rx: wd! * 0.8, rz: h! * 1.02, open: 2.05 }, { y: 0.1, rx: wd! * 0.92, rz: h! * 1.13, open: 2.05 }], { n: 5, arc: [2.0, 4.28], thick: 0.02 }), { r: [Math.PI / 2 - tilt, 0, 0], p: [0, y, z!] });
  })), { c: c.scute, v: 0.08, top: 0.1, line: 0.7 }, w);
  // Ridge: low over the pelvis, tall on neck and tail, nothing where the saddle lies.
  const top = (z: number): number => { const i = Math.max(1, BACK.findIndex((s) => s.z > z)), a = BACK[i - 1]!, e = BACK[i]!, t = (z - a.z) / (e.z - a.z); return a.y + (e.y - a.y) * t + (a.h + (e.h - a.h) * t) * 0.93; };
  b.part('root', ridge([-4.3, -3.95, -3.55, -3.12, -2.68, -2.25, -1.82, -1.4, -1.0, -0.62, -0.27].map((z, i) => [top(z), z, 0.13 + 0.12 * Math.sin((Math.PI * (i + 1)) / 9.5) + (i > 8 ? 0.03 : 0), 0.3 + 0.1 * Math.sin((Math.PI * i) / 10)] as const)), dark, w);
  b.part('root', ridge([1.34, 1.62, 1.9, 2.17, 2.42].map((z, i) => [top(z) - 0.03, z, 0.17 + 0.05 * Math.sin((Math.PI * i) / 4), 0.27] as const)), dark, w);
  // Pairs of short spikes beside it over the hips.
  b.part('root', join(...[-1.5, -1.1, -0.7].flatMap((z) => [-1, 1].map((s) => horn([[s * 0.17, top(z) - 0.06, z], [s * 0.225, top(z) + 0.02, z - 0.1], [s * 0.25, top(z) + 0.05, z - 0.22]], 0.035, 4)))), horny, w);

  dragonHead(b, { k: 0.86, back: c.back, flank: c.flank, belly: c.belly, dark: '#231f26', eye: c.eye, horn: horny, tooth: { c: PAL.cream, v: 0.03, line: 0.5 }, crest: 0.05, hook: 0.07, horns: [
    { path: [[0.12, 0.15, -0.02], [0.2, 0.3, -0.24], [0.26, 0.38, -0.55], [0.23, 0.36, -0.9]], r: 0.075 },
    { path: [[0.17, 0.06, -0.06], [0.29, 0.09, -0.22], [0.35, 0.15, -0.44]], r: 0.05 },
  ] });

  b.sides((d, n) => {
    const thigh: Paint = { c: (f) => (f.nz < -0.2 || f.ny > 0.4 ? c.back : c.flank), v: 0.09, top: 0.18 };
    beastLeg(b, n, false, PLAN.hind, { top: [0.19, 0.31], knee: [0.12, 0.15], hock: [0.066, 0.088], low: [0.064, 0.07], upper: thigh, lower: { c: c.shade, v: 0.08 }, paw: { c: c.shade, v: 0.08 }, foot: [0.24, 0.13, 0.3], rise: 0.2 });
    // Three toes and one behind, with hooks on them.
    b.part(`toe${n}`, join(...[[-0.42, 0.9], [0, 1.1], [0.42, 0.9]].map(([a, l]) => tube([[Math.sin(a!) * 0.05, -0.03, 0.06], [Math.sin(a!) * 0.2 * l!, -0.035, 0.05 + Math.cos(a!) * 0.2 * l!], [Math.sin(a!) * 0.33 * l!, -0.06, 0.05 + Math.cos(a!) * 0.33 * l!]], [0.06, 0.052, 0.04], 5))), { c: c.shade, v: 0.08 });
    b.part(`toe${n}`, join(...[[-0.42, 0.9], [0, 1.1], [0.42, 0.9]].map(([a, l]) => horn([[Math.sin(a!) * 0.32 * l!, -0.05, 0.05 + Math.cos(a!) * 0.32 * l!], [Math.sin(a!) * 0.43 * l!, -0.02, 0.05 + Math.cos(a!) * 0.43 * l!], [Math.sin(a!) * 0.52 * l!, -0.096, 0.05 + Math.cos(a!) * 0.52 * l!]], 0.04, 5)), horn([[0, -0.02, -0.12], [0, 0.0, -0.24], [0, -0.09, -0.32]], 0.036, 5)), claw);
    skinWing(b, d, n, PLAN.flyer!, { skin: c.skin, edge: c.edge, under: c.under, bone: { c: (f) => (f.ny > 0.35 ? c.back : c.shade), v: 0.08, top: 0.16 }, claw, arm: [0.17, 0.125, 0.088], finger: 0.046, flank: [[0.31, 1.86, 0.02], [0.26, 1.74, -1.2]], scallop: 0.2, belly: 0.08 });
    // Shoulder: what lifts all that. Rides half on the arm, half on the ribs.
    const arm = b.bone(`w0${n}`), rib = b.bone('spine');
    b.part('root', b.mir(d, xf(loft([{ y: -0.3, rx: 0.12, rz: 0.2 }, { y: -0.08, rx: 0.17, rz: 0.27 }, { y: 0.14, rx: 0.15, rz: 0.24 }, { y: 0.27, rx: 0.07, rz: 0.12 }], { n: 8 }), { p: [0.33, 1.86, 0.18], r: [0.15, 0, 0.35] })), thigh, (x) => { const t = Math.min(1, Math.max(0, (Math.abs(x) - 0.26) / 0.26)); return [[arm, t * 0.8], [rib, 1 - t * 0.8]]; });
  });
  tailLeaf(b, 't5', 0.12, 0.98, 0.46, { skin: c.skin, under: c.under, spar: dark });
  saddle(b);
}

/** High before and behind, on a fleece over a teal blanket; bags, bedroll, brass where hands and weather get at it. */
function saddle(b: Body): void {
  const leather: Paint = { c: PAL.leather, v: 0.1, top: 0.22 }, dark: Paint = { c: PAL.leatherDark, v: 0.1, top: 0.18 }, brass: Paint = { c: PAL.brass, v: 0.08, top: 0.3 }, wool: Paint = { c: PAL.cream, v: 0.08, top: 0.12 };
  // Pads follow the back they lie on: the sections of the hide itself, a little larger, open below.
  const [, sy, sz] = SEAT_AT, half = (z: number): Station => { const i = Math.max(1, BACK.findIndex((q) => q.z > z)), a = BACK[i - 1]!, e = BACK[i]!, t = (z - a.z) / (e.z - a.z), m = (p: number, q: number) => p + (q - p) * t; return { z, y: m(a.y, e.y), w: m(a.w, e.w), h: m(a.h, e.h) }; };
  const pad = (z0: number, z1: number, r: number, open: number, rows = 5): Poly => {
    const t = xf(loft(Array.from({ length: rows + 1 }, (_, i) => { const q = half(z0 + ((z1 - z0) * i) / rows); return { y: q.z, rx: q.w + r, rz: q.h + r, z: -q.y, open }; }), { n: 10, arc: [open, Math.PI * 2 - open], thick: 0.02 }), { r: [Math.PI / 2, 0, 0] });
    return xf(t, { p: [0, -sy, -sz] });
  };
  b.part('seat', pad(sz - 0.44, sz + 0.3, 0.025, 1.12), { c: (f) => (f.y < -0.36 ? PAL.brass : f.y < -0.3 ? PAL.crimsonDark : PAL.tealDark), v: 0.09, top: 0.18 });
  b.part('seat', pad(sz - 0.33, sz + 0.24, 0.055, 1.62), wool);
  b.part('seat', pad(sz - 0.21, sz + 0.17, 0.085, 1.42, 3), leather);
  // Seat, cantle behind, pommel before.
  b.part('seat', loft([{ y: -0.12, rx: 0.17, rz: 0.27, z: -0.02, sq: 0.35 }, { y: 0.0, rx: 0.18, rz: 0.26, z: -0.02, sq: 0.35 }, { y: 0.035, rx: 0.13, rz: 0.2, z: -0.02, sq: 0.3 }], { n: 10 }), leather);
  b.part('seat', xf(loft([{ y: -0.12, rx: 0.2, rz: 0.05, sq: 0.4 }, { y: 0.06, rx: 0.205, rz: 0.045, sq: 0.4 }, { y: 0.17, rx: 0.15, rz: 0.035, sq: 0.3 }, { y: 0.21, rx: 0.07, rz: 0.02 }], { n: 10 }), { p: [0, 0.04, -0.25], r: [-0.36, 0, 0] }), leather);
  b.part('seat', tube([[-0.21, 0.0, -0.24], [-0.17, 0.15, -0.31], [0, 0.245, -0.35], [0.17, 0.15, -0.31], [0.21, 0.0, -0.24]], [0.016, 0.024, 0.027, 0.024, 0.016], 5), brass);
  b.part('seat', xf(loft([{ y: -0.12, rx: 0.15, rz: 0.05, sq: 0.4 }, { y: 0.06, rx: 0.12, rz: 0.042, sq: 0.4 }, { y: 0.14, rx: 0.05, rz: 0.035 }], { n: 9 }), { p: [0, 0.02, 0.23], r: [0.32, 0, 0] }), leather);
  b.part('seat', xf(loft([{ y: 0.0, r: 0.02 }, { y: 0.06, r: 0.022 }, { y: 0.08, r: 0.045 }, { y: 0.12, r: 0.032 }], { n: 7 }), { p: [0, 0.13, 0.28], r: [0.4, 0, 0] }), brass);
  for (const s of [-1, 1]) {
    const hang = (y: number, z: number, out = 0.1): V3 => { const q = half(sz + z), k = Math.min(0.999, Math.abs(sy + y - q.y) / (q.h + out)); return [s * (q.w + out) * Math.sqrt(1 - k * k), y, z]; };
    // Girth and breast strap.
    b.part('seat', tube([hang(-0.12, -0.05, 0.085), hang(-0.32, -0.05, 0.075), hang(-0.55, -0.05, 0.05), [s * 0.18, -0.86, -0.05], [0, -0.92, -0.05]], [0.034, 0.034, 0.032, 0.032, 0.032], 4, 0.4), dark);
    b.part('seat', tube([hang(-0.18, 0.2, 0.07), hang(-0.36, 0.3, 0.05), [s * 0.2, -0.5, 0.4], [0, -0.57, 0.44]], [0.026, 0.026, 0.026, 0.026], 4, 0.5), dark);
    // Bags behind the leg.
    const at = { p: [s * 0.4, -0.27, -0.34] as V3, r: [0.05, s * -0.06, s * 0.2] as V3 };
    b.part('seat', xf(loft([{ y: -0.17, rx: 0.07, rz: 0.125, sq: 0.6 }, { y: 0.06, rx: 0.085, rz: 0.14, sq: 0.6 }, { y: 0.1, rx: 0.05, rz: 0.1, sq: 0.5 }], { n: 8 }), at), leather);
    b.part('seat', xf(join(loft([{ y: -0.03, rx: 0.094, rz: 0.15, sq: 0.6 }, { y: 0.08, rx: 0.093, rz: 0.148, sq: 0.6 }, { y: 0.125, rx: 0.04, rz: 0.09, sq: 0.5 }], { n: 8 }), xf(block(0.012, 0.09, 0.05), { p: [s * 0.094, -0.06, 0] })), at), dark);
    b.part('seat', xf(xf(block(0.026, 0.045, 0.04, { bev: 0.008 }), { p: [s * 0.1, -0.07, 0] }), at), brass);
    // Stirrup leather and iron, hung where a foot will be.
    const n = s < 0 ? 'stirR' : 'stirL', foot: V3 = [s * (SEAT.out - 0.33), SEAT.cushion - SEAT.drop + 0.06, SEAT.ahead - 0.04];
    b.part(n, tube([[0, 0, 0], [foot[0] * 0.8, foot[1] * 0.45, foot[2] * 0.5], [foot[0], foot[1] + 0.15, foot[2]]], [0.028, 0.026, 0.024], 4, 0.45), dark);
    b.part(n, xf(join(tube([[0, 0.16, 0], [s * 0.065, 0.1, 0], [s * 0.075, 0.0, 0]], [0.014, 0.015, 0.015], 4), tube([[0, 0.16, 0], [s * -0.065, 0.1, 0], [s * -0.075, 0.0, 0]], [0.014, 0.015, 0.015], 4), xf(block(0.165, 0.022, 0.11, { bev: 0.006 }), { p: [0, -0.005, 0] })), { p: foot }), brass);
  }
  // Bedroll across the back of it.
  const roll = { r: [0, 0, Math.PI / 2] as V3, p: [0, 0.055, -0.45] as V3 };
  b.part('seat', xf(loft([{ y: -0.31, r: 0.08 }, { y: -0.29, r: 0.094 }, { y: 0.29, r: 0.094 }, { y: 0.31, r: 0.08 }], { n: 9 }), roll), { c: (f) => (Math.abs(f.x) > 0.27 ? PAL.crimsonDark : PAL.creamShade), v: 0.08, top: 0.14 });
  b.part('seat', join(...[-0.18, 0.18].map((x) => xf(loft([{ y: -0.02 + x, r: 0.102 }, { y: 0.02 + x, r: 0.102 }], { n: 9 }), roll))), dark);
  // Reins: along the neck from the bit to the horn of the saddle, weighted to the neck like the hide.
  const w = JOINTS(b), [hy, hz] = HEAD, K = 0.86;
  for (const s of [-1, 1]) {
    b.part('root', tube([[s * 0.13, hy - 0.05, hz + 0.33 * K], [s * 0.185, hy - 0.06, hz + 0.06], [s * 0.2, 2.5, 2.2], [s * 0.215, 2.32, 1.8], [s * 0.2, 2.24, 1.42], [s * 0.06, 2.3, 1.1]], [0.014, 0.016, 0.016, 0.016, 0.016, 0.014], 4, 0.6), dark, w);
    b.part('head', xf(loft([{ y: -0.012, r: 0.04 }, { y: 0.012, r: 0.04 }], { n: 7 }), { r: [0, 0, Math.PI / 2], p: [s * 0.135, -0.045, 0.33 * K] }), brass);
  }
  // Headstall: over the nose, behind the horns.
  b.part('head', join(...([[0.36, 0.128, 0.098], [0.6, 0.106, 0.084]] as const).map(([z, wd, h]) => xf(loft([{ y: -0.014, rx: wd * K * 1.1, rz: h * K * 1.18, open: 1.0 }, { y: 0.014, rx: wd * K * 1.1, rz: h * K * 1.18, open: 1.0 }], { n: 8, arc: [1.0, 5.28], thick: 0.012 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.02, z * K] })), ...[-1, 1].map((s) => tube([[s * 0.122 * K, 0.0, 0.6 * K], [s * 0.148 * K, 0.0, 0.36 * K]], [0.013, 0.013], 4, 0.6))), dark);
}

const FIT = { k: 1, crouch: 0.25, thick: 0.42, tall: 1.6, slow: 1.15, neck: { s: 0.42, lift: 0.12 } };
const anim = dragonAnims(FIT, FLIGHT);
export const riderWyvern: CharacterDefinition = {
  rig: RIG, anim, height: 3.1, radius: 1.5, rim: '#d7e6ee', rimStrength: 0.75, glows: ['glowM'], muzzle: { bone: 'head', at: [0, -0.05, 0.85] }, reach: 3.2,
  build(b) { wyvernBody(b, { back: '#3f5b60', flank: '#6d8a86', shade: '#567370', belly: '#d2bd93', scute: '#b39d76', ridge: '#a04e35', skin: '#a5553b', edge: '#cf8f58', under: '#b87048', eye: '#ffb43d' }); },
};
