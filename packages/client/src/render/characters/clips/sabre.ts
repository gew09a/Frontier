import type { AnimSet } from '../animator.ts';
import { poseOf } from '../channels.ts';
import { clip, CONTACT as C, type Clip } from '../clip.ts';
import { fitFor, fitKeys, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';
import { deathClip, lootClip } from './shared.ts';

type Keys = Parameters<typeof fitKeys>[1];
const maker = (s: RigSpec) => { const f = fitFor(s); return { f, k: (dur: number, keys: Keys, o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o) }; };
const zero = { t: 0, spRx: 0, chRx: 0, spRy: 0, chRy: 0, hdRx: 0, hdRy: 0, hipY: 0, hipZ: 0, fLz: 0, fRz: 0, hipRy: 0, chRz: 0 };

/** A fencer gone to seed: side-on, one hand behind the coat, the point always between you and him. */
export function sabreAnims(s: RigSpec): AnimSet {
  const { f, k } = maker(s);
  const off = { lx: 0.3, ly: -0.1, lz: -0.22, lh: 2.6, lp: 0, lr: 0, le: 0.5 }, wide = { lx: 0.66, ly: 0.3, lz: -0.06, lh: 0.8, lp: -0.6, lr: 0, le: 0.8 };
  const cut = k(660, [zero,
    { t: 0.17, e: 'out', spRy: -0.2, chRy: -0.5, spRx: -0.08, hipZ: -0.06, hdRy: 0.6, rx: -0.5, ry: 0.5, rz: 0.0, rh: -0.6, rp: -1.9, rr: 0.4, re: 0.9, ...off },
    { t: C, e: 'in3', spRy: 0.18, chRy: 0.36, spRx: 0.18, hipZ: 0.2, hipY: -0.08, fRz: 0.36, hdRy: -0.4, rx: -0.04, ry: 0.08, rz: 0.6, rh: 0.2, rp: 0.05, rr: 0.9, re: 0.5, ...off },
    { t: 0.47, e: 'out', spRy: 0.26, chRy: 0.52, spRx: 0.18, hipZ: 0.2, hipY: -0.09, fRz: 0.36, hdRy: -0.6, rx: 0.26, ry: -0.12, rz: 0.42, rh: 1.4, rp: 0.4, rr: 0.9, re: 0.4, ...off },
    { t: 0.6, spRy: 0.24, chRy: 0.48, spRx: 0.16, hipZ: 0.18, hipY: -0.08, fRz: 0.32, hdRy: -0.55, rx: 0.26, ry: -0.12, rz: 0.4, rh: 1.45, rp: 0.4, rr: 0.9, re: 0.4, ...off },
  ], { out: 0.62 });
  const back = k(660, [zero,
    { t: 0.16, e: 'out', spRy: 0.24, chRy: 0.55, hipZ: -0.03, hdRy: -0.6, rx: 0.3, ry: 0.2, rz: 0.3, rh: 2.0, rp: -0.4, rr: -1.2, re: 0.7, ...off },
    { t: C, e: 'in3', spRy: -0.14, chRy: -0.26, spRx: 0.12, hipZ: 0.2, hipY: -0.08, fRz: 0.36, hdRy: 0.28, rx: -0.12, ry: 0.14, rz: 0.6, rh: -0.1, rp: -0.02, rr: -1.4, re: 0.6, ...off },
    { t: 0.48, e: 'out', spRy: -0.26, chRy: -0.55, spRx: 0.06, hipZ: 0.18, hipY: -0.06, fRz: 0.36, hdRy: 0.62, rx: -0.6, ry: 0.24, rz: 0.2, rh: -1.5, rp: -0.4, rr: -1.4, re: 0.8, ...off },
    { t: 0.6, spRy: -0.24, chRy: -0.5, spRx: 0.06, hipZ: 0.16, hipY: -0.06, fRz: 0.32, hdRy: 0.58, rx: -0.6, ry: 0.22, rz: 0.18, rh: -1.55, rp: -0.4, rr: -1.4, re: 0.8, ...off },
  ], { out: 0.62 });
  // Lunge: everything he has, along one straight line.
  const line = { spRy: -0.3, chRy: -0.62, spRx: 0.24, hipZ: 0.3, hipY: -0.26, fRz: 0.62, fLz: -0.36, hdRy: 0.9, hdRx: -0.12, rx: -0.5, ry: 0.26, rz: 0.52, rh: 0.62, rp: 0.02, rr: 0, re: 0.4, ...wide };
  const rush = k(760, [zero,
    { t: 0.16, e: 'out', spRy: -0.28, chRy: -0.5, spRx: 0.12, hipZ: -0.16, hipY: -0.18, fRz: 0.1, hdRy: 0.7, rx: -0.56, ry: 0.14, rz: -0.06, rh: 0.4, rp: 0.0, rr: 0, re: 0.9, ...off },
    { t: C, e: 'in3', ...line }, { t: 0.66, ...line, hipZ: 0.28 },
  ], { out: 0.7, entry: C - 0.1 });
  const drawn = { spRy: -0.32, chRy: -0.6, spRx: 0.14, hipZ: -0.18, hipY: -0.22, fRz: 0.18, fLz: -0.2, hdRy: 0.84, rx: -0.54, ry: 0.3, rz: -0.14, rh: 0.56, rp: 0.0, rr: 0, re: 1, lx: 0.24, ly: 0.2, lz: 0.5, lh: 0, lp: -0.6, lr: 0, le: 0.4 };
  const rushCast = k(1300, [zero, { t: 0.18, e: 'out', hipY: 0.02, rx: -0.2, ry: 0.36, rz: 0.4, rh: 0, rp: -1.5, rr: 0, re: 0.5, ...off }, { t: 0.42, ...drawn }, { t: 0.94, ...drawn, hipZ: -0.24, hipY: -0.26 }, { t: 1, e: 'in', ...drawn, hipZ: -0.1 }]);
  const coil = { spRy: -0.3, chRy: -0.6, hipRy: -0.2, spRx: 0.08, hipY: -0.16, hipZ: -0.08, hdRy: 0.95, rx: -0.66, ry: 0.24, rz: 0.0, rh: -1.1, rp: -0.3, rr: 1.3, re: 0.9, lx: 0.2, ly: 0.12, lz: 0.48, lh: 0, lp: -0.4, lr: 0, le: 0.5 };
  const sweepCast = k(1500, [zero, { t: 0.35, e: 'out', ...coil, hipY: -0.06, rp: -0.9 }, { t: 0.94, ...coil }, { t: 1, e: 'in', ...coil, chRy: -0.44, rh: -0.8, rz: 0.12 }]);
  const sweep = k(800, [zero, { t: 0.17, e: 'out', ...coil },
    { t: C, e: 'in', spRy: 0.1, chRy: 0.24, hipRy: 0.1, spRx: 0.16, hipY: -0.18, hipZ: 0.2, fRz: 0.36, hdRy: -0.14, rx: -0.06, ry: 0.0, rz: 0.6, rh: 0.05, rp: 0.02, rr: 1.5, re: 0.6, ...wide },
    { t: 0.48, e: 'out', spRy: 0.32, chRy: 0.62, hipRy: 0.24, spRx: 0.1, hipY: -0.14, hipZ: 0.2, fRz: 0.36, hdRy: -0.8, rx: 0.34, ry: 0.06, rz: 0.36, rh: 1.7, rp: -0.1, rr: 1.5, re: 0.6, ...wide },
    { t: 0.62, spRy: 0.3, chRy: 0.58, hipRy: 0.22, spRx: 0.1, hipY: -0.13, hipZ: 0.18, fRz: 0.32, hdRy: -0.76, rx: 0.34, ry: 0.06, rz: 0.34, rh: 1.76, rp: -0.1, rr: 1.5, re: 0.6, ...wide },
  ], { out: 0.64, entry: C - 0.15 });
  const up = { spRx: -0.2, chRx: -0.16, hdRx: -0.24, chRy: -0.2, hdRy: 0.2, hipY: 0.03, rx: -0.44, ry: 0.72, rz: 0.1, rh: 0.1, rp: -1.6, rr: 0, re: 0.6, lx: 0.5, ly: 0.36, lz: 0.4, lh: 0.3, lp: -0.8, lr: 0, le: 0.5 };
  const callCast = k(1200, [zero, { t: 0.3, e: 'out', ...up }, { t: 1, ...up, ry: 0.78, spRx: -0.25 }]);
  const call = k(700, [zero, { t: 0.16, e: 'out', ...up }, { t: C, e: 'in', spRx: 0.18, hipY: -0.06, rx: -0.2, ry: 0.24, rz: 0.58, rh: 0.1, rp: -0.1, rr: 0, re: 0.4, ...wide }, { t: 0.6, spRx: 0.16, hipY: -0.06, rx: -0.2, ry: 0.22, rz: 0.57, rh: 0.1, rp: -0.05, rr: 0, re: 0.4, ...wide }], { entry: C - 0.12 });
  // Turning the blade over in the light, as if it might have changed.
  const admire = k(2600, [zero, { t: 0.2, chRy: 0.1, hdRx: 0.1, hdRy: -0.1, rx: -0.06, ry: 0.1, rz: 0.46, rh: 1.2, rp: -0.5, rr: 0, re: 0.4, lx: 0.3, ly: -0.1, lz: 0.3 }, { t: 0.45, chRy: 0.1, hdRx: 0.12, rx: -0.06, ry: 0.12, rz: 0.46, rh: 1.2, rp: -0.55, rr: 1.4, re: 0.4, lx: 0.22, ly: 0.12, lz: 0.44 }, { t: 0.65, hdRx: 0.05, hdRy: 0.1, rx: -0.06, ry: 0.12, rz: 0.46, rh: 1.2, rp: -0.55, rr: -0.4, re: 0.4, lx: 0.24, ly: 0.1, lz: 0.44 }, { t: 0.8, hdRx: 0, rx: -0.42, ry: -0.1, rz: 0.2, rh: -0.2, rp: 0.6, rr: 0, re: 0.2, ...off }], { out: 0.84 });
  return {
    relax: poseOf(fitPose(f, { hipRy: -0.1, chRy: 0.08, hdRy: 0.04, fRx: -0.04, fLx: 0.05, fLz: 0.06, fRh: -0.3, fLh: 0.25, rx: -0.42, ry: -0.2, rz: 0.16, rh: -0.15, rp: 0.72, rr: 0, re: 0.12, ...off })),
    ready: poseOf(fitPose(f, { hipY: -0.1, hipRy: -0.6, spRx: 0.08, spRy: -0.1, chRy: 0.0, hdRy: 0.62, hdRx: -0.04, fRx: -0.04, fRz: 0.2, fRh: 0.0, fLx: 0.04, fLz: -0.2, fLh: 0.9, rx: -0.3, ry: 0.04, rz: 0.46, rh: 0.5, rp: -0.4, rr: 0, re: 0.35, ...off })),
    run: fitPose(f, { rx: -0.5, ry: -0.06, rz: -0.04, rh: -0.5, rp: 0.1, rr: 0, re: 0.5, lx: 0.4, ly: -0.05, lz: 0.14, lh: 0.2, lp: -0.2, le: 0.4 }),
    gait: { stride: 1.06, lift: 1, bob: 0.055, lean: 0.24, twist: 0.32, sway: 1, swingR: 0.14, swingL: 0.28, swingUp: 0.4 },
    clips: { attack: [cut, back], swing: [sweep], bash: [back], slam: [sweep], shout: [call], bless: [call], nova: [call], throw: [cut], shoot: [cut], dash: [rush], loot: [lootClip(f)] },
    casts: { dash: rushCast, swing: sweepCast, shout: callCast, slam: sweepCast, channel: callCast },
    death: deathClip(f, { dir: 'back', thick: 0.2, twist: 0.35, dur: 950 }),
    idle: { breath: 1, rate: 1.7, sway: 0.9 },
    flinch: 0.5,
    fidgets: { clips: [admire], every: 9 },
  };
}

/** The wind-up of a one-handed cleave, for sets that have the blow but not the threat. */
export function cleaveCast(s: RigSpec, dur: number): Clip {
  const { k } = maker(s), high = { spRy: -0.26, chRy: -0.52, spRx: -0.14, chRx: -0.1, hipZ: -0.1, hipY: -0.02, hdRy: 0.66, rx: -0.5, ry: 0.6, rz: -0.06, rh: -0.7, rp: -2.0, rr: 0.3, re: 1 };
  return k(dur, [zero, { t: 0.2, e: 'out', hipY: -0.08, spRx: 0.12, rx: -0.44, ry: 0.0, rz: 0.3, rh: 0.1, rp: -0.9, rr: 0, re: 0.4 }, { t: 0.6, ...high }, { t: 0.93, ...high, chRy: -0.6, ry: 0.66 }, { t: 1, e: 'in', ...high, chRy: -0.4, rz: 0.06, rp: -1.7 }]);
}
