import type { Joint } from '../characters/rig.ts';
import type { ModelRig } from './bones.ts';
import { MOVE_STEP, type ArtClip, type Track } from './format.ts';

/** How every joint is turned, four numbers each, and how far the hips are from where they rest. */
export interface Stance { readonly q: Float32Array; readonly t: Float32Array }
export const newStance = (joints: number): Stance => { const q = new Float32Array(joints * 4); for (let i = 3; i < q.length; i += 4) q[i] = 1; return { q, t: new Float32Array(3) }; };
export const copyStance = (from: Stance, to: Stance): void => { to.q.set(from.q); to.t.set(from.t); };

export interface Motion {
  readonly secs: number; readonly loop: boolean; readonly speed: number; readonly blow: number;
  /** The whole body as the clip has it at this moment. */
  at(sec: number, out: Stance): void;
}

/** Cosine of half of a hundred and forty degrees, in the numbers of a clip. */
const LEAPS = 0.34 * 32767 * 32767;
/** `tall`: hips over the ground of whoever moves, and of whom the clip was made for: longer legs carry the hips further. */
export function motionOf(clip: ArtClip, track: Track, rig: ModelRig, tall = 1): Motion {
  const joints = rig.rig.names.length, still = newStance(joints), n = clip.turns.length, to = clip.turns.map((b) => rig.to[b]! * 4), { turns, moves } = track, last = clip.keys - 1, hips = clip.moves.findIndex((b) => rig.to[b] === rig.rig.index.hips), wide = clip.moves.length;
  for (const [b, x, y, z, w] of clip.still) still.q.set([x, y, z, w], rig.to[b]! * 4);
  return {
    secs: clip.secs, loop: clip.loop, speed: clip.speed ?? 0, blow: clip.blow ?? clip.secs * 0.35,
    at(sec, out) {
      out.q.set(still.q);
      const x = (clip.loop ? (((sec % clip.secs) + clip.secs) % clip.secs) / clip.secs : Math.max(0, Math.min(1, sec / clip.secs))) * last, a = Math.min(last, Math.floor(x)), b = Math.min(last, a + 1), f0 = x - a, q = out.q;
      for (let i = 0, o = a * n * 4, p = b * n * 4; i < n; i++, o += 4, p += 4) {
        // Half way between two that have nothing to do with each other lies nothing: then the nearer one.
        const near = turns[o]! * turns[p]! + turns[o + 1]! * turns[p + 1]! + turns[o + 2]! * turns[p + 2]! + turns[o + 3]! * turns[p + 3]! > LEAPS, f = near ? f0 : Math.round(f0), g = 1 - f;
        let v0 = turns[o]! * g + turns[p]! * f, v1 = turns[o + 1]! * g + turns[p + 1]! * f, v2 = turns[o + 2]! * g + turns[p + 2]! * f, v3 = turns[o + 3]! * g + turns[p + 3]! * f;
        const l = 1 / (Math.hypot(v0, v1, v2, v3) || 1), k = to[i]!; v0 *= l; v1 *= l; v2 *= l; v3 *= l;
        q[k] = v0; q[k + 1] = v1; q[k + 2] = v2; q[k + 3] = v3;
      }
      if (hips < 0) { out.t.fill(0); return; }
      const f = f0, g = 1 - f, o = (a * wide + hips) * 3, p = (b * wide + hips) * 3;
      for (let c = 0; c < 3; c++) out.t[c] = (moves[o + c]! * g + moves[p + c]! * f) * MOVE_STEP * tall;
    },
  };
}

/** `into` goes `k` of the way to `b`, the short way round. `share`: how much of that each joint does; null: all of them. */
export function blend(into: Stance, b: Stance, k: number, share: Float32Array | null = null): void {
  if (k <= 0) return;
  const p = into.q, q = b.q;
  for (let o = 0, i = 0; o < p.length; o += 4, i++) {
    const w = share ? k * share[i]! : k; if (w <= 0) continue;
    const s = p[o]! * q[o]! + p[o + 1]! * q[o + 1]! + p[o + 2]! * q[o + 2]! + p[o + 3]! * q[o + 3]! < 0 ? -w : w, g = 1 - w, x = p[o]! * g + q[o]! * s, y = p[o + 1]! * g + q[o + 1]! * s, z = p[o + 2]! * g + q[o + 2]! * s, v = p[o + 3]! * g + q[o + 3]! * s, l = 1 / (Math.hypot(x, y, z, v) || 1);
    p[o] = x * l; p[o + 1] = y * l; p[o + 2] = z * l; p[o + 3] = v * l;
  }
  const w = share ? k * share[HIPS]! : k; for (let c = 0; c < 3; c++) into.t[c] = into.t[c]! + (b.t[c]! - into.t[c]!) * w;
}
const HIPS = 2;

/** On top of `into`: what lies between `from` and `to`, `k` of it. For a jolt that goes through a body whatever it is doing. */
export function add(into: Stance, from: Stance, to: Stance, k: number, share: Float32Array | null = null): void {
  if (k <= 0) return;
  const p = into.q, a = from.q, b = to.q;
  for (let o = 0; o < p.length; o += 4) {
    if (share && share[o >> 2]! <= 0) continue;
    // The turn from one to the other, seen from the joint, and then a share of it.
    const ax = -a[o]!, ay = -a[o + 1]!, az = -a[o + 2]!, aw = a[o + 3]!, bx = b[o]!, by = b[o + 1]!, bz = b[o + 2]!, bw = b[o + 3]!;
    let x = aw * bx + ax * bw + ay * bz - az * by, y = aw * by - ax * bz + ay * bw + az * bx, z = aw * bz + ax * by - ay * bx + az * bw, w = aw * bw - ax * bx - ay * by - az * bz;
    if (w < 0) { x = -x; y = -y; z = -z; w = -w; }
    x *= k; y *= k; z *= k; w = 1 + (w - 1) * k; const l = 1 / (Math.hypot(x, y, z, w) || 1); x *= l; y *= l; z *= l; w *= l;
    const px = p[o]!, py = p[o + 1]!, pz = p[o + 2]!, pw = p[o + 3]!;
    p[o] = pw * x + px * w + py * z - pz * y; p[o + 1] = pw * y - px * z + py * w + pz * x; p[o + 2] = pw * z + px * y - py * x + pz * w; p[o + 3] = pw * w - px * x - py * y - pz * z;
  }
  if (!share) for (let c = 0; c < 3; c++) into.t[c] = into.t[c]! + (to.t[c]! - from.t[c]!) * k;
}

/** Onto the joints. */
export function wear(s: Stance, bones: readonly Joint[], rest: Float32Array, hips: number): void {
  for (let i = 1; i < bones.length; i++) bones[i]!.quaternion.set(s.q[i * 4]!, s.q[i * 4 + 1]!, s.q[i * 4 + 2]!, s.q[i * 4 + 3]!);
  bones[hips]!.position.set(rest[hips * 3]! - rest[3]! + s.t[0]!, rest[hips * 3 + 1]! - rest[4]! + s.t[1]!, rest[hips * 3 + 2]! - rest[5]! + s.t[2]!);
}
