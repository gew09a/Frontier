import type { ActionKey, AnimSet } from '../../animator.ts';
import type { Clip } from '../../clip.ts';

/** How far into a strike its wind-up is over. Every strike here draws back until 0.17 or 0.18. */
const DRAWN = 0.2;
/** The drawing back of a strike, stretched over a whole cast bar and held at the end of it. */
const windup = (c: Clip): Clip => ({
  dur: 1500, out: 1, entry: 0,
  tracks: c.tracks.map((tr) => { let n = 0; while (n < tr.t.length && tr.t[n]! <= DRAWN) n++; n = Math.max(1, n); return { c: tr.c, t: tr.t.slice(0, n).map((t) => t / DRAWN), v: tr.v.slice(0, n), e: tr.e.slice(0, n) }; }),
});
const STRIKES: readonly ActionKey[] = ['slam', 'throw', 'shoot', 'swing', 'dash', 'nova', 'shout', 'bash', 'bless'];
const CASTS = ['slam', 'throw', 'shoot', 'swing', 'dash', 'nova', 'shout', 'channel', 'bless'] as const;

/**
 * Whatever content asks of a body, the body does something: a blow nobody wrote is its ordinary one,
 * a wind-up nobody wrote is the first part of the blow it leads to. Nothing stands there with its arms down.
 */
export function complete(a: AnimSet): AnimSet {
  const clips: AnimSet['clips'] = { ...a.clips }, casts: Partial<Record<string, Clip>> = { ...a.casts };
  for (const k of STRIKES) clips[k] ??= clips.attack!;
  for (const k of CASTS) casts[k] ??= windup(clips[k === 'channel' ? 'throw' : k]![0]!);
  return { ...a, clips, casts: casts as AnimSet['casts'] };
}
