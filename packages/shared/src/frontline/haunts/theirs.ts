import { hypot } from '../../exact.ts';
import { FRONT_ENEMIES } from '../foes.ts';
import { JOBS } from '../jobs/list.ts';
import { walkAt, walkLength } from '../jobs/lay.ts';
import type { WalkJob } from '../jobs/types.ts';
import type { Front } from '../outposts/ask.ts';
import { runOf, THEIR_PLACES, THEY_COME, wellBehind, type TheirPlace } from '../outposts/given.ts';
import { netOf } from '../outposts/net.ts';
import { planOfWall } from '../outposts/ours/rules.ts';
import { COUNTER } from '../tales/outlaws.ts';
import { COUNTERS } from '../tales/shore/nodes.ts';
import { foeOf, HAUNTS } from './list.ts';

/** Which places of theirs the rule of ../outposts/given.ts is about, by name: a further haunt is among them by itself. */
/** One of the three who count us sits by himself. */
export const counterId = (i: number): string => `counter.${i}`;
/** A spot that is held against them, or somebody who is set upon on his way. */
export const jobId = (id: string): string => `job.${id}`;
let all: readonly TheirPlace[] | null = null, come: readonly TheirPlace[] | null = null;
/** Where they live and work: the haunts, but for those of the dead, and the three lookouts. */
export const theirPlaces = (): readonly TheirPlace[] => (all ??= [...HAUNTS.filter((h) => !h.dead).map(({ id, x, z, r }) => ({ id, x, z, r })), ...COUNTERS.map(({ x, z }, i) => ({ id: counterId(i), x, z, r: 4 }))]);
/** Jobs for which the Vhar come out of the country, and where they do: no lot of them comes at somebody who is behind our line. */
const comeFor = (waves: readonly (readonly string[])[]): boolean => waves.some((w) => w.some(isVhar)), spotOf = (j: WalkJob): { x: number; z: number } => { const { x, z } = walkAt(j, 0); return { x, z }; };
const theirJobs = (): readonly TheirPlace[] => (come ??= JOBS.flatMap((j) => (j.kind === 'hold' && comeFor(j.waves) ? [{ id: jobId(j.id), x: j.spot.x, z: j.spot.z, r: 0 }] : j.kind === 'walk' && comeFor(j.waves) ? [{ id: jobId(j.id), ...spotOf(j), r: 0 }] : [])));
THEIR_PLACES.push(theirPlaces); THEY_COME.push(theirJobs);

/** One of the Vhar, whatever he is at, with their hounds and what fights for them; not the beasts of the country, not the dead, no outlaw, and nobody they have enslaved. */
export const isVhar = (enemy: string): boolean => (vhar ??= new Set([...Object.keys(FRONT_ENEMIES), ...HAUNTS.filter((h) => !h.dead).flatMap((h) => h.foes.map((f) => foeOf(f.enemy))), COUNTER, ...['raider', 'raid_hound', 'raid_slinger'].map(foeOf)].filter((id) => !/:(elf|dwarf)_/.test(id)))).has(enemy);
let vhar: ReadonlySet<string> | null = null;

/** Of somebody who walks home along a road: after so many metres he is at our line, and nobody sets upon him any more. 0: he waits behind it already; all of the way: no line of ours crosses it. */
export function metresOutside(f: Front, j: WalkJob): number {
  const long = walkLength(j), from = walkAt(j, 0); if (wellBehind(f, from.x, from.z)) return 0;
  const net = netOf(f.plan), near = Object.keys(f.o.line ?? {}).flatMap((id) => { const w = planOfWall(net, id); return w ? runOf(w) : []; }); if (!near.length) return long;
  for (let m = 0; m <= long; m += 4) { const at = walkAt(j, m); if (near.some((p) => hypot(p.x - at.x, p.z - at.z) < AT_LINE_M)) return m; } return long;
}
const AT_LINE_M = 9;
