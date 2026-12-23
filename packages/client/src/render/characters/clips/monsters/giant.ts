import type { AnimSet } from '../../animator.ts';
import { poseOf, type PoseSpec } from '../../channels.ts';
import { clip, CONTACT as C, layer, type Clip, type Key } from '../../clip.ts';
import { fitFor, fitKeys, fitPose } from '../../fit.ts';
import type { RigSpec } from '../../rig.ts';
import { maulAnims } from '../maul.ts';
import { deathClip } from '../shared.ts';

/** Big folk. Nothing they do is fast, everything they do is announced, and where it lands it stays. */

export interface Hunch { sp: number; ch: number; hd: number }
const zero = { t: 0, spRx: 0, chRx: 0, spRy: 0, chRy: 0, hdRx: 0, hdRy: 0, hdRz: 0, hipY: 0, hipZ: 0, hipX: 0, hipRx: 0, hipRy: 0, fLz: 0, fRz: 0, fLy: 0, fRy: 0, chRz: 0, jaw: 0 };
const maker = (s: RigSpec) => { const f = fitFor(s); return { f, k: (dur: number, keys: readonly Key[], o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o) }; };
type Side = 1 | -1;
/** Hand channels for the right (d = 1) or, mirrored, the left hand. */
const hand = (d: Side, x: number, y: number, z: number, p = 0, h = 0, e = 0.5): PoseSpec => (d > 0 ? { rx: -x, ry: y, rz: z, rp: p, rh: -h, rr: 0, re: e } : { lx: x, ly: y, lz: z, lp: p, lh: h, lr: 0, le: e });

/** One knee up to the belt, and down. `d` 1 stamps the right foot. */
const stamp = (d: Side, y: number, z: number): PoseSpec => (d > 0 ? { fRy: y, fRz: z } : { fLy: y, fLz: z });

