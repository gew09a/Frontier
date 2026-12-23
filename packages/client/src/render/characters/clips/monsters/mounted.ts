import type { AnimSet } from '../../animator.ts';
import { poseOf, type PoseSpec } from '../../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../../clip.ts';
import { fitFor, fitKeys, fitPose } from '../../fit.ts';
import type { RigSpec } from '../../rig.ts';
import { bowAnims } from '../bow.ts';

/**
 * Riders who are their own horse. The arms use the common grip frame; `hip*` is the animal, in metres
 * of this body and not of the reference one, so it is written apart from what is fitted.
 */
export interface MountedStyle { arms: 'lance' | 'bow' | 'staff' }
const zero = { t: 0, spRx: 0, chRx: 0, spRy: 0, chRy: 0, chRz: 0, hdRx: 0, hdRy: 0, jaw: 0, hipY: 0, hipZ: 0, hipRx: 0 };

export function mountedAnims(s: RigSpec, o: MountedStyle): AnimSet {
  const f = { ...fitFor(s), leg: 1 }, k = (dur: number, keys: readonly Key[], c?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), c);
  const lance = o.arms === 'lance', bow = o.arms === 'bow';
  const off: PoseSpec = lance ? { two: 1, twoAt: 0.55 } : { lx: 0.4, ly: 0.0, lz: 0.34, lh: 0.2, lp: -0.2, lr: 0, le: 0.4 };
  // Lance: the arms only aim it. The rest is half a ton arriving.
  const thrust = (y: number, p: number): Clip => k(760, [zero, { t: 0.17, e: 'out', hipZ: -0.14, hipRx: -0.05, spRy: -0.16, chRy: -0.4, hdRy: 0.5, rx: -0.4, ry: y, rz: -0.26, rh: 0.4, rp: p, rr: 0, re: 0.8, two: 1, twoAt: 0.7 }, { t: C, e: 'in3', hipZ: 0.3, hipRx: 0.05, hipY: -0.05, spRx: 0.28, spRy: 0.14, chRy: 0.3, hdRy: -0.36, hdRx: -0.2, jaw: 0.5, rx: -0.12, ry: y - 0.04, rz: 0.56, rh: -0.08, rp: p * 0.6 + 0.12, rr: 0, re: 0.3, two: 1, twoAt: 0.16 }, { t: 0.6, hipZ: 0.12, spRx: 0.1, chRy: -0.1, hdRy: 0.12, rx: -0.34, ry: y, rz: 0.02, rh: 0.3, rp: p, re: 0.6, two: 1, twoAt: 0.55 }], { out: 0.64 });
  const up = { hipRx: -0.72, hipY: 0.04, hipZ: -0.14, spRx: 0.3, chRx: 0.1, hdRx: -0.1, jaw: 0.6 };
  const trample = k(1050, [zero, { t: 0.18, e: 'out', ...up }, { t: C, e: 'in3', hipRx: 0.12, hipY: -0.16, hipZ: 0.2, spRx: 0.26, hdRx: -0.24, jaw: 0.7 }, { t: 0.62, hipRx: 0.06, hipY: -0.1, hipZ: 0.12, spRx: 0.16, hdRx: -0.14, jaw: 0.1 }], { out: 0.66, entry: C - 0.1 });
  const trampleCast = k(1500, [zero, { t: 0.2, e: 'out', hipY: -0.12, hipRx: 0.05 }, { t: 0.55, ...up }, { t: 0.94, ...up, hipRx: -0.84 }, { t: 1, e: 'in', ...up, hipRx: -0.56 }]);
  const couch = { hipZ: -0.14, hipY: -0.08, spRx: 0.22, spRy: -0.14, chRy: -0.3, hdRy: 0.42, hdRx: -0.14, rx: -0.38, ry: 0.1, rz: 0.06, rh: 0.36, rp: -0.02, rr: 0, re: 0.8, ...off };
  const chargeCast = k(1200, [zero, { t: 0.35, e: 'out', ...couch, hipZ: -0.06 }, { t: 0.93, ...couch, hipZ: -0.2, hipY: -0.12 }, { t: 1, e: 'in', ...couch, hipZ: -0.06 }]);
  const charge = k(900, [zero, { t: 0.15, e: 'out', ...couch }, { t: C, e: 'in', ...couch, hipZ: 0.1, chRy: -0.1, hdRy: 0.14, rz: 0.24, rh: 0.12 }, { t: 0.64, ...couch, hipZ: 0.14, chRy: -0.05, hdRy: 0.08, rz: 0.3, rh: 0.06, spRx: 0.34 }], { out: 0.7, entry: C - 0.08 });
  const cut = (d: 1 | -1): Clip => k(760, [zero, { t: 0.17, e: 'out', hipZ: -0.08, chRy: -0.45 * d, spRx: -0.1, hdRy: 0.5 * d, rx: d > 0 ? -0.5 : 0.2, ry: 0.5, rz: d > 0 ? -0.02 : 0.34, rh: d > 0 ? -0.4 : 1.8, rp: -1.7, rr: 0, re: 0.9 }, { t: C, e: 'in3', hipZ: 0.2, chRy: 0.32 * d, spRx: 0.32, hdRy: -0.34 * d, jaw: 0.5, rx: -0.1, ry: -0.04, rz: 0.56, rh: 0.1 * d, rp: 0.24, rr: 0, re: 0.4 }, { t: 0.5, e: 'out', hipZ: 0.18, chRy: 0.5 * d, spRx: 0.28, hdRy: -0.5 * d, rx: d > 0 ? 0.18 : -0.5, ry: -0.2, rz: 0.4, rh: 1.1 * d, rp: 0.5, re: 0.4 }], { out: 0.6 });
  // Bow: an archer on foot is an archer up here; only the ground moves differently.
  const shots = bow ? bowAnims(s) : null;
  const high = { spRx: -0.2, chRx: -0.18, hdRx: -0.3, jaw: 0.9, rx: -0.42, ry: 0.68, rz: 0.12, rh: 0, rp: -1.5, rr: 0, re: 0.6, two: 0, lx: 0.52, ly: 0.36, lz: 0.2, lh: 0.4, lp: -0.8, lr: 0, le: 0.6 };
  const song = k(1700, [{ ...zero, two: 0 }, { t: 0.25, e: 'out', ...high, ry: 0.4, ly: 0.2 }, { t: 0.5, ...high, chRz: 0.1 }, { t: 0.75, ...high, chRz: -0.1, hipRx: -0.06 }, { t: 1, ...high, hipRx: -0.1, ry: 0.74 }]);
  const call = k(900, [{ ...zero, two: 0 }, { t: 0.15, e: 'out', spRx: 0.12, hipY: -0.05, two: 0, rx: -0.4, ry: 0.1, rz: 0.34, rh: 0, rp: -1.4 }, { t: C, e: 'back', ...high, hipRx: -0.24 }, { t: 0.68, ...high, hipRx: -0.2 }], { out: 0.72, entry: 0.28 });
  const cast = k(720, [{ ...zero, two: 0 }, { t: 0.15, e: 'out', ...high }, { t: C, e: 'in', spRx: 0.26, chRx: 0.06, hipZ: 0.14, hdRx: -0.16, jaw: 0.6, rx: -0.14, ry: 0.2, rz: 0.56, rh: 0, rp: -0.3, rr: 0, re: 0.5, two: 0, lx: 0.3, ly: 0.2, lz: 0.5, lp: -0.3, le: 0.5 }, { t: 0.6, spRx: 0.2, hipZ: 0.1, rx: -0.16, ry: 0.16, rz: 0.54, rp: -0.2 }], { entry: C - 0.12 });
  const paw = k(1500, [{ ...zero, chRy: 0 }, { t: 0.2, hipRx: 0.03, spRx: 0.05, hdRx: 0.1 }, { t: 0.4, hdRy: 0.4, chRy: 0.12 }, { t: 0.7, hdRy: -0.4, chRy: -0.12 }, { ...zero, t: 1 }], { out: 0.9 });
  const relaxArms: PoseSpec = lance ? { rx: -0.46, ry: -0.02, rz: 0.2, rh: -0.05, rp: -1.45, rr: 0, re: 0.2, lx: 0.42, ly: -0.24, lz: 0.12, lh: 0.2, lp: 0.3, le: 0.2, two: 0, twoAt: 0.55 } : bow ? { rx: -0.36, ry: -0.27, rz: 0.08, rh: 0, rp: 0.3, rr: 0, re: 0.1, lx: 0.46, ly: -0.14, lz: 0.2, lh: 1.05, lp: -1.2, lr: 0, le: 0.15 } : { rx: -0.44, ry: 0.0, rz: 0.26, rh: 0, rp: -1.5, rr: 0, re: 0.3, lx: 0.4, ly: -0.22, lz: 0.16, lh: 0.2, lp: 0.3, le: 0.2 };
  const readyArms: PoseSpec = lance ? { chRy: -0.12, hdRy: 0.2, rx: -0.38, ry: 0.04, rz: 0.04, rh: 0.28, rp: -0.1, rr: 0, re: 0.6, two: 1, twoAt: 0.55 } : bow ? { chRy: -0.36, hdRy: 0.36, rx: 0.06, ry: -0.02, rz: 0.36, rh: 0.6, rp: 0, rr: 0, re: 0.55, lx: 0.58, ly: 0.08, lz: 0.34, lh: 1.3, lp: -1.34, lr: 0, le: 0.35 } : { rx: -0.42, ry: 0.06, rz: 0.3, rh: 0.2, rp: -1.2, rr: 0, re: 0.4, lx: 0.32, ly: 0.06, lz: 0.42, lh: 0.1, lp: -0.6, le: 0.4 };
  const strikes = lance ? [thrust(0.12, -0.02), thrust(0.0, 0.14)] : shots ? shots.clips.attack! : [cut(1), cut(-1)];
  return {
    relax: poseOf(fitPose(f, { plant: 1, hipY: -0.05, ...relaxArms })), ready: poseOf(fitPose(f, { plant: 1, hipY: -0.08, spRx: 0.1, hdRx: -0.1, fRz: -0.06, fLz: 0.04, ...readyArms })),
    run: fitPose(f, lance ? { rx: -0.42, ry: 0.02, rz: 0.08, rh: 0.12, rp: -0.35, re: 0.6, two: 0, lx: 0.4, ly: -0.06, lz: 0.2 } : bow ? { lx: 0.46, ly: -0.06, lz: 0.22, lh: 0.6, lp: -0.8, rx: -0.38, ry: -0.1, rz: 0.14 } : { rx: -0.44, ry: 0, rz: 0.14, rp: -0.9 }),
    gait: { stride: 1.05, lift: 1.05, bob: 0.06, lean: 0.06, twist: 1, sway: 1, swingR: 0, swingL: 0, swingUp: 0 }, beast: { trot: 0.7, gallop: 1.4, flex: 0.7, roll: 0.8 },
    clips: { attack: strikes, swing: [lance ? thrust(0.12, 0) : cut(1)], slam: [trample], nova: [trample], bash: [trample], dash: [charge], throw: shots?.clips.shoot ?? [cast], shoot: shots?.clips.shoot ?? [cast], shout: [call], bless: [call] },
    casts: { slam: trampleCast, nova: trampleCast, swing: chargeCast, dash: chargeCast, shoot: shots?.casts.shoot ?? song, throw: shots?.casts.shoot ?? song, channel: shots?.casts.shoot ?? song, shout: song, bless: song },
    // The legs fold first, and the rest looks surprised for as long as it takes to reach the ground.
    death: k(1250, [{ ...zero, rootRz: 0, rootX: 0, rootY: 0, limp: 0 }, { t: 0.13, e: 'out', hipRx: -0.3, hipZ: -0.08, spRx: -0.4, chRx: -0.2, hdRx: 0.3, jaw: 0.8, rx: -0.6, ry: 0.4, rz: 0.1, two: 0, lx: 0.6, ly: 0.4, lz: 0.1 }, { t: 0.4, e: 'in', hipY: -0.42, hipRx: 0.12, spRx: 0.3, chRx: 0.2, hdRx: 0.3, jaw: 0.4, limp: 0.4, rootRz: 0.1, rx: -0.5, ry: -0.1, rz: 0.3, two: 0, lx: 0.5, ly: 0, lz: 0.3 }, { t: 0.68, e: 'in', rootRz: 1.36, rootX: 0.55, rootY: 0.24, hipY: -0.2, hipRx: 0, spRz: -0.1, spRx: 0.2, hdRx: 0.1, limp: 0.7, two: 0, rx: -0.6, ry: 0.2, rz: 0.2, rp: 0, lx: 0.4, ly: -0.2, lz: 0.4 }, { t: 0.78, e: 'out', rootRz: 1.26, rootY: 0.28 }, { t: 1, e: 'in', rootRz: 1.4, rootX: 0.55, rootY: 0.24, hipY: -0.2, spRx: 0.24, spRz: -0.06, chRx: 0.2, hdRx: 0.2, limp: 1, jaw: 0.3, two: 0, rx: -0.6, ry: 0.1, rz: 0.24, lx: 0.4, ly: -0.24, lz: 0.42 }], { out: 1 }),
    idle: { breath: 1.1, rate: 1.7, sway: 1 }, flinch: 0.7, fidgets: { clips: [paw], every: 6 },
  };
}
