import { hypot } from '../../exact.ts';
import { layNow, type Front } from './ask.ts';
import type { Lay } from './front.ts';
import { netOf, siteAt } from './net.ts';
import { pathOf, type Pace } from './ours/path.ts';
import type { WallPlan } from './ours/ring.ts';
import { planOfWall } from './ours/rules.ts';
import type { OutpostsWar } from './state.ts';

/**
 * Whose ground a place of theirs lies on: the one rule, for everybody who asks (the owner, 2 January: "No Vhar behind our picket lines", "all Vhar activity has to be on the other side of the
 * front line"). On ground that is ours, our line and all behind it, no Vhar lives, works, watches, waits or sets out from; and within `CLEAR_M` of our line, of an outpost of ours and of its
 * men none does either, so that the two never stand side by side. On the first morning every place of theirs lies further out than that (server/test/frontOurGround.test.ts). Once our line has
 * come so near to one of them it is given up, for good: nobody comes back there, whatever becomes of the line. The war keeps the list (`OutpostsWar.gone`), the page is told it
 * (`FrontNow.gone`), and a quest that needs somebody there is over (tales/told.ts). The dead and the beasts do not care whose ground it is.
 */
export const CLEAR_M = 90;
export interface TheirPlace { readonly id: string; readonly x: number; readonly z: number; readonly r: number }
/** Where they live and work; and where they only come to, as long as it is not behind our line. Whoever knows some says so here (haunts/theirs.ts): this file knows none of them. */
export const THEIR_PLACES: (() => readonly TheirPlace[])[] = [], THEY_COME: (() => readonly TheirPlace[])[] = [];
const places = (): readonly TheirPlace[] => THEIR_PLACES.flatMap((f) => f());

/** Metres from a spot to whatever is ours: an outpost that is joined to our ground, or a stretch of our line that stands or has been begun. */
export function toOurs(f: Front, x: number, z: number): number {
  const net = netOf(f.plan); let m = Infinity;
  for (const s of net.sites) if (s.post && f.o.posts[s.post.id]?.by === 'ours') m = Math.min(m, hypot(s.x - x, s.z - z));
  for (const id of Object.keys(f.o.line ?? {})) { const w = planOfWall(net, id); if (w && hypot((w.from.x + w.to.x) / 2 - x, (w.from.z + w.to.z) / 2 - z) - hypot(w.to.x - w.from.x, w.to.z - w.from.z) < m) for (const p of runOf(w)) m = Math.min(m, hypot(p.x - x, p.z - z)); }
  return m;
}
/** Where a stretch runs, step by step: along the crests, and not straight. */
const runs = new WeakMap<WallPlan, readonly Pace[]>();
export const runOf = (w: WallPlan): readonly Pace[] => { let r = runs.get(w); if (!r) runs.set(w, r = pathOf(w)); return r; };
/** Behind our line, and not at it: everything round it is ours as well. */
export function wellBehind(f: Front, x: number, z: number, l: Lay = layNow(f)): boolean { const i = siteAt(f.plan, x, z); return i >= 0 && l.side[i] === 'ours' && !l.front[i]; }
/** They cannot be there: our line has come too near, or has gone past. */
export const givenUp = (f: Front, q: Pick<TheirPlace, 'x' | 'z' | 'r'>, l?: Lay): boolean => wellBehind(f, q.x, q.z, l) || toOurs(f, q.x, q.z) < q.r + CLEAR_M;
/** So near to a camp of theirs that it would be given up if ours went there: our men do not do that by themselves (men.ts, `openTo`), one of us has to take that post. For a single lookout nobody leaves a gap in our front. */
export const bySomeone = (o: OutpostsWar, x: number, z: number): boolean => places().some((q) => q.r > ONE_MAN_M && !o.gone?.includes(q.id) && hypot(q.x - x, q.z - z) < q.r + CLEAR_M);
const ONE_MAN_M = 10;
/** Of all places of theirs those that are given up by now, with those that have been before. The same list if nothing is new. */
export function goneBy(f: Front, l: Lay = layNow(f)): readonly string[] {
  // Who has what, and where our line runs, seldom changes: as long as it does not there is nothing new.
  const had = f.o.gone ?? NONE, word = `${Object.keys(f.o.line ?? {}).join()}|${had.length}|${had.join()}`; if (looked.get(l.side) === word) return had;
  const more = [...places().filter((q) => !had.includes(q.id) && givenUp(f, q, l)), ...THEY_COME.flatMap((g) => g()).filter((q) => !had.includes(q.id) && wellBehind(f, q.x, q.z, l))];
  if (!more.length) { looked.set(l.side, word); return had; } return [...had, ...more.map((q) => q.id)];
}
const NONE: readonly string[] = [], looked = new WeakMap<object, string>();