/** A club that is a piece of somebody's farm, swung one-handed. Slams and boulders come from the maul. */
export function ogreAnims(s: RigSpec, h: Hunch, o: { slow?: number; death?: number } = {}): AnimSet {
  const { f, k } = maker(s), base = maulAnims(s, h), slow = o.slow ?? 1;
  const guard = hand(-1, 0.46, 0.0, 0.34, -0.3), back = hand(-1, 0.62, 0.02, -0.12, 0, 0.3, 0.6);
  const over = k(1150 * slow, [{ ...zero, two: 0 },
    { t: 0.17, e: 'out', two: 0, spRx: -0.26, chRx: -0.14, spRy: -0.14, chRy: -0.34, hipZ: -0.1, hdRy: 0.4, hdRx: 0.14, jaw: 0.4, rx: -0.44, ry: 0.72, rz: -0.02, rh: -0.1, rp: -2.5, rr: 0, re: 0.9, ...guard },
    { t: C, e: 'in3', two: 0, spRx: 0.36, chRx: 0.14, spRy: 0.12, chRy: 0.26, hipY: -0.16, hipZ: 0.22, fLz: 0.3, hdRy: -0.26, hdRx: -0.3, jaw: 0.8, rx: -0.1, ry: -0.2, rz: 0.56, rh: 0.05, rp: 0.22, rr: 0, re: 0.4, ...back },
    { t: 0.43, e: 'out', spRx: 0.3, ry: -0.12, rp: 0.08 }, { t: 0.5, e: 'in', spRx: 0.35, ry: -0.2, rp: 0.24 },
    { t: 0.66, two: 0, spRx: 0.3, chRx: 0.1, chRy: 0.22, hipY: -0.13, hipZ: 0.18, fLz: 0.26, hdRy: -0.2, hdRx: -0.24, jaw: 0.1, rx: -0.1, ry: -0.2, rz: 0.54, rh: 0.05, rp: 0.24, rr: 0, re: 0.4, ...back },
  ], { out: 0.68 });
  const side = k(1150 * slow, [{ ...zero, two: 0 },
    { t: 0.17, e: 'out', two: 0, spRy: 0.36, chRy: 0.62, hipRy: 0.12, spRx: 0.06, hipZ: -0.06, hdRy: -0.72, jaw: 0.3, rx: 0.2, ry: 0.12, rz: 0.4, rh: 2.1, rp: -0.35, rr: -1.2, re: 0.7, ...hand(-1, 0.4, -0.2, 0.0) },
    { t: C, e: 'in3', two: 0, spRy: -0.1, chRy: -0.2, spRx: 0.2, hipZ: 0.18, hipY: -0.1, fRz: 0.28, hdRy: 0.24, jaw: 0.7, rx: -0.12, ry: 0.0, rz: 0.58, rh: -0.05, rp: 0.02, rr: -1.4, re: 0.6, ...back },
    { t: 0.48, e: 'out', two: 0, spRy: -0.32, chRy: -0.62, spRx: 0.1, hipZ: 0.16, hipY: -0.08, fRz: 0.28, hdRy: 0.72, jaw: 0.4, rx: -0.62, ry: 0.16, rz: 0.18, rh: -1.4, rp: -0.3, rr: -1.4, re: 0.8, ...back },
    { t: 0.64, two: 0, spRy: -0.3, chRy: -0.56, spRx: 0.1, hipZ: 0.14, fRz: 0.24, hdRy: 0.66, jaw: 0.1, rx: -0.62, ry: 0.14, rz: 0.16, rh: -1.46, rp: -0.28, rr: -1.4, re: 0.8, ...back },
  ], { out: 0.66 });
  // The belly has the reach of an arm and rather more behind it.
  const belly = k(900 * slow, [{ ...zero, two: 0 },
    { t: 0.17, e: 'out', two: 0, hipRx: 0.12, spRx: 0.3, chRx: 0.1, hipZ: -0.2, hipY: -0.12, hdRx: -0.3, rx: -0.62, ry: 0.1, rz: -0.14, rh: -0.6, rp: -0.6, rr: 0, re: 0.7, ...hand(-1, 0.62, 0.1, -0.14, -0.4, 0.4, 0.7) },
    { t: C, e: 'in3', two: 0, hipRx: -0.22, spRx: -0.34, chRx: -0.05, hipZ: 0.36, hipY: 0.02, fRz: 0.36, hdRx: 0.3, jaw: 0.7, rx: -0.66, ry: 0.26, rz: -0.24, rh: -0.9, rp: -0.9, rr: 0, re: 0.9, ...hand(-1, 0.66, 0.26, -0.24, -0.6, 0.6, 0.9) },
    { t: 0.52, e: 'out', two: 0, hipRx: -0.12, spRx: -0.22, hipZ: 0.24, fRz: 0.34, hdRx: 0.2, jaw: 0.3 },
  ], { out: 0.6 });
  const scratch = k(2600, [{ ...zero, two: 0 }, ...[0.16, 0.26, 0.36, 0.46, 0.56, 0.66].map((t, i): Key => ({ t, spRx: -0.1, chRy: 0.14, hdRx: 0.12, hdRz: 0.16, jaw: i > 2 ? 0.5 : 0.1, ...hand(-1, 0.22, -0.34 + (i % 2) * 0.14, 0.44, 0.4, -0.5, 0.35) })), { ...zero, t: 1 }], { out: 0.86 });
  return {
    ...base,
    relax: poseOf(fitPose(f, { hipY: -0.06, spRx: h.sp, chRx: h.ch, hdRx: h.hd, fRx: -0.05, fLx: 0.06, fLz: 0.08, fRh: -0.4, fLh: 0.4, rx: -0.5, ry: -0.22, rz: 0.14, rh: -0.25, rp: 0.42, rr: 0, re: 0.25, lx: 0.48, ly: -0.26, lz: 0.12, lh: 0.2, lp: 0.2, lr: 0, le: 0.3 })),
    ready: poseOf(fitPose(f, { hipY: -0.12, spRx: h.sp + 0.05, chRx: h.ch, hdRx: h.hd - 0.02, hipRy: -0.16, hdRy: 0.12, fRx: -0.1, fLx: 0.1, fRz: -0.14, fLz: 0.16, fRh: -0.5, fLh: 0.25, rx: -0.46, ry: 0.22, rz: 0.16, rh: -0.3, rp: -1.95, rr: 0, re: 0.6, lx: 0.44, ly: -0.04, lz: 0.4, lh: 0.1, lp: -0.3, lr: 0, le: 0.45 })),
    run: fitPose(f, { rx: -0.5, ry: 0.06, rz: 0.06, rh: -0.3, rp: -1.4, re: 0.6, lx: 0.5, ly: -0.08, lz: 0.14, le: 0.5 }),
    gait: { stride: 1.1, lift: 0.95, bob: 0.09, lean: 0.14, twist: 0.34, sway: 2.4, swingR: 0.12, swingL: 0.3, swingUp: 0.3 },
    clips: { ...base.clips, attack: [over, side], swing: [side], bash: [belly], dash: [belly] },
    casts: { ...base.casts, swing: k(1500, [{ ...zero, two: 0, rx: -0.46, ry: 0.2, rz: 0.2, rh: -0.2, rp: -1.8, rr: 0, re: 0.6 }, { t: 0.4, e: 'out', two: 0, spRy: 0.3, chRy: 0.5, hdRy: -0.6, rx: 0.16, ry: 0.12, rz: 0.4, rh: 1.9, rp: -0.35, rr: -1.2, re: 0.7, ...hand(-1, 0.4, -0.2, 0.0) }, { t: 0.95, two: 0, spRy: 0.42, chRy: 0.72, hdRy: -0.85, spRx: 0.08, rx: 0.24, ry: 0.1, rz: 0.36, rh: 2.3, rp: -0.3, rr: -1.2, re: 0.7, ...hand(-1, 0.42, -0.22, -0.04) }, { t: 1, e: 'in', spRy: 0.3, chRy: 0.5 }]), dash: k(900, [{ ...zero, two: 0 }, { t: 0.4, e: 'out', two: 0, hipRx: 0.12, spRx: 0.3, hipZ: -0.18, hipY: -0.12, hdRx: -0.3, rx: -0.62, ry: 0.1, rz: -0.14, rh: -0.6, rp: -0.6, re: 0.7, ...hand(-1, 0.62, 0.1, -0.14, -0.4, 0.4, 0.7) }, { t: 1, hipZ: -0.24, hipY: -0.15 }]) },
    death: deathClip(f, { dir: 'front', thick: o.death ?? 0.4, twist: 0.25, dur: 1250 * slow }),
    idle: { breath: 1.9, rate: 1.4 / slow, sway: 1.6 }, flinch: 0.42 / slow,
    fidgets: { clips: [scratch], every: 7 },
  };
}

