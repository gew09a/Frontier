import * as THREE from 'three';
import type { Rng } from '@frontier/shared';
import { clamp01, lerp, outBack, outCubic } from './ease.ts';
import { RAMP_ID, type RampName } from './ramps.ts';
import type { ShapeName } from './shapes.ts';
import type { Solids } from './solids.ts';

/** How size changes over a particle's life. All of them end at zero: solids leave by shrinking, never by fading. */
export const Curve = {
  /** Full size at once, then an eased collapse. Sparks, chips. */
  pop: 0,
  /** Swells quickly, lingers, shrinks. Dust, smoke. */
  puff: 1,
  /** Shoots up with overshoot, stands, then collapses. Ice, shields, slabs. */
  spike: 2,
  /** Eases in and out. Motes. */
  soft: 3,
  /** Constant, gone at the end. Things that arrive somewhere. */
  hold: 4,
} as const;
export type CurveName = keyof typeof Curve;

export const Align = {
  /** Long axis along the velocity, stretched by speed. */
  velocity: 0,
  /** Tumbles about its own axis. */
  tumble: 1,
  /** Stands up from the ground, leaning outward, and stays that way. */
  fixed: 2,
  /** Turned to the camera: for shapes that are symbols. */
  face: 3,
  /** Upright with its flat side outward, like a shield on a wall. */
  plate: 4,
} as const;
export type AlignName = keyof typeof Align;

/** A burst of solids, as data. Lengths in metres, times in ms, angles in radians. `[a, b]` is a random range. */
export type Range = readonly [number, number];
export interface BurstSpec {
  shape: ShapeName;
  n: number;
  ramp: RampName;
  /** First and last tone on the ramp (0 hot … 4 dark). */
  stage?: Range;
  glow?: number;
  life: Range;
  /** Base thickness; `long` multiplies the long axis. */
  size: Range;
  long?: number;
  /** Thickness across the flat side, as a share of `size`. */
  flat?: number;
  /** Extra length per m/s while aligned to velocity. */
  stretch?: number;
  curve?: CurveName;
  align?: AlignName;
  /** Point first instead of head first: fire that climbs has its tip up. */
  tipFirst?: boolean;
  spin?: Range;
  /** Birth place around the origin. `body` fills a character-sized capsule, `rim` a circle. */
  from?: { k: 'point' } | { k: 'ball'; r: number } | { k: 'disc'; r: number; y?: number } | { k: 'rim'; r: number; y?: number; jitter?: number } | { k: 'body' };
  /** Speed away from the origin, straight up, and along the hit direction (with a cone half-angle for the last). */
  out?: Range; up?: Range; along?: Range; cone?: number;
  gravity?: number;
  drag?: number;
  /** Fraction of speed kept when hitting the ground; 0 sticks. Omit to ignore the ground. */
  bounce?: number;
  /** Polar motion around the origin instead of ballistics: radius from→to, height from→to, whole turns. */
  orbit?: { r: Range; h: Range; turns: Range; ease?: 'in' | 'out' | 'lin'; /** Start anywhere on a sphere instead of a circle. */ shell?: boolean };
  /** Spread births over this many ms. */
  over?: number;
  /** Stay attached to the followed entity instead of being left behind in the world. */
  follow?: boolean;
}

/** Where and how strongly a burst plays. */
export interface BurstAt {
  x: number; y: number; z: number;
  /** Unit direction of the blow. */
  dx: number; dy: number; dz: number;
  /** Size of the effect; also widens birth areas and speeds. */
  scale: number;
  /** Multiplies the count. */
  amount: number;
  /** How much it matters to me, 0 to 1: see matter.ts. Below one it leaves a third of the room for what does. */
  matter: number;
  /** Body the effect belongs to, for `from: body`. */
  height: number; radius: number;
  /** Moving frame index, or 0 for the world. */
  frame: number;
  /** Ramp id that stands in for `haze`: dust is the colour of the ground it came from. */
  dust: number;
}

const CAP = 1200;
const F = 36;
// Field offsets in the packed particle record.
const enum P { x, y, z, vx, vy, vz, qx, qy, qz, qw, ax, ay, az, spin, size, long, stretch, age, life, ramp, s0, s1, glow, curve, align, grav, drag, bounce, frame, r0, r1, h0, h1, turn, flat, dir }

const FORWARD = new THREE.Vector3(0, 0, 1);

