import type { Joint, Rig } from '../characters/rig.ts';
import type { ModelRig } from './bones.ts';
import { MOVE_STEP, SWELL, type ArtClip, type Track } from './format.ts';

/** Joints that do more than turn. Most bodies have one, their hips; slime has a dozen, and swells. */
export interface Loose { readonly moved: readonly number[]; readonly swelled: readonly number[] }
/** How every joint is turned, four numbers each; how far the loose ones are from where they rest, and how large they are, three each. */
export interface Stance extends Loose { readonly q: Float32Array; readonly t: Float32Array; readonly s: Float32Array }
export function newStance(joints: number, of: Loose = { moved: [], swelled: [] }): Stance { const q = new Float32Array(joints * 4); for (let i = 3; i < q.length; i += 4) q[i] = 1; return { q, t: new Float32Array(joints * 3), s: new Float32Array(joints * 3).fill(1), moved: of.moved, swelled: of.swelled }; }
export function copyStance(from: Stance, to: Stance): void { to.q.set(from.q); if (from.moved.length) to.t.set(from.t); if (from.swelled.length) to.s.set(from.s); }
/** Everything any of these moves. */
export const looseOf = (all: readonly (Loose | null)[]): Loose => ({ moved: [...new Set(all.flatMap((m) => m?.moved ?? []))].sort((a, b) => a - b), swelled: [...new Set(all.flatMap((m) => m?.swelled ?? []))].sort((a, b) => a - b) });

export interface Motion extends Loose {
  readonly secs: number; readonly loop: boolean; readonly speed: number; readonly blow: number;
  /** Seconds, where one waits with it raised; left out: a little more than half way to the blow. */
  readonly top?: number;
  /** The whole body as the clip has it at this moment. */
  at(sec: number, out: Stance): void;
}

/** Cosine of half of a hundred and forty degrees, in the numbers of a clip. */
const LEAPS = 0.34 * 32767 * 32767;
/** `tall`: hips over the ground of whoever moves, and of whom the clip was made for: longer legs carry the hips further, and him along with them. */
export function motionOf(clip: ArtClip, track: Track, rig: ModelRig, tall = 1): Motion {
  const joints = rig.rig.names.length, still = newStance(joints), n = clip.turns.length, to = clip.turns.map((b) => rig.to[b]! * 4), { turns, moves } = track, swells = Float32Array.from(track.swells, (v) => 2 ** ((v / 32767) * SWELL)), last = clip.keys - 1, moved = clip.moves.map((b) => rig.to[b]!), swelled = clip.swells.map((b) => rig.to[b]!);
  for (const [b, x, y, z, w] of clip.still) still.q.set([x, y, z, w], rig.to[b]! * 4);
  return {
    secs: clip.secs, loop: clip.loop, speed: (clip.speed ?? 0) * tall, blow: clip.blow ?? clip.secs * 0.35, moved, swelled,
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
      for (const j of out.moved) { out.t[j * 3] = 0; out.t[j * 3 + 1] = 0; out.t[j * 3 + 2] = 0; }
      for (const j of out.swelled) { out.s[j * 3] = 1; out.s[j * 3 + 1] = 1; out.s[j * 3 + 2] = 1; }
      const f = f0, g = 1 - f;
      for (let i = 0, w = moved.length; i < w; i++) { const o = (a * w + i) * 3, p = (b * w + i) * 3, k = moved[i]! * 3; for (let c = 0; c < 3; c++) out.t[k + c] = (moves[o + c]! * g + moves[p + c]! * f) * MOVE_STEP * tall; }
      for (let i = 0, w = swelled.length; i < w; i++) { const o = (a * w + i) * 3, p = (b * w + i) * 3, k = swelled[i]! * 3; for (let c = 0; c < 3; c++) out.s[k + c] = swells[o + c]! * g + swells[p + c]! * f; }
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
  for (const j of into.moved) { const w = share ? k * share[j]! : k; for (let c = j * 3; c < j * 3 + 3; c++) into.t[c] = into.t[c]! + (b.t[c]! - into.t[c]!) * w; }
  for (const j of into.swelled) { const w = share ? k * share[j]! : k; for (let c = j * 3; c < j * 3 + 3; c++) into.s[c] = into.s[c]! + (b.s[c]! - into.s[c]!) * w; }
}

/** On top of `into`: what lies between `from` and `to`, `k` of it. For a jolt that goes through a body whatever it is doing. `share`: only the turning, and only of joints that have some. */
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
  if (share) return;
  for (const j of into.moved) for (let c = j * 3; c < j * 3 + 3; c++) into.t[c] = into.t[c]! + (to.t[c]! - from.t[c]!) * k;
  for (const j of into.swelled) for (let c = j * 3; c < j * 3 + 3; c++) into.s[c] = into.s[c]! * (1 + ((to.s[c]! / (from.s[c] || 1)) - 1) * k);
}

/** Onto the joints. */
export function wear(s: Stance, bones: readonly Joint[], { rest, parent }: Rig): void {
  for (let i = 1; i < bones.length; i++) bones[i]!.quaternion.set(s.q[i * 4]!, s.q[i * 4 + 1]!, s.q[i * 4 + 2]!, s.q[i * 4 + 3]!);
  for (const j of s.moved) { const p = parent[j]!, o = j * 3, u = p * 3; bones[j]!.position.set(rest[o]! - (p < 0 ? 0 : rest[u]!) + s.t[o]!, rest[o + 1]! - (p < 0 ? 0 : rest[u + 1]!) + s.t[o + 1]!, rest[o + 2]! - (p < 0 ? 0 : rest[u + 2]!) + s.t[o + 2]!); }
  // Nothing may shrink to nothing: such a joint has no way back for whatever hangs from it.
  for (const j of s.swelled) bones[j]!.scale.set(Math.max(1e-4, s.s[j * 3]!), Math.max(1e-4, s.s[j * 3 + 1]!), Math.max(1e-4, s.s[j * 3 + 2]!));
}
