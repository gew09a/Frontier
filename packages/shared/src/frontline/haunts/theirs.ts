import { hypot } from '../../exact.ts';
import { JOBS } from '../jobs/list.ts';
import { walkAt, walkLength } from '../jobs/lay.ts';
import type { WalkJob } from '../jobs/types.ts';
import { layNow, type Front } from '../outposts/ask.ts';
import type { Lay } from '../outposts/front.ts';
import { netOf, siteAt } from '../outposts/net.ts';
import { pathOf, type Pace } from '../outposts/ours/path.ts';
import type { WallPlan } from '../outposts/ours/ring.ts';
import { planOfWall } from '../outposts/ours/rules.ts';
import { FRONT_ENEMIES } from '../foes.ts';
import { COUNTER } from '../tales/outlaws.ts';
import { COUNTERS } from '../tales/shore/nodes.ts';
import { foeOf, HAUNTS } from './list.ts';

/**
 * Whose ground a place of theirs lies on: the one rule, for everybody who asks (the owner, 2 January: "No Vhar behind our picket lines", "all Vhar activity has to be on the other side of the
 * front line"). On ground that is ours, our line and all behind it, no Vhar lives, works, watches, waits or sets out from; and within `CLEAR_M` of our line, of an outpost of ours and of its
 * men none does either, so that the two never stand side by side. On the first morning every place of theirs lies further out than that (server/test/frontOurGround.test.ts). Once our line has
 * come so near to one of them it is given up, for good: nobody comes back there, whatever becomes of the line. The war keeps the list (`OutpostsWar.gone`), the page is told it
 * (`FrontNow.gone`), and a quest that needs somebody there is over (tales/told.ts). The dead and the beasts do not care whose ground it is.
 */
export const CLEAR_M = 90;
export interface TheirPlace { readonly id: string; readonly x: number; readonly z: number; readonly r: number }
/** One of the three who count us sits by himself. */
export const counterId = (i: number): string => `counter.${i}`;
/** A spot that is held against them, or somebody who is set upon on his way. */
export const jobId = (id: string): string => `job.${id}`;
let all: readonly TheirPlace[] | null = null;
/** Where they live and work: the haunts, but for those of the dead, and the three lookouts. */
export const theirPlaces = (): readonly TheirPlace[] => (all ??= [...HAUNTS.filter((h) => !h.dead).map(({ id, x, z, r }) => ({ id, x, z, r })), ...COUNTERS.map(({ x, z }, i) => ({ id: counterId(i), x, z, r: 4 }))]);
/** Jobs for which the Vhar come out of the country, and where they do: no lot of them comes at somebody who is behind our line. */
const comeFor = (waves: readonly (readonly string[])[]): boolean => waves.some((w) => w.some((e) => /^front:(raid|drove|spear|axe|slinger|shield|hound|caller|singer|breaker)/.test(e)));
const theirJobs = (): readonly TheirPlace[] => JOBS.flatMap((j) => (j.kind === 'hold' && comeFor(j.waves) ? [{ id: jobId(j.id), x: j.spot.x, z: j.spot.z, r: 0 }] : j.kind === 'walk' && comeFor(j.waves) ? [{ id: jobId(j.id), ...spotOf(j), r: 0 }] : []));
const spotOf = (j: WalkJob): { x: number; z: number } => { const { x, z } = walkAt(j, 0); return { x, z }; };

/** One of the Vhar, whatever he is at, with their hounds and what fights for them; not the beasts of the country, not the dead, no outlaw, and nobody they have enslaved. */
export const isVhar = (enemy: string): boolean => (vhar ??= new Set([...Object.keys(FRONT_ENEMIES), ...HAUNTS.filter((h) => !h.dead).flatMap((h) => h.foes.map((f) => foeOf(f.enemy))), COUNTER, ...['raider', 'raid_hound', 'raid_slinger'].map(foeOf)].filter((id) => !/:(elf|dwarf)_/.test(id)))).has(enemy);
let vhar: ReadonlySet<string> | null = null;
/** Metres from a spot to whatever is ours: an outpost that is joined to our ground, or a stretch of our line that stands or has been begun. */
export function toOurs(f: Front, x: number, z: number): number {
  const net = netOf(f.plan); let m = Infinity;
  for (const s of net.sites) if (s.post && f.o.posts[s.post.id]?.by === 'ours') m = Math.min(m, hypot(s.x - x, s.z - z));
  for (const id of Object.keys(f.o.line ?? {})) { const w = planOfWall(net, id); if (w && hypot((w.from.x + w.to.x) / 2 - x, (w.from.z + w.to.z) / 2 - z) - hypot(w.to.x - w.from.x, w.to.z - w.from.z) < m) for (const p of runOf(w)) m = Math.min(m, hypot(p.x - x, p.z - z)); }
  return m;
}
/** Where a stretch runs, step by step: along the crests, and not straight. */
const runs = new WeakMap<WallPlan, readonly Pace[]>(), runOf = (w: WallPlan): readonly Pace[] => { let r = runs.get(w); if (!r) runs.set(w, r = pathOf(w)); return r; };
/** Behind our line, and not at it: everything round it is ours as well. */
export function wellBehind(f: Front, x: number, z: number, l: Lay = layNow(f)): boolean { const i = siteAt(f.plan, x, z); return i >= 0 && l.side[i] === 'ours' && !l.front[i]; }
/** They cannot be there: our line has come too near, or has gone past. */
export const givenUp = (f: Front, q: TheirPlace, l?: Lay): boolean => wellBehind(f, q.x, q.z, l) || toOurs(f, q.x, q.z) < q.r + CLEAR_M;
/** Of all places of theirs those that are given up by now, with those that have been before. The same list if nothing is new. */
export function goneBy(f: Front, l: Lay = layNow(f)): readonly string[] {
  // Who has what, and where our line runs, seldom changes: as long as it does not there is nothing new.
  const had = f.o.gone ?? NONE, word = `${Object.keys(f.o.line ?? {}).join()}|${had.length}|${had.join()}`; if (looked.get(l.side) === word) return had;
  const more = [...theirPlaces().filter((q) => !had.includes(q.id) && givenUp(f, q, l)), ...theirJobs().filter((q) => !had.includes(q.id) && wellBehind(f, q.x, q.z, l))]; if (!more.length) { looked.set(l.side, word); return had; } return [...had, ...more.map((q) => q.id)];
}
const NONE: readonly string[] = [], looked = new WeakMap<object, string>();

/** Of somebody who walks home along a road: after so many metres he is at our line, and nobody sets upon him any more. 0: he waits behind it already; all of the way: no line of ours crosses it. */
export function metresOutside(f: Front, j: WalkJob): number {
  const long = walkLength(j), from = walkAt(j, 0); if (wellBehind(f, from.x, from.z)) return 0;
  const net = netOf(f.plan), near = Object.keys(f.o.line ?? {}).flatMap((id) => { const w = planOfWall(net, id); return w ? runOf(w) : []; }); if (!near.length) return long;
  for (let m = 0; m <= long; m += 4) { const at = walkAt(j, m); if (near.some((p) => hypot(p.x - at.x, p.z - at.z) < AT_LINE_M)) return m; } return long;
}
const AT_LINE_M = 9;