/** Bare fists the size of barrels: golems, walking trees, boulders with a temper. */
export function fistAnims(s: RigSpec, h: Hunch, o: { slow?: number; thick?: number; flinch?: number; loose?: number } = {}): AnimSet {
  const { f, k } = maker(s), slow = o.slow ?? 1, L = o.loose ?? 1;
  const hook = (d: Side): Clip => k(1050 * slow, [zero,
    { t: 0.17, e: 'out', spRx: -0.12, chRy: -0.55 * d, spRy: -0.2 * d, hipZ: -0.1, hdRy: 0.6 * d, jaw: 0.3, ...hand(d, 0.62, 0.36, -0.16, -1.0, 0.2, 0.9), ...hand(-d as Side, 0.34, -0.02, 0.4, -0.3) },
    { t: C, e: 'in3', spRx: 0.26, chRy: 0.4 * d, spRy: 0.16 * d, hipZ: 0.24, hipY: -0.12, ...stamp(-d as Side, 0, 0.3), hdRy: -0.4 * d, jaw: 0.7, ...hand(d, 0.0, 0.06, 0.6, 0.0, -0.3, 0.6), ...hand(-d as Side, 0.56, -0.06, -0.08, 0, 0.4, 0.6) },
    { t: 0.48, e: 'out', spRx: 0.24, chRy: 0.6 * d, spRy: 0.24 * d, hipZ: 0.22, hipY: -0.13, ...stamp(-d as Side, 0, 0.3), hdRy: -0.6 * d, jaw: 0.3, ...hand(d, -0.26, -0.1, 0.44, 0.2, -0.8, 0.5), ...hand(-d as Side, 0.6, -0.06, -0.12, 0, 0.5, 0.6) },
    { t: 0.64, spRx: 0.2, chRy: 0.54 * d, spRy: 0.2 * d, hipZ: 0.18, hipY: -0.1, ...stamp(-d as Side, 0, 0.24), hdRy: -0.52 * d, jaw: 0.1, ...hand(d, -0.24, -0.12, 0.42, 0.2, -0.8, 0.5), ...hand(-d as Side, 0.58, -0.08, -0.1, 0, 0.5, 0.6) },
  ], { out: 0.66 });
  const both = (x: number, y: number, z: number, p: number, e: number, hh = 0): PoseSpec => ({ ...hand(1, x, y, z, p, hh, e), ...hand(-1, x, y, z, p, hh, e) });
  const high = { spRx: -0.46, chRx: -0.24, hipY: 0.06, hipZ: -0.1, hdRx: 0.4, jaw: 0.7, ...both(0.16, 0.76, 0.04, -2.3, 0.8) };
  const down = { spRx: 0.56, chRx: 0.24, hipY: -0.34, hipZ: 0.16, hdRx: -0.62, fLz: 0.22, fRz: -0.14, jaw: 0.9, ...both(0.2, -0.34, 0.54, 0.5, 0.3) };
  const slam = k(1100 * slow, [zero, { t: 0.18, e: 'out', ...high }, { t: C, e: 'in3', ...down }, { t: 0.43, e: 'out', ...down, hipY: -0.29, spRx: 0.5 }, { t: 0.52, e: 'in', ...down }, { t: 0.7, ...down, jaw: 0.2 }], { out: 0.72, entry: C - 0.09 });
  const slamCast = k(1700, [{ ...zero, ...both(0.4, -0.2, 0.34, 0, 0.4) }, { t: 0.16, e: 'out', spRx: 0.2, hipY: -0.18, ...both(0.34, -0.3, 0.4, 0.3, 0.4) }, { t: 0.62, ...high }, { t: 0.93, ...high, ry: 0.8, ly: 0.8, spRx: -0.52, hipY: 0.1 }, { t: 1, e: 'in', ...high, spRx: -0.28, rz: 0.22, lz: 0.22 }]);
  const wide = { spRx: -0.12, chRx: -0.16, hipZ: -0.08, jaw: 0.5, ...both(0.74, 0.22, 0.04, -0.4, 0.9, 0.9) }, shut = { spRx: 0.28, chRx: 0.08, hipZ: 0.22, hipY: -0.12, fLz: 0.26, jaw: 0.9, ...both(0.1, 0.1, 0.6, 0, 0.7, -0.5) };
  const clap = k(1000 * slow, [zero, { t: 0.17, e: 'out', ...wide }, { t: C, e: 'in3', ...shut }, { t: 0.46, e: 'out', ...shut, rx: -0.16, lx: 0.16 }, { t: 0.62, ...shut, rx: -0.18, lx: 0.18, jaw: 0.3 }], { out: 0.64, entry: C - 0.11 });
  const stompUp = { hipX: 0.12, hipY: 0.05, hipRz: 0, fRy: 0.42, fRz: 0.18, spRx: -0.14, chRz: 0.1, ...both(0.56, 0.12, 0.1, -0.3, 0.7) };
  const stomp = k(950 * slow, [zero, { t: 0.18, e: 'out', ...stompUp }, { t: C, e: 'in3', hipX: -0.04, hipY: -0.2, fRy: 0, fRz: 0.26, spRx: 0.24, hdRx: -0.2, jaw: 0.7, ...both(0.54, -0.1, 0.14, 0, 0.6) }, { t: 0.62, hipX: -0.03, hipY: -0.16, fRy: 0, fRz: 0.24, spRx: 0.2, hdRx: -0.16, ...both(0.52, -0.14, 0.16, 0, 0.5) }], { out: 0.66, entry: C - 0.1 });
  // Something heavy out of the ground, or out of itself.
  const lift = k(1500, [{ ...zero, prop: 0, ...both(0.4, -0.2, 0.34, 0, 0.4) }, { t: 0.24, e: 'out', prop: 0, spRx: 0.52, hipY: -0.34, chRy: -0.2, hdRx: -0.4, ...hand(-1, 0.22, -0.42, 0.46, 0.6, 0, 0.1), ...hand(1, 0.36, -0.3, 0.36, 0.3) }, { t: 0.32, prop: 0.75 }, { t: 0.7, e: 'out', prop: 1, spRx: -0.28, chRy: 0.24, hdRy: -0.24, ...hand(-1, 0.42, 0.72, 0.02, -1.7, 0, 0.7), ...hand(1, 0.44, 0.1, 0.42, -0.4) }, { t: 1, prop: 1, spRx: -0.36, chRy: 0.42, hdRy: -0.44, hipZ: -0.08, ...hand(-1, 0.42, 0.7, -0.12, -1.9, 0, 0.8), ...hand(1, 0.4, 0.14, 0.46, -0.4) }]);
  const hurl = k(850 * slow, [{ ...zero, prop: 1 }, { t: 0.17, e: 'out', prop: 1, spRx: -0.34, chRy: 0.42, hdRy: -0.44, ...hand(-1, 0.42, 0.7, -0.12, -1.9, 0, 0.8), ...hand(1, 0.4, 0.14, 0.46, -0.4) }, { t: C - 0.02, e: 'in3', prop: 1, spRx: 0.36, chRy: -0.4, hipZ: 0.2, hipY: -0.14, fLz: 0.3, hdRy: 0.4, jaw: 0.7, ...hand(-1, 0.1, 0.36, 0.58, -0.4, 0, 0.5), ...hand(1, 0.6, 0, -0.12, 0, 0.5, 0.6) }, { t: C, e: 'lin', prop: 0 }, { t: 0.54, e: 'out', prop: 0, spRx: 0.44, chRy: -0.54, hipZ: 0.22, hipY: -0.16, fLz: 0.3, hdRy: 0.5, jaw: 0.3, ...hand(-1, -0.06, -0.12, 0.5, 0.4, 0, 0.4), ...hand(1, 0.62, 0, -0.16, 0, 0.5, 0.6) }], { out: 0.62, entry: C - 0.14 });
  const open = { spRx: -0.34, chRx: -0.24, hdRx: -0.22, hipY: 0.03, jaw: 1, ...both(0.68, 0.18, 0.1, -0.5, 0.7, 0.7) };
  const roar = k(1100, [zero, { t: 0.15, e: 'out', spRx: 0.24, hipY: -0.14, hdRx: 0.24, ...both(0.24, -0.06, 0.44, 0, 0.5) }, { t: C, e: 'back', ...open }, { t: 0.7, ...open, hdRx: -0.16 }], { out: 0.74, entry: 0.3 });
  const channel = k(1600, [{ ...zero, ...both(0.4, -0.16, 0.36, 0, 0.4) }, { t: 0.3, e: 'out', spRx: 0.12, chRx: 0.06, hipY: -0.1, ...both(0.2, 0.02, 0.5, -0.3, 0.6) }, { t: 0.92, spRx: -0.16, chRx: -0.12, hdRx: -0.14, jaw: 0.6, ...both(0.3, 0.42, 0.4, -1.0, 0.8) }, { t: 1, e: 'in', spRx: -0.22, chRx: -0.14, jaw: 0.7, ...both(0.32, 0.44, 0.3, -1.2, 0.8) }]);
  const shove = k(800 * slow, [zero, { t: 0.16, e: 'out', spRx: -0.2, chRx: -0.12, hipZ: -0.1, ...both(0.32, 0.36, 0.16, -1.2, 0.8) }, { t: C, e: 'in', spRx: 0.3, chRx: 0.1, hipZ: 0.22, hipY: -0.12, fLz: 0.28, hdRx: -0.26, jaw: 0.9, ...both(0.16, 0.12, 0.6, -0.2, 0.5) }, { t: 0.6, spRx: 0.26, hipZ: 0.2, hipY: -0.1, fLz: 0.26, hdRx: -0.22, jaw: 0.4, ...both(0.18, 0.08, 0.58, 0, 0.5) }], { entry: C - 0.12 });
  return {
    relax: poseOf(fitPose(f, { hipY: -0.05, spRx: h.sp, chRx: h.ch, hdRx: h.hd, fRx: -0.05, fLx: 0.06, fLz: 0.06, fRh: -0.35, fLh: 0.35, rx: -0.48, ry: -0.26, rz: 0.14, rh: 0, rp: 0.1, rr: 0, re: 0.3, lx: 0.48, ly: -0.26, lz: 0.16, lh: 0, lp: 0.1, lr: 0, le: 0.3 })),
    ready: poseOf(fitPose(f, { hipY: -0.13, spRx: h.sp + 0.08, chRx: h.ch, hdRx: h.hd - 0.05, hipRy: -0.12, hdRy: 0.1, fRx: -0.1, fLx: 0.1, fRz: -0.12, fLz: 0.16, fRh: -0.45, fLh: 0.25, rx: -0.5, ry: 0.0, rz: 0.32, rh: 0, rp: -0.3, rr: 0, re: 0.6, lx: 0.5, ly: 0.02, lz: 0.38, lh: 0, lp: -0.3, lr: 0, le: 0.6 })),
    run: fitPose(f, { rx: -0.52, ry: -0.06, rz: 0.12, re: 0.55, lx: 0.52, ly: -0.06, lz: 0.12, le: 0.55 }),
    gait: { stride: 1.14, lift: 0.95, bob: 0.1, lean: 0.14, twist: 0.36, sway: 2.4 * L, swingR: 0.3, swingL: 0.3, swingUp: 0.35 },
    clips: { attack: [hook(1), hook(-1)], swing: [clap], slam: [slam], nova: [stomp], bash: [shove], dash: [shove], throw: [hurl], shoot: [shove], shout: [roar], bless: [roar] },
    casts: { slam: slamCast, nova: slamCast, throw: lift, swing: k(1500, [{ ...zero, ...both(0.4, -0.2, 0.34, 0, 0.4) }, { t: 0.4, e: 'out', ...wide }, { t: 0.94, ...wide, rx: -0.8, lx: 0.8, rz: -0.06, lz: -0.06, spRx: -0.2 }, { t: 1, e: 'in', ...wide, rz: 0.12, lz: 0.12 }]), channel, shout: channel },
    death: deathClip(f, { dir: 'front', thick: o.thick ?? 0.4, twist: 0.2, dur: 1200 * slow, weaponFlat: false }),
    idle: { breath: 1.5 * L, rate: 1.4 / slow, sway: 1.3 * L }, flinch: o.flinch ?? 0.45,
  };
}

