import { OUT_OF_SIGHT_M, clearThreat, kindOfBody } from '@frontier/shared';
import { DEEP, RUNS_AURA, alongWay, deepOn, onWay, tierAt, wayLengthOf, whoRuns, type Fellow, type Pt } from '@frontier/shared/frontline';
import { RUNNING, type RunOrder } from '../../../sim/ai/runner.ts';
import { CROUCHED } from '../../../sim/ai/unseen.ts';
import { requestState } from '../../../sim/ai/types.ts';
import { applyAura, removeAuras } from '../../../sim/combat/auras.ts';
import { snapshotAttacker } from '../../../sim/combat/rules.ts';
import type { EnemyEntity, Entity, PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, removeEntity, type Zone } from '../../../sim/zone.ts';
import { searchWay } from '../../realm/path.ts';
import { manOf } from '../line/traffic.ts';
import { nearestTo, warIn, type FrontWar } from '../war/state.ts';
import { atPlace, behind, inRing, leftPost, postsNear, wayTo } from './front.ts';
import { raise } from './alarm.ts';
import { deepIn, type Deep, type Run } from './state.ts';

/**
 * Somebody of theirs who finds us on his own ground may run for the next post instead of fighting, however strong he is (shared frontline/deep/runner.ts: who and
 * how often). One hears his horn, sees the sign over him, and has him or has not. If he gets there, the place wakes and men set out to where we were seen.
 */
const VANISH_M = OUT_OF_SIGHT_M + 45, APPEAR_M = OUT_OF_SIGHT_M, SQUAD_M = 34, HEARS_M = 75, MIND_MS = 45_000;
const SHOUTS = ['Intruders! Sound the alarm!', 'They are behind us! To the post!', 'Enemies here! I will bring the others!', 'Hold them! I will get help!'] as const;
const campOf = (e: EnemyEntity): number => (e.slot?.spawn as { camp?: number } | undefined)?.camp ?? -e.id;
const partyOf = (e: EnemyEntity): string => (e.slot?.spawn as { party?: string } | undefined)?.party ?? '';
/** On two legs and by his own will: no dog, nobody who commands, no slave, nobody up on a wall. */
export const canRun = (e: EnemyEntity): boolean => e.def.id.startsWith('front:') && !/:(elf|dwarf|wild|pyre|altar)_?/.test(e.def.id) && kindOfBody(e.def) === 'camp' && e.def.rank === 'normal' && !e.mild && e.summoner === null && e.perch === undefined && !ran.has(e);
const ran = new WeakSet<EnemyEntity>();
const near: Entity[] = [];
const people = (zone: Zone, x: number, z: number, m: number): PlayerEntity[] => [...zone.players.values()].filter((p) => p.state !== 'dead' && Math.hypot(p.move.x - x, p.move.z - z) < m);
export const hear = (zone: Zone, at: Pt, m: number, text: string, more: ReadonlySet<number> = new Set()): void => { for (const p of zone.players.values()) if (more.has(p.id) || Math.hypot(p.move.x - at.x, p.move.z - at.z) < m) p.outbox.push({ t: 'notice', kind: 'siege', text }); };

/** One of them has just seen somebody (sim/ai/fight.ts). True: he does not fight, he runs. */
export function notices(zone: Zone, e: EnemyEntity, foe: PlayerEntity): boolean {
  const f = deepOn() ? warIn(zone) : undefined; if (!f || !e.def.id.startsWith('front:') || !behind(f, foe.move.x, foe.move.z) || !behind(f, e.move.x, e.move.z) || atPlace(f, e.move.x, e.move.z)) return false;
  // Whoever is on the march with orders, or out for us already, has something else to do; so has whoever belongs to a wagon or a banner.
  if (e.slot === null || /^(hunt|run|raid):/.test(partyOf(e)) || f.foes.has(e.id) || inRing(f, e)) return false;
  const d = deepIn(zone), camp = campOf(e); if ((d.minds.get(camp) ?? 0) > zone.now) return false; d.minds.set(camp, zone.now + MIND_MS);
  if (d.runs.length >= DEEP.run.atOnce || told(d, zone.now, foe.move)) return false;
  const squad = zone.grid.query(e.move.x, e.move.z, SQUAD_M, near).filter((o): o is EnemyEntity => o.kind === 'enemy' && o.state !== 'dead' && (o === e || (campOf(o) === camp && o.threat.entries.size > 0)));
  const of = squad.map((o): Fellow => ({ id: o.id, far: Math.hypot(o.move.x - foe.move.x, o.move.z - foe.move.z), can: canRun(o), scout: /\/(patrol|watch|runner|hunters)/.test(partyOf(o)) })), who = squad.find((o) => o.id === whoRuns(of, zone.rng()));
  if (!who || !begin(f, d, who, foe)) return false;
  if (who === e) return true; requestState(who, 'runs'); return false;
}
/** They know of us round here already: whoever sees us now fights. */
const told = (d: Deep, now: number, at: Pt): boolean => d.alarms.some((a) => now - a.since < DEEP.run.toldMs && Math.hypot(a.at.x - at.x, a.at.z - at.z) < DEEP.run.toldM) || d.runs.some((r) => Math.hypot(r.where.x - at.x, r.where.z - at.z) < DEEP.run.toldM * 0.5);

