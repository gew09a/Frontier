import { CLOSE_M, xFor, ENEMY_ABILITIES, INTERP_DELAY_MS, type EnemyAbilityDef } from '@frontier/shared';
import { emitFire, fireAbility, leapAt, runSelfEffects } from '../combat/effects.ts';
import { onLevel, canSee, edgeDistance, livingPlayer, snapshotAttacker } from '../combat/rules.ts';
import { stopCasting } from '../combat/stopCasting.ts';
import { commitTelegraphs, startTelegraphs } from '../combat/telegraphs.ts';
import { heavyBlow } from '../../world/frontline/deep/blows.ts';
import { round2, type EnemyEntity, type PlayerEntity } from '../entities.ts';
import { forEach } from '../faults.ts';
import { emitAt, type Zone } from '../zone.ts';

/** Enemies in the same fight never start casts closer together than this: every wind-up can be read. */
const CAST_STAGGER_MS = 200;
const SAME_FIGHT_M = 25;
/** A cast target may drift this far past the range before the spell fizzles. */
const FIZZLE_SLACK = 3;

function usable(zone: Zone, e: EnemyEntity, def: EnemyAbilityDef, dist: number, sees: boolean): boolean {
  const { ai } = def;
  if (dist < ai.minRange || dist > ai.maxRange) return false;
  if (ai.belowHp !== undefined && e.hp > e.stats.maxHp * ai.belowHp) return false;
  if (ai.oncePerFight && e.spent.has(def.id)) return false;
  if (ai.minFoes !== undefined && e.threat.entries.size < ai.minFoes) return false;
  if (def.interruptible && zone.now < e.lockedUntil) return false;
  if ((e.cooldowns.get(def.id) ?? 0) > zone.now) return false;
  return sees || def.target === 'none';
}

const pool: EnemyAbilityDef[] = [];

/** Pick what to do next by weight, among everything that makes sense right now. */
function choose(zone: Zone, e: EnemyEntity, foe: PlayerEntity): EnemyAbilityDef | null {
  const heavy = heavyBlow(zone, e, foe);
  if ((e.def.abilities.length === 0 && !heavy) || zone.now < e.nextAbilityAt) return null;
  const dist = edgeDistance(e, foe), sees = canSee(zone, e, foe), level = onLevel(zone, e, foe);
  if (heavy && level && usable(zone, e, heavy, dist, sees)) return heavy;
  pool.length = 0;
  let total = 0;
  for (const id of e.def.abilities) {
    const def = ENEMY_ABILITIES[id];
    if (!def) throw new Error(`enemy ${e.def.id} has unknown ability ${id}`);
    if ((level || def.range > CLOSE_M) && usable(zone, e, def, dist, sees)) { pool.push(def); total += def.ai.weight; }
  }
  let roll = zone.rng() * total;
  for (const def of pool) { roll -= def.ai.weight; if (roll < 0) return def; }
  return null;
}

/** Those who have begun a cast a moment ago: a handful, however many are fighting. Looking for them among everybody within 25 m is what a throng of hundreds would choke on. */
const begun = new WeakMap<Zone, EnemyEntity[]>();
/** The only way to begin one, for scripts as well. */
export function beganCast(zone: Zone, e: EnemyEntity, at: number): void {
  e.lastCastAt = at;
  const l = begun.get(zone); if (!l) begun.set(zone, [e]); else if (!l.includes(e)) l.push(e);
}
function othersCasting(zone: Zone, e: EnemyEntity): boolean {
  const l = begun.get(zone); if (!l) return false;
  for (let i = l.length - 1; i >= 0; i--) {
    const o = l[i]!;
    if (zone.now - o.lastCastAt >= CAST_STAGGER_MS || zone.enemies.get(o.id) !== o) { l[i] = l[l.length - 1]!; l.pop(); continue; }
    if (o !== e && (o.move.x - e.move.x) ** 2 + (o.move.z - e.move.z) ** 2 <= SAME_FIGHT_M ** 2) return true;
  }
  return false;
}

