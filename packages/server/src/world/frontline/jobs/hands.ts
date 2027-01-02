import { WORLD_ABILITIES } from '@frontier/shared';
import { HANDLES, JOBS, frontNow, handsAt, isGone as givenUp, trailOf, wayOutOf, type BurnJob, type Frame, type FreeJob, type HandleId, type JobDef, type TrailJob } from '@frontier/shared/frontline';
import { startWork } from '../../../sim/combat/playerCasts.ts';
import { createNpc, type NpcEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, removeEntity, type Zone } from '../../../sim/zone.ts';
import { friendsAt } from '../../party/credit.ts';
import { nameOfPerson } from '../../settlements/people.ts';
import { nearestTo } from '../war/state.ts';
import { walk } from '../war/soldiers.ts';
import { askAgain, credit, entityOf, givePart, jobsIn, partOf, refuse, tell, wants, type Jobs, type Part, type Row } from './state.ts';

/** What one does with one's hands: a cage opened, a prisoner cut loose, something set on fire, tracks looked at. */
const keyOf = (job: string, n: number): string => `${job}.${n}`;
/** Whatever has been opened or burnt is there again after a while, but not under somebody's nose, unless he will not go. */
const NOSE_M = 16, LONGEST_MS = 60_000, RUN_MPS = 5.6, RUN_MS = 16_000;

/** Something to put one's hand to; `state` dead is opened, burnt or lit. */
export function thingEntity(zone: Zone, job: JobDef, n: number, look: HandleId, at: Frame, done: boolean): NpcEntity {
  const h = HANDLES[look], e = createNpc(zone.nextId(), 'thing', h.name, null, at.x, at.z, at.yaw, zone.collision, { body: h.body });
  e.kind = 'object'; e.wire.k = 'object'; e.radius = h.r; if (done) e.state = 'dead';
  return givePart(e, { job, n, what: 'thing' });
}
/** In the cage, or before the post he is tied to. */
const captive = (zone: Zone, job: FreeJob, n: number, at: Frame): NpcEntity => {
  const e = createNpc(zone.nextId(), 'villager', job.called === 'Villager' ? nameOfPerson(`job ${job.id}`, `${n}`) : job.called, null, at.x, at.z, at.yaw, zone.collision, { body: job.who[n % job.who.length]! });
  e.move.x = at.x; e.move.z = at.z; e.doing = job.look === 'cage' ? 'sit' : 'sway';
  return givePart(e, { job, n, what: 'captive' });
};
const POST_M = 0.42;
export function rowsOf(): Row[] {
  const out: Row[] = [], isGone = (zone: Zone, key: string): boolean => jobsIn(zone)?.gone.has(key) ?? false;
  for (const job of JOBS) {
    if (job.kind === 'free' || job.kind === 'burn') handsAt(job).forEach((at, n) => {
      const key = keyOf(job.id, n), theirs = (): boolean => !givenUp(frontNow(), job.haunt); out.push({ key, x: at.x, z: at.z, there: theirs, make: (z) => thingEntity(z, job, n, job.look, at, isGone(z, key)) });
      if (job.kind === 'free') { const by = job.look === 'cage' ? 0 : POST_M, x = at.x + Math.sin(at.yaw) * by, z = at.z + Math.cos(at.yaw) * by; out.push({ key: `${key}.who`, x, z, there: (q) => theirs() && !isGone(q, key), make: (q) => captive(q, job, n, { x, z, yaw: at.yaw }) }); }
    });
    if (job.kind === 'trail') trailOf(job).forEach((at, n, l) => { out.push({ key: keyOf(job.id, n), x: at.x, z: at.z, there: () => true, make: (z) => thingEntity(z, job, n, job.last && n === l.length - 1 ? job.last : job.look, at, false) }); });
  }
  return out;
}