/** To which post, and on what way: the nearest that does not lead him past us. False: there is none. */
export function begin(f: FrontWar, d: Deep, e: EnemyEntity, foe: PlayerEntity): boolean {
  const { zone } = f, here = { x: e.move.x, z: e.move.z }, a = Math.atan2(foe.move.x - here.x, foe.move.z - here.z);
  const list = postsNear(f, here.x, here.z, DEEP.run.most).map((p) => ({ p, cost: Math.hypot(p.x - here.x, p.z - here.z) + 160 * Math.max(0, Math.cos(Math.atan2(p.x - here.x, p.z - here.z) - a)) })).sort((x, y) => x.cost - y.cost).slice(0, 3);
  for (const { p } of list) {
    const way = wayTo(here, p); if (!way || way.length < 2) continue;
    const saw = new Set([foe, ...people(zone, foe.move.x, foe.move.z, 60).filter((q) => !CROUCHED.has(q))].map((q) => q.id)), order = orderFor(way, zone.now, foe.move, DEEP.run.hornMs);
    d.runs.push({ n: ++d.count, to: p, way, order, id: e.id, at: 0, movedAt: zone.now, who: { enemy: e.def.id, of: p.place, tier: tierAt(f.plan, f.war, p.place), hp: 1 }, saw, where: { x: foe.move.x, z: foe.move.z }, since: zone.now, tries: 0, search: null });
    RUNNING.set(e, order); ran.add(e); sign(zone, e, true);
    emitAt(zone, { e: 'say', id: e.id, text: SHOUTS[Math.floor(zone.rng() * SHOUTS.length)]!, aside: true }, here.x, here.z);
    hear(zone, here, HEARS_M, `${e.def.name} is running for help to ${p.name}. Stop him before he gets there.`, saw); d.stepAt = 0;
    return true;
  }
  return false;
}
const orderFor = (way: readonly Pt[], now: number, saw: Pt, horn: number): RunOrder => ({ way, next: 1, hornUntil: now + horn, saw: { x: saw.x, z: saw.z }, held: 0, lastAt: now, best: Infinity, bestAt: now, ended: null });
const sign = (zone: Zone, e: EnemyEntity, on: boolean): void => { if (on) applyAura(zone, e, RUNS_AURA, snapshotAttacker(e), zone.now); else removeAuras(zone, e, (a) => a.def.id === RUNS_AURA); };
const drop = (d: Deep, r: Run): void => { d.runs = d.runs.filter((o) => o !== r); d.stepAt = 0; };

