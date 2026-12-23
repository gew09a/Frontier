import type { AnimSet } from '../../animator.ts';
import { poseOf, type PoseSpec } from '../../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../../clip.ts';
import { fitFor, fitKeys, fitPose } from '../../fit.ts';
import type { RigSpec } from '../../rig.ts';
import { deathClip, lootClip } from '../shared.ts';

/** Weapons that arrive before their owner does: spears, slings, everything that is thrown. */

const zero = { t: 0, spRx: 0, chRx: 0, spRy: 0, chRy: 0, hdRx: 0, hdRy: 0, hipY: 0, hipZ: 0, hipRy: 0, fLz: 0, fRz: 0, fLy: 0, fRy: 0, chRz: 0, jaw: 0, rootY: 0, prop: 0 };
const maker = (s: RigSpec) => { const f = fitFor(s); return { f, k: (dur: number, keys: readonly Key[], o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o) }; };

export interface SpearStyle {
  hunch?: number; crouch?: number; slow?: number;
  /** Left arm carries something of its own; the spear is worked with one hand. */
  shield?: boolean;
  /** Throws it instead of shooting with something else: `prop` 0 while the hand is empty. Set for bodies whose spear hangs on a `prop` bone. */
  throws?: boolean;
  sway?: number; flinch?: number; dir?: 'back' | 'front'; thick?: number;
}