export interface Particles {
  burst(spec: BurstSpec, at: BurstAt, rng: Rng): void;
  /** Advance and draw. `frames` holds xyz triples of the moving frames, `eye` the camera's orientation. */
  update(dt: number, solids: Solids, frames: Float32Array, eye: THREE.Quaternion): void;
  clear(): void;
  readonly alive: number;
}

const pick = (r: Range | undefined, rng: Rng, d = 0): number => (r ? lerp(r[0], r[1], rng()) : d);

export function createParticles(groundHeight: (x: number, z: number) => number): Particles {
  const data = new Float32Array(CAP * F);
  /** Orbit phase and easing do not fit the hot record; shape names are not numbers. */
  const phase = new Float32Array(CAP), orbitEase = new Uint8Array(CAP);
  const shapes: ShapeName[] = new Array<ShapeName>(CAP).fill('shard');
  let alive = 0;
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), spinQ = new THREE.Quaternion(), axis = new THREE.Vector3(), basis = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);

  const kill = (i: number) => {
    const last = --alive;
    if (i === last) return;
    data.copyWithin(i * F, last * F, last * F + F);
    phase[i] = phase[last]!; orbitEase[i] = orbitEase[last]!; shapes[i] = shapes[last]!;
  };

  /** Random unit vector, written to v. */
  const randomDir = (rng: Rng) => {
    const z = rng() * 2 - 1, a = rng() * Math.PI * 2, s = Math.sqrt(1 - z * z);
    return v.set(Math.cos(a) * s, z, Math.sin(a) * s);
  };

  return {
    get alive() { return alive; },
    clear() { alive = 0; },
    burst(spec, at, rng) {
      const count = Math.max(1, Math.round(spec.n * at.amount));
      const from = spec.from, k = at.scale, base = rng() * Math.PI * 2;
      const room = at.matter < 1 ? CAP * 0.65 : CAP;
      for (let i = 0; i < count && alive < room; i++) {
        const o = alive * F;
        // Even spacing with jitter: a ring of twelve shards should look placed, not rolled.
        const even = base + ((i + rng() * 0.7) / count) * Math.PI * 2;
        let ox = 0, oy = 0, oz = 0;
        let nx = Math.sin(even), ny = 0, nz = Math.cos(even);
        if (from === undefined || from.k === 'point') { randomDir(rng); nx = v.x; ny = v.y; nz = v.z; }
        else if (from.k === 'ball') { randomDir(rng); nx = v.x; ny = v.y; nz = v.z; const r = from.r * k * Math.cbrt(rng()); ox = nx * r; oy = ny * r; oz = nz * r; }
        else if (from.k === 'disc') { const r = from.r * k * Math.sqrt(rng()); ox = nx * r; oz = nz * r; oy = (from.y ?? 0) * k; }
        else if (from.k === 'rim') { const r = from.r * k * (1 + (rng() - 0.5) * (from.jitter ?? 0)); ox = nx * r; oz = nz * r; oy = (from.y ?? 0) * k; }
        else { const r = at.radius * (0.55 + 0.45 * rng()); ox = nx * r; oz = nz * r; oy = at.height * rng(); }

        const ground = from !== undefined && (from.k === 'disc' || from.k === 'rim');
        let px = at.x + ox, py = at.y + oy, pz = at.z + oz;
        if (ground && at.frame === 0) py = groundHeight(px, pz) + (from.y ?? 0) * k;

        const so = pick(spec.out, rng) * k, su = pick(spec.up, rng) * k, sa = pick(spec.along, rng) * k;
        let vx = nx * so, vy = ny * so + su, vz = nz * so;
        if (sa !== 0) {
          // A cone about the blow: random tilt, uniform around the axis.
          const c = spec.cone ?? 0.5;
          randomDir(rng);
          const tilt = Math.tan(Math.min(1.45, c * Math.sqrt(rng())));
          const dot = v.x * at.dx + v.y * at.dy + v.z * at.dz;
          let tx = v.x - at.dx * dot, ty = v.y - at.dy * dot, tz = v.z - at.dz * dot;
          const l = Math.hypot(tx, ty, tz) || 1;
          tx /= l; ty /= l; tz /= l;
          const m = 1 / Math.hypot(1, tilt);
          vx += (at.dx + tx * tilt) * m * sa; vy += (at.dy + ty * tilt) * m * sa; vz += (at.dz + tz * tilt) * m * sa;
        }
        if (at.frame > 0) { px = ox; py = oy; pz = oz; }

        data[o + P.x] = px; data[o + P.y] = py; data[o + P.z] = pz;
        data[o + P.vx] = vx; data[o + P.vy] = vy; data[o + P.vz] = vz;
        const align = Align[spec.align ?? 'velocity'];
        if (align === Align.velocity) { v.set(vx, vy, vz); if (v.lengthSq() < 1e-6) v.set(0, 1, 0); q.setFromUnitVectors(FORWARD, v.normalize()); }
        else if (align === Align.fixed) {
          // Standing things lean outward from the centre, each a little differently.
          v.set(nx * 0.42 + (rng() - 0.5) * 0.5, 1, nz * 0.42 + (rng() - 0.5) * 0.5).normalize();
          q.setFromUnitVectors(FORWARD, v);
          spinQ.setFromAxisAngle(FORWARD, rng() * 6.283);
          q.multiply(spinQ);
        } else if (align === Align.plate) {
          // x along the circle, y outward, z up (right-handed, or the quaternion is garbage).
          basis.makeBasis(v.set(-nz, 0, nx), axis.set(nx, 0, nz), UP);
          q.setFromRotationMatrix(basis);
        } else { randomDir(rng); spinQ.setFromAxisAngle(v, rng() * 6.283); q.copy(spinQ); }
        data[o + P.qx] = q.x; data[o + P.qy] = q.y; data[o + P.qz] = q.z; data[o + P.qw] = q.w;
        randomDir(rng);
        data[o + P.ax] = v.x; data[o + P.ay] = v.y; data[o + P.az] = v.z;
        data[o + P.spin] = pick(spec.spin, rng, align === Align.tumble ? 7 : 0) * (rng() < 0.5 ? -1 : 1);
        data[o + P.size] = pick(spec.size, rng) * k;
        data[o + P.long] = spec.long ?? 1;
        data[o + P.stretch] = spec.stretch ?? 0;
        data[o + P.flat] = spec.flat ?? 1;
        data[o + P.dir] = spec.tipFirst ? -1 : 1;
        data[o + P.life] = pick(spec.life, rng) / 1000;
        data[o + P.age] = spec.over ? -(spec.over / 1000) * ((i + rng()) / count) : 0;
        data[o + P.ramp] = spec.ramp === 'haze' ? at.dust : RAMP_ID[spec.ramp];
        data[o + P.s0] = spec.stage?.[0] ?? 0; data[o + P.s1] = spec.stage?.[1] ?? 2.6;
        data[o + P.glow] = spec.glow ?? 0;
        data[o + P.curve] = Curve[spec.curve ?? 'pop'];
        data[o + P.align] = align;
        data[o + P.grav] = spec.gravity ?? 0;
        data[o + P.drag] = spec.drag ?? 0;
        data[o + P.bounce] = spec.bounce ?? -1;
        data[o + P.frame] = at.frame;
        const orb = spec.orbit;
        data[o + P.turn] = orb ? pick(orb.turns, rng) * Math.PI * 2 + 1e-4 : 0;
        data[o + P.r0] = orb ? orb.r[0] * k * (0.85 + 0.3 * rng()) : 0; data[o + P.r1] = orb ? orb.r[1] * k : 0;
        data[o + P.h0] = orb ? orb.h[0] * k : 0; data[o + P.h1] = orb ? orb.h[1] * k * (0.8 + 0.4 * rng()) : 0;
        if (orb?.shell) {
          const up = rng() * 2 - 1;
          data[o + P.h0] = data[o + P.r0]! * up; data[o + P.r0] = data[o + P.r0]! * Math.sqrt(1 - up * up);
        }
        phase[alive] = even;
        orbitEase[alive] = orb?.ease === 'in' ? 1 : orb?.ease === 'lin' ? 2 : 0;
        if (orb) { data[o + P.x] = at.frame > 0 ? 0 : at.x; data[o + P.y] = at.frame > 0 ? 0 : at.y; data[o + P.z] = at.frame > 0 ? 0 : at.z; }
        shapes[alive] = spec.shape;
        alive++;
      }
    },
    update(dt, solids, frames, eye) {
      for (let i = alive - 1; i >= 0; i--) {
        const o = i * F;
        const age = (data[o + P.age] = data[o + P.age]! + dt), life = data[o + P.life]!;
        if (age >= life) { kill(i); continue; }
        if (age < 0) continue;
        const t = age / life, frame = data[o + P.frame]!;
        let x: number, y: number, z: number;
        let vx = data[o + P.vx]!, vy = data[o + P.vy]!, vz = data[o + P.vz]!;
        if (data[o + P.turn] !== 0) {
          const m = orbitEase[i], e = m === 1 ? t * t : m === 2 ? t : outCubic(t);
          const a = phase[i]! + data[o + P.turn]! * e, r = lerp(data[o + P.r0]!, data[o + P.r1]!, e);
          const nx = data[o + P.x]! + Math.sin(a) * r, ny = data[o + P.y]! + lerp(data[o + P.h0]!, data[o + P.h1]!, e), nz = data[o + P.z]! + Math.cos(a) * r;
          // Tangent plus inward pull, only used to aim the shape.
          const w = data[o + P.turn]!, dr = data[o + P.r1]! - data[o + P.r0]!;
          vx = Math.cos(a) * r * w + Math.sin(a) * dr; vz = -Math.sin(a) * r * w + Math.cos(a) * dr; vy = data[o + P.h1]! - data[o + P.h0]!;
          x = nx; y = ny; z = nz;
        } else {
          const d = Math.exp(-data[o + P.drag]! * dt);
          vx *= d; vz *= d; vy = vy * d - data[o + P.grav]! * dt;
          x = data[o + P.x]! + vx * dt; y = data[o + P.y]! + vy * dt; z = data[o + P.z]! + vz * dt;
          const b = data[o + P.bounce]!;
          if (b >= 0 && frame === 0 && vy < 0) {
            const g = groundHeight(x, z) + data[o + P.size]! * 0.25;
            if (y < g) { y = g; vy = -vy * b; vx *= 0.35 + b; vz *= 0.35 + b; data[o + P.spin] = data[o + P.spin]! * 0.4; if (b === 0 || vy < 0.5) { vx = 0; vy = 0; vz = 0; } }
          }
          data[o + P.x] = x; data[o + P.y] = y; data[o + P.z] = z;
          data[o + P.vx] = vx; data[o + P.vy] = vy; data[o + P.vz] = vz;
        }
        if (frame > 0) { x += frames[frame * 3]!; y += frames[frame * 3 + 1]!; z += frames[frame * 3 + 2]!; }

        let s: number;
        switch (data[o + P.curve]) {
          case Curve.puff: s = t < 0.22 ? outCubic(t / 0.22) : 1 - ((t - 0.22) / 0.78) ** 1.6; break;
          case Curve.spike: s = t < 0.16 ? outBack(t / 0.16) : t < 0.7 ? 1 : 1 - ((t - 0.7) / 0.3) ** 2; break;
          case Curve.soft: s = Math.sin(Math.PI * clamp01(t)) ** 0.7; break;
          case Curve.hold: s = t < 0.08 ? t / 0.08 : 1; break;
          default: s = 1 - t * t * t;
        }
        const size = data[o + P.size]! * Math.max(0, s);
        if (size < 0.002) continue;
        q.set(data[o + P.qx]!, data[o + P.qy]!, data[o + P.qz]!, data[o + P.qw]!);
        let long = data[o + P.long]!;
        if (data[o + P.align] === Align.velocity) {
          v.set(vx, vy, vz);
          const sp = v.length();
          if (sp > 0.05) {
            q.setFromUnitVectors(FORWARD, v.multiplyScalar(data[o + P.dir]! / sp));
            // Remembered, so a shard that comes to rest keeps lying the way it landed.
            data[o + P.qx] = q.x; data[o + P.qy] = q.y; data[o + P.qz] = q.z; data[o + P.qw] = q.w;
          }
          long += sp * data[o + P.stretch]!;
        } else if (data[o + P.align] === Align.face) q.copy(eye);
        else if (data[o + P.spin] !== 0) {
          axis.set(data[o + P.ax]!, data[o + P.ay]!, data[o + P.az]!);
          spinQ.setFromAxisAngle(axis, data[o + P.spin]! * age);
          q.premultiply(spinQ);
        }
        const stage = lerp(data[o + P.s0]!, data[o + P.s1]!, t);
        solids.put(shapes[i]!, x, y, z, q, size, size * data[o + P.flat]!, size * long, data[o + P.ramp]!, stage, data[o + P.glow]!, t);
      }
    },
  };
}
