import { DEEP } from '@frontier/shared/frontline';
import { trueDx, TICK_MS, LOSES_INTEREST_MS, aggroReach, contRoadDistance, isQuiet, leashOf, selectTarget, type EvadeWhy } from '@frontier/shared';
import { addThreatTo } from '../combat/threat.ts';
import { canSee, distance, edgeDistance, livingPlayer } from '../combat/rules.ts';
import { isAloft, type EnemyEntity, type Entity, type PlayerEntity } from '../entities.ts';
import { inTown, nearbySafe } from '../safe.ts';
import { around, emitAt, type Zone } from '../zone.ts';
import { isBeyond, type Stand } from './types.ts';
import { CROUCHED, overlooks } from './unseen.ts';
import { atWallsEnd } from './wayRound.ts';

/** Close enough that a challenger pulls at the lower melee threshold. */
const MELEE_REACH = 3.5;
/** Calm enemies look around every few ticks, not every tick; ids stagger them. */
const LOOK_EVERY_TICKS = 3;
/** Helpless for this long (target unreachable) and the enemy gives up. */
const GIVE_UP_MS = 6000;
/** Prey that reached a town is lost: no point in standing at the gate. */
const GIVE_UP_AT_TOWN_MS = 2000;
/** And when it has looked for a way up to somebody and there is none: it is no target for whoever stands on a rock. */
const GIVE_UP_AT_WALL_MS = 1500;

/** With nobody closer than this beyond its reach a moment ago, there is no need to look. */
const NOBODY_NEAR_M = 12;

const near: Entity[] = [];

/** Whoever plunders a town is looking for people, not guarding a camp. */
const PLUNDER_AGGRO_M = 12;

/** This close to somebody one talks to, or to a waystone (it carries nobody off who is fighting), enemies only notice what comes as near as they always did. */
const BESIDE_PERSON_M = 9;
/** Metres beyond the edge of a road one still counts as walking on it. */
const ON_ROAD_M = 3;
const about: Entity[] = [];
const besidePerson = (zone: Zone, p: PlayerEntity): boolean => zone.grid.query(p.move.x, p.move.z, BESIDE_PERSON_M, about).some((o) => (o.kind === 'npc' && o.person !== null) || (o.kind === 'object' && o.role === 'waystone'));

/** This far beyond its own ground somebody is astray, after a boar or on the way home from it, and then has other things in its head than whoever goes by. */
const ASTRAY_M = 5;

/** Proximity pull: the closest visible player inside the aggro radius, which grows with what the enemy has over them. */
export function lookForPrey(zone: Zone, e: EnemyEntity): void {
  if (e.mild || zone.players.size === 0 || (zone.tick + e.id) % LOOK_EVERY_TICKS !== 0) return;
  // In a dungeon, and on the training ground, the packs stand as close together as their author meant them to be pulled.
  const asPlaced = zone.dungeon !== null || zone.def.closePacks === true;
  const close = e.march?.yard ? Math.max(PLUNDER_AGGRO_M, e.def.aggroRadius) : e.notice ?? e.def.aggroRadius, most = asPlaced ? close : Math.max(close, aggroReach(e.def, e.level, 1));
  if (e.nearest > most + NOBODY_NEAR_M) return;
  // On and beside a road (realm/quiet.ts) nobody looks for trouble who has not been sent: a patrol that crosses it looks ahead, and whoever has run after a boar as far as this has the boar in his head.
  // Briarvale has the same numbers for its places as some other piece of the continent, and nothing to do with the roads there. (Asking about them where there is no continent lays all of it out first, seconds of work for the first enemy that looks up.)
  if (zone.realm && !zone.vale && !asPlaced && (!e.march || e.march.patrol) && !(e.slot && ('hold' in e.slot.spawn || 'stage' in e.slot.spawn)) && isQuiet(e.move.x, e.move.z)) return;
  // Tollmen take money. Whoever stays on the road is let through a hold; whoever steps off it, or strikes, is not.
  const garrison = zone.realm !== null && e.slot !== null && 'hold' in e.slot.spawn;
  const ear = Math.min(e.slot?.spawn.ear ?? Infinity, !asPlaced && !e.march && Math.hypot(trueDx(e.home.x, e.move.x), e.move.z - e.home.z) > e.roam + ASTRAY_M ? 0 : Infinity);
  let best: PlayerEntity | null = null, bestD = Infinity;
  for (const o of around(zone, e.move.x, e.move.z, most, near)) {
    // Freshly risen players are left alone until they start something.
    if (o.kind !== 'player' || o.state === 'dead' || o.mods.taken <= 0 || isAloft(o) || o.own?.unnoticed || zone.dungeon?.hidden.has(o.id) || o.aboard || inTown(zone, o.move.x, o.move.z)) continue;
    if (garrison && contRoadDistance(o.move.x, o.move.z) < ON_ROAD_M) continue;
    const d = distance(e, o);
    if (!asPlaced && !e.march?.yard && d > Math.min(ear, aggroReach(e.def, e.level, o.level))) continue;
    if (d < bestD && canSee(zone, e, o) && (d <= close || !besidePerson(zone, o)) && !(CROUCHED.has(o) && overlooks(zone, o, d, e.march?.yard ? most : Math.min(ear, aggroReach(e.def, e.level, o.level)), LOOK_EVERY_TICKS * TICK_MS, DEEP.sneak.earM, e, e.move))) { best = o; bestD = d; }
  }
  if (best) addThreatTo(zone, e, best.id, 1);
}

