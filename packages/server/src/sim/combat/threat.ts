import { addThreat, taunt } from '@frontier/shared';
import { requestState } from '../ai/types.ts';
import type { EnemyEntity, Entity } from '../entities.ts';
import { around, rouse, type Zone } from '../zone.ts';
import { distance, livingPlayer } from './rules.ts';

/** Reaction time before a pulled enemy moves: long enough to read, short enough to matter. */
const REACT_MS = 250;
/** Friends notice a beat later, one after the other, so a pack pull unfolds instead of snapping. */
const ASSIST_DELAY_MS = 180;

const canFight = (e: EnemyEntity): boolean => e.state !== 'dead' && e.state !== 'evade';
export const isEngaged = (e: EnemyEntity): boolean => e.threat.entries.size > 0;

/** The only way onto a threat table. The first entry pulls the enemy and its nearby friends. */
export function addThreatTo(zone: Zone, e: EnemyEntity, playerId: number, amount: number): void {
  if (!canFight(e) || !livingPlayer(zone, playerId)) return;
  const fresh = !isEngaged(e);
  addThreat(e.threat, playerId, amount);
  e.credit.add(playerId);
  e.ai.provokedAt = zone.now;
  if (!fresh) return;
  rouse(zone, e);
  alert(zone, e, REACT_MS);
  assist(zone, e, playerId);
  zone.dungeon?.pulled(e, playerId);
}

/** Join a fight somebody else has begun: a pack stands together however far apart it stands. */
export function joinFight(zone: Zone, e: EnemyEntity, playerId: number, after: number): void {
  if (!canFight(e) || isEngaged(e) || !livingPlayer(zone, playerId)) return;
  addThreat(e.threat, playerId, 1);
  e.credit.add(playerId);
  e.ai.provokedAt = zone.now;
  alert(zone, e, REACT_MS + after);
}

function alert(zone: Zone, e: EnemyEntity, delay: number): void {
  e.ai.reactAt = zone.now + delay;
  e.lastCombatAt = zone.now;
  requestState(e, 'alert');
}

const near: Entity[] = [];

/**
 * In Briarvale a pack calls its own and nobody else's: while they stroll about, two packs may come close to each other, and
 * a beginner who has picked out one of them did not ask for five. On the Far Shore each squad is one (world/frontline/war/people.ts).
 */
const campOf = (e: EnemyEntity): number | undefined => (e.slot?.spawn as { camp?: number } | undefined)?.camp;
const sameCamp = (a: EnemyEntity, b: EnemyEntity): boolean => campOf(a) === undefined || campOf(b) === undefined || campOf(a) === campOf(b);

/** On the Far Shore they fight in squads, and a squad comes together: whoever belongs to one is heard by all of it. */
const SQUAD_M = 12;
function assist(zone: Zone, e: EnemyEntity, playerId: number): void {
  const radius = zone.front && campOf(e) !== undefined ? Math.max(SQUAD_M, e.def.assistRadius) : e.def.assistRadius;
  if (radius <= 0 || e.mild) return;
  let n = 0;
  const friends = around(zone, e.move.x, e.move.z, radius, near)
    .filter((o): o is EnemyEntity => o.kind === 'enemy' && o !== e && !o.mild && canFight(o) && !isEngaged(o) && ((!zone.vale && !zone.front) || sameCamp(e, o)))
    .sort((a, b) => distance(a, e) - distance(b, e));
  for (const o of friends) {
    // Friends do not call friends of their own, or one pull would empty the field.
    addThreat(o.threat, playerId, 1);
    o.credit.add(playerId);
    o.ai.provokedAt = zone.now;
    alert(zone, o, REACT_MS + ASSIST_DELAY_MS * ++n);
  }
}

export function tauntEnemy(zone: Zone, e: EnemyEntity, playerId: number, ms: number): void {
  if (!canFight(e)) return;
  addThreatTo(zone, e, playerId, 1);
  taunt(e.threat, playerId, zone.now, ms);
}

/** Whoever is angry at this player forgets all but this share of it. */
export function calmDown(zone: Zone, playerId: number, share: number): void {
  for (const e of zone.awake.values()) {
    const have = e.threat.entries.get(playerId);
    if (have !== undefined) e.threat.entries.set(playerId, Math.max(1, have * share));
    if (e.threat.target === playerId) e.threat.forcedUntil = 0;
  }
}