export function spearAnims(s: RigSpec, o: SpearStyle = {}): AnimSet {
  const { f, k } = maker(s), slow = o.slow ?? 1, h = o.hunch ?? 0.1, cr = o.crouch ?? 0.1;
  const two = (at: number): PoseSpec => (o.shield ? { lx: 0.26, ly: 0.04, lz: 0.42, lh: 0.25, lp: 0, lr: 0, le: 0.2 } : { two: 1, twoAt: at });
  const wide: PoseSpec = o.shield ? { lx: 0.5, ly: 0.02, lz: 0.14, lh: 0.9, lp: 0, lr: 0, le: 0.4 } : { two: 1, twoAt: 0.12 };
  // Back, straight, and out again before anyone can get hold of the shaft.
  const thrust = (y: number, p: number): Clip => k(700 * slow, [zero,
    { t: 0.17, e: 'out', spRy: -0.2, chRy: -0.44, hipZ: -0.12, hipY: -0.04, hdRy: 0.6, spRx: 0.02, rx: -0.4, ry: y + 0.02, rz: -0.24, rh: 0.42, rp: p, rr: 0, re: 0.8, ...two(0.62) },
    { t: C, e: 'in3', spRy: 0.18, chRy: 0.3, hipZ: 0.26, hipY: -0.14, fLz: 0.4, fRz: -0.16, hdRy: -0.36, spRx: 0.2, jaw: 0.6, rx: -0.12, ry: y, rz: 0.58, rh: -0.1, rp: p * 0.6, rr: 0, re: 0.3, ...wide },
    { t: 0.44, e: 'out', hipZ: 0.24, rz: 0.52 }, { t: 0.6, spRy: -0.05, chRy: -0.1, hipZ: 0.08, hipY: -0.06, fLz: 0.24, hdRy: 0.14, spRx: 0.08, jaw: 0, rx: -0.34, ry: y, rz: 0.02, rh: 0.3, rp: p, rr: 0, re: 0.6, ...two(0.5) },
  ], { out: 0.64 });
  // The other end, across the ear, and the point comes round behind it.
  const sweep = k(860 * slow, [zero,
    { t: 0.17, e: 'out', spRy: -0.28, chRy: -0.62, hipZ: -0.06, hdRy: 0.8, spRx: 0.04, rx: -0.6, ry: 0.22, rz: -0.02, rh: -1.3, rp: -0.35, rr: 0, re: 0.9, ...(o.shield ? two(0) : { two: 1, twoAt: 0.42 }) },
    { t: C, e: 'in3', spRy: 0.16, chRy: 0.36, hipZ: 0.18, hipY: -0.1, fRz: 0.3, hdRy: -0.4, spRx: 0.14, jaw: 0.6, rx: -0.12, ry: 0.06, rz: 0.52, rh: 0.1, rp: 0.0, rr: 0, re: 0.5, ...wide },
    { t: 0.48, e: 'out', spRy: 0.32, chRy: 0.66, hipZ: 0.18, hipY: -0.09, fRz: 0.3, hdRy: -0.8, rx: 0.16, ry: 0.02, rz: 0.42, rh: 1.3, rp: 0.05, rr: 0, re: 0.5, ...wide },
    { t: 0.62, spRy: 0.3, chRy: 0.6, hipZ: 0.15, fRz: 0.26, hdRy: -0.74, rx: 0.15, ry: 0.02, rz: 0.4, rh: 1.36, rp: 0.05, rr: 0, re: 0.5, ...wide },
  ], { out: 0.64, entry: C - 0.14 });
  const coil = { spRy: -0.3, chRy: -0.62, hipY: -0.2, hipZ: -0.14, hdRy: 0.86, spRx: 0.14, rx: -0.5, ry: 0.12, rz: -0.22, rh: 0.6, rp: -0.1, rr: 0, re: 0.9, ...two(0.62) };
  const sweepCast = k(1400, [zero, { t: 0.35, e: 'out', spRy: -0.26, chRy: -0.6, hdRy: 0.8, rx: -0.62, ry: 0.2, rz: 0.0, rh: -1.1, rp: -0.3, rr: 0, re: 0.9, ...(o.shield ? two(0) : { two: 1, twoAt: 0.42 }) }, { t: 0.94, spRy: -0.34, chRy: -0.74, hipY: -0.12, hdRy: 1, rx: -0.66, ry: 0.2, rz: -0.04, rh: -1.6, rp: -0.3, rr: 0, re: 0.9, ...(o.shield ? two(0) : { two: 1, twoAt: 0.42 }) }, { t: 1, e: 'in', chRy: -0.5 }]);
  const lungeCast = k(1000, [zero, { t: 0.35, e: 'out', ...coil }, { t: 0.92, ...coil, hipY: -0.25, hipZ: -0.2 }, { t: 1, e: 'in', ...coil, hipZ: -0.08 }]);
  const lunge = k(760 * slow, [zero, { t: 0.16, e: 'out', ...coil }, { t: C, e: 'in3', spRy: 0.2, chRy: 0.34, hipZ: 0.34, hipY: -0.28, fLz: 0.66, fRz: -0.36, hdRy: -0.4, spRx: 0.3, hdRx: -0.24, jaw: 0.8, rx: -0.1, ry: 0.06, rz: 0.6, rh: -0.12, rp: 0.0, rr: 0, re: 0.3, ...wide }, { t: 0.62, hipZ: 0.32, hipY: -0.26, fLz: 0.62, fRz: -0.34, spRx: 0.26, hdRx: -0.2 }], { out: 0.66, entry: C - 0.1 });
  const high = { spRx: -0.3, chRx: -0.16, hipY: 0.05, hdRx: 0.2, rx: -0.16, ry: 0.72, rz: 0.12, rh: 0, rp: 0.9, rr: 0, re: 0.9, ...(o.shield ? two(0) : { two: 1, twoAt: 0.3 }) };
  const slam = k(900 * slow, [zero, { t: 0.17, e: 'out', ...high, fLy: 0.16 }, { t: C, e: 'in3', spRx: 0.42, chRx: 0.14, hipY: -0.3, hipZ: 0.14, hdRx: -0.4, fLy: 0, fLz: 0.3, jaw: 0.8, rx: -0.08, ry: -0.06, rz: 0.46, rh: 0, rp: 1.1, rr: 0, re: 0.6, ...(o.shield ? two(0) : { two: 1, twoAt: 0.26 }) }, { t: 0.62, spRx: 0.38, hipY: -0.27, hipZ: 0.13, hdRx: -0.36, fLz: 0.28, rx: -0.08, ry: -0.04, rz: 0.45, rh: 0, rp: 1.1, rr: 0, re: 0.6, ...(o.shield ? two(0) : { two: 1, twoAt: 0.26 }) }], { out: 0.66, entry: C - 0.1 });
  const slamCast = k(1500, [zero, { t: 0.5, e: 'out', ...high }, { t: 0.94, ...high, ry: 0.78, spRx: -0.36 }, { t: 1, e: 'in', ...high, spRx: -0.2 }]);
  const cocked = { spRy: -0.28, chRy: -0.62, spRx: -0.14, chRx: -0.06, hipZ: -0.12, hdRy: 0.82, fLz: 0.24, rx: -0.44, ry: 0.52, rz: -0.26, rh: 0.75, rp: -0.12, rr: 0, re: 1, two: 0, lx: 0.24, ly: 0.32, lz: 0.5, lh: 0, lp: -0.3, lr: 0, le: 0.4 };
  const loosed = { spRy: 0.24, chRy: 0.5, spRx: 0.32, hipZ: 0.24, hipY: -0.12, fLz: 0.4, hdRy: -0.56, hdRx: -0.16, jaw: 0.6, rx: 0.0, ry: 0.2, rz: 0.6, rh: 0, rp: 0.2, rr: 0, re: 0.4, two: 0, lx: 0.5, ly: 0.0, lz: -0.1, lh: 0.4, lp: 0, lr: 0, le: 0.5 };
  const gone = o.throws ? -1 : 0;
  const throwCast = k(1200, [{ ...zero, prop: 0 }, { t: 0.4, e: 'out', ...cocked }, { t: 0.94, ...cocked, chRy: -0.7, rz: -0.32 }, { t: 1, e: 'in', ...cocked, chRy: -0.5 }]);
  const hurl = k(720 * slow, [zero, { t: 0.17, e: 'out', ...cocked, prop: 0 }, { t: C - 0.01, e: 'in3', ...loosed, prop: 0 }, { t: C, e: 'lin', prop: gone }, { t: 0.5, e: 'out', ...loosed, chRy: 0.62, ry: -0.06, rz: 0.44, rp: 0.6, prop: gone }, { t: 0.8, prop: gone }, { t: 0.86, prop: 0 }], { out: 0.62, entry: C - 0.13 });
  const up = { spRx: -0.14, chRx: -0.18, hdRx: -0.26, hipY: 0.03, jaw: 1, rx: -0.5, ry: 0.6, rz: 0.14, rh: 0, rp: -1.45, rr: 0, re: 0.6, two: 0, lx: 0.56, ly: 0.3, lz: 0.2, lh: 0.4, lp: -0.6, lr: 0, le: 0.6 };
  const shout = k(850, [zero, { t: 0.15, e: 'out', spRx: 0.12, hipY: -0.08, rx: -0.42, ry: 0.1, rz: 0.36, rh: 0, rp: -1.4, rr: 0, two: 0 }, { t: C, e: 'back', ...up }, { t: 0.66, ...up }], { out: 0.7, entry: 0.28 });
  const look = k(3000, [zero, { t: 0.2, hdRy: 0.5, chRy: 0.16 }, { t: 0.45, hdRy: 0.5, chRy: 0.16, hdRx: -0.1 }, { t: 0.65, hdRy: -0.5, chRy: -0.16 }, { t: 0.85, hdRy: -0.45, chRy: -0.16 }, { ...zero, t: 1 }], { out: 0.92 });
  const p1 = o.throws ? 1 : 0;
  return {
    relax: poseOf(fitPose(f, { prop: p1, hipRy: -0.06, spRx: h * 0.7, hdRx: -h * 0.5, hipY: -cr * 0.35, fRx: -0.03, fLx: 0.05, fLz: 0.06, fRh: -0.3, fLh: 0.25, rx: -0.46, ry: 0.0, rz: 0.22, rh: -0.1, rp: -1.5, rr: 0, re: 0.2, lx: 0.42, ly: -0.22, lz: 0.14, lh: o.shield ? 0.8 : 0.2, lp: o.shield ? 0 : 0.3, lr: 0, le: 0.2, two: 0, twoAt: 0.5 })),
    ready: poseOf(fitPose(f, { prop: p1, hipY: -cr, hipRy: -0.34, spRx: h, chRy: -0.04, hdRy: 0.34, hdRx: -h, fRx: -0.06, fRz: -0.2, fRh: -0.6, fLx: 0.05, fLz: 0.2, fLh: 0, rx: -0.36, ry: -0.02, rz: 0.0, rh: 0.34, rp: -0.12, rr: 0, re: 0.6, lx: 0.26, ly: 0.02, lz: 0.42, lh: 0.28, lp: 0, lr: 0, le: 0.2, two: o.shield ? 0 : 1, twoAt: 0.52 })),
    run: fitPose(f, { rx: -0.46, ry: 0.04, rz: 0.06, rh: 0.05, rp: -0.35, re: 0.5, two: 0, lx: 0.42, ly: -0.02, lz: 0.2, le: 0.4 }),
    gait: { stride: 1.06, lift: 1, bob: 0.06, lean: 0.28, twist: 0.32, sway: o.sway ?? 1, swingR: 0.12, swingL: o.shield ? 0.12 : 0.28, swingUp: 0.4 },
    clips: { attack: [thrust(0.08, -0.06), thrust(-0.08, 0.1)], swing: [sweep], slam: [slam], nova: [slam], bash: [sweep], dash: [lunge], throw: [hurl], shoot: [hurl], shout: [shout], bless: [shout], loot: [lootClip(f)] },
    casts: { swing: sweepCast, slam: slamCast, nova: slamCast, dash: lungeCast, throw: throwCast, shoot: throwCast, channel: throwCast, shout: slamCast },
    death: deathClip(f, { dir: o.dir ?? 'back', thick: o.thick ?? 0.2, twist: 0.3, dur: 880 * slow }),
    idle: { breath: 1, rate: 1.8 / slow, sway: 1 }, flinch: o.flinch ?? 0.9, fidgets: { clips: [look], every: 7 },
  };
}