/** Beyond this many metres nobody throws anything from where he stands. */
const THROWS_M = 24;
/** Of those he knows of, whoever he can get at without leaving his place: the one he has already, or the one he is angriest with. */
export function foeAtHand(zone: Zone, e: EnemyEntity, s: Stand): PlayerEntity | null {
  const t = e.threat, far = e.def.preferredRange > 6 ? THROWS_M : 0, can = (p: PlayerEntity | null): p is PlayerEntity => {
    if (!p || isAloft(p) || p.own?.unnoticed || p.aboard) return false; const dx = p.move.x - s.x, dz = p.move.z - s.z, d = Math.hypot(dx, dz);
    return (s.up === undefined && d <= (isBeyond(s, p.move) ? s.over ?? s.r : s.r)) || (d <= far && canSee(zone, e, p));
  };
  let best: PlayerEntity | null = null, most = 0; for (const [id, amount] of t.entries) { const p = livingPlayer(zone, id); if (!can(p)) continue; const v = t.target === id && zone.now < t.forcedUntil ? Infinity : amount * (e.target === id ? 1.2 : 1); if (v > most) { most = v; best = p; } }
  e.ai.usefulAt = e.ai.provokedAt = zone.now; if (best && e.target !== best.id) { e.target = t.target = best.id; emitAt(zone, { e: 'aggro', id: e.id, target: best.id }, e.move.x, e.move.z); } return best;
}

const quit = (e: EnemyEntity, why: EvadeWhy): null => { e.ai.quits = why; return null; };

/**
 * Who to fight this tick, or null when the fight is over: everyone dead or gone, too far from
 * home, or nobody reachable. Why, if there still was somebody, is left in `ai.quits`.
 */
export function currentFoe(zone: Zone, e: EnemyEntity): PlayerEntity | null {
  e.ai.quits = null;
  const id = selectTarget(
    e.threat, zone.now,
    (pid) => { const p = livingPlayer(zone, pid); return p !== null && !isAloft(p) && !p.own?.unnoticed && !p.aboard && (zone.dungeon?.within(e, p) ?? true); },
    (pid) => edgeDistance(e, zone.players.get(pid)!) <= MELEE_REACH,
  );
  if (id === null) return null;
  const out = Math.hypot(trueDx(e.home.x, e.move.x), e.move.z - e.home.z);
  if (zone.dungeon) { if (out > e.def.leashRadius + e.far) return quit(e, 'far'); } else {
    const { soft, hard } = leashOf(e.def);
    if (out > hard || (out > soft && zone.now - Math.max(e.ai.provokedAt, e.ai.usefulAt) > LOSES_INTEREST_MS)) return quit(e, 'far');
  }
  const foe = zone.players.get(id)!;
  const patience = inTown(zone, foe.move.x, foe.move.z) ? GIVE_UP_AT_TOWN_MS : atWallsEnd(zone, e) ? GIVE_UP_AT_WALL_MS : GIVE_UP_MS;
  if (e.summoner === null && zone.now - e.ai.usefulAt > patience) return quit(e, nearbySafe(zone, foe.move.x, foe.move.z, 0) ? 'safe' : out > leashOf(e.def).soft ? 'far' : 'way');
  if (e.target !== id) {
    e.target = id;
    emitAt(zone, { e: 'aggro', id: e.id, target: id }, e.move.x, e.move.z);
  }
  return foe;
}