/** Every tick: whoever has been caught, has arrived or does not get on. */
export function tendRuns(f: FrontWar, d: Deep): void {
  const { zone } = f;
  for (const r of d.runs) {
    if (r.id === null) continue; const e = zone.enemies.get(r.id);
    if (!e) { r.id = null; continue; }
    if (e.state === 'dead') { drop(d, r); hear(zone, e.move, HEARS_M, 'The runner is dead. No alarm was raised.', r.saw); continue; }
    if (e.state === 'evade' || !r.order) { stop(zone, d, r, e); continue; }
    if (r.order.ended === 'caught') { stop(zone, d, r, e); hear(zone, e.move, HEARS_M, 'You caught the runner. He is turning to fight.', r.saw); }
    else if (r.order.ended === 'there' || Math.hypot(e.move.x - r.to.x, e.move.z - r.to.z) < DEEP.run.thereM) { stop(zone, d, r, e); stay(f, e); raise(f, d, r); }
    else if (r.order.ended === 'stuck') again(zone, d, r, e);
  }
}
/** He does not run any more, and is where he is. */
function stop(zone: Zone, d: Deep, r: Run, e: EnemyEntity): void { RUNNING.delete(e); sign(zone, e, false); e.home.x = e.move.x; e.home.z = e.move.z; drop(d, r); }
/** The switch is off: whoever runs stops where he is, and fights like the others. */
export function endRuns(zone: Zone, d: Deep): void { for (const r of [...d.runs]) { const e = r.id === null ? undefined : zone.enemies.get(r.id); if (e) { stop(zone, d, r, e); if (e.state === 'combat') requestState(e, 'chase'); } } d.runs = []; }
/** Among his own: nobody has to look for him any more, and he goes when nobody looks. */
function stay(f: FrontWar, e: EnemyEntity): void { leftPost(f, e); clearThreat(e.threat); e.credit.clear(); e.target = null; e.state = 'idle'; e.march = null; e.roam = 3; requestState(e, 'idle'); if (!partyOf(e)) f.stragglers.add(e.id); }
/** Something stands in his way that the map does not know: a closer look for a way round it, a little every tick, and each time to a spot further on. */
const LOOKS_MS = 5, AHEAD_M = [14, 30, 55, 90] as const;
function again(zone: Zone, d: Deep, r: Run, e: EnemyEntity): void {
  const o = r.order!, here = { x: e.move.x, z: e.move.z };
  if (!r.search) {
    if (++r.tries > DEEP.run.tries) { stop(zone, d, r, e); if (e.state === 'combat') requestState(e, 'chase'); return; }
    let k = o.next; const far = AHEAD_M[Math.min(r.tries, AHEAD_M.length) - 1]!; while (k < o.way.length - 1 && Math.hypot(o.way[k]!.x - here.x, o.way[k]!.z - here.z) < far) k++;
    r.search = { from: k, for: searchWay(zone.collision, here, o.way[k]!) };
  }
  const found = r.search.for.advance(LOOKS_MS); if (!found) return;
  const way = [here, ...found.slice(1), ...o.way.slice(r.search.from + 1)]; r.search = null;
  r.way = way.length > 1 ? way : [here, r.to]; r.order = { ...orderFor(r.way, zone.now, o.saw, 0), held: o.held }; RUNNING.set(e, r.order);
}
/** Once a second: whoever nobody can see is a number that runs on. */
export function walkRuns(f: FrontWar, d: Deep): void {
  const { zone } = f, spot = { x: 0, z: 0, yaw: 0, next: 1 };
  for (const r of d.runs) {
    const dt = zone.now - r.movedAt; r.movedAt = zone.now;
    if (r.id !== null) { const e = zone.enemies.get(r.id); if (!e || e.state === 'dead') continue; r.at = alongWay(r.way, e.move.x, e.move.z); r.who.hp = e.hp / e.stats.maxHp; if (nearestTo(zone, e.move.x, e.move.z) > VANISH_M) { RUNNING.delete(e); leftPost(f, e); removeEntity(zone, e.id); r.id = null; r.order = null; } continue; }
    r.at += (DEEP.run.mps * dt) / 1000; onWay(r.way, r.at, spot);
    if (r.at >= wayLengthOf(r.way) - 1) { drop(d, r); raise(f, d, r); continue; }
    if (nearestTo(zone, spot.x, spot.z) > APPEAR_M || (zone.land?.warm(spot.x, spot.z, 14, 1) ?? 0) > 0) continue;
    const e = manOf(f, r.who.of, r.who.enemy, r.who.tier, spot.x, spot.z, spot.yaw, { party: `run:${r.n}`, camp: 8_000_000 + r.n }), way = [{ x: spot.x, z: spot.z }, ...r.way.slice(spot.next)];
    e.hp = Math.max(1, e.stats.maxHp * r.who.hp); e.awakeUntil = Infinity; r.id = e.id; r.way = way; r.at = 0; r.order = orderFor(way, zone.now, r.where, 0); RUNNING.set(e, r.order); ran.add(e); sign(zone, e, true); requestState(e, 'runs');
  }
}