/** Sling: the strap lies along the grip, the stone rides at its end on the `prop` bone. Round twice, and let go. */
export function slingAnims(s: RigSpec, o: { hunch?: number } = {}): AnimSet {
  const { f, k } = maker(s), h = o.hunch ?? 0.1, off: PoseSpec = { lx: 0.24, ly: 0.1, lz: 0.46, lh: 0, lp: -0.2, lr: 0, le: 0.4 };
  const turns = (from: number, to: number, a0: number, n: number): Key[] => Array.from({ length: n * 4 + 1 }, (_, i) => { const u = i / (n * 4), a = u * n * Math.PI * 2; return { t: from + (to - from) * u ** 0.8, e: 'lin' as const, rx: -0.34 - Math.cos(a) * 0.05, ry: 0.62 + Math.sin(a * 0.5) * 0.02, rz: 0.02 + Math.sin(a) * 0.08, rh: a0 - a, rp: 0.06, rr: 0, re: 0.9 }; });
  const cast = k(1300, [{ ...zero, ...off, rx: -0.4, ry: -0.1, rz: 0.2, rh: 0, rp: 1.2, rr: 0, re: 0.3 }, ...turns(0.16, 1, 0, 4), { t: 0.17, spRx: -0.06, chRx: -0.04, chRy: -0.2, hdRy: 0.24, ...off }, { t: 1, spRx: -0.12, chRx: -0.08, chRy: -0.36, hdRy: 0.4, hipZ: -0.06, ...off }]);
  const loose = k(640, [zero, { t: 0.14, e: 'out', chRy: -0.5, spRx: -0.12, hipZ: -0.08, hdRy: 0.5, rx: -0.5, ry: 0.62, rz: -0.14, rh: 2.6, rp: 0.1, rr: 0, re: 1, ...off }, { t: C, e: 'in3', chRy: 0.4, spRx: 0.28, hipZ: 0.2, hipY: -0.1, fLz: 0.3, hdRy: -0.42, rx: -0.1, ry: 0.34, rz: 0.58, rh: 0.1, rp: -0.1, rr: 0, re: 0.4, prop: 0, lx: 0.5, ly: 0, lz: 0, lh: 0.4, lp: 0, le: 0.5 }, { t: C + 0.01, e: 'lin', prop: -1 }, { t: 0.52, e: 'out', chRy: 0.56, spRx: 0.32, hipZ: 0.2, hipY: -0.1, fLz: 0.3, hdRy: -0.56, rx: 0.14, ry: -0.04, rz: 0.44, rh: -0.6, rp: 0.7, rr: 0, re: 0.4, prop: -1 }, { t: 0.8, prop: -1 }, { t: 0.88, prop: 0 }], { out: 0.62, entry: C - 0.13 });
  // Too close to throw: the loaded sling is also a flail.
  const flail = (d: 1 | -1): Clip => k(680, [zero, { t: 0.17, e: 'out', chRy: -0.5 * d, spRx: -0.1, hdRy: 0.5 * d, hipZ: -0.06, rx: d > 0 ? -0.54 : 0.2, ry: 0.5, rz: d > 0 ? -0.06 : 0.34, rh: d > 0 ? -0.6 : 1.8, rp: -1.5, rr: 0, re: 0.9, ...off }, { t: C, e: 'in3', chRy: 0.36 * d, spRx: 0.22, hipZ: 0.18, hipY: -0.08, fLz: 0.24, hdRy: -0.36 * d, rx: -0.08, ry: 0.12, rz: 0.56, rh: 0.1 * d, rp: 0.1, rr: 0, re: 0.4, ...off, lx: 0.5, lz: 0.1 }, { t: 0.5, e: 'out', chRy: 0.56 * d, spRx: 0.2, hipZ: 0.17, fLz: 0.24, hdRy: -0.54 * d, rx: d > 0 ? 0.2 : -0.5, ry: -0.1, rz: 0.36, rh: 1.1 * d, rp: 0.6, rr: 0, re: 0.4 }], { out: 0.6 });
  const jeer = k(900, [zero, { t: 0.16, e: 'out', spRx: 0.1, ...off }, { t: C, e: 'back', spRx: -0.2, hdRx: -0.2, jaw: 0.8, rx: -0.46, ry: 0.3, rz: 0.3, rh: 0, rp: -1, rr: 0, re: 0.6, lx: 0.3, ly: 0.62, lz: 0.3, lh: 0, lp: -1.5, lr: 0, le: 0.6 }, { t: 0.7, spRx: -0.16, hdRx: -0.16 }], { out: 0.72, entry: 0.28 });
  return {
    relax: poseOf(fitPose(f, { prop: 1, spRx: h * 0.7, hdRx: -h * 0.4, fRx: -0.03, fLx: 0.05, fLz: 0.05, fRh: -0.3, fLh: 0.25, rx: -0.42, ry: -0.18, rz: 0.12, rh: 0, rp: 1.45, rr: 0, re: 0.15, lx: 0.42, ly: -0.22, lz: 0.14, lh: 0.2, lp: 0.3, lr: 0, le: 0.2 })),
    ready: poseOf(fitPose(f, { prop: 1, hipY: -0.1, hipRy: -0.3, spRx: h, hdRy: 0.28, hdRx: -h, fRx: -0.06, fRz: -0.2, fRh: -0.5, fLx: 0.05, fLz: 0.18, rx: -0.44, ry: 0.06, rz: 0.12, rh: 0.1, rp: 1.3, rr: 0, re: 0.6, ...off })),
    run: fitPose(f, { rx: -0.46, ry: -0.04, rz: 0.04, rp: 1.0, re: 0.5, lx: 0.42, ly: -0.06, lz: 0.14, le: 0.4 }),
    gait: { stride: 1.04, lift: 1.05, bob: 0.06, lean: 0.28, twist: 0.34, sway: 1.1, swingR: 0.16, swingL: 0.28, swingUp: 0.4 },
    clips: { attack: [flail(1), flail(-1)], swing: [flail(1)], bash: [flail(-1)], slam: [flail(1)], throw: [loose], shoot: [loose], shout: [jeer], bless: [jeer], nova: [jeer], dash: [flail(1)], loot: [lootClip(f)] },
    casts: { throw: cast, shoot: cast, channel: cast, swing: cast, slam: cast },
    death: deathClip(f, { dir: 'back', thick: 0.18, twist: -0.3, dur: 820 }), idle: { breath: 1, rate: 2, sway: 1.3 }, flinch: 1.1,
  };
}
