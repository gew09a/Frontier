import type { AnimSet } from '../animator.ts';
import { poseOf } from '../channels.ts';
import { clip, CONTACT as C, type Clip } from '../clip.ts';
import { fitFor, fitKeys, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';
import { deathClip, lootClip } from './shared.ts';

/** Two-handed maul on a hunched giant. Long anticipation, accelerating drop, a dead stop, slow recovery. */
export function maulAnims(s: RigSpec, hunch: { sp: number; ch: number; hd: number }): AnimSet {
  const f = fitFor(s);
  const k = (dur: number, keys: Parameters<typeof fitKeys>[1], o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o);
  const zero = { t: 0, spRx: 0, chRx: 0, spRy: 0, chRy: 0, hdRx: 0, hdRy: 0, hipY: 0, hipZ: 0, hipX: 0, fLz: 0, fRz: 0, fLy: 0, fRy: 0, hipRy: 0, chRz: 0, jaw: 0, rootRx: 0 };

  const swingR = k(1200, [zero,
    { t: 0.16, e: 'out', spRy: -0.35, chRy: -0.62, hipRy: -0.15, spRx: -0.18, hipZ: -0.08, hipX: -0.05, hdRy: 0.8, jaw: 0.3, rx: -0.38, ry: 0.22, rz: 0.1, rh: -0.8, rp: -1.9, rr: 0.3, re: 0.7, two: 1, twoAt: -0.42 },
    { t: C, e: 'in3', spRy: 0.2, chRy: 0.34, hipRy: 0.1, spRx: 0.26, hipZ: 0.2, hipY: -0.12, fLz: 0.24, hdRy: -0.3, jaw: 0.6, rx: 0.0, ry: -0.05, rz: 0.52, rh: 0.1, rp: 0.0, rr: 0.8, re: 0.5, two: 1, twoAt: -0.42 },
    { t: 0.46, e: 'out', spRy: 0.28, chRy: 0.5, hipRy: 0.14, spRx: 0.24, hipZ: 0.22, hipY: -0.15, fLz: 0.24, hdRy: -0.6, jaw: 0.4, rx: 0.2, ry: -0.12, rz: 0.42, rh: 0.95, rp: 0.12, rr: 0.8, re: 0.4, two: 1, twoAt: -0.42 },
    { t: 0.62, spRy: 0.26, chRy: 0.47, hipRy: 0.13, spRx: 0.22, hipZ: 0.2, hipY: -0.13, fLz: 0.22, hdRy: -0.56, jaw: 0.1, rx: 0.2, ry: -0.12, rz: 0.4, rh: 1.02, rp: 0.14, rr: 0.8, re: 0.4, two: 1, twoAt: -0.42 },
  ], { out: 0.64 });
  const swingL = k(1200, [zero,
    { t: 0.16, e: 'out', spRy: 0.35, chRy: 0.66, hipRy: 0.15, spRx: 0.05, hipZ: -0.05, hipX: 0.05, hdRy: -0.75, jaw: 0.3, rx: 0.16, ry: 0.0, rz: 0.36, rh: 2.2, rp: -0.2, rr: -1.2, re: 0.6, two: 1, twoAt: -0.42 },
    { t: C, e: 'in3', spRy: -0.1, chRy: -0.2, hipRy: -0.08, spRx: 0.18, hipZ: 0.2, hipY: -0.1, fRz: 0.3, hdRy: 0.24, jaw: 0.6, rx: -0.1, ry: -0.04, rz: 0.52, rh: 0.0, rp: 0.1, rr: -1.3, re: 0.6, two: 1, twoAt: -0.42 },
    { t: 0.47, e: 'out', spRy: -0.32, chRy: -0.6, hipRy: -0.16, spRx: 0.08, hipZ: 0.18, hipY: -0.08, fRz: 0.3, hdRy: 0.7, jaw: 0.3, rx: -0.42, ry: 0.06, rz: 0.24, rh: -1.3, rp: -0.35, rr: -1.2, re: 0.7, two: 1, twoAt: -0.42 },
    { t: 0.62, spRy: -0.3, chRy: -0.56, hipRy: -0.15, spRx: 0.08, hipZ: 0.17, hipY: -0.08, fRz: 0.28, hdRy: 0.66, jaw: 0.1, rx: -0.42, ry: 0.05, rz: 0.24, rh: -1.38, rp: -0.35, rr: -1.2, re: 0.7, two: 1, twoAt: -0.42 },
  ], { out: 0.64 });

  const top = { rx: -0.1, ry: 0.66, rz: 0.12, rh: 0, rp: -2.35, rr: 0, re: 0.75, two: 1, twoAt: -0.4 };
  const down = { rx: -0.06, ry: -0.1, rz: 0.55, rh: 0, rp: 0.06, rr: 0, re: 0.35, two: 1, twoAt: -0.4 };
  // Ground Slam. The cast already lifted the maul; `entry` drops us in just before it lands.
  const slam = k(900, [zero,
    { t: 0.17, e: 'out', spRx: -0.42, chRx: -0.28, hipY: 0.06, hipZ: -0.1, hdRx: 0.4, fLy: 0.12, fLz: 0.1, jaw: 0.5, ...top },
    { t: C, e: 'in3', spRx: 0.32, chRx: 0.18, hipY: -0.32, hipZ: 0.18, hdRx: -0.42, fLy: 0, fLz: 0.3, fRz: -0.12, jaw: 0.8, ...down },
    { t: 0.42, e: 'out', spRx: 0.26, chRx: 0.13, hipY: -0.27, hipZ: 0.16, hdRx: -0.36, fLy: 0, fLz: 0.3, fRz: -0.12, jaw: 0.7, ...down, ry: -0.04, rp: -0.06 },
    { t: 0.5, e: 'in', spRx: 0.32, chRx: 0.18, hipY: -0.32, hipZ: 0.17, hdRx: -0.4, fLy: 0, fLz: 0.3, fRz: -0.12, jaw: 0.5, ...down },
    { t: 0.68, spRx: 0.3, chRx: 0.16, hipY: -0.3, hipZ: 0.16, hdRx: -0.38, fLy: 0, fLz: 0.28, fRz: -0.1, jaw: 0.2, ...down },
  ], { out: 0.7, entry: C - 0.085 });
  // Wind-up over the whole cast: plant, heave, strain at the top, tip over the balance point at the end.
  const slamCast = clip(1700, fitKeys(f, [
    { t: 0, spRx: 0.08, chRx: 0.04, hipY: -0.04, hipZ: 0, hdRx: 0, fLy: 0, fLz: 0, fRz: 0, jaw: 0, rx: -0.12, ry: -0.18, rz: 0.4, rh: 0.4, rp: 0.2, rr: 0, re: 0.4, two: 1, twoAt: -0.4 },
    { t: 0.12, e: 'out', spRx: 0.24, chRx: 0.12, hipY: -0.16, hipZ: 0.05, hdRx: -0.15, fLy: 0, fLz: 0.06, fRz: -0.06, jaw: 0.1, rx: -0.12, ry: -0.24, rz: 0.42, rh: 0.1, rp: 0.35, rr: 0, re: 0.4, two: 1, twoAt: -0.4 },
    { t: 0.45, e: 'io', spRx: -0.18, chRx: -0.12, hipY: 0.0, hipZ: -0.04, hdRx: 0.16, fLy: 0, fLz: 0.12, fRz: -0.08, jaw: 0.3, rx: -0.12, ry: 0.42, rz: 0.36, rh: 0, rp: -1.4, rr: 0, re: 0.7, two: 1, twoAt: -0.4 },
    { t: 0.76, e: 'out', spRx: -0.42, chRx: -0.28, hipY: 0.07, hipZ: -0.1, hdRx: 0.4, fLy: 0.05, fLz: 0.14, fRz: -0.1, jaw: 0.6, ...top },
    { t: 0.93, spRx: -0.46, chRx: -0.3, hipY: 0.09, hipZ: -0.12, hdRx: 0.42, fLy: 0.14, fLz: 0.14, fRz: -0.1, jaw: 0.8, ...top, rp: -2.5, ry: 0.68 },
    { t: 1, e: 'in', spRx: -0.2, chRx: -0.12, hipY: -0.04, hipZ: 0.0, hdRx: 0.1, fLy: 0.08, fLz: 0.22, fRz: -0.12, jaw: 0.9, ...top, rp: -1.7, ry: 0.56, rz: 0.32 },
  ]));
  // Hurl Boulder: rip a slab out of the ground, hoist it one-handed, wind back.
  const throwCast = clip(1500, fitKeys(f, [
    { t: 0, prop: 0, spRx: 0.1, chRy: 0, spRy: 0, hipY: -0.05, hdRx: 0, hdRy: 0, fLz: 0, fRz: 0, two: 0, rx: -0.42, ry: -0.2, rz: 0.2, rh: -0.2, rp: 0.5, lx: 0.4, ly: -0.2, lz: 0.4, lh: 0, lp: 0.4, lr: 0, le: 0.2 },
    { t: 0.22, e: 'out', prop: 0, spRx: 0.5, chRy: -0.3, spRy: -0.1, hipY: -0.34, hdRx: -0.3, hdRy: 0.2, fLz: 0.1, fRz: -0.1, two: 0, rx: -0.5, ry: -0.05, rz: 0.1, rh: -0.6, rp: 0.3, lx: 0.24, ly: -0.42, lz: 0.42, lh: 0, lp: 0.6, lr: 0, le: 0.1 },
    { t: 0.3, prop: 0.7, spRx: 0.48, hipY: -0.33 },
    { t: 0.68, e: 'out', prop: 1, spRx: -0.26, chRy: 0.2, spRy: 0.1, hipY: 0.0, hdRx: 0.1, hdRy: -0.2, fLz: 0.0, fRz: 0.0, two: 0, rx: -0.5, ry: -0.05, rz: 0.24, rh: -0.5, rp: 0.3, lx: 0.4, ly: 0.7, lz: 0.05, lh: 0, lp: -1.6, lr: 0, le: 0.6 },
    { t: 1, prop: 1, spRx: -0.36, chRy: 0.42, spRy: 0.18, hipY: 0.02, hdRx: 0.2, hdRy: -0.45, fLz: 0.0, fRz: 0.0, two: 0, rx: -0.46, ry: 0.02, rz: 0.32, rh: -0.4, rp: 0.1, lx: 0.42, ly: 0.68, lz: -0.1, lh: 0, lp: -1.9, lr: 0, le: 0.7 },
  ]));
  const hurl = k(800, [{ ...zero, prop: 1 },
    { t: 0.17, e: 'out', prop: 1, spRx: -0.36, chRy: 0.45, spRy: 0.18, hdRy: -0.45, two: 0, rx: -0.46, ry: 0.02, rz: 0.32, rh: -0.4, rp: 0.1, lx: 0.42, ly: 0.68, lz: -0.12, lh: 0, lp: -1.9, lr: 0, le: 0.7 },
    { t: C - 0.02, e: 'in3', prop: 1, spRx: 0.36, chRy: -0.4, spRy: -0.16, hipZ: 0.18, hipY: -0.14, fLz: 0.3, hdRy: 0.4, jaw: 0.6, two: 0, rx: -0.56, ry: 0.0, rz: -0.1, rh: -0.9, rp: 0.2, lx: 0.12, ly: 0.36, lz: 0.56, lh: 0, lp: -0.4, lr: 0, le: 0.5 },
    { t: C, e: 'lin', prop: 0 },
    { t: 0.52, e: 'out', prop: 0, spRx: 0.46, chRy: -0.55, spRy: -0.2, hipZ: 0.2, hipY: -0.18, fLz: 0.3, hdRy: 0.5, jaw: 0.4, two: 0, rx: -0.58, ry: 0.0, rz: -0.14, rh: -0.9, rp: 0.2, lx: -0.05, ly: -0.1, lz: 0.5, lh: 0, lp: 0.4, lr: 0, le: 0.4 },
  ], { out: 0.62, entry: C - 0.14 });
  const roar = k(900, [zero,
    { t: 0.14, e: 'out', spRx: 0.2, hipY: -0.14, hdRx: 0.2 },
    { t: C, e: 'back', spRx: -0.36, chRx: -0.24, hdRx: -0.1, hipY: 0.04, jaw: 0.9, two: 0, rx: -0.58, ry: 0.2, rz: 0.2, rh: -0.7, rp: -0.9, rr: 0, re: 0.6, lx: 0.6, ly: 0.2, lz: 0.2, lh: 0, lp: -0.5, lr: 0, le: 0.6 },
    { t: 0.7, spRx: -0.32, chRx: -0.2, hdRx: -0.06, hipY: 0.03, jaw: 0.8, two: 0, rx: -0.58, ry: 0.18, rz: 0.2, rh: -0.7, rp: -0.85, rr: 0, re: 0.6, lx: 0.6, ly: 0.18, lz: 0.2, lh: 0, lp: -0.5, lr: 0, le: 0.6 },
  ], { out: 0.72 });

  return {
    // At ease the maul drags: head on the dirt out to the right.
    relax: poseOf(fitPose(f, {
      hipY: -0.07, spRx: hunch.sp, chRx: hunch.ch, hdRx: hunch.hd, fRx: -0.05, fLx: 0.06, fLz: 0.08, fRh: -0.35, fLh: 0.35,
      rx: -0.42, ry: -0.16, rz: 0.26, rh: -0.35, rp: 0.2, rr: 0, re: 0.3, lx: 0.44, ly: -0.24, lz: 0.26, lh: 0.2, lp: 0.2, lr: 0, le: 0.3, two: 0, twoAt: -0.4,
    })),
    ready: poseOf(fitPose(f, {
      hipY: -0.13, spRx: hunch.sp + 0.06, chRx: hunch.ch, hdRx: hunch.hd - 0.04, hipRy: -0.18, chRy: 0.0, hdRy: 0.14, fRx: -0.1, fLx: 0.1, fRz: -0.12, fLz: 0.16, fRh: -0.5, fLh: 0.2,
      rx: -0.2, ry: -0.1, rz: 0.42, rh: -0.75, rp: -0.75, rr: 0, re: 0.5, lx: 0.4, ly: -0.1, lz: 0.36, lh: 0, lp: 0, lr: 0, le: 0.5, two: 1, twoAt: -0.42,
    })),
    run: fitPose(f, { rx: -0.3, ry: -0.12, rz: 0.36, rh: -0.95, rp: -0.45, re: 0.6, two: 0, lx: 0.46, ly: -0.1, lz: 0.2, le: 0.5 }),
    gait: { stride: 1.12, lift: 1.0, bob: 0.1, lean: 0.16, twist: 0.3, sway: 2.2, swingR: 0.08, swingL: 0.26, swingUp: 0.3 },
    clips: { attack: [swingR, swingL], swing: [swingR], slam: [slam], throw: [hurl], shoot: [hurl], shout: [roar], nova: [slam], bless: [roar], bash: [swingL], dash: [swingR], loot: [lootClip(f)] },
    casts: { slam: slamCast, throw: throwCast, swing: slamCast, channel: slamCast },
    death: deathClip(f, { dir: 'front', thick: 0.36, twist: 0.2, dur: 1000, gripUp: 0.08 }),
    idle: { breath: 1.8, rate: 1.5, sway: 1.5 },
    flinch: 0.5,
  };
}
