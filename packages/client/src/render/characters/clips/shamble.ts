import type { AnimSet } from '../animator.ts';
import { poseOf, type PoseSpec } from '../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../clip.ts';
import { fitFor, fitKeys, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';
import { deathClip } from './shared.ts';

/** The dead with nothing in their hands but hands: those who drag themselves along, and those who run. */

const zero = { t: 0, rootY: 0, rootZ: 0, spRx: 0, spRy: 0, chRx: 0, chRy: 0, chRz: 0, hdRx: 0, hdRy: 0, hdRz: 0, hipY: 0, hipZ: 0, hipRx: 0, fRz: 0, fLz: 0, jaw: 0, squash: 0 };
type Hand = readonly [x: number, y: number, z: number, pitch: number, lift: number];
/** The same hand on either side: x counts outward. */
const hand = (d: 1 | -1, [x, y, z, p, e]: Hand): PoseSpec => (d > 0 ? { rx: -x, ry: y, rz: z, rp: p, re: e } : { lx: x, ly: y, lz: z, lp: p, le: e });
const both = (h: Hand): PoseSpec => ({ ...hand(1, h), ...hand(-1, h) });

export interface ShambleStyle { sp: number; ch: number; hd: number; /** Head hanging to one side. */ loll: number; /** 1 a grown man … 2 a hulk. */ heavy: number; crouch?: number; thick?: number }
/** Slow, crooked, and hard to stop: every blow is the whole body falling on somebody. */
export function shambleAnims(s: RigSpec, o: ShambleStyle): AnimSet {
  const f = fitFor(s), slow = 0.75 + 0.25 * o.heavy;
  const k = (dur: number, keys: readonly Key[], q?: Parameters<typeof clip>[2]): Clip => clip(dur * slow, fitKeys(f, keys), q);
  const club = (d: 1 | -1): Clip => k(900, [zero,
    { t: 0.18, e: 'out', spRx: -0.22, spRy: -0.18 * d, chRy: -0.5 * d, chRz: 0.14 * d, hdRy: 0.4 * d, hipZ: -0.08, hipY: 0.02, jaw: 0.4, ...hand(d, [0.46, 0.56, -0.02, -1.9, 0.8]), ...hand(-d as 1 | -1, [0.4, -0.12, 0.38, 0, 0.3]) },
    { t: C, e: 'in3', spRx: 0.42, spRy: 0.14 * d, chRy: 0.4 * d, chRz: -0.1 * d, hdRy: -0.3 * d, hdRx: -0.3, hipZ: 0.2, hipY: -0.12, ...(d > 0 ? { fRz: 0.3 } : { fLz: 0.3 }), jaw: 0.8, ...hand(d, [0.08, -0.1, 0.56, 0.5, 0.4]), ...hand(-d as 1 | -1, [0.46, -0.2, 0.0, 0.3, 0.4]) },
    { t: 0.5, e: 'out', spRx: 0.5, spRy: 0.2 * d, chRy: 0.6 * d, hdRy: -0.4 * d, hdRx: -0.3, hipZ: 0.22, hipY: -0.15, ...(d > 0 ? { fRz: 0.3 } : { fLz: 0.3 }), jaw: 0.4, ...hand(d, [-0.16, -0.36, 0.4, 0.8, 0.3]) },
    { t: 0.66, spRx: 0.32, chRy: 0.4 * d, hipZ: 0.14, hipY: -0.1, ...(d > 0 ? { fRz: 0.22 } : { fLz: 0.22 }), jaw: 0.15, ...hand(d, [-0.12, -0.38, 0.36, 0.8, 0.3]) },
  ], { out: 0.68 });
  const high: Key = { t: 0, spRx: -0.34, chRx: -0.2, hdRx: 0.16, hipY: 0.04, hipZ: -0.1, jaw: 0.7, ...both([0.3, 0.66, 0.04, -2.2, 0.85]) };
  const low: Key = { t: 0, spRx: 0.52, chRx: 0.24, hdRx: -0.46, hipY: -0.24, hipZ: 0.2, fLz: 0.24, jaw: 0.9, ...both([0.16, -0.24, 0.54, 0.6, 0.35]) };
  const slam = k(1100, [zero, { ...high, t: 0.18, e: 'out' }, { ...low, t: C, e: 'in3' }, { ...low, t: 0.64, hipY: -0.2, jaw: 0.3 }], { out: 0.68, entry: C - 0.09 });
  const slamCast = k(1500, [zero, { t: 0.15, e: 'out', spRx: 0.16, hipY: -0.12, hdRx: 0.1 }, { ...high, t: 0.55, spRx: -0.26 }, { ...high, t: 0.94 }, { ...high, t: 1, e: 'in', spRx: -0.2 }]);
  const wide = k(1000, [zero,
    { t: 0.17, e: 'out', spRy: -0.3, chRy: -0.62, spRx: 0.05, hdRy: 0.6, hipY: -0.08, jaw: 0.4, ...hand(1, [0.62, 0.16, -0.1, -0.4, 0.7]), ...hand(-1, [0.1, -0.05, 0.46, 0, 0.5]) },
    { t: C, e: 'in3', spRy: 0.2, chRy: 0.4, spRx: 0.24, hdRy: -0.3, hipZ: 0.16, hipY: -0.14, fRz: 0.24, jaw: 0.8, ...hand(1, [0.12, 0.0, 0.58, 0.1, 0.6]), ...hand(-1, [0.56, 0.05, 0.1, 0, 0.6]) },
    { t: 0.52, e: 'out', spRy: 0.34, chRy: 0.78, spRx: 0.2, hdRy: -0.6, hipZ: 0.17, hipY: -0.12, fRz: 0.24, jaw: 0.4, ...hand(1, [-0.4, 0.0, 0.3, 0.2, 0.6]), ...hand(-1, [0.6, 0.1, -0.12, 0, 0.6]) },
  ], { out: 0.64 });
  const rush = k(850, [zero,
    { t: 0.14, e: 'out', hipY: -0.16, spRx: 0.2, ...both([0.42, -0.2, -0.1, 0.5, 0.4]) },
    { t: C, e: 'in', hipY: -0.06, hipZ: 0.26, spRx: 0.46, chRx: 0.14, hdRx: -0.5, fRz: 0.34, fLz: -0.2, jaw: 1, ...both([0.24, 0.12, 0.6, -0.4, 0.5]) },
    { t: 0.62, hipY: -0.1, hipZ: 0.24, spRx: 0.5, chRx: 0.16, hdRx: -0.5, fRz: 0.3, fLz: -0.16, jaw: 0.4, ...both([0.06, 0.02, 0.5, 0.2, 0.5]) },
  ], { out: 0.66 });
  // What it does instead of shouting: everything it drowned in, or died of, comes up again.
  const heave: Key = { t: 0, spRx: -0.3, chRx: -0.26, hdRx: -0.4, hipZ: -0.08, jaw: 0.5, ...both([0.5, -0.06, -0.1, 0.4, 0.5]) };
  const retch: Key = { t: 0, spRx: 0.46, chRx: 0.2, hdRx: -0.36, hipZ: 0.14, hipY: -0.1, jaw: 1, ...both([0.52, -0.1, -0.16, 0.5, 0.6]) };
  const spit = k(850, [zero, { ...heave, t: 0.18, e: 'out' }, { ...retch, t: C, e: 'in' }, { ...retch, t: 0.62, jaw: 0.8 }], { entry: C - 0.12 });
  const spitCast = k(1500, [zero, { t: 0.2, e: 'out', spRx: 0.2, hdRx: 0.2, hipY: -0.06 }, { t: 0.4, spRx: 0.1, hdRx: 0.05 }, { ...heave, t: 0.8 }, { ...heave, t: 1, jaw: 0.8 }]);
  const moan: Key = { t: 0, spRx: -0.16, chRx: -0.16, hdRx: -0.36, hdRz: 0.2, jaw: 0.95, ...both([0.56, 0.12, 0.2, -0.8, 0.5]) };
  const shout = k(1000, [zero, { t: 0.14, e: 'out', spRx: 0.2, hdRx: 0.2 }, { ...moan, t: C, e: 'back' }, { ...moan, t: 0.68, hdRz: -0.2 }], { out: 0.72, entry: 0.3 });
  const moanCast = k(1500, [zero, { t: 0.25, e: 'out', spRx: 0.2, hdRx: 0.24 }, { ...moan, t: 0.6 }, { ...moan, t: 1, hdRz: -0.2 }]);

  const twitch = k(1300, [zero, { t: 0.1, e: 'out', hdRz: -0.5, chRy: 0.12 }, { t: 0.16, e: 'in', hdRz: 0.2 }, { t: 0.3, hdRz: -0.1, hdRy: 0.3 }, { t: 0.36, e: 'out', hdRy: -0.35, chRy: -0.2, jaw: 0.4 }, { t: 0.7, hdRy: -0.3, jaw: 0.1 }, { ...zero, t: 1 }], { out: 0.9 });
  const stare = k(3600, [zero, { t: 0.2, hdRx: 0.4, spRx: 0.08, ...hand(-1, [0.18, 0.02, 0.44, -0.9, 0.3]) }, { t: 0.6, hdRx: 0.44, hdRz: 0.2, spRx: 0.08, ...hand(-1, [0.18, 0.04, 0.44, -0.4, 0.3]) }, { t: 0.8, hdRx: 0.05 }, { ...zero, t: 1 }], { out: 0.85 });
  const bend = -(o.crouch ?? 0.06);
  return {
    relax: poseOf(fitPose(f, { hipY: bend, hipRz: 0.03, spRx: o.sp, chRx: o.ch, hdRx: o.hd, hdRz: o.loll, chRz: 0.06, fRx: -0.04, fLx: 0.06, fRz: 0.08, fLz: -0.06, fRh: -0.35, fLh: 0.5, rx: -0.4, ry: -0.34, rz: 0.2, rp: 0.9, re: 0.15, lx: 0.42, ly: -0.36, lz: 0.08, lp: 0.6, le: 0.1 })),
    ready: poseOf(fitPose(f, { hipY: bend - 0.07, spRx: o.sp + 0.08, chRx: o.ch, hdRx: o.hd - 0.14, hdRz: o.loll * 0.6, hipRy: -0.12, fRx: -0.07, fLx: 0.08, fRz: -0.1, fLz: 0.14, fRh: -0.4, fLh: 0.3, jaw: 0.25, rx: -0.44, ry: -0.06, rz: 0.36, rp: -0.2, re: 0.4, lx: 0.46, ly: 0.04, lz: 0.32, lp: -0.4, le: 0.45 })),
    run: fitPose(f, { rx: -0.4, ry: 0.02, rz: 0.34, rp: -0.3, re: 0.5, lx: 0.44, ly: -0.1, lz: 0.24, lp: 0, le: 0.4 }),
    gait: { stride: 0.86, lift: 0.55, bob: 0.07, lean: 0.24, twist: 0.42, sway: 2.8, swingR: 0.12, swingL: 0.2, swingUp: 0.2 },
    clips: { attack: [club(1), club(-1)], swing: [wide], slam: [slam], bash: [club(-1)], cut: [wide], dash: [rush], shout: [shout], bless: [shout], nova: [slam], throw: [spit], shoot: [spit] },
    casts: { slam: slamCast, nova: slamCast, swing: slamCast, throw: spitCast, shoot: spitCast, shout: moanCast, channel: moanCast, dash: slamCast, bless: moanCast },
    death: deathClip(f, { dir: 'front', thick: o.thick ?? 0.2, twist: 0.35, dur: 900 * slow, weaponFlat: false }),
    idle: { breath: 0.7 * o.heavy, rate: 1.1 / slow, sway: 2.2 },
    flinch: 1.1 / o.heavy, fidgets: { clips: [twitch, stare], every: 6 },
  };
}

/** Down on its toes and knuckles, and over the wall before anybody has said the word. */
export function ghoulAnims(s: RigSpec): AnimSet {
  const f = fitFor(s);
  const k = (dur: number, keys: readonly Key[], q?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), q);
  const rake = (d: 1 | -1): Clip => k(520, [zero,
    { t: 0.15, e: 'out', hipY: -0.08, hipZ: -0.08, spRy: -0.2 * d, chRy: -0.46 * d, spRx: -0.16, hdRy: 0.4 * d, jaw: 0.5, ...hand(d, [0.58, 0.44, -0.12, -1.5, 0.9]), ...hand(-d as 1 | -1, [0.4, -0.16, 0.36, 0.4, 0.4]) },
    { t: C, e: 'in3', hipY: -0.1, hipZ: 0.24, spRy: 0.18 * d, chRy: 0.44 * d, spRx: 0.24, hdRy: -0.3 * d, hdRx: -0.2, ...(d > 0 ? { fRz: 0.34 } : { fLz: 0.34 }), jaw: 0.9, ...hand(d, [0.0, 0.0, 0.6, 0.2, 0.5]), ...hand(-d as 1 | -1, [0.5, 0.1, -0.1, -0.6, 0.7]) },
    { t: 0.48, e: 'out', hipY: -0.12, hipZ: 0.24, spRy: 0.24 * d, chRy: 0.62 * d, spRx: 0.26, hdRy: -0.4 * d, ...(d > 0 ? { fRz: 0.34 } : { fLz: 0.34 }), jaw: 0.4, ...hand(d, [-0.3, -0.24, 0.36, 0.6, 0.4]) },
  ], { out: 0.6 });
  const bite = k(560, [zero,
    { t: 0.16, e: 'out', hipY: -0.12, spRx: -0.24, chRx: -0.1, hdRx: -0.2, jaw: 0.9, ...both([0.5, 0.3, 0.1, -1.2, 0.8]) },
    { t: C, e: 'in3', hipY: -0.06, hipZ: 0.28, spRx: 0.4, chRx: 0.1, hdRx: -0.5, fRz: 0.3, jaw: 1, ...both([0.2, 0.06, 0.52, 0.2, 0.5]) },
    { t: C + 0.06, e: 'in', jaw: 0, hdRz: 0.4 }, { t: 0.54, e: 'out', hipZ: 0.18, spRx: 0.24, hdRx: -0.3, hdRz: -0.5, jaw: 0.05, fRz: 0.26, ...both([0.16, 0.0, 0.44, 0.4, 0.5]) },
  ], { out: 0.62 });
  const leap = k(700, [zero,
    { t: 0.13, e: 'out', hipY: -0.3, spRx: 0.24, hdRx: -0.2, ...both([0.4, -0.3, -0.1, 0.6, 0.4]) },
    { t: C, e: 'in', rootY: 0.3, hipY: 0.02, hipZ: 0.24, spRx: 0.14, chRx: -0.1, hdRx: -0.3, fRz: 0.3, fLz: 0.2, jaw: 1, ...both([0.36, 0.5, 0.42, -0.9, 0.8]) },
    { t: 0.58, e: 'in', rootY: 0, hipY: -0.3, hipZ: 0.24, spRx: 0.46, hdRx: -0.5, fRz: 0.3, fLz: 0.14, jaw: 0.3, squash: -0.1, ...both([0.2, -0.24, 0.52, 0.6, 0.4]) },
  ], { out: 0.72, entry: C - 0.1 });
  const howl: Key = { t: 0, spRx: -0.3, chRx: -0.24, hdRx: -0.5, hipY: 0.02, jaw: 1, ...both([0.6, -0.1, -0.16, 0.2, 0.5]) };
  const shriek = k(900, [zero, { t: 0.14, e: 'out', hipY: -0.14, spRx: 0.24, hdRx: 0.1 }, { ...howl, t: C, e: 'back' }, { ...howl, t: 0.68, hdRz: 0.15 }], { out: 0.72, entry: 0.3 });
  const coil = k(1100, [zero, { t: 0.25, e: 'out', hipY: -0.26, spRx: 0.26, hdRx: -0.3, jaw: 0.4, ...both([0.42, -0.3, 0.1, 0.6, 0.5]) }, { t: 0.7, hipY: -0.32, hipX: 0.04, spRx: 0.3, hdRx: -0.36, jaw: 0.7 }, { t: 0.85, hipX: -0.04 }, { t: 1, hipX: 0, hipY: -0.34, spRx: 0.32, hdRx: -0.36, jaw: 0.8, ...both([0.42, -0.32, -0.06, 0.6, 0.5]) }]);
  const shriekCast = k(1200, [zero, { t: 0.3, e: 'out', hipY: -0.16, spRx: 0.26 }, { ...howl, t: 0.6 }, { ...howl, t: 1, hdRz: 0.15 }]);
  // Something on the ground is worth a second look, and then a third.
  const feed = k(4200, [zero, { t: 0.12, hipY: -0.34, spRx: 0.36, hdRx: 0.1, ...both([0.14, -0.34, 0.44, 0.7, 0.3]) }, ...[0.22, 0.3, 0.38, 0.46, 0.54].map((t, i): Key => ({ t, hipY: -0.34, spRx: 0.36 + (i % 2) * 0.08, hdRx: i % 2 ? 0.24 : 0.02, hdRz: i % 2 ? 0.2 : -0.16, jaw: i % 2 ? 0.7 : 0.1, ...both(i % 2 ? [0.12, -0.3, 0.46, 0.7, 0.3] : [0.14, -0.16, 0.42, 0.2, 0.4]) })), { t: 0.66, hipY: -0.2, spRx: 0.0, hdRx: -0.3, hdRy: 0.6, jaw: 0.1 }, { t: 0.8, hdRy: -0.6, hipY: -0.2, spRx: 0 }, { ...zero, t: 1 }], { out: 0.9 });
  const sniff = k(1500, [zero, { t: 0.2, e: 'out', hdRx: -0.4, hdRy: 0.4, spRx: -0.1 }, { t: 0.32, hdRx: -0.3 }, { t: 0.42, hdRx: -0.42, hdRy: 0.5 }, { t: 0.6, e: 'out', hdRy: -0.5, hdRx: -0.2 }, { ...zero, t: 1 }], { out: 0.9 });
  return {
    relax: poseOf(fitPose(f, { hipY: -0.2, hipRx: 0.1, spRx: 0.5, chRx: 0.2, hdRx: -0.6, fRx: -0.06, fLx: 0.08, fRz: 0.1, fLz: -0.12, fRh: -0.3, fLh: 0.5, rx: -0.42, ry: -0.3, rz: 0.36, rp: 0.7, re: 0.3, lx: 0.44, ly: -0.26, lz: 0.3, lp: 0.5, le: 0.3 })),
    ready: poseOf(fitPose(f, { hipY: -0.26, hipRx: 0.12, spRx: 0.54, chRx: 0.2, hdRx: -0.66, hipRy: -0.18, fRx: -0.1, fLx: 0.1, fRz: -0.16, fLz: 0.16, fRh: -0.4, fLh: 0.4, jaw: 0.3, rx: -0.54, ry: 0.0, rz: 0.36, rp: -0.4, re: 0.7, lx: 0.52, ly: 0.06, lz: 0.4, lp: -0.6, le: 0.7 })),
    run: fitPose(f, { rx: -0.48, ry: -0.14, rz: 0.24, rp: 0.3, re: 0.6, lx: 0.48, ly: -0.14, lz: 0.24, lp: 0.3, le: 0.6, spRx: 0.12 }),
    gait: { stride: 1.2, lift: 1.35, bob: 0.14, lean: 0.36, twist: 0.5, sway: 2, swingR: 0.36, swingL: 0.36, swingUp: 0.4 },
    clips: { attack: [rake(1), rake(-1), bite], swing: [rake(1)], cut: [rake(-1)], slam: [leap], bash: [bite], dash: [leap], shout: [shriek], bless: [shriek], nova: [shriek], throw: [rake(1)], shoot: [rake(-1)] },
    casts: { dash: coil, slam: coil, swing: coil, shout: shriekCast, channel: shriekCast, throw: shriekCast, nova: shriekCast },
    death: deathClip(f, { dir: 'back', thick: 0.14, twist: 0.5, dur: 720, weaponFlat: false }),
    idle: { breath: 2, rate: 3.2, sway: 1.6 }, flinch: 1.5, fidgets: { clips: [feed, sniff], every: 6 },
  };
}
