import type { AnimSet } from '../animator.ts';
import { poseOf } from '../channels.ts';
import { clip, CONTACT as C, type Clip } from '../clip.ts';
import { fitFor, fitKeys, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';

/** Unarmed things: the scampering cinder imp and the knuckle-walking siege titan. */

export function impAnims(s: RigSpec): AnimSet {
  const f = fitFor(s);
  const k = (dur: number, keys: Parameters<typeof fitKeys>[1], o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o);
  const zero = { t: 0, rootY: 0, rootZ: 0, spRx: 0, chRx: 0, chRy: 0, hdRx: 0, hipY: 0, squash: 0, jaw: 0, fRy: 0, fLy: 0 };
  const swipe = (d: 1 | -1): Clip => k(520, [zero,
    { t: 0.14, e: 'out', hipY: -0.14, chRy: -0.5 * d, spRx: -0.1, squash: -0.12, ...(d > 0 ? { rx: -0.55, ry: 0.5, rz: -0.1, rp: -1.4, re: 0.8 } : { lx: 0.55, ly: 0.5, lz: -0.1, lp: -1.4, le: 0.8 }) },
    { t: C, e: 'in', rootY: 0.22, rootZ: 0.2, chRy: 0.5 * d, spRx: 0.3, squash: 0.12, jaw: 0.6, fRy: 0.12, fLy: 0.12, ...(d > 0 ? { rx: 0.05, ry: -0.05, rz: 0.56, rp: 0.3, re: 0.4 } : { lx: -0.05, ly: -0.05, lz: 0.56, lp: 0.3, le: 0.4 }) },
    { t: 0.55, e: 'in', rootY: 0, rootZ: 0.2, chRy: 0.6 * d, spRx: 0.34, squash: -0.14, jaw: 0.2, fRy: 0, fLy: 0, ...(d > 0 ? { rx: 0.2, ry: -0.2, rz: 0.4, rp: 0.5, re: 0.4 } : { lx: -0.2, ly: -0.2, lz: 0.4, lp: 0.5, le: 0.4 }) },
  ]);
  const shriek = k(560, [zero,
    { t: 0.15, e: 'out', hipY: -0.14, squash: -0.15, spRx: 0.2 },
    { t: C, e: 'back', rootY: 0.1, squash: 0.14, spRx: -0.3, hdRx: -0.3, jaw: 0.9, rx: -0.6, ry: 0.5, rz: 0, rp: -1.2, re: 0.8, lx: 0.6, ly: 0.5, lz: 0, lp: -1.2, le: 0.8 },
    { t: 0.62, rootY: 0, squash: 0.04, spRx: -0.25, hdRx: -0.25, jaw: 0.7, rx: -0.6, ry: 0.46, rz: 0, rp: -1.2, re: 0.8, lx: 0.6, ly: 0.46, lz: 0, lp: -1.2, le: 0.8 },
  ]);
  // Goes out like a coal: a pop, then slumps into a cold heap.
  const death = clip(700, fitKeys(f, [
    { t: 0, rootY: 0, squash: 0, hipY: 0, spRx: 0, hdRx: 0, rootRz: 0, jaw: 0 },
    { t: 0.2, e: 'out', rootY: 0.3, squash: 0.25, spRx: -0.4, hdRx: -0.4, jaw: 0.8, rx: -0.7, ry: 0.6, rz: 0, lx: 0.7, ly: 0.6, lz: 0 },
    { t: 0.62, e: 'in', rootY: 0, squash: -0.5, hipY: -0.3, spRx: 0.5, hdRx: 0.5, rootRz: 0.25, jaw: 0.2, rx: -0.6, ry: -0.2, rz: 0.2, lx: 0.6, ly: -0.2, lz: 0.2 },
    { t: 0.78, e: 'out', squash: -0.42 }, { t: 1, squash: -0.52, rootY: 0, hipY: -0.3, spRx: 0.55, hdRx: 0.6, rootRz: 0.25 },
  ]), { out: 1 });
  return {
    relax: poseOf(fitPose(f, { hipY: -0.12, spRx: 0.4, chRx: 0.1, hdRx: -0.4, fRx: -0.04, fLx: 0.04, fRh: -0.4, fLh: 0.4, rx: -0.5, ry: -0.1, rz: 0.24, rp: 0.3, re: 0.5, lx: 0.5, ly: -0.1, lz: 0.24, lp: 0.3, le: 0.5 })),
    ready: poseOf(fitPose(f, { hipY: -0.18, spRx: 0.45, chRx: 0.1, hdRx: -0.5, fRx: -0.08, fLx: 0.08, fRz: 0.06, fLz: -0.08, fRh: -0.4, fLh: 0.5, rx: -0.6, ry: 0.16, rz: 0.22, rp: -0.7, re: 0.8, lx: 0.6, ly: 0.12, lz: 0.26, lp: -0.7, le: 0.8 })),
    run: fitPose(f, { rx: -0.55, ry: 0.2, rz: -0.1, rp: -0.4, re: 0.9, lx: 0.55, ly: 0.2, lz: -0.1, lp: -0.4, le: 0.9 }),
    gait: { stride: 1.25, lift: 1.4, bob: 0.2, lean: 0.35, twist: 0.4, sway: 2, swingR: 0.18, swingL: 0.18, swingUp: 0.5 },
    clips: { attack: [swipe(1), swipe(-1)], shout: [shriek], bless: [shriek], nova: [shriek] },
    casts: {},
    death,
    idle: { breath: 2.4, rate: 5.2, sway: 2 },
    flinch: 1.6,
  };
}

/** Knuckle-walker. `plant` pins the fists to the ground gait; clips set it to 0 to free them. */
export function titanAnims(s: RigSpec, o: { sp: number; ch: number; hd: number; quad: { x: number; y: number; z: number } }): AnimSet {
  const f = fitFor(s);
  const k = (dur: number, keys: Parameters<typeof fitKeys>[1], c?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), c);
  const zero = { t: 0, spRx: 0, chRx: 0, chRy: 0, spRy: 0, hdRx: 0, hdRy: 0, hipY: 0, hipZ: 0, hipRx: 0, jaw: 0, chRz: 0 };
  // One paw lifts and rakes across while the other three limbs hold.
  const rake = (d: 1 | -1, dur: number): Clip => k(dur, [zero,
    { t: 0.17, e: 'out', plant: 0.0, spRx: -0.3, chRy: -0.4 * d, chRz: 0.14 * d, hdRy: 0.35 * d, jaw: 0.3, hipY: -0.06, ...(d > 0 ? { rx: -0.62, ry: 0.36, rz: 0.1, rp: -0.8, rh: -0.5, re: 0.9, lx: 0.4, ly: -0.36, lz: 0.42, le: 0.4 } : { lx: 0.62, ly: 0.36, lz: 0.1, lp: -0.8, lh: 0.5, le: 0.9, rx: -0.4, ry: -0.36, rz: 0.42, re: 0.4 }) },
    { t: C, e: 'in3', plant: 0, spRx: 0.1, chRy: 0.42 * d, chRz: -0.1 * d, hdRy: -0.3 * d, hipZ: 0.16, jaw: 0.7, ...(d > 0 ? { rx: 0.0, ry: -0.2, rz: 0.56, rp: 0.3, rh: 0.4, re: 0.5, lx: 0.46, ly: -0.36, lz: 0.36, le: 0.4 } : { lx: 0.0, ly: -0.2, lz: 0.56, lp: 0.3, lh: -0.4, le: 0.5, rx: -0.46, ry: -0.36, rz: 0.36, re: 0.4 }) },
    { t: 0.5, e: 'out', plant: 0, spRx: 0.12, chRy: 0.6 * d, chRz: -0.12 * d, hdRy: -0.45 * d, hipZ: 0.17, jaw: 0.4, ...(d > 0 ? { rx: 0.3, ry: -0.3, rz: 0.4, rp: 0.4, rh: 1.0, re: 0.5, lx: 0.48, ly: -0.36, lz: 0.34, le: 0.4 } : { lx: -0.3, ly: -0.3, lz: 0.4, lp: 0.4, lh: -1.0, le: 0.5, rx: -0.48, ry: -0.36, rz: 0.34, re: 0.4 }) },
  ], { out: 0.6 });
  const rear = { plant: 0, spRx: -0.62, chRx: -0.3, hipRx: -0.12, hipY: 0.1, hipZ: -0.12, hdRx: 0.5, jaw: 0.7, rx: -0.36, ry: 0.68, rz: 0.12, rh: 0, rp: -2, re: 0.8, lx: 0.36, ly: 0.68, lz: 0.12, lh: 0, lp: -2, le: 0.8 };
  const smash = { plant: 0, spRx: 0.12, chRx: 0.12, hipRx: 0.05, hipY: -0.2, hipZ: 0.2, hdRx: -0.25, jaw: 0.9, rx: -0.22, ry: -0.24, rz: 0.55, rh: 0, rp: 0.2, re: 0.4, lx: 0.22, ly: -0.24, lz: 0.55, lh: 0, lp: 0.2, le: 0.4 };
  const slam = k(1100, [zero, { t: 0.17, e: 'out', ...rear }, { t: C, e: 'in3', ...smash }, { t: 0.62, ...smash, hipY: -0.17, jaw: 0.3 }], { out: 0.66, entry: C - 0.08 });
  const slamCast = clip(1700, fitKeys(f, [
    { t: 0, plant: 1, spRx: 0, chRx: 0, hipRx: 0, hipY: 0, hipZ: 0, hdRx: 0, jaw: 0, rx: -0.4, ry: -0.3, rz: 0.4, rp: 0, rh: 0, re: 0.5, lx: 0.4, ly: -0.3, lz: 0.4, lp: 0, lh: 0, le: 0.5 },
    { t: 0.14, e: 'out', plant: 1, spRx: 0.12, chRx: 0.05, hipRx: 0, hipY: -0.14, hipZ: 0.04, hdRx: -0.1, jaw: 0.2 },
    { t: 0.6, ...rear, spRx: -0.5 }, { t: 0.93, ...rear, ry: 0.74, ly: 0.74 },
    { t: 1, e: 'in', ...rear, spRx: -0.3, chRx: -0.14, rz: 0.36, lz: 0.36, ry: 0.56, ly: 0.56, rp: -1.4, lp: -1.4 },
  ]));
  const bellow = { plant: 1, spRx: -0.16, chRx: -0.14, hdRx: -0.24, hipY: -0.06, hipZ: -0.06, jaw: 1 };
  const shoutCast = clip(1500, fitKeys(f, [{ t: 0, plant: 1, spRx: 0, chRx: 0, hdRx: 0, hipY: 0, hipZ: 0, jaw: 0 }, { t: 0.2, plant: 1, spRx: 0.1, chRx: 0.08, hdRx: 0.24, hipY: -0.08, hipZ: 0, jaw: 0.2 }, { t: 0.5, e: 'out', ...bellow }, { t: 1, ...bellow, hdRx: -0.32 }]));
  const roar = k(1000, [zero, { t: 0.14, e: 'out', spRx: 0.1, hdRx: 0.2, hipY: -0.08, plant: 1 }, { t: C, e: 'back', ...bellow }, { t: 0.7, ...bellow }], { out: 0.72, entry: 0.3 });
  const spit = k(800, [zero, { t: 0.16, e: 'out', plant: 1, spRx: -0.2, chRx: -0.1, hdRx: -0.35, jaw: 0.5, hipZ: -0.1 }, { t: C, e: 'in', plant: 1, spRx: 0.14, chRx: 0.06, hdRx: 0.0, jaw: 1, hipZ: 0.16 }, { t: 0.58, plant: 1, spRx: 0.12, chRx: 0.05, hdRx: 0.0, jaw: 0.9, hipZ: 0.15 }], { entry: C - 0.12 });
  const channel = clip(2600, fitKeys(f, [{ t: 0, plant: 1, spRx: 0, chRx: 0, hdRx: 0, jaw: 0, hipZ: 0, hipY: 0 }, { t: 0.9, plant: 1, spRx: -0.22, chRx: -0.12, hdRx: -0.3, jaw: 0.7, hipZ: -0.12, hipY: -0.05 }, { t: 1, plant: 1, spRx: -0.16, chRx: -0.1, hdRx: -0.24, jaw: 0.7, hipZ: -0.08, hipY: -0.05 }]));
  const sweepCast = clip(1500, fitKeys(f, [
    { t: 0, plant: 1, spRx: 0, chRy: 0, chRz: 0, hdRy: 0, jaw: 0, rx: -0.42, ry: -0.3, rz: 0.4, rp: 0, rh: 0, re: 0.5, lx: 0.42, ly: -0.36, lz: 0.42, le: 0.4, lp: 0, lh: 0 },
    { t: 0.3, e: 'out', plant: 0, spRx: -0.2, chRy: -0.3, chRz: 0.1, hdRy: 0.28, jaw: 0.3, rx: -0.6, ry: 0.2, rz: 0.2, rp: -0.6, rh: -0.4, re: 0.8, lx: 0.42, ly: -0.36, lz: 0.42, le: 0.4, lp: 0, lh: 0 },
    { t: 1, plant: 0, spRx: -0.34, chRy: -0.55, chRz: 0.18, hdRy: 0.5, jaw: 0.6, rx: -0.66, ry: 0.5, rz: 0.0, rp: -1.0, rh: -0.6, re: 1, lx: 0.4, ly: -0.36, lz: 0.44, le: 0.4, lp: 0, lh: 0 },
  ]));
  const death = clip(1500, fitKeys(f, [
    { t: 0, plant: 1, rootY: 0, rootRz: 0, rootRx: 0, spRx: 0, chRx: 0, hdRx: 0, hdRz: 0, hipY: 0, hipRx: 0, jaw: 0, fRz: 0, fLz: 0, fRx: 0, fLx: 0 },
    { t: 0.2, e: 'out', plant: 0.2, spRx: -0.4, chRx: -0.2, hdRx: -0.3, hipY: 0.02, jaw: 1, rx: -0.6, ry: 0.3, rz: 0.3, re: 0.7, lx: 0.55, ly: 0.2, lz: 0.4, le: 0.7 },
    { t: 0.55, e: 'in', plant: 0, spRx: 0.1, chRx: 0.05, hdRx: 0.0, hipY: -0.3, jaw: 0.6, rootRz: 0.05, rx: -0.6, ry: -0.2, rz: 0.36, re: 0.4, lx: 0.6, ly: -0.24, lz: 0.4, le: 0.4 },
    { t: 0.7, e: 'in', plant: 0, spRx: 0.3, chRx: 0.16, hdRx: 0.1, hdRz: 0.2, hipY: -0.5, hipRx: 0.2, jaw: 0.3, rootRz: 0.12, fRz: -0.3, fLz: -0.24, fRx: -0.12, fLx: 0.16, rx: -0.72, ry: -0.06, rz: 0.4, re: 0.4, lx: 0.74, ly: -0.1, lz: 0.4, le: 0.4 },
    { t: 0.8, e: 'out', hipY: -0.45, hdRx: 0.0 }, { t: 1, e: 'in', hipY: -0.5, hdRx: 0.14, hdRz: 0.26, jaw: 0.4 },
  ]), { out: 1 });

  const hands = { rx: -0.4, ry: -0.36, rz: 0.4, re: 0.55, lx: 0.4, ly: -0.36, lz: 0.4, le: 0.55 };
  return {
    relax: poseOf(fitPose(f, { hipY: -0.04, spRx: o.sp, chRx: o.ch, hdRx: o.hd, fRx: -0.05, fLx: 0.05, fRh: -0.3, fLh: 0.3, plant: 1, ...hands })),
    ready: poseOf(fitPose(f, { hipY: -0.09, spRx: o.sp + 0.04, chRx: o.ch, hdRx: o.hd - 0.1, fRx: -0.08, fLx: 0.08, fRz: -0.06, fLz: 0.05, fRh: -0.35, fLh: 0.3, plant: 1, jaw: 0.18, ...hands })),
    run: { spRx: 0.02 },
    gait: { stride: 0.95, lift: 0.9, bob: 0.07, lean: 0.08, twist: 0.16, sway: 1.8, swingR: 0, swingL: 0, swingUp: 0, quad: o.quad },
    clips: { attack: [rake(1, 1280), rake(-1, 1280)], swing: [rake(1, 1000)], slam: [slam], shout: [roar], nova: [slam], bless: [roar], throw: [spit], shoot: [spit], bash: [rake(-1, 900)], dash: [slam] },
    casts: { slam: slamCast, swing: sweepCast, shout: shoutCast, channel, throw: channel },
    death,
    idle: { breath: 1.6, rate: 1.05, sway: 0.8 },
    flinch: 0.25,
  };
}
