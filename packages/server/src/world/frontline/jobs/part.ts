import { HANDLES, JOBS, jobOf, lairOf, strengthFor } from '@frontier/shared/frontline';
import { WORLD_ABILITIES, type EnemyId } from '@frontier/shared';
import { addLife, type LifeSource } from '../../../sim/regions.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { intern } from '../../interact.ts';
import { NOW_AT } from '../../vale/whereNow.ts';
import type { FrontPart } from '../settle.ts';
import { bringBack, finishHands, nearestThing, nextMark, rowsOf, runRunners, useThing, worksOn } from './hands.ts';
import { askWalker, beginHold, runRows, runRuns, useHoldThing } from './runs.ts';
import { cellKey, figuresAt, jobsIn, partOf, setJobs, wants, type Jobs } from './state.ts';

/** The jobs of the land as a part of the second world (shared/src/frontline/jobs says what they are). */
const LAIR_BACK_MS = 120_000, HOME_M = 20;
/** Somebody is on the road, or has only just come back; it is burning, or somebody stands by it. */
const busy = (zone: Zone, job: string): boolean => { const j = jobsIn(zone); return j !== undefined && (j.runs.has(job) || j.restUntil.has(job)); };
function fresh(): Jobs {
  const j: Jobs = { rows: new Map(), spawns: new Map(), gone: new Map(), live: new Map(), runners: [], runs: new Map(), restUntil: new Map() };
  for (const r of [...rowsOf(), ...runRows(busy)]) { const k = cellKey(r.x, r.z); (j.rows.get(k) ?? j.rows.set(k, []).get(k)!).push(r); }
  JOBS.forEach((job, i) => { if (job.kind !== 'trail' || !job.lair) return; const { power } = job.lair; lairOf(job)!.foes.forEach((f, n) => { const k = cellKey(f.x, f.z); (j.spawns.get(k) ?? j.spawns.set(k, []).get(k)!).push({ key: `lair.${job.id}.${n}`, enemy: f.enemy as EnemyId, x: f.x, z: f.z, roam: n ? 3 : 1.5, level: strengthFor(power), respawnMs: LAIR_BACK_MS, ...({ camp: 860_000 + i }) }); }); });
  return j;
}
/** Where nothing else hostile lives: round a spot that is held, a lair, and whoever waits by a road. */
const KEPT = (): readonly { x: number; z: number }[] => JOBS.flatMap((j) => (j.kind === 'hold' ? [j.spot] : j.kind === 'trail' ? [lairOf(j)?.at ?? nextMark(j, 99)] : []));
const lifeOf = (j: Jobs, kept = KEPT()): LifeSource => ({
  id: 'jobs', cell: (cx, cz, zone) => { const key = `${cx},${cz}`, spawns = j.spawns.get(key), figures = figuresAt(j, zone, key); return spawns || figures.length ? { ...(spawns ? { spawns } : {}), figures } : null; },
  home: (x, z) => kept.some((k) => (k.x - x) ** 2 + (k.z - z) ** 2 < HOME_M ** 2),
});

// The arrow: to the nearest cage that is still shut, to wherever the walker has come to, to the next tracks.
const DONE_R = 2.5, MARK_R = 9;
NOW_AT.push((zone, g, from, p?: PlayerEntity) => {
  const job = zone.front && g.t === 'war' && g.act === 'job' ? jobOf(g.job!) : undefined, j = job && jobsIn(zone); if (!job || !j) return null;
  const at = (o: { x: number; z: number }, r: number): { x: number; z: number; r: number } => ({ x: Math.round(o.x * 10) / 10, z: Math.round(o.z * 10) / 10, r });
  switch (job.kind) {
    case 'free': case 'burn': return at(nearestThing(j, job, from), DONE_R);
    case 'hold': return at(job.spot, 6);
    case 'walk': { const r = j.runs.get(job.id); return r && r.goneAt === null ? { x: Math.round(r.at.x / 3) * 3, z: Math.round(r.at.z / 3) * 3, r: 8 } : null; }
    case 'trail': return at(nextMark(job, (p && wants(p, job.id)?.have) ?? 0), MARK_R);
  }
});

type Meta = Record<string, string | number | boolean | null>;
export const jobsOfTheShore: FrontPart = {
  id: 'jobs',
  settle(zone) { const j = fresh(); setJobs(zone, j); addLife(zone, lifeOf(j)); },
  run(zone) { const j = jobsIn(zone); if (!j) return; runRunners(zone, j); runRuns(zone, j); if (zone.tick % 10 === 3) bringBack(zone, j); },
  use(zone, p, e, at) {
    const part = partOf(e), j = jobsIn(zone); if (!part || !j) return false;
    if (part.what === 'walker') askWalker(zone, j, p, e, part); else if (part.what === 'thing') { if (part.job.kind === 'hold') useHoldThing(zone, j, p, e, part.job, at); else useThing(zone, p, e, part, at); }
    return true;
  },
  finish(zone, p, e) { const part = partOf(e), j = jobsIn(zone); return !part || !j ? null : part.job.kind === 'hold' ? beginHold(zone, j, p, e, part.job) : finishHands(zone, j, p, e, part); },
  meta(zone, p, e): Meta | null {
    const part = partOf(e), j = jobsIn(zone); if (!part || !j) return null;
    if (part.what === 'walker') return j.runs.has(part.job.id) ? intern('talk') : part.job.kind === 'walk' && wants(p, part.job.id) ? intern('work', 0, null, { prompt: `Set out with ${part.job.who.name}` }) : intern('talk');
    const look = worksOn(p, e, part); return look ? intern('work', WORLD_ABILITIES[HANDLES[look].work].castMs, null, { prompt: HANDLES[look].verb }) : intern(null);
  },
};
