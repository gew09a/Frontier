import { CH, FIRST_ABSOLUTE, newPose, poseOf, type Pose, type PoseSpec } from '../channels.ts';
import { fitFor, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';

/**
 * Swimming, for everybody on two legs. Out of a fight one swims with both hands: on the surface arm over arm with the head up, so that
 * whoever swims behind sees somebody swimming; below it stretched out the way one is going, up and down included. With something to do (a blow, a spell, an enemy) one treads
 * water instead, half upright, and the hands do what they do on land.
 */
export interface Afloat { /** 0 on land, 1 on the surface, 2 below it. */ swim?: number; speed: number; moveAngle: number; vy: number }

/** The surface over the soles of whoever floats in it (shared/movement.ts SWIM_DEPTH), and how far under it the hips lie while swimming on. */
const FLOATS = 1.3, LIES = 0.24;
/** The hips of whoever swims below: one is drawn as high over one's own place as when standing. */
const MIDDLE = 0.95;
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Body space: +y runs along the spine to the head, +z is where the chest looks. Lying in the water that is forward, and down.
/** Stretched out: the glide between two strokes. */
const GLIDE: PoseSpec = { rx: -0.11, ry: 0.72, rz: 0.12, rh: 0, rp: -1.45, rr: 0, re: 0.75, lx: 0.11, ly: 0.72, lz: 0.12, lh: 0, lp: -1.45, lr: 0, le: 0.75, fRp: 1.15, fLp: 1.15, fRx: 0.05, fLx: -0.05, fRz: -0.1, fLz: -0.1 };
/** Hands wide, on their way down and back; the legs still trail. */
const PULL: PoseSpec = { rx: -0.66, ry: 0.36, rz: 0.2, rh: 0.5, rp: -0.5, rr: 0, re: 0.7, lx: 0.66, ly: 0.36, lz: 0.2, lh: -0.5, lp: -0.5, lr: 0, le: 0.7, fRp: 1.1, fLp: 1.1, fRz: -0.12, fLz: -0.12 };
/** Hands together under the chin, knees out, heels up. */
const GATHER: PoseSpec = { rx: -0.1, ry: 0.12, rz: 0.34, rh: 0.3, rp: -0.9, rr: 0, re: 0.15, lx: 0.1, ly: 0.12, lz: 0.34, lh: -0.3, lp: -0.9, lr: 0, le: 0.15, fRx: -0.16, fRy: 0.4, fRz: -0.08, fRp: 0.35, fRh: -0.7, fLx: 0.16, fLy: 0.4, fLz: -0.08, fLp: 0.35, fLh: 0.7 };
/** Hands out to the sides, as on a table: they keep one up, and the elbows out. */
const SCULL: PoseSpec = { rx: -0.5, ry: 0.0, rz: 0.24, rh: 0.5, rp: 0.1, rr: 0.4, re: 0.35, lx: 0.5, ly: 0.0, lz: 0.24, lh: -0.5, lp: 0.1, lr: -0.4, le: 0.35, fRp: 0.7, fLp: 0.7 };
/** Where in a stroke each of them is: pull, gather, shoot, glide. */
const AT = [0, 0.26, 0.52, 0.72, 1] as const;

export interface Swimmer {
  /** How much of all this is on, 0..1. */
  readonly w: number;
  /** Hands free and both arms at it: whatever was in them is on the back. */
  readonly stowed: number;
  /** How far it is stretched out, 0..1. */
  readonly lying: number;
  /** Strokes so far. */
  readonly strokes: number;
  /** Instead of the gait. `busy`: hands and eyes are needed elsewhere. */
  apply(p: Pose, dt: number, m: Afloat, scale: number, busy: boolean, time: number): void;
}

export function createSwimmer(s: RigSpec, seed: number): Swimmer {
  const f = fitFor(s), [glide, pull, gather, scull] = [GLIDE, PULL, GATHER, SCULL].map((q) => poseOf(fitPose(f, q))) as [Pose, Pose, Pose, Pose], keys = [glide, pull, gather, glide, glide];
  const leg = s.thigh + s.shin, crawl = newPose();
  /** Arm over arm: `a` runs from the hand ahead (0) down through the water to the hip (half way round) and back over it, elbow first. */
  const arm = (o: number, side: number, a: number): void => {
    const over = Math.max(0, -Math.sin(a)), x = 0.2 + 0.34 * over + 0.08 * Math.max(0, Math.sin(a));
    crawl[o] = side * (x * f.arm + f.sx * Math.min(1, x / 0.33)); crawl[o + 1] = (0.24 + 0.5 * Math.cos(a)) * f.arm + f.dy; crawl[o + 2] = (0.06 + (Math.sin(a) > 0 ? 0.42 : 0.3) * Math.sin(a)) * f.arm;
    crawl[o + 3] = -side * 0.3; crawl[o + 4] = -1.1 + 0.9 * Math.max(0, Math.sin(a)); crawl[o + 5] = 0; crawl[o + 6] = 0.35 + 0.65 * over;
  };
  let w = 0, stowed = 0, strokes = 0, phase = 0, on = 0, under = 0, pitch = 0, turn = 0, roll = 0, lie = 0, last = 0;
  const add = (p: Pose, c: number, v: number): void => { p[c] = p[c]! + v; };
  return {
    get w() { return w; }, get stowed() { return stowed; }, get strokes() { return strokes; }, get lying() { return lie * w; },
    apply(p, dt, m, scale, busy, time) {
      const swims = (m.swim ?? 0) > 0, below = m.swim === 2, speed = m.speed / scale, fresh = w < 0.02;
      const ease = (k: number): number => (fresh ? 1 : 1 - Math.exp(-dt * k));
      w += ((swims ? 1 : 0) - w) * (1 - Math.exp(-dt * (swims ? 9 : 14)));
      if (!swims && w < 0.004) { w = 0; stowed = 0; lie = on = 0; return; }
      if (swims) under += ((below ? 1 : 0) - under) * ease(6);
      const up = below ? m.vy / scale : 0, all = Math.hypot(speed, up), back = Math.abs(m.moveAngle) > Math.PI * 0.6;
      // Lying down takes some way: whoever only shifts his place stays upright.
      const goes = swims && all > 0.5 && !busy && !back ? smooth(0.5, 1.9, all) : 0;
      on += (goes - on) * ease(5.5);
      stowed += ((swims && !busy ? 1 : 0) - stowed) * (1 - Math.exp(-dt * 11));

      // Angle between the spine and straight up. On the surface almost flat; below it along the way one is going, straight down included.
      const along = below ? Math.atan2(Math.max(speed, 0.001), up) : 1.2, steep = busy ? 0.16 + 0.1 * Math.min(3, all) : back ? -0.3 : 0.12;
      pitch += ((swims ? along * goes + steep * (1 - goes) : 0) - pitch) * ease(5);
      // The way one goes, whichever way one looks. Turned that way only as far as one lies.
      const side = back || speed < 0.4 ? 0 : m.moveAngle * goes, was = turn;
      turn += (side - turn) * ease(6);
      roll += (Math.max(-0.5, Math.min(0.5, dt > 0 ? (turn - was) / dt * 0.12 : 0)) - roll) * ease(4);
      lie = on;

      const rate = 0.5 + 0.12 * Math.min(5, all) - 0.12 * (1 - under);
      if (on > 0.05) phase += dt * rate * (0.4 + 0.6 * on);
      if (Math.floor(phase) !== last) { last = Math.floor(phase); strokes++; }
      const t = phase - Math.floor(phase); let i = 0; while (i < 3 && t >= AT[i + 1]!) i++;
      const k = smooth(AT[i]!, AT[i + 1]!, t), a = keys[i]!, b = keys[i + 1]!;
      const round = t * Math.PI * 2, top = 1 - under, kick = Math.sin(round * 3), turnOver = Math.sin(round) * lie * top;
      arm(CH.rx, -1, round); arm(CH.lx, 1, round + Math.PI);
      crawl[CH.fRy] = 0.03 * leg; crawl[CH.fLy] = 0.03 * leg; crawl[CH.fRz] = (-0.06 + 0.17 * kick) * leg; crawl[CH.fLz] = (-0.06 - 0.17 * kick) * leg; crawl[CH.fRp] = crawl[CH.fLp] = 1.1;
      const free = busy ? 0 : stowed, tread = time * (busy ? 5.6 : 3.4) + seed, still = 1 - lie;

      for (let c = 0; c < p.length; c++) {
        const deep = a[c]! + (b[c]! - a[c]!) * k, stroke = deep + (crawl[c]! - deep) * top, wave = scull[c]!;
        if (c >= FIRST_ABSOLUTE) { if (c <= CH.le) p[c] = p[c]! + (stroke * lie + wave * still - p[c]!) * w * free; else p[c] = p[c]! * (1 - w * free); }
        else if (c >= CH.fRx && c <= CH.fLh) p[c] = p[c]! * (1 - w) + (stroke * lie + wave * still) * w;
        // What the stance does to hips and back belongs to the ground; what a blow does to them comes later.
        else p[c] = p[c]! * (1 - w * (busy ? 0.45 : 0.85));
      }
      // Treading: the legs go round, one after the other; the hands draw small circles.
      const r = w * still, s1 = Math.sin(tread), c1 = Math.cos(tread), wide = busy ? 1.25 : 1;
      add(p, CH.fRy, r * leg * (0.2 + 0.14 * s1) * wide); add(p, CH.fRz, r * leg * (-0.08 + 0.24 * c1) * wide); add(p, CH.fRx, -r * leg * 0.12); add(p, CH.fLy, r * leg * (0.2 - 0.14 * s1) * wide); add(p, CH.fLz, r * leg * (-0.08 - 0.24 * c1) * wide); add(p, CH.fLx, r * leg * 0.12);
      const h = r * free, s2 = Math.sin(time * 2.3 + seed), c2 = Math.cos(time * 2.3 + seed);
      add(p, CH.rx, h * 0.07 * s2); add(p, CH.rz, h * 0.06 * c2); add(p, CH.lx, -h * 0.07 * s2); add(p, CH.lz, h * 0.06 * c2); add(p, CH.ry, h * 0.03 * c2); add(p, CH.ly, h * 0.03 * c2);
      // The back gives with the stroke, the head looks ahead: out of the water on the surface, as far as a neck goes below it.
      const beat = Math.sin(t * Math.PI * 2), lift = w * lie;
      const bend = under * beat;
      add(p, CH.spRx, lift * (-0.1 + 0.07 * bend)); add(p, CH.chRx, lift * (-0.12 + 0.08 * bend));
      // Arm over arm the shoulders roll with the arms, and the head does not.
      add(p, CH.spRy, w * 0.22 * turnOver); add(p, CH.chRy, w * 0.34 * turnOver); add(p, CH.hdRy, -w * 0.5 * turnOver); add(p, CH.hdRx, -lift * (0.55 + 0.42 * top + 0.05 * bend)); add(p, CH.hipRx, lift * (0.05 - 0.05 * beat));
      add(p, CH.spRx, r * 0.05);

      // The whole body turns about the hips, and those lie where the water carries them.
      const hip = s.hipY, bob = w * (under > 0.5 ? 0.035 * Math.sin(time * 1.4 + seed) * still : 0.03 * Math.sin(time * 1.7 + seed)) + lift * 0.03 * beat;
      const float = FLOATS / scale, treads = Math.min(hip, float - 0.62 * (hip / 0.86)), high = (1 - under) * ((float - LIES) * lie + treads * still) + under * (Math.min(MIDDLE, float) * lie + hip * still);
      const q = pitch * w, sn = Math.sin(q), cs = Math.cos(q), ry = turn * w;
      add(p, CH.rootRx, q); add(p, CH.rootRy, ry); add(p, CH.rootRz, roll * w);
      add(p, CH.rootY, (high - hip) * w + hip * (1 - cs) + bob); add(p, CH.rootX, -hip * sn * Math.sin(ry)); add(p, CH.rootZ, -hip * sn * Math.cos(ry));
    },
  };
}
