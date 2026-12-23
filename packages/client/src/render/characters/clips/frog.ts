import type { AnimSet } from '../animator.ts';
import { clip, CONTACT as C, layer, type Clip } from '../clip.ts';
import { fitFor, fitKeys } from '../fit.ts';
import type { RigSpec } from '../rig.ts';
import { folkAnims } from './folk.ts';
import { dualBladeAnims } from './dual.ts';

/** Boglings: squatting, always. They do not walk so much as keep failing to jump. */

/** Every blow comes with an open mouth. */
export const gaping = (set: AnimSet, wide = 1): AnimSet => ({ ...set, clips: Object.fromEntries(Object.entries(set.clips).map(([a, list]) => [a, a === 'loot' ? list : list.map((c) => layer(c, [{ t: 0, jaw: 0 }, { t: 0.18, e: 'out', jaw: 0.35 * wide }, { t: C, e: 'in', jaw: wide }, { t: 0.6, jaw: 0.1 }, { t: 0.8, jaw: 0 }]))])) as AnimSet['clips'] });

const HOP: AnimSet['gait'] = { stride: 1.25, lift: 2, bob: 0.17, lean: 0.2, twist: 0.3, sway: 2.2, swingR: 0.14, swingL: 0.22, swingUp: 0.5 };

export function boglingAnims(s: RigSpec): AnimSet {
  const f = fitFor(s), k = (dur: number, keys: Parameters<typeof fitKeys>[1], o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o);
  const base = dualBladeAnims(s, { sp: 0.42, ch: 0.16, hd: -0.5, crouch: 0.32 }), none = { spRx: 0, chRx: 0, hdRx: 0, hdRz: 0, hipY: 0, jaw: 0, hipX: 0 };
  // The leap: legs that were folded all day finally get to be legs.
  const leap = k(700, [{ t: 0, ...none, hipRx: 0, hipZ: 0, fRz: 0, fLz: 0, fRy: 0, fLy: 0, fRp: 0, fLp: 0, rootRx: 0 },
    { t: 0.08, e: 'out', hipY: -0.16, spRx: 0.12, jaw: 0.1 },
    { t: 0.24, e: 'out', hipY: 0.22, spRx: -0.2, hdRx: 0.0, rootRx: 0.2, fRz: -0.36, fLz: -0.42, fRy: 0.04, fLy: 0.08, fRp: 1.0, fLp: 1.0, jaw: 0.6, rx: -0.4, ry: 0.5, rz: 0.24, rh: 0, rp: -1.6, rr: 0, re: 0.7, lx: 0.4, ly: 0.5, lz: 0.24, lh: 0, lp: -1.6, lr: 0, le: 0.7 },
    { t: 0.5, e: 'in3', hipY: -0.2, spRx: 0.34, hdRx: -0.3, rootRx: 0, fRz: 0.24, fLz: 0.18, fRy: 0, fLy: 0, fRp: 0, fLp: 0, jaw: 1, rx: -0.14, ry: -0.04, rz: 0.58, rh: 0.1, rp: 0.3, rr: 0, re: 0.4, lx: 0.14, ly: -0.04, lz: 0.58, lh: -0.1, lp: 0.3, lr: 0, le: 0.4 },
    { t: 0.68, e: 'out', hipY: -0.24, spRx: 0.3, hdRx: -0.3, fRz: 0.2, fLz: 0.14, jaw: 0.3, rx: -0.2, ry: -0.12, rz: 0.52, rh: 0.1, rp: 0.4, re: 0.4, lx: 0.2, ly: -0.12, lz: 0.52, lh: -0.1, lp: 0.4, le: 0.4 },
  ], { out: 0.74 });
  // Before a real leap it gets as low as it goes, and shakes.
  const down = { ...none, hipY: -0.26, spRx: 0.4, hdRx: -0.46, jaw: 0.5, rx: -0.3, ry: -0.3, rz: 0.36, rh: 0.1, rp: 0.5, re: 0.7, lx: 0.3, ly: -0.3, lz: 0.36, lh: -0.1, lp: 0.5, le: 0.7 };
  const gatherLeap = k(1000, [{ t: 0, ...none }, { t: 0.45, e: 'out', ...down }, { t: 0.62, ...down, hipX: 0.02 }, { t: 0.74, ...down, hipX: -0.02 }, { t: 0.86, ...down, hipX: 0.02 }, { t: 1, ...down, hipX: 0 }]);
  // Croak: the whole throat goes, the eyes shut for it.
  const croak = k(1500, [{ t: 0, ...none }, { t: 0.2, e: 'out', spRx: 0.1, hipY: -0.05 }, { t: 0.32, e: 'out', spRx: -0.14, hdRx: -0.24, jaw: 0.5 }, { t: 0.42, hdRx: -0.16, jaw: 0.15 }, { t: 0.52, e: 'out', hdRx: -0.28, jaw: 0.6 }, { t: 0.66, hdRx: -0.1, jaw: 0.1, spRx: 0 }, { t: 1, ...none }], { out: 0.95 });
  // Something flew past. It has to know.
  const fly = k(2000, [{ t: 0, ...none, hdRy: 0 }, { t: 0.15, hdRy: 0.5, hdRz: 0.2 }, { t: 0.35, hdRy: 0.55, hdRz: 0.25 }, { t: 0.45, hdRy: -0.4, hdRz: -0.2 }, { t: 0.6, hdRy: -0.42 }, { t: 0.64, e: 'in3', hdRy: -0.36, hdRx: -0.3, jaw: 1, spRx: 0.16 }, { t: 0.69, e: 'in', jaw: 0, hdRx: 0.1 }, { t: 0.78, jaw: 0.14 }, { t: 0.84, jaw: 0 }, { t: 1, ...none, hdRy: 0 }], { out: 0.95 });
  const set = gaping(base);
  return { ...set, clips: { ...set.clips, dash: [leap] }, casts: { ...set.casts, dash: gatherLeap }, gait: HOP, idle: { breath: 2.2, rate: 2.6, sway: 1.7 }, flinch: 1.35, fidgets: { clips: [croak, fly], every: 4.5 } };
}