const lookOf = (p: Part): HandleId | null => (p.job.kind === 'walk' ? null : p.job.kind === 'trail' && p.job.last && p.n === p.job.marks - 1 ? p.job.last : p.job.look);
/** What F does here for him, or null. */
export function worksOn(p: PlayerEntity, e: NpcEntity, part: Part): HandleId | null {
  if (part.what !== 'thing' || e.state === 'dead') return null;
  const w = wants(p, part.job.id); return w && (part.job.kind !== 'trail' || w.have === part.n) ? lookOf(part) : null;
}
export function useThing(zone: Zone, p: PlayerEntity, e: NpcEntity, part: Part, at: number): void {
  const look = worksOn(p, e, part); if (!look) { refuse(p, e.state === 'dead' ? 'Somebody has already done that.' : 'You have no use for that right now.'); return; }
  if (p.casting || p.mods.stunned) return;
  const def = WORLD_ABILITIES[HANDLES[look].work];
  // The client has drawn its bar already and needs a clear no.
  if (p.control.moving) { emitAt(zone, { e: 'castStop', src: p.id, abil: def.id, reason: 'moved' }, p.move.x, p.move.z, p.id); return; }
  startWork(zone, p, def, e.id, at);
}
/** The bar is full. False: somebody else was faster. */
export function finishHands(zone: Zone, j: Jobs, p: PlayerEntity, e: NpcEntity, part: Part): boolean {
  if (!worksOn(p, e, part)) return false;
  const { job, n } = part; if (job.kind !== 'free' && job.kind !== 'burn' && job.kind !== 'trail') return false;
  // Friends near by have done it as well; of a trail whoever has come as far as this.
  const mates = friendsAt(p, e.move.x, e.move.z).filter((o) => { const w = wants(o, job.id); return w !== null && (job.kind !== 'trail' || w.have === n); });
  for (const o of [p, ...mates]) { if (job.kind === 'trail') tell(o, job.says[n]!); credit(o, job.id); }
  if (job.kind === 'trail') return true;
  done(zone, j, job, n, e); return true;
}
function done(zone: Zone, j: Jobs, job: FreeJob | BurnJob, n: number, e: NpcEntity): void {
  const key = keyOf(job.id, n); j.gone.set(key, zone.now + job.backMs); e.state = 'dead';
  if (job.kind !== 'free') return;
  const who = entityOf(zone, j, `${key}.who`); if (!who) return;
  // Out by the door, and off the way one has come.
  const out = wayOutOf(job.haunt), by = HANDLES[job.look].solid + 0.8; who.doing = null; if (job.look === 'cage') { who.move.x = e.move.x + Math.sin(e.move.yaw) * by; who.move.z = e.move.z + Math.cos(e.move.yaw) * by; }
  j.runners.push({ id: who.id, x: out.x + (n % 3) * 3 - 3, z: out.z + (n % 2) * 3, until: zone.now + RUN_MS, side: 0 });
  emitAt(zone, { e: 'say', id: who.id, text: job.says[(n + who.id) % job.says.length]! }, who.move.x, who.move.z);
}

/** Every tick: whoever runs, runs. */
export function runRunners(zone: Zone, j: Jobs): void {
  for (let i = j.runners.length - 1; i >= 0; i--) {
    const r = j.runners[i]!, e = zone.npcs.get(r.id);
    if (e && zone.now < r.until && walk(zone, e, r, r.x, r.z, RUN_MPS, 1.5) > 1.6) { zone.grid.update(e); continue; }
    if (e) removeEntity(zone, e.id); j.runners.splice(i, 1);
  }
}
/** Twice a second: what has been away long enough is there again. */
export function bringBack(zone: Zone, j: Jobs): void {
  for (const [key, at] of j.gone) {
    if (zone.now < at) continue; const e = entityOf(zone, j, key);
    if (e && zone.now < at + LONGEST_MS && nearestTo(zone, e.move.x, e.move.z) < NOSE_M) continue;
    j.gone.delete(key); if (e) { e.state = 'idle'; if (partOf(e)?.job.kind === 'free') askAgain(zone, e.move.x, e.move.z); }
  }
}

/** The nearest that is still to be done; when all of them have been done just now, the one that is there again first. */
export function nearestThing(j: Jobs, job: FreeJob | BurnJob, from: { x: number; z: number }): Frame {
  const all = handsAt(job).map((f, n) => ({ f, wait: j.gone.get(keyOf(job.id, n)) ?? 0, far: Math.hypot(f.x - from.x, f.z - from.z) }));
  return all.sort((a, b) => a.wait - b.wait || a.far - b.far)[0]!.f;
}
export const nextMark = (job: TrailJob, have: number): Frame => { const l = trailOf(job); return l[Math.min(have, l.length - 1)]!; };
