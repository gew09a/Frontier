import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../../body.ts';
import { birdAnims } from '../../clips/bird.ts';
import { horn, limb } from '../../parts.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import type { ExtraBone } from '../../rig.ts';
import type { FlightStyle } from '../../wings/style.ts';
import { talons, trunkOf, type Coat, type Trunk } from '../dragons/build.ts';
import type { Station } from '../dragons/skin.ts';
import { plumeWing, ruff, tailFan, type PlumeLook } from './plume.ts';

/** The roc, which takes sheep, and has been known to take the shepherd; and the bird that comes after. */

// ── Roc ──
const HEAD: readonly [number, number] = [1.72, 0.74];
const PLAN: BeastPlan = {
  k: 'beast', hips: [1.08, -0.12], spine: [1.12, 0.06], neck: [1.3, 0.42], head: HEAD,
  hind: { x: 0.2, z: 0.0, a: 0.36, b: 0.42, c: 0.24, ball: 0.07, lean: 0.55 }, fore: { x: 0.2, z: 0.16, a: 0.36, b: 0.42, c: 0.24, ball: 0.07, lean: 0.2 },
  flyer: {
    neck: [[1.5, 0.58]], tail: [[1.06, -0.52], [1.03, -0.86], [0.98, -1.4]],
    wing: { at: [0.23, 1.32, 0.24], elbow: [0.56, -0.24], wrist: [0.68, 0.38], fingers: [[1.75, -0.2], [1.62, -0.85], [1.12, -1.22], [0.28, -1.18]], knee: 0.55, feathered: true },
  },
};
const FLIGHT: FlightStyle = {
  rate: 1.15, amp: 0.8, glide: 11, rear: 0.62, heave: 0.12, rise: 0.12, tuck: [0.44, -0.3], dangle: 0.45, centre: [1.15, 0.0],
  fold: { arm: [0.42, -0.1, -0.9], fore: [0.12, 0.2, 0.97], hand: [-0.02, -0.12, -0.99], face: [0.98, 0.16, 0.02], fan: 0.03 }, tail: [0.05, 0.02], whip: 60, girth: [0.12, 0.05],
};
const extras = (h: readonly [number, number], k: number): ExtraBone[] => [
  { name: 'jaw', parent: 'head', pos: [0, h[0] - 0.02 * k, h[1] + 0.1 * k], drive: { k: 'jaw' } }, { name: 'glowM', parent: 'head', pos: [0, h[0], h[1] + 0.4 * k], drive: { k: 'glow' } },
  { name: 'crest', parent: 'head', pos: [0, h[0] + 0.12 * k, h[1] - 0.06 * k], drive: { k: 'ear', side: 1, back: 0.5 } },
];
const RIG = planSpec(PLAN, extras(HEAD, 1));
const BACK: readonly Station[] = [
  { z: -0.72, y: 1.05, w: 0.05, h: 0.045 }, { z: -0.52, y: 1.06, w: 0.13, h: 0.12 }, { z: -0.28, y: 1.075, w: 0.2, h: 0.2 }, { z: -0.02, y: 1.1, w: 0.255, h: 0.27 }, { z: 0.24, y: 1.17, w: 0.275, h: 0.3 }, { z: 0.44, y: 1.29, w: 0.235, h: 0.26 }, { z: 0.56, y: 1.44, w: 0.17, h: 0.195 }, { z: 0.65, y: 1.58, w: 0.14, h: 0.155 }, { z: 0.73, y: 1.7, w: 0.13, h: 0.13 },
];
interface BeakLook { crown: string; cheek: string; beak: Paint; tip: string; eye: string; brow: Paint; k: number; /** How long and how hooked. */ long: number; bare?: string }
/** Skull, beak and scowl of a bird of prey, one unit from nape to tip. */
export function raptorHead(b: Body, o: BeakLook): void {
  const K = o.k, L = o.long, at = (p: V3): V3 => [p[0] * K, p[1] * K, p[2] * K], lie = (rings: Parameters<typeof loft>[0], n: number) => xf(loft(rings.map((q) => ({ ...q, y: q.y * K, rx: (q.rx ?? 0) * K, rz: (q.rz ?? 0) * K, z: -(q.z ?? 0) * K })), { n }), { r: [Math.PI / 2, 0, 0] });
  b.part('head', lie([{ y: -0.12, rx: 0.12, rz: 0.12, z: 0.0 }, { y: 0.0, rx: 0.17, rz: 0.165, z: 0.045 }, { y: 0.14, rx: 0.17, rz: 0.155, z: 0.055 }, { y: 0.26, rx: 0.12, rz: 0.115, z: 0.03 }, { y: 0.31, rx: 0.08, rz: 0.08, z: 0.015 }], 9), { v: 0.09, top: 0.18, c: (f) => (f.ny > 0.25 ? o.crown : o.cheek) });
  // Beak: a bridge, a hook, and the cere where it starts.
  b.part('head', lie([{ y: 0.26, rx: 0.095, rz: 0.1, z: 0.02 }, { y: 0.32, rx: 0.082, rz: 0.092, z: 0.02 }, { y: 0.32 + 0.12 * L, rx: 0.06, rz: 0.08, z: 0.015 }, { y: 0.32 + 0.21 * L, rx: 0.036, rz: 0.066, z: -0.015 }, { y: 0.32 + 0.255 * L, rx: 0.018, rz: 0.055, z: -0.075 }, { y: 0.32 + 0.235 * L, rx: 0.003, rz: 0.012, z: -0.155 }], 7), { v: 0.06, top: 0.2, c: (f) => (f.z > (0.32 + 0.16 * L) * K ? o.tip : (o.beak.c as string)) });
  b.part('jaw', lie([{ y: 0.02, rx: 0.09, rz: 0.03, z: -0.05 }, { y: 0.16, rx: 0.07, rz: 0.032, z: -0.052 }, { y: 0.2 + 0.1 * L, rx: 0.02, rz: 0.018, z: -0.045 }], 7), o.beak); b.part('jaw', xf(block(0.06, 0.014, 0.16, { bev: 0.004 }), { p: at([0, -0.02, 0.1]), s: K }), { c: '#8f3a44', v: 0.05, line: 0 });
  b.sides((d) => {
    const m = (p: ReturnType<typeof horn>) => b.mir(d, p);
    b.part('head', m(xf(rock(mulberry32(3), 0.034, { detail: 0, cuts: 0, rough: 0, squash: [0.6, 1, 1] }), { p: at([0.148, 0.062, 0.17]), s: K })), { c: o.eye, glow: 0.85, v: 0, top: 0, line: 0 }); b.part('head', m(xf(rock(mulberry32(3), 0.015, { detail: 0, cuts: 0, rough: 0, squash: [0.6, 1, 1] }), { p: at([0.17, 0.062, 0.178]), s: K })), { c: '#171216', v: 0, line: 0 });
    // The brow is a roof. It is the whole expression.
    b.part('head', m(horn([at([0.09, 0.08, 0.3]), at([0.16, 0.115, 0.2]), at([0.2, 0.135, 0.06]), at([0.2, 0.15, -0.08])], 0.05 * K, 5)), o.brow);
    b.part('head', m(xf(block(0.012, 0.02, 0.04, { bev: 0.003 }), { p: at([0.078, 0.055, 0.35]), s: K, r: [0.3, -0.25, 0] })), { c: '#3a2a22', v: 0, line: 0 });
  });
}
function legsOf(b: Body, plan: BeastPlan, k: number, trouser: Paint, scale: Paint, claw: Paint): void {
  const l = plan.hind;
  b.sides((_d, n) => {
    b.part(`leg${n}`, loft([{ y: -l.a - 0.1 * k, r: 0.05 * k }, { y: -l.a * 0.8, rx: 0.085 * k, rz: 0.11 * k }, { y: -l.a * 0.3, rx: 0.135 * k, rz: 0.19 * k }, { y: 0.06 * k, rx: 0.13 * k, rz: 0.19 * k }, { y: 0.18 * k, rx: 0.07 * k, rz: 0.1 * k }], { n: 8 }), trouser);
    b.part(`leg${n}`, xf(ruff(8, [0.05 * k, 0.09 * k], -l.a * 0.72, 0.2 * k, 0.05 * k, { drop: 1, out: 0.3 }), {}), trouser);
    b.part(`shin${n}`, limb(l.b, 0.065 * k, 0.038 * k, { bulge: 0.12, n: 6 }), { ...trouser }); b.part(`shin${n}`, xf(ruff(6, [0.04 * k, 0.05 * k], -l.b * 0.45, 0.14 * k, 0.04 * k, { drop: 1, out: 0.3 }), {}), trouser);
    b.part(`foot${n}`, loft([{ y: -l.c, rx: 0.038 * k, rz: 0.044 * k }, { y: -l.c * 0.5, rx: 0.034 * k, rz: 0.038 * k }, { y: 0.03 * k, rx: 0.045 * k, rz: 0.05 * k }], { n: 6 }), scale);
    talons(b, `toe${n}`, 0.95 * k, -l.ball, scale, claw, [-0.55, 0, 0.55]);
  });
}
const breast = (t: Trunk, zs: readonly number[], w: number) => join(...zs.flatMap((z, j) => [-2, -1, 0, 1, 2].map((i) => { const s = t.at(z), a = (i + (j % 2) * 0.5) * 0.42, y = s.y - Math.cos(a) * s.h * (s.d ?? 1) * 0.98, x = Math.sin(a) * s.w * 0.98; return horn([[x, y, z], [x * 1.04, y - 0.035, z - w * 0.9], [x * 1.02, y - 0.015, z - w * 1.9]], w * 0.42, 4); })));

