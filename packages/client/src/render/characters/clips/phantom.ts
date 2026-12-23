import type { AnimSet } from '../animator.ts';
import { clip, CONTACT as C, layer, type Clip, type Key } from '../clip.ts';
import { fitFor, fitKeys } from '../fit.ts';
import type { RigSpec } from '../rig.ts';
import { ritualAnims } from './ritual.ts';

/** Things that hang in the air and have hands: the robes of the ritual set, with nails. */
export function phantomAnims(s: RigSpec, o: { /** Reach of its hatred: how far a blow carries the body. */ lunge?: number; slow?: number } = {}): AnimSet {
  const f = fitFor(s), base = ritualAnims(s), L = o.lunge ?? 0.3, slow = o.slow ?? 1;
  const k = (dur: number, keys: readonly Key[], q?: Parameters<typeof clip>[2]): Clip => clip(dur * slow, fitKeys(f, keys), q);
  const zero = { t: 0, rootY: 0, rootZ: 0, rootRy: 0, spRx: 0, spRy: 0, chRx: 0, chRy: 0, hdRx: 0, hdRy: 0, hdRz: 0, hipRx: 0, jaw: 0, squash: 0 };
  const rake = (d: 1 | -1): Clip => k(640, [zero,
    { t: 0.16, e: 'out', rootY: 0.1, rootZ: -0.12, spRx: -0.22, spRy: -0.2 * d, chRy: -0.5 * d, hdRy: 0.4 * d, jaw: 0.5, ...(d > 0 ? { rx: -0.6, ry: 0.54, rz: -0.08, rp: -1.6, re: 0.9, lx: 0.34, ly: 0.0, lz: 0.4 } : { lx: 0.6, ly: 0.54, lz: -0.08, lp: -1.6, le: 0.9, rx: -0.34, ry: 0.0, rz: 0.4 }) },
    { t: C, e: 'in3', rootY: -0.06, rootZ: L, spRx: 0.32, spRy: 0.2 * d, chRy: 0.44 * d, hdRy: -0.3 * d, hdRx: -0.3, hipRx: 0.2, jaw: 0.95, ...(d > 0 ? { rx: 0.0, ry: 0.02, rz: 0.6, rp: 0.2, re: 0.4, lx: 0.56, ly: 0.12, lz: -0.12 } : { lx: 0.0, ly: 0.02, lz: 0.6, lp: 0.2, le: 0.4, rx: -0.56, ry: 0.12, rz: -0.12 }) },
    { t: 0.52, e: 'out', rootZ: L * 0.95, spRx: 0.3, spRy: 0.26 * d, chRy: 0.62 * d, hdRy: -0.42 * d, hipRx: 0.2, jaw: 0.4, ...(d > 0 ? { rx: 0.32, ry: -0.22, rz: 0.36, rp: 0.6, re: 0.4 } : { lx: -0.32, ly: -0.22, lz: 0.36, lp: 0.6, le: 0.4 }) },
  ], { out: 0.6 });
  const arms = (x: number, y: number, z: number, p: number, e: number) => ({ rx: -x, ry: y, rz: z, rp: p, re: e, lx: x, ly: y, lz: z, lp: p, le: e });
  // Up, thin, and down on somebody with everything it has.
  const engulf = k(1050, [zero, { t: 0.18, e: 'out', rootY: 0.36, rootZ: -0.14, squash: 0.12, spRx: -0.36, chRx: -0.2, hdRx: 0.2, jaw: 0.6, ...arms(0.44, 0.66, 0.0, -1.9, 0.9) }, { t: C, e: 'in3', rootY: -0.22, rootZ: L * 1.2, squash: -0.12, spRx: 0.5, chRx: 0.24, hdRx: -0.46, hipRx: 0.2, jaw: 1, ...arms(0.24, -0.16, 0.56, 0.5, 0.4) }, { t: 0.6, rootY: -0.2, rootZ: L * 1.1, squash: -0.08, spRx: 0.46, chRx: 0.2, hdRx: -0.4, hipRx: 0.2, jaw: 0.6, ...arms(0.3, -0.2, 0.52, 0.5, 0.4) }], { out: 0.66, entry: C - 0.1 });
  const engulfCast = k(1500, [zero, { t: 0.2, e: 'out', rootY: -0.12, spRx: 0.16, ...arms(0.3, -0.1, 0.36, 0.2, 0.3) }, { t: 0.85, rootY: 0.4, squash: 0.12, spRx: -0.36, chRx: -0.2, hdRx: 0.16, jaw: 0.7, ...arms(0.46, 0.66, 0.0, -1.9, 0.9) }, { t: 1, e: 'in', rootY: 0.42, squash: 0.14, spRx: -0.4, chRx: -0.2, hdRx: 0.1, jaw: 0.9, ...arms(0.46, 0.68, -0.04, -2, 0.9) }]);
  const wail: Key = { t: 0, rootY: 0.18, spRx: -0.26, chRx: -0.24, hdRx: -0.4, jaw: 1, ...arms(0.62, 0.02, 0.1, -0.5, 0.5) };
  const shriek = k(1000, [zero, { t: 0.14, e: 'out', rootY: -0.12, spRx: 0.24, hdRx: 0.2, ...arms(0.16, 0.0, 0.36, 0, 0.4) }, { ...wail, t: C, e: 'back' }, { ...wail, t: 0.5, hdRz: 0.12 }, { ...wail, t: 0.6, hdRz: -0.12 }, { ...wail, t: 0.7, hdRz: 0.08 }], { out: 0.74, entry: 0.3 });
  const open = (c: Clip, wide = 0.8): Clip => layer(c, [{ t: 0, jaw: 0 }, { t: 0.3, jaw: wide * 0.5 }, { t: 0.8, jaw: wide }, { t: 1, jaw: wide * 0.6 }]);
  const glance = k(3000, [zero, { t: 0.2, hdRy: 0.6, chRy: 0.2 }, { t: 0.4, hdRy: 0.64, hdRz: 0.2 }, { t: 0.6, hdRy: -0.6, chRy: -0.2 }, { t: 0.8, hdRy: -0.6, hdRz: -0.2 }, { ...zero, t: 1 }], { out: 0.92 });
  return {
    ...base,
    clips: { ...base.clips, attack: [rake(1), rake(-1)], cut: [rake(1)], swing: [rake(1)], bash: [rake(-1)], slam: [engulf], dash: [engulf], nova: [shriek], shout: [shriek], bless: [shriek], throw: [open(base.clips.throw![0]!)], shoot: [open(base.clips.throw![0]!)] },
    casts: { ...Object.fromEntries(Object.entries(base.casts).map(([n, c]) => [n, open(c)])), slam: engulfCast, dash: engulfCast, swing: engulfCast },
    fidgets: { clips: [glance], every: 5 },
  };
}
