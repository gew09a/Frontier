import type { ActionKey, AnimSet } from '../animator.ts';
import { poseOf } from '../channels.ts';
import { clip, CONTACT as C, type Clip } from '../clip.ts';
import { fitFor, fitKeys, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';
import { impAnims } from './beast.ts';
import { maulAnims } from './maul.ts';

/** Burrowkin: short legs, long arms, always a little too excited about fire. */

/** The same moves in less time. Contact is timed by the game; this is for everything after it. */
export function hasten(set: AnimSet, k: number): AnimSet {
  const quick = (c: Clip): Clip => ({ ...c, dur: c.dur * k });
  return { ...set, clips: Object.fromEntries(Object.entries(set.clips).map(([a, list]) => [a, list.map(quick)])) as AnimSet['clips'], death: quick(set.death) };
}
type Keys = Parameters<typeof fitKeys>[1];
const TROT: AnimSet['gait'] = { stride: 1.3, lift: 1.7, bob: 0.17, lean: 0.24, twist: 0.4, sway: 2.4, swingR: 0.1, swingL: 0.2, swingUp: 0.4 };

/** What every one of them can do: pull a gob of hot wax off its own head and flick it at you. */
function waxFlick(k: (dur: number, keys: Keys, o?: Parameters<typeof clip>[2]) => Clip): Clip {
  return k(620, [
    { t: 0, spRx: 0, chRy: 0, hdRx: 0, hdRz: 0, hipY: 0, hipZ: 0, jaw: 0 },
    { t: 0.17, e: 'out', two: 0, chRy: 0.3, spRx: -0.06, hdRx: 0.3, hdRz: -0.25, hipY: -0.04, lx: 0.2, ly: 0.56, lz: 0.14, lh: 0, lp: -1.4, lr: 0, le: 0.9 },
    { t: C, e: 'in3', two: 0, chRy: -0.4, spRx: 0.24, hdRx: -0.2, hdRz: 0.1, hipZ: 0.14, jaw: 0.6, lx: 0.1, ly: 0.12, lz: 0.62, lh: 0.2, lp: 0.1, lr: 0, le: 0.4 },
    { t: 0.55, e: 'out', two: 0, chRy: -0.46, spRx: 0.24, hdRx: -0.16, hipZ: 0.14, jaw: 0.3, lx: 0.0, ly: -0.08, lz: 0.56, lh: 0.3, lp: 0.5, lr: 0, le: 0.3 },
  ], { out: 0.6 });
}

export function diggerAnims(s: RigSpec): AnimSet {
  const f = fitFor(s), k = (dur: number, keys: Keys, o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o);
  const base = hasten(maulAnims(s, { sp: 0.36, ch: 0.2, hd: -0.5 }), 0.6), none = { spRx: 0, chRx: 0, chRy: 0, hipY: 0, hdRx: 0, hdRz: 0 };
  // Digging, in the middle of nowhere, out of habit.
  const dig = k(3000, [{ t: 0, ...none, two: 1, twoAt: -0.36 },
    ...[0.1, 0.36, 0.62].flatMap((t) => [
      { t, e: 'out' as const, spRx: -0.2, chRx: -0.12, hipY: 0.02, hdRx: 0.2, rx: -0.1, ry: 0.56, rz: 0.16, rh: 0, rp: -2.0, rr: 0, re: 0.7, two: 1, twoAt: -0.36 },
      { t: t + 0.06, e: 'in3' as const, spRx: 0.36, chRx: 0.16, hipY: -0.14, hdRx: -0.3, rx: -0.06, ry: -0.24, rz: 0.52, rh: 0, rp: 0.62, rr: 0, re: 0.3, two: 1, twoAt: -0.36 },
      { t: t + 0.14, spRx: 0.34, chRx: 0.16, hipY: -0.13, hdRx: -0.3, rx: -0.06, ry: -0.22, rz: 0.5, rh: 0, rp: 0.5, rr: 0, re: 0.3, two: 1, twoAt: -0.36 },
    ])], { out: 0.84 });
  const sniff = k(1700, [{ t: 0, ...none }, { t: 0.2, spRx: -0.12, hdRx: -0.3, hdRz: 0.2 }, { t: 0.32, hdRx: -0.4 }, { t: 0.42, hdRx: -0.28, hdRz: -0.2 }, { t: 0.52, hdRx: -0.4 }, { t: 0.62, hdRx: -0.28 }, { t: 0.72, hdRx: -0.38, hdRz: 0.1 }, { t: 1, ...none }], { out: 0.95 });
  return { ...base, gait: TROT, clips: { ...base.clips, throw: [waxFlick(k)] }, idle: { breath: 1.9, rate: 3.6, sway: 1.9 }, flinch: 1.3, fidgets: { clips: [dig, sniff], every: 5 } };
}

/** The keg: hugged, shaken, lit from its own head, thrown with both arms and no regrets. */
function kegWork(k: (dur: number, keys: Keys, o?: Parameters<typeof clip>[2]) => Clip): { cast: Clip; toss: Clip; rockCast: Clip; rock: Clip } {
  const hug = { rx: -0.2, ry: 0.0, rz: 0.4, rh: 0.7, rp: 0, rr: 0, re: 0.5, lx: 0.2, ly: 0.0, lz: 0.4, lh: -0.7, lp: 0, lr: 0, le: 0.5, two: 0 };
  const lit = { ...hug, rx: -0.18, ry: 0.62, rz: 0.12, rp: -1.3, re: 0.8, lx: 0.18, ly: 0.62, lz: 0.12, lp: -1.3, le: 0.8 };
  const cast = k(1700, [
    { t: 0, prop: 0, spRx: 0.1, chRx: 0, hdRx: 0, hipY: 0, hdRz: 0, jaw: 0, hipX: 0, ...hug, ry: -0.3, ly: -0.3 },
    { t: 0.1, e: 'out', prop: 0.8, spRx: 0.4, chRx: 0.2, hdRx: -0.2, hipY: -0.12, ...hug, ry: -0.3, ly: -0.3 },
    { t: 0.3, prop: 1, spRx: 0.06, chRx: 0.02, hdRx: 0.34, hipY: -0.03, hipX: 0.03, ...hug, ry: 0.22, ly: 0.22, rz: 0.36, lz: 0.36 },
    // Head down to the fuse: the candle does the rest. It giggles.
    { t: 0.42, prop: 1, spRx: 0.12, hdRx: 0.55, hdRz: 0.1, jaw: 0.2, hipX: -0.03, ...hug, ry: 0.24, ly: 0.24, rz: 0.34, lz: 0.34 },
    { t: 0.5, prop: 1, hdRx: 0.45, hdRz: -0.14, jaw: 0.5, hipX: 0.03 }, { t: 0.58, prop: 1, hdRx: 0.4, hdRz: 0.14, jaw: 0.3, hipX: -0.02, ...hug, ry: 0.26, ly: 0.26 },
    { t: 0.8, prop: 1, spRx: -0.26, chRx: -0.2, hdRx: 0.1, hdRz: 0, hipY: 0.03, hipX: 0, jaw: 0.6, ...lit },
    { t: 1, prop: 1, spRx: -0.36, chRx: -0.26, hdRx: 0.16, hipY: -0.05, jaw: 0.8, ...lit, rz: 0.0, lz: 0.0 },
  ]);
  const toss = k(640, [
    { t: 0, prop: 1, spRx: 0, chRx: 0, hdRx: 0, hipY: 0, hipZ: 0, rootY: 0, jaw: 0, two: 0 },
    { t: 0.18, e: 'out', prop: 1, spRx: -0.34, chRx: -0.24, hdRx: 0.1, hipY: -0.08, jaw: 0.6, ...lit },
    { t: C, e: 'in3', prop: 1, spRx: 0.36, chRx: 0.2, hdRx: -0.4, hipY: 0.04, hipZ: 0.16, rootY: 0.1, jaw: 1, ...hug, rx: -0.16, ry: 0.36, rz: 0.56, rp: -0.3, lx: 0.16, ly: 0.36, lz: 0.56, lp: -0.3 },
    { t: C + 0.02, e: 'lin', prop: 0 },
    { t: 0.54, e: 'out', prop: 0, spRx: 0.44, chRx: 0.24, hdRx: -0.55, hipY: -0.1, hipZ: 0.16, rootY: 0, jaw: 0.7, ...hug, rx: -0.3, ry: 0.0, rz: 0.5, lx: 0.3, ly: 0.0, lz: 0.5 },
  ], { out: 0.62, entry: C - 0.13 });
  const back = { lx: 0.4, ly: 0.1, lz: 0.36, lh: 0, lp: -0.5, lr: 0, le: 0.4, two: 0 };
  const rockCast = k(900, [
    { t: 0, prop: 0, spRx: 0.2, chRy: 0, hdRy: 0, hipY: -0.06, rx: -0.3, ry: -0.4, rz: 0.4, rh: 0, rp: 0.6, rr: 0, re: 0.2, ...back },
    { t: 0.3, e: 'out', prop: -0.9, spRx: 0.46, chRy: 0.1, hdRy: 0, hipY: -0.16, rx: -0.2, ry: -0.44, rz: 0.42, rh: 0, rp: 0.6, rr: 0, re: 0.2, ...back },
    { t: 0.75, e: 'out', prop: -1, spRx: -0.16, chRy: -0.5, hdRy: 0.5, hipY: -0.02, rx: -0.5, ry: 0.44, rz: -0.16, rh: 0, rp: -1.7, rr: 0, re: 0.9, ...back },
    { t: 1, prop: -1, spRx: -0.2, chRy: -0.6, hdRy: 0.6, hipY: -0.04, rx: -0.5, ry: 0.46, rz: -0.22, rh: 0, rp: -1.9, rr: 0, re: 0.9, ...back },
  ]);
  const rock = k(520, [
    { t: 0, prop: -1, spRx: 0, chRy: 0, hdRy: 0, hipZ: 0, hipY: 0 },
    { t: 0.17, e: 'out', prop: -1, spRx: -0.16, chRy: -0.6, hdRy: 0.6, rx: -0.5, ry: 0.46, rz: -0.2, rh: 0, rp: -1.9, rr: 0, re: 0.9, ...back },
    { t: C, e: 'in3', prop: -1, spRx: 0.24, chRy: 0.4, hdRy: -0.35, hipZ: 0.16, hipY: -0.06, rx: -0.06, ry: 0.3, rz: 0.6, rh: 0, rp: 0, rr: 0, re: 0.4, ...back },
    { t: C + 0.02, e: 'lin', prop: 0 },
    { t: 0.55, e: 'out', prop: 0, spRx: 0.3, chRy: 0.55, hdRy: -0.5, hipZ: 0.16, hipY: -0.1, rx: 0.16, ry: -0.16, rz: 0.46, rh: 0.4, rp: 0.5, rr: 0, re: 0.3, ...back },
  ], { out: 0.6, entry: C - 0.12 });
  return { cast, toss, rockCast, rock };
}
const kegClips = (w: ReturnType<typeof kegWork>): Partial<Record<ActionKey, readonly Clip[]>> => ({ 'throw:fire': [w.toss], 'throw:physical': [w.rock] });
const kegCasts = (w: ReturnType<typeof kegWork>): Readonly<Record<string, Clip>> => ({ throw: w.cast, 'throw:physical': w.rockCast });

export function tosserAnims(s: RigSpec): AnimSet {
  const f = fitFor(s), k = (dur: number, keys: Keys, o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o), base = impAnims(s), w = kegWork(k);
  const none = { hipY: 0, hipX: 0, hdRz: 0, hdRx: 0, jaw: 0, spRx: 0 };
  // Rubbing its hands. Never a good sign.
  const glee = k(1800, [{ t: 0, ...none }, ...[0.14, 0.24, 0.34, 0.44, 0.54, 0.64, 0.74].map((t, i) => ({ t, hipY: -0.03 + (i % 2) * 0.03, hipX: 0, hdRz: i % 2 ? 0.16 : -0.16, hdRx: 0.1, jaw: 0.2 + (i % 2) * 0.3, spRx: 0.1, rx: -0.06, ry: 0.02 + (i % 2) * 0.05, rz: 0.4, re: 0.4, rp: 0, lx: 0.06, ly: 0.07 - (i % 2) * 0.05, lz: 0.42, le: 0.4, lp: 0 })), { t: 1, ...none }], { out: 0.9 });
  return {
    ...base, gait: { ...TROT, swingR: 0.18, swingL: 0.18 },
    relax: poseOf(fitPose(f, { hipY: -0.08, spRx: 0.32, chRx: 0.18, hdRx: -0.44, fRx: -0.04, fLx: 0.04, fRh: -0.4, fLh: 0.4, rx: -0.4, ry: -0.2, rz: 0.26, rp: 0.3, re: 0.3, lx: 0.4, ly: -0.2, lz: 0.26, lp: 0.3, le: 0.3 })),
    clips: { ...base.clips, throw: [w.rock], ...kegClips(w) }, casts: kegCasts(w), idle: { breath: 2, rate: 4.2, sway: 2.2 }, flinch: 1.4, fidgets: { clips: [glee], every: 4 },
  };
}

export function chandlerAnims(s: RigSpec): AnimSet {
  const f = fitFor(s), k = (dur: number, keys: Keys, o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o), base = maulAnims(s, { sp: 0.24, ch: 0.16, hd: -0.32 }), w = kegWork(k);
  return { ...base, clips: { ...base.clips, throw: [waxFlick(k)], ...kegClips(w) }, casts: { ...base.casts, ...kegCasts(w) }, gait: { ...base.gait, stride: 1.2, bob: 0.12 }, flinch: 0.4 };
}