/** Frame drum in the left hand, beater in the right. Every spell is a beat, and the big ones have a bar's count-in. */
export function drumAnims(s: RigSpec, h: Hunch, o: { thick?: number } = {}): AnimSet {
  const { f, k } = maker(s);
  const drum = (x: number, y: number, z: number, e = 0.4): PoseSpec => ({ lx: x, ly: y, lz: z, lh: 0, lp: 0, lr: 0, le: e });
  const beat = (up: boolean, x = 0): PoseSpec => (up ? { rx: -0.5 + x, ry: 0.42, rz: 0.12, rh: 0.5, rp: -1.7, rr: 0, re: 0.9 } : { rx: -0.06 + x, ry: 0.12, rz: 0.52, rh: 1.2, rp: -0.2, rr: 0, re: 0.7 });
  // Beater across somebody's ear.
  const club = (d: Side): Clip => k(760, [zero, { t: 0.16, e: 'out', chRy: -0.45, spRy: -0.12, spRx: -0.12, hdRy: 0.5, jaw: 0.3, rx: -0.54, ry: 0.56, rz: -0.02, rh: d > 0 ? -0.4 : 0.4, rp: -2.0, rr: 0, re: 0.9, ...drum(0.44, -0.02, 0.3) }, { t: C, e: 'in3', chRy: 0.3, spRy: 0.1, spRx: 0.26, hipZ: 0.18, hipY: -0.1, fLz: 0.22, hdRy: -0.3, jaw: 0.6, rx: -0.1, ry: 0.02, rz: 0.6, rh: 0.1, rp: 0.1, rr: 0, re: 0.4, ...drum(0.56, 0.06, 0.02) }, { t: 0.56, e: 'out', chRy: 0.42, spRx: 0.24, hipZ: 0.17, hipY: -0.1, fLz: 0.2, hdRy: -0.4, rx: 0.06, ry: -0.14, rz: 0.5, rh: 0.7, rp: 0.4, rr: 0, re: 0.4, ...drum(0.58, 0.06, 0) }]);
  const strike = { spRx: 0.16, chRx: 0.08, hipY: -0.12, hdRx: 0.0, jaw: 0.8, ...beat(false), ...drum(0.2, 0.1, 0.5) };
  const boom = k(700, [zero, { t: 0.15, e: 'out', spRx: -0.16, hdRx: -0.2, ...beat(true), ...drum(0.3, 0.26, 0.42) }, { t: C, e: 'in3', ...strike }, { t: 0.42, e: 'out', ...strike, ry: 0.2, rz: 0.44, rh: 0.9 }, { t: 0.62, ...strike, rx: -0.24, ry: 0.14, rz: 0.44, rh: 0.6, jaw: 0.2 }], { entry: C - 0.12 });
  // The count-in: four beats, each closer to the last, the drum climbing over the head.
  const keys: Key[] = [{ ...zero, ...beat(false), ...drum(0.26, 0.0, 0.46) }];
  for (const [i, t] of [0.12, 0.36, 0.56, 0.72, 0.85].entries()) { const y = 0.06 + i * 0.1; keys.push({ t: t - 0.05, e: 'out', spRx: -0.05 - i * 0.04, hdRx: -0.12 - i * 0.05, hdRz: (i % 2 ? 1 : -1) * 0.16, hipY: 0.02, ...beat(true), ry: 0.32 + i * 0.08, ...drum(0.26, y, 0.46 - i * 0.03) }, { t, e: 'in', spRx: 0.06 - i * 0.05, hdRx: -0.02 - i * 0.05, hdRz: (i % 2 ? 1 : -1) * 0.1, hipY: -0.08, jaw: 0.4, ...beat(false), ry: y + 0.02, ...drum(0.22, y - 0.03, 0.48 - i * 0.03) }); }
  keys.push({ t: 1, e: 'out', spRx: -0.28, chRx: -0.1, hdRx: -0.3, hipY: 0.05, jaw: 0.7, ...beat(true), ry: 0.72, rz: 0.06, ...drum(0.28, 0.58, 0.32, 0.6) });
  const count = clip(1800, fitKeys(f, keys));
  const sway = k(2400, [zero, ...[0.14, 0.3, 0.46, 0.62, 0.78].map((t, i): Key => ({ t, hdRz: (i % 2 ? 1 : -1) * 0.18, hipX: (i % 2 ? 1 : -1) * 0.05, spRx: 0.05, ...(i % 2 ? { rx: -0.3, ry: 0.12, rz: 0.38, rh: 0.8, rp: -0.9 } : { ...beat(false), ry: 0.0 }), ...drum(0.26, -0.02, 0.46) })), { ...zero, t: 1 }], { out: 0.9 });
  return {
    relax: poseOf(fitPose(f, { hipY: -0.06, spRx: h.sp, chRx: h.ch, hdRx: h.hd, fRx: -0.04, fLx: 0.05, fLz: 0.06, fRh: -0.35, fLh: 0.35, rx: -0.44, ry: -0.2, rz: 0.2, rh: 0, rp: 0.4, rr: 0, re: 0.3, ...drum(0.36, -0.2, 0.34) })),
    ready: poseOf(fitPose(f, { hipY: -0.12, spRx: h.sp + 0.06, chRx: h.ch, hdRx: h.hd - 0.04, hipRy: -0.14, hdRy: 0.12, fRx: -0.08, fLx: 0.08, fRz: -0.12, fLz: 0.14, fRh: -0.45, fLh: 0.25, rx: -0.42, ry: 0.12, rz: 0.3, rh: 0.6, rp: -1.2, rr: 0, re: 0.6, ...drum(0.3, 0.02, 0.44) })),
    run: fitPose(f, { rx: -0.48, ry: -0.04, rz: 0.08, rp: -0.4, re: 0.5, lx: 0.44, ly: -0.04, lz: 0.26, le: 0.5 }),
    gait: { stride: 1.02, lift: 0.95, bob: 0.08, lean: 0.14, twist: 0.3, sway: 2, swingR: 0.24, swingL: 0.08, swingUp: 0.3 },
    clips: { attack: [club(1), club(-1)], swing: [club(1)], bash: [club(-1)], slam: [boom], nova: [boom], throw: [boom], shoot: [boom], shout: [boom], bless: [boom], dash: [club(1)] },
    casts: { channel: count, slam: count, nova: count, throw: count, shout: count, bless: count },
    death: deathClip(f, { dir: 'back', thick: o.thick ?? 0.36, twist: 0.3, dur: 1200, weaponFlat: false }),
    idle: { breath: 1.5, rate: 1.5, sway: 1.5 }, flinch: 0.6,
    fidgets: { clips: [sway], every: 6 },
  };
}

/** For sets made elsewhere: the same clips with a jaw that works. */
export const roaring = (a: AnimSet, k = 0.7): AnimSet => ({ ...a, clips: Object.fromEntries(Object.entries(a.clips).map(([n, l]) => [n, l!.map((c) => layer(c, [{ t: 0, jaw: 0 }, { t: 0.2, e: 'out', jaw: 0.3 * k }, { t: C, e: 'in', jaw: k }, { t: 0.7, jaw: 0 }]))])) });