const CLAW: Paint = { c: '#26222a', v: 0.05, top: 0.3 };
export const roc: CharacterDefinition = {
  rig: RIG, size: 1.75, height: 1.98, radius: 0.72, reach: 1.9, rim: '#ffe9c4', rimStrength: 0.85, glows: ['glowM'], muzzle: { bone: 'head', at: [0, 0, 0.45] }, castTint: '#a8d8ff',
  anim: birdAnims({ k: 1.05, crouch: 0.12, tall: 1.1, thick: 0.28, slow: 1.35, neck: { s: 0.16, lift: 0.04 }, stand: 0.42 }, FLIGHT, 0.5),
  build(b) {
    // Storm-brown above, gold about the neck, and a breast barred like a thundercloud.
    const coat: Coat = { back: '#5d4636', flank: '#866650', shade: '#725644', belly: '#d8c39c', scute: '#b0906a', ridge: '#c99a4c', skin: '', edge: '', under: '', eye: '' }, t = trunkOf(b, PLAN, BACK, coat, { n: 10, bands: 2 }), gold: Paint = { v: 0.12, top: 0.22, c: (f) => (f.g % 3 ? '#cf9f50' : '#b07f3a') }, brown: Paint = { v: 0.12, top: 0.2, c: (f) => (f.g % 4 ? '#866650' : '#6a5040') };
    b.part('root', breast(t, [0.42, 0.28, 0.14, 0.0, -0.14], 0.075), { v: 0.1, top: 0.1, c: (f) => (f.g % 3 ? '#e0cda8' : '#a88460') }, t.w);
    // Mane of lances from the crown to the shoulders.
    b.part('chest', xf(join(ruff(11, [0.13, 0.2], 0.12, 0.3, 0.05, { from: -2.4, to: 2.4, drop: 0.85, out: 0.6 }), ruff(9, [0.15, 0.24], -0.02, 0.32, 0.055, { from: -2.2, to: 2.2, drop: 0.9, out: 0.6 })), { r: [0.5, Math.PI, 0], p: [0, 0.04, 0.04] }), gold, t.w);
    raptorHead(b, { k: 1.12, long: 1.15, crown: '#cf9f50', cheek: '#e0c488', beak: { c: '#d9a441', v: 0.06, top: 0.2 }, tip: '#3a3236', eye: '#ffd23d', brow: { c: '#8f6a3a', v: 0.08, top: 0.2 } });
    b.part('crest', join(...[-0.09, -0.045, 0, 0.045, 0.09].map((x, i) => tube([[x, 0.02, 0.03], [x * 1.5, 0.12 - Math.abs(x), -0.12], [x * 2, 0.13 - Math.abs(x) * 1.6 + (i % 2) * 0.03, -0.34 + Math.abs(x)]], [0.03, 0.038, 0.002], 4, 0.4))), { v: 0.1, top: 0.2, c: (f) => (f.z < -0.2 ? '#5d4636' : '#cf9f50') });
    legsOf(b, PLAN, 1.12, brown, { c: '#c99a4c', v: 0.1, top: 0.2 }, CLAW);
    const look: PlumeLook = { quill: '#6d5241', tip: '#3b3038', bar: '#8d6d54', coverts: ['#a98052', '#7d5f49'], under: '#c2a784', arm: brown, thick: [0.11, 0.08, 0.055], flank: [[0.2, 1.3, 0.05], [0.18, 1.16, -0.4]], width: 0.085, count: 9 };
    b.sides((d, n) => plumeWing(b, d, n, PLAN.flyer!, look));
    tailFan(b, ['t0', 't1'], -0.46, 1.05, { count: 9, len: 1.05, spread: 0.5, width: 0.1, quill: '#6d5241', tip: '#3b3038', bar: '#a98052', under: '#c2a784' });
  },
};

