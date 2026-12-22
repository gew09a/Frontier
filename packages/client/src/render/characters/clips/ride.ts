import { CH, poseOf, type Pose, type PoseSpec } from '../channels.ts';
import { fitFor, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';

/** Sitting on something that moves. The legs hold on, the back gives, the head looks where they are going. */

export interface RideMotion { /** 0 on its feet … 1 on its wings. */ fly: number; /** Leaning, + to its right; nose down is +. */ bank: number; pitch: number; /** How hard it rows, and where in the beat it is. */ row: number; beat: number; /** Strokes so far; a change means one has just come down. */ beats: number }
/** Hips to the sole of the foot when sitting, and how far out and forward the stirrup hangs. The saddle is built to the same numbers. */
export const SEAT = { drop: 0.6, out: 0.43, ahead: 0.17, cushion: 0.12 } as const;

const legs = (s: RigSpec): PoseSpec => ({ fRx: -(SEAT.out - s.hipW), fLx: SEAT.out - s.hipW, fRy: s.hipY - SEAT.drop, fLy: s.hipY - SEAT.drop, fRz: SEAT.ahead, fLz: SEAT.ahead, fRp: -0.12, fLp: -0.12, fRh: -0.42, fLh: 0.42 });
const back: PoseSpec = { hipRx: -0.06, spRx: 0.1, chRx: 0.04, hdRx: -0.06 };
const pose = (s: RigSpec, hands: PoseSpec): Pose => poseOf({ ...fitPose(fitFor(s), { ...back, ...hands }), ...legs(s) });

/** One hand for the reins; the other knows what to do with what it carries. */
export const RIDING: Readonly<Record<string, (s: RigSpec) => Pose>> = {
  // Sword laid back over the shoulder, shield on the bridle arm.
  warrior: (s) => pose(s, { rx: -0.34, ry: -0.02, rz: 0.32, rh: -0.12, rp: -2.35, rr: 0, re: 0.3, lx: 0.16, ly: -0.14, lz: 0.42, lh: 0.35, lp: 0, lr: 0, le: 0.1, chRy: -0.06 }),
  // Staff upright beside the knee like a lance at rest.
  mage: (s) => pose(s, { rx: -0.4, ry: -0.12, rz: 0.3, rh: 0, rp: -1.42, rr: 0, re: 0.25, lx: 0.07, ly: -0.2, lz: 0.42, lh: -0.3, lp: 0, lr: 0, le: 0.1 }),
  // Bow low on the near side, reins in the string hand.
  ranger: (s) => pose(s, { rx: -0.06, ry: -0.2, rz: 0.42, rh: 0.3, rp: 0, rr: 0, re: 0.1, lx: 0.52, ly: -0.1, lz: 0.16, lh: 1.05, lp: -1.2, lr: 0, le: 0.25 }),
};
export const ridingPose = (def: string, s: RigSpec): Pose => (RIDING[def] ?? RIDING.mage!)(s);

/** The back answers the beat, leans against the climb and into the turn. */
export function sitting(p: Pose, m: RideMotion, time: number): void {
  const w = m.fly, push = Math.sin(m.beat - 0.9) * m.row * w, lean = m.pitch * w;
  p[CH.spRx] = p[CH.spRx]! + 0.05 * push + 0.16 * w * (1 - m.row) - lean * 0.32; p[CH.chRx] = p[CH.chRx]! + 0.04 * push - lean * 0.3 + 0.06 * w; p[CH.hdRx] = p[CH.hdRx]! - 0.06 * push - lean * 0.18 - 0.14 * w * (1 - m.row);
  p[CH.hipRz] = p[CH.hipRz]! - m.bank * 0.1; p[CH.spRz] = p[CH.spRz]! - m.bank * 0.16; p[CH.chRz] = p[CH.chRz]! - m.bank * 0.12; p[CH.hdRz] = p[CH.hdRz]! - m.bank * 0.3;
  p[CH.chRy] = p[CH.chRy]! - m.bank * 0.18; p[CH.hdRy] = p[CH.hdRy]! - m.bank * 0.35;
  p[CH.hipY] = p[CH.hipY]! + 0.022 * push; p[CH.ly] = p[CH.ly]! + 0.02 * push + 0.004 * Math.sin(time * 2.1); p[CH.ry] = p[CH.ry]! + 0.016 * push;
}
