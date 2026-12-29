import { contSlope, resolveCollisions, waterAt } from '@frontier/shared';
import type { Zone } from '../../../sim/zone.ts';

/** They stand in squads, and a squad is what a group of ours takes at once: so many metres between two of them that the next one minds its own business, more for larger ones. */
const APART_M = 13, PER_MAN_M = 0.6, FLAT = 0.42;
export interface SquadSpot { x: number; z: number; yaw: number }
/** Sizes of the squads that `men` make: as even as it goes, and never more than the most. */
export function squadsOf(men: number, [least, most]: readonly [number, number]): number[] { if (men < 1) return []; const n = Math.max(1, Math.round(men / ((least + most) / 2)), Math.ceil(men / most)), out = Array.from({ length: n }, (_, i) => Math.floor(men / n) + (i < men % n ? 1 : 0)); return out; }
/** Which squad somebody is in by his number, and the how manieth of it. Whoever has come later has a number beyond all of them: they fill squad after squad, or the last one would be all of the town. */
export function inSquad(sizes: readonly number[], k: number): { squad: number; at: number } {
  const all = sizes.reduce((n, m) => n + m, 0); let squad = 0, at = all > 0 ? k % all : k; while (squad < sizes.length - 1 && at >= sizes[squad]!) at -= sizes[squad++]!;
  return { squad, at };
}

const stands = (zone: Zone, x: number, z: number, h: number): boolean => { const at = resolveCollisions(zone.collision, x, z, 0.9); return Math.hypot(at.x - x, at.z - z) < 0.4 && contSlope(x, z, 3) < FLAT && !waterAt(x, z) && Math.abs(zone.collision.height(x, z) - h) < 9; };
/** Room for `n` squads round there, out from the middle in a spiral and apart from each other and from `taken`; the last resort is a little closer together. They look at `from`, where we come from. */
export function squadSpots(zone: Zone, c: { x: number; z: number; r: number }, n: number, from: { x: number; z: number }, taken: SquadSpot[] = [], hollow = 0, men = 5): SquadSpot[] {
  const out: SquadSpot[] = [], h = zone.collision.height(c.x, c.z), wide = APART_M + men * PER_MAN_M;
  // First where they belong, then a little further out, and only then closer together.
  for (const [apart, reach] of [[wide, 1], [wide, 1.5], [wide * 0.75, 1.3], [8, 1.3]] as const) for (let i = 0; i < 190 && out.length < n; i++) {
    const d = hollow + Math.sqrt(i / 190) * (c.r * reach - hollow), a = i * 2.399963, x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d;
    if ([...out, ...taken].some((q) => Math.hypot(q.x - x, q.z - z) < apart) || !stands(zone, x, z, h)) continue;
    out.push({ x, z, yaw: Math.atan2(from.x - x, from.z - z) });
  }
  return out;
}
/** Where the `at`-th of `of` stands: in a loose half ring, the first in front. */
export function placeIn(s: SquadSpot, at: number, of: number): { x: number; z: number } {
  if (at === 0) return { x: s.x + Math.sin(s.yaw) * 1.6, z: s.z + Math.cos(s.yaw) * 1.6 };
  const a = s.yaw + Math.PI + (at - of / 2) * (4.4 / Math.max(3, of - 1)), r = 1.5 + (at % 3) * 0.95 + (of > 8 ? 0.7 : 0);
  return { x: s.x + Math.sin(a) * r, z: s.z + Math.cos(a) * r };
}