/** Start an ability if one fits. Returns 'cast' when the enemy is now casting. */
export function tryAbility(zone: Zone, e: EnemyEntity, foe: PlayerEntity): 'cast' | null {
  const def = choose(zone, e, foe);
  if (!def || othersCasting(zone, e)) return null;
  beganCast(zone, e, zone.now);
  e.ai.usefulAt = zone.now;
  // Face the victim, and stay that way: a cone must point where its warning points.
  const yaw = Math.atan2(xFor(e.move.x, foe.move.x) - e.move.x, foe.move.z - e.move.z);
  e.move.yaw = yaw;
  e.ai.lookYaw = yaw;
  const target = def.target === 'enemy' ? foe.id : null;
  if (def.castMs === 0) {
    finish(e, def, zone);
    fireAbility(zone, e, def, target);
    return null;
  }
  // Alone one has nobody who covers for a missed interrupt: such casts take longer then.
  const start = zone.now, end = zone.now + def.castMs * (def.interruptible ? zone.dungeon?.castScale(e) ?? 1 : 1);
  e.casting = { def, target, start, end, leapt: false };
  e.cast = { abil: def.id, start: round2(start), end: round2(end), target, interruptible: def.interruptible };
  emitAt(zone, { e: 'castStart', src: e.id, abil: def.id, target, start: e.cast.start, end: e.cast.end }, e.move.x, e.move.z);
  startTelegraphs(zone, e, def, foe, start, end);
  return 'cast';
}

function finish(e: EnemyEntity, def: EnemyAbilityDef, zone: Zone): void {
  const [min, max] = e.def.abilityGapMs, pace = zone.dungeon?.pace(e) ?? 1;
  if (def.cooldownMs > 0) e.cooldowns.set(def.id, zone.now + def.cooldownMs * pace);
  if (def.ai.oncePerFight) e.spent.add(def.id);
  e.nextAbilityAt = zone.now + (min + zone.rng() * (max - min)) * pace;
}

/** Advance the cast in progress. Returns false once there is none any more. */
export function continueCast(zone: Zone, e: EnemyEntity): boolean {
  const cast = e.casting;
  if (!cast) return false;
  const { def } = cast;
  // A warning on the ground is a promise and always lands. Aimed spells need their victim.
  const foe = def.telegraph ? null : livingPlayer(zone, cast.target);
  if (cast.target !== null && !def.telegraph && !foe) { stopCasting(zone, e, 'invalid'); return false; }
  if (zone.now < cast.end) return true;
  if (foe && (edgeDistance(e, foe) > def.range + FIZZLE_SLACK || !canSee(zone, e, foe))) { stopCasting(zone, e, 'invalid'); return false; }
  e.casting = null;
  e.cast = null;
  finish(e, def, zone);
  if (def.telegraph) {
    commitTelegraphs(zone, e);
    emitFire(zone, e, def.id, cast.target, zone.now);
    runSelfEffects(zone, e, snapshotAttacker(e), def, null, cast.leapt);
  } else fireAbility(zone, e, def, cast.target);
  return false;
}

/**
 * Finish casts on time. Runs after everything players did this tick, so an interrupt that arrived
 * wins, and before telegraphs are judged, so a blow lands on the very tick its warning ends.
 */
export const runEnemyCasts = (zone: Zone): void => forEach(zone, zone.awake, 'casting', finishDue);
const finishDue = (zone: Zone, e: EnemyEntity): void => {
  const cast = e.casting;
  if (!cast) return;
  if (cast.end <= zone.now) { continueCast(zone, e); return; }
  if (cast.leapt || !cast.def.telegraph) return;
  // A leap lands as its warning ends, not after. Others see bodies a little in the past, so it leaves earlier by that much.
  const leap = cast.def.effects.find((f) => f.t === 'dash');
  if (!leap || zone.now < cast.end - leap.seconds * 1000 - INTERP_DELAY_MS) return;
  cast.leapt = true;
  const at = cast.def.telegraph.at === 'target' ? zone.telegraphs.find((t) => t.by.id === e.id && t.abil === cast.def.id && !t.committed) : undefined;
  leapAt(zone, e, cast.def.id, leap, at ?? null);
};