/** Staff and stoop; the lake does the rest. */
export function callerAnims(s: RigSpec): AnimSet {
  const f = fitFor(s), k = (dur: number, keys: Parameters<typeof fitKeys>[1], o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o);
  const set = gaping(folkAnims(s, { hipY: -0.26, spRx: 0.34, chRx: 0.16, hdRx: -0.46, fRx: -0.06, fLx: 0.07, fRh: -0.5, fLh: 0.5 }, { hipY: -0.3 }), 0.8);
  const up = { spRx: -0.36, chRx: -0.2, hdRx: 0.1, hipY: 0.14, jaw: 0.9, rx: -0.34, ry: 0.62, rz: 0.24, rh: 0, rp: -1.5, rr: 0, re: 0.6, lx: 0.44, ly: 0.56, lz: 0.14, lh: 0, lp: -1.7, lr: 0, le: 0.7 };
  // Geyser: down, down, and then everything up at once.
  const call = k(1500, [{ t: 0, spRx: 0, chRx: 0, hdRx: 0, hipY: 0, jaw: 0, rx: -0.4, ry: 0.0, rz: 0.36, rh: 0, rp: -1.4, rr: 0, lx: 0.3, ly: -0.1, lz: 0.4, lh: 0, lp: 0, lr: 0 },
    { t: 0.4, spRx: 0.2, chRx: 0.1, hdRx: -0.14, hipY: -0.16, jaw: 0.1, rx: -0.34, ry: -0.1, rz: 0.42, rh: 0, rp: -1.4, rr: 0, lx: 0.24, ly: -0.36, lz: 0.44, lh: 0, lp: 0.4, lr: 0, le: 0.2 },
    { t: 0.62, spRx: 0.24, chRx: 0.12, hdRx: -0.16, hipY: -0.2, jaw: 0.3, rx: -0.34, ry: -0.12, rz: 0.42, rp: -1.4, lx: 0.26, ly: -0.38, lz: 0.42, lp: 0.4, le: 0.2 }, { t: 0.9, e: 'out', ...up }, { t: 1, ...up }]);
  const burst = k(620, [{ t: 0, spRx: 0, chRx: 0, hdRx: 0, hipY: 0 }, { t: 0.16, e: 'out', ...up, hipY: 0.06, ry: 0.4, ly: 0.36 }, { t: C, e: 'back', ...up }, { t: 0.62, ...up, ly: 0.52 }], { out: 0.66 });
  return { ...set, clips: { ...set.clips, shout: [burst], nova: [burst], bless: [burst] }, casts: { ...set.casts, shout: call, nova: call, bless: call }, gait: { ...HOP, bob: 0.12, lift: 1.5 }, idle: { breath: 1.9, rate: 2.2, sway: 1.5 }, flinch: 1.3 };
}
