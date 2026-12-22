import { CH, FIRST_ABSOLUTE, IS_ANGLE, type Channel, type Pose, type PoseSpec } from './channels.ts';

/**
 * Keyframe clips over named channels. `t` is normalised 0..1. The strike pose of every attack
 * sits at CONTACT so gameplay can line impacts up with `duration * CONTACT`.
 */
export const CONTACT = 0.35;

export type Ease = 'lin' | 'in' | 'out' | 'io' | 'in3' | 'out3' | 'back' | 'hold';
const EASE: Record<Ease, (x: number) => number> = {
  lin: (x) => x,
  in: (x) => x * x,
  out: (x) => 1 - (1 - x) * (1 - x),
  io: (x) => x * x * (3 - 2 * x),
  in3: (x) => x * x * x,
  out3: (x) => 1 - (1 - x) ** 3,
  back: (x) => { const y = x - 1; return 1 + 2.4 * y * y * y + 1.4 * y * y; },
  hold: () => 0,
};

export type Key = PoseSpec & { t: number; /** Easing used to ARRIVE at this key. */ e?: Ease };

interface Track { c: number; t: Float32Array; v: Float32Array; e: ((x: number) => number)[] }
export interface Clip {
  /** Default duration (ms) when the caller does not give one. */
  dur: number;
  tracks: Track[];
  /** Fraction after which the clip hands control back to the base pose. 1 = never (hold last key). */
  out: number;
  /** Fraction to start from when it follows a wind-up cast of the same kind. */
  entry: number;
}

export function clip(dur: number, keys: readonly Key[], o: { out?: number; entry?: number } = {}): Clip {
  const byChannel = new Map<Channel, { t: number; v: number; e: Ease }[]>();
  for (const k of keys) {
    for (const name in k) {
      if (name === 't' || name === 'e') continue;
      const c = name as Channel;
      let list = byChannel.get(c);
      if (!list) { list = []; byChannel.set(c, list); }
      list.push({ t: k.t, v: k[c]!, e: k.e ?? 'io' });
    }
  }
  const tracks: Track[] = [];
  for (const [c, list] of byChannel) {
    tracks.push({ c: CH[c], t: Float32Array.from(list.map((k) => k.t)), v: Float32Array.from(list.map((k) => k.v)), e: list.map((k) => EASE[k.e]) });
  }
  return { dur, tracks, out: o.out ?? 0.62, entry: o.entry ?? CONTACT - 0.12 };
}

/** The same clip with more channels keyed: a mouth that opens on every blow, whoever wrote the blow. */
export const layer = (c: Clip, keys: readonly Key[]): Clip => ({ ...c, tracks: [...c.tracks, ...clip(c.dur, keys).tracks] });

function sample(tr: Track, t: number): number {
  const n = tr.t.length;
  if (t <= tr.t[0]!) return tr.v[0]!;
  for (let i = 1; i < n; i++) {
    const t1 = tr.t[i]!;
    if (t < t1) {
      const t0 = tr.t[i - 1]!, v0 = tr.v[i - 1]!;
      return v0 + (tr.v[i]! - v0) * tr.e[i]!((t - t0) / (t1 - t0));
    }
  }
  return tr.v[n - 1]!;
}

/** Layer a clip onto a pose. `lower` scales foot channels so attacks do not plant feet mid-run. */
export function applyClip(c: Clip, t: number, weight: number, lower: number, pose: Pose): void {
  for (let i = 0; i < c.tracks.length; i++) {
    const tr = c.tracks[i]!, v = sample(tr, t);
    if (tr.c >= FIRST_ABSOLUTE) pose[tr.c] = pose[tr.c]! + (v - pose[tr.c]!) * weight;
    else pose[tr.c] = pose[tr.c]! + v * weight * (tr.c >= CH.fRx && tr.c <= CH.fLh ? lower : 1);
  }
}

export function clipWeight(c: Clip, t: number): number {
  if (t <= c.out) return 1;
  const x = (t - c.out) / (1 - c.out);
  return 1 - x * x * (3 - 2 * x);
}

/** Difference a-b per channel, taking the short way round for angles. */
export function poseDelta(a: Pose, b: Pose, out: Pose): void {
  for (let i = 0; i < out.length; i++) {
    let d = a[i]! - b[i]!;
    if (IS_ANGLE[i]) { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; }
    out[i] = d;
  }
}