// ── Carrion bird ──
const VHEAD: readonly [number, number] = [1.62, 0.98];
const VULT: BeastPlan = {
  k: 'beast', hips: [1.02, -0.1], spine: [1.08, 0.08], neck: [1.3, 0.42], head: VHEAD,
  hind: { x: 0.17, z: 0.0, a: 0.32, b: 0.4, c: 0.26, ball: 0.06, lean: 0.55 }, fore: { x: 0.17, z: 0.16, a: 0.32, b: 0.4, c: 0.26, ball: 0.06, lean: 0.2 },
  flyer: {
    neck: [[1.42, 0.56], [1.52, 0.7], [1.58, 0.84]], tail: [[1.0, -0.46], [0.97, -0.72], [0.93, -1.1]],
    wing: { at: [0.2, 1.3, 0.22], elbow: [0.6, -0.26], wrist: [0.72, 0.36], fingers: [[1.5, -0.1], [1.45, -0.7], [1.05, -1.1], [0.25, -1.1]], knee: 0.55, feathered: true },
  },
};
const VFLY: FlightStyle = { ...FLIGHT, rate: 1.25, glide: 8, rear: 0.7, heave: 0.08, rise: 0.24, centre: [1.08, 0.0] };
const VBACK: readonly Station[] = [{ z: -0.62, y: 1.0, w: 0.05, h: 0.05 }, { z: -0.44, y: 1.0, w: 0.12, h: 0.12 }, { z: -0.2, y: 1.03, w: 0.19, h: 0.21 }, { z: 0.06, y: 1.08, w: 0.225, h: 0.26 }, { z: 0.3, y: 1.18, w: 0.2, h: 0.24 }, { z: 0.44, y: 1.3, w: 0.13, h: 0.15 }];
export const carrionBird: CharacterDefinition = {
  rig: planSpec(VULT, extras(VHEAD, 0.8)), size: 0.92, height: 1.76, radius: 0.62, reach: 1.7, rim: '#ffd8c0', rimStrength: 0.8, glows: ['glowM'], muzzle: { bone: 'head', at: [0, 0, 0.34] }, castTint: '#b6e07a',
  anim: birdAnims({ k: 0.98, crouch: 0.16, tall: 1.04, thick: 0.22, slow: 1.0, neck: { s: 0.75, lift: -0.1 }, stand: 0.3 }, VFLY, 1.1),
  build(b) {
    const coat: Coat = { back: '#3d3a42', flank: '#57505a', shade: '#48434d', belly: '#7a6a66', scute: '#6a5c5a', ridge: '', skin: '', edge: '', under: '', eye: '' }, t = trunkOf(b, VULT, VBACK, coat, { n: 9 }), bare: Paint = { v: 0.1, top: 0.12, c: (f) => (f.g % 5 === 1 ? '#a5524c' : f.g % 5 === 3 ? '#d09a86' : '#c07a6a') }, dark: Paint = { v: 0.13, top: 0.24, c: (f) => (f.g % 4 ? '#57505a' : '#3d3a42') };
    // Neck: bare, because of where it goes. Four links of gristle.
    const j = [VULT.neck, ...VULT.flyer!.neck, VHEAD].map(([y, z]): V3 => [0, y, z]);
    b.part('root', tube([j[0]!, ...j.slice(1)], [0.1, 0.07, 0.062, 0.058, 0.062], 7), bare, (_x, y, z) => { let k = 0, best = 9; j.forEach((p, i) => { const e = Math.hypot(y - p[1], z - p[2]); if (e < best) { best = e; k = i; } }); return [[b.bone(['chest', 'n1', 'n2', 'n3', 'head'][k]!), 0.6], [b.bone(['chest', 'chest', 'n1', 'n2', 'n3'][k]!), 0.4]]; });
    for (const [i, bone] of (['n1', 'n2', 'n3'] as const).entries()) b.part(bone, join(tube([[0, -0.05, 0.03], [0, -0.1 - i * 0.012, 0.05], [0, -0.13 - i * 0.01, 0.02]], [0.03, 0.022, 0.004], 4), horn([[0, 0.05, 0.02], [0.02, 0.1, -0.02], [0.03, 0.13, -0.08]], 0.018, 4)), bare);
    // Ruff like a judge's collar that has been slept in.
    b.part('chest', xf(join(ruff(14, [0.1, 0.17], 0.04, 0.24, 0.05, { drop: 0.5, out: 0.7 }), ruff(12, [0.12, 0.2], -0.03, 0.24, 0.052, { drop: 0.7, out: 0.7 })), { r: [0.72, 0, 0] }), { v: 0.1, top: 0.2, c: (f) => (f.g % 3 ? '#d8cdb8' : '#a99c8c') });
    raptorHead(b, { k: 0.8, long: 1.5, crown: '#a5524c', cheek: '#c98574', beak: { c: '#cbbb9a', v: 0.06, top: 0.2 }, tip: '#4b3f42', eye: '#e8f07a', brow: { c: '#8f4440', v: 0.08, top: 0.16 } });
    b.part('head', join(...[[0.05, 0.12, 0.02], [-0.06, 0.11, -0.03], [0.0, 0.14, -0.06]].map(([x, y, z], i) => tube([[x!, y!, z!], [x! * 1.6, y! + 0.06, z! - 0.05], [x! * 2, y! + 0.05, z! - 0.14 - i * 0.02]], [0.009, 0.01, 0.002], 4))), { c: '#4b3f42', v: 0.1, line: 0.7 });
    b.part('root', breast(t, [0.32, 0.18, 0.04, -0.1], 0.07), dark, t.w);
    legsOf(b, VULT, 0.95, dark, { c: '#b5a48a', v: 0.12, top: 0.2 }, CLAW);
    const look: PlumeLook = { quill: '#4b4650', tip: '#2c2930', bar: '#6b6068', coverts: ['#7d6f6c', '#5c545c'], under: '#8d8078', arm: dark, thick: [0.095, 0.07, 0.048], flank: [[0.18, 1.26, 0.05], [0.16, 1.1, -0.34]], width: 0.1, count: 7 };
    b.sides((d, n) => plumeWing(b, d, n, VULT.flyer!, look));
    tailFan(b, ['t0', 't1'], -0.4, 1.0, { count: 7, len: 0.72, spread: 0.55, width: 0.08, quill: '#4b4650', tip: '#2c2930', under: '#8d8078' });
    // What it had for lunch.
    b.part('toeR', join(tube([[-0.1, -0.03, 0.22], [0.02, 0.0, 0.26], [0.16, -0.03, 0.24]], [0.022, 0.017, 0.022], 6), ...[[-0.1, 0.22], [0.16, 0.24]].map(([x, z]) => xf(rock(mulberry32(2), 0.03, { detail: 0, cuts: 0 }), { p: [x!, -0.03, z!] }))), { c: '#cdbf98', v: 0.1 });
  },
};
