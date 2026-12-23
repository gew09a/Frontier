import type { AnimSet } from '../../animator.ts';
import { poseOf, type PoseSpec } from '../../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../../clip.ts';
import { fitFor, fitKeys, fitPose } from '../../fit.ts';
import type { RigSpec } from '../../rig.ts';
import { deathClip, lootClip } from '../shared.ts';

/** A gun off a ship's rail, carried by a man who is nearly wide enough for it. The flash is the `prop` bone. */
export function gunAnims(s: RigSpec, o: { hunch?: number; slow?: number } = {}): AnimSet {
  const f = fitFor(s), slow = o.slow ?? 1, h = o.hunch ?? 0.1, k = (dur: number, keys: readonly Key[], c?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), c);
  const zero = { t: 0, spRx: 0, chRx: 0, spRy: 0, chRy: 0, hdRx: 0, hdRy: 0, hipY: 0, hipZ: 0, fLz: 0, fRz: 0, rootZ: 0, prop: 0, jaw: 0 };
  const two = (at: number): PoseSpec => ({ two: 1, twoAt: at });
  const level = { spRy: -0.18, chRy: -0.4, spRx: 0.05, hdRy: 0.56, hdRx: 0.06, hipY: -0.1, fLz: 0.2, rx: -0.2, ry: 0.04, rz: 0.2, rh: 0.56, rp: -0.05, rr: 0, re: 0.7, ...two(0.42) };
  const aim = k(1500, [zero, { t: 0.25, e: 'out', ...level, rp: -0.5, ry: 0.1 }, { t: 0.5, ...level }, { t: 0.92, ...level, hipY: -0.14, hdRx: 0.1 }, { t: 1, ...level, hipY: -0.14 }]);
  // The gun goes off, and then it goes back, and he goes with it.
  const kick = { ...level, spRx: -0.3, chRx: -0.14, hipZ: -0.26, rootZ: -0.08, fRz: -0.3, rz: 0.02, ry: 0.14, rp: -0.55, hdRx: -0.16 };
  const fire = k(900 * slow, [zero, { t: 0.16, e: 'out', ...level }, { t: C - 0.012, e: 'lin', ...level, prop: 0 }, { t: C, e: 'lin', prop: 1 }, { t: C + 0.05, e: 'out', ...kick, prop: 0.6 }, { t: C + 0.09, e: 'lin', prop: 0 }, { t: 0.56, ...kick, spRx: -0.12, chRx: 0, hipZ: -0.16, rp: -0.35 }], { out: 0.62, entry: C - 0.06 });
  // Up close it is still forty pounds of bronze.
  const butt = k(820 * slow, [zero, { t: 0.17, e: 'out', spRy: 0.3, chRy: 0.6, hipZ: -0.06, hdRy: -0.7, rx: 0.0, ry: 0.22, rz: 0.3, rh: 1.9, rp: 0.2, rr: 0, re: 0.7, ...two(0.4) }, { t: C, e: 'in3', spRy: -0.12, chRy: -0.2, spRx: 0.2, hipZ: 0.22, hipY: -0.1, fRz: 0.32, hdRy: 0.24, jaw: 0.6, rx: -0.12, ry: 0.12, rz: 0.54, rh: 0.1, rp: -0.1, rr: 0, re: 0.6, ...two(0.4) }, { t: 0.5, e: 'out', spRy: -0.3, chRy: -0.5, hipZ: 0.2, fRz: 0.32, hdRy: 0.6, rx: -0.4, ry: 0.14, rz: 0.34, rh: -1.2, rp: -0.1, rr: 0, re: 0.7, ...two(0.4) }], { out: 0.6 });
  const shove = k(760 * slow, [zero, { t: 0.16, e: 'out', spRx: -0.12, hipZ: -0.12, rx: -0.2, ry: 0.1, rz: 0.12, rh: 1.4, rp: 0, rr: 0, re: 0.7, ...two(0.44) }, { t: C, e: 'in3', spRx: 0.24, hipZ: 0.24, hipY: -0.1, fLz: 0.34, jaw: 0.6, rx: -0.2, ry: 0.14, rz: 0.56, rh: 1.45, rp: 0, rr: 0, re: 0.6, ...two(0.44) }, { t: 0.56, spRx: 0.2, hipZ: 0.2, fLz: 0.3, rx: -0.2, ry: 0.12, rz: 0.52, rh: 1.45, rp: 0, ...two(0.44) }]);
  const laugh = k(1000, [zero, ...[0.16, 0.26, C, 0.46, 0.56, 0.66].map((t, i): Key => ({ t, spRx: i % 2 ? -0.1 : -0.2, chRx: i % 2 ? -0.05 : -0.14, hdRx: -0.24, jaw: i % 2 ? 0.3 : 0.9, rx: -0.36, ry: 0.1, rz: 0.24, rh: 0.3, rp: -1.2, rr: 0, re: 0.6, two: 0, lx: 0.5, ly: 0.3, lz: 0.2, lp: -0.8, le: 0.6 }))], { out: 0.74, entry: 0.28 });
  // Blow down it, look into it, think better of that.
  const tend = k(3000, [zero, { t: 0.15, spRx: 0.12, hdRx: 0.3, hdRy: -0.2, rx: -0.1, ry: 0.1, rz: 0.36, rh: 0.9, rp: -0.7, rr: 0, re: 0.5, ...two(0.35) }, { t: 0.4, spRx: 0.14, hdRx: 0.34, hdRy: -0.3, rx: -0.08, ry: 0.14, rz: 0.36, rh: 1.0, rp: -0.8, rr: 0, re: 0.5, ...two(0.35) }, { t: 0.5, hdRx: -0.1, hdRy: 0.1 }, { t: 0.7, hdRx: 0.3, hdRy: -0.3, rh: 1.0, rp: -0.8, rx: -0.08, ry: 0.14, rz: 0.36, re: 0.5, ...two(0.35) }, { ...zero, t: 1, two: 0 }], { out: 0.86 });
  return {
    relax: poseOf(fitPose(f, { spRx: h * 0.6, hdRx: -h * 0.4, fRx: -0.05, fLx: 0.06, fRh: -0.35, fLh: 0.35, rx: -0.4, ry: -0.06, rz: 0.24, rh: 0.5, rp: -1.1, rr: 0, re: 0.4, two: 1, twoAt: 0.36, lx: 0.3, ly: 0, lz: 0.4, lh: 0, lp: 0, lr: 0, le: 0.3 })),
    ready: poseOf(fitPose(f, { spRx: h, hdRx: -h, hipY: -0.1, hipRy: -0.24, chRy: -0.1, hdRy: 0.32, fRx: -0.08, fLx: 0.08, fRz: -0.16, fLz: 0.18, fRh: -0.5, rx: -0.3, ry: -0.1, rz: 0.2, rh: 0.5, rp: -0.2, rr: 0, re: 0.6, two: 1, twoAt: 0.42, lx: 0.3, ly: 0, lz: 0.4, lh: 0, lp: 0, lr: 0, le: 0.3 })),
    run: fitPose(f, { rx: -0.34, ry: -0.04, rz: 0.2, rh: 0.8, rp: -0.6, re: 0.6, two: 1, twoAt: 0.42 }),
    gait: { stride: 0.98, lift: 0.95, bob: 0.07, lean: 0.18, twist: 0.24, sway: 1.8, swingR: 0.05, swingL: 0.05, swingUp: 0.2 },
    clips: { attack: [butt, shove], swing: [butt], bash: [shove], slam: [fire], nova: [fire], throw: [fire], shoot: [fire], shout: [laugh], bless: [laugh], dash: [shove], loot: [lootClip(f)] },
    casts: { shoot: aim, throw: aim, channel: aim, slam: aim, nova: aim, swing: aim },
    death: deathClip(f, { dir: 'back', thick: 0.26, twist: -0.25, dur: 950 }), idle: { breath: 1.4, rate: 1.7, sway: 1.3 }, flinch: 0.7, fidgets: { clips: [tend], every: 7 },
  };
}
