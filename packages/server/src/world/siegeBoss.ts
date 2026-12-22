import { NODES, bossHpScale, bossPowerScale, enemyStats, startDash } from '@frontier/shared';
import { isActive } from '../sim/activity.ts';
import type { EnemyEntity, PlayerEntity } from '../sim/entities.ts';
import { emitAt, type Zone } from '../sim/zone.ts';

/** World bosses: Morghul before the gates, and whoever the dungeon master sends into the open. */

/** Everyone this close is the boss's business. */
const BOSS_CROWD_M = 75;

/**
 * A boss is as tough as the crowd that has come for him, and never below the level of the place.
 * While nobody fights him he is measured anew; during the fight more people make him tougher at the
 * same share of health, and people who leave or fall do not make him weaker.
 */
export function measureBoss(zone: Zone, e: EnemyEntity): void {
  if (e.state === 'dead') return;
  const active = (p: PlayerEntity | undefined): p is PlayerEntity => p !== undefined && isActive(zone, p);
  const crowd = [...zone.players.values()].filter((p) => active(p) && Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) < BOSS_CROWD_M);
  const fighting = e.state === 'combat' ? [...e.credit].filter((id) => active(zone.players.get(id))).length : 0, players = Math.max(1, crowd.length, fighting), share = e.hp / e.stats.maxHp;
  // Somebody may have been waiting for him: he can be in a fight before he has been measured.
  if (e.state === 'idle' || e.measuredFor === 0) {
    const node = e.slot?.spawn.node, lowest = node ? NODES[node].mobLevel[1] + 1 : e.def.level, average = crowd.reduce((sum, p) => sum + p.level, 0) / (crowd.length || 1);
    const level = Math.max(lowest, Math.min(20, Math.round(average)));
    if (e.measuredFor === players && e.level === level) return;
    e.level = level;
  } else if (e.state !== 'combat' || players <= e.measuredFor) return;
  const stats = enemyStats(e.def, e.level);
  e.stats = { ...stats, maxHp: Math.round(stats.maxHp * bossHpScale(players)), power: stats.power * bossPowerScale(players) };
  e.hp = e.state === 'idle' ? e.stats.maxHp : share * e.stats.maxHp;
  e.measuredFor = players;
}

const MEASURE_EVERY_TICKS = 10;
/** All bosses that stand somewhere. There are never more than a few. */
export function tendBosses(zone: Zone): void {
  if (zone.tick % MEASURE_EVERY_TICKS !== 0) return;
  for (const { spawn, entityId } of zone.slots) {
    if (spawn.enemy !== 'worldboss' || entityId === null) continue;
    const e = zone.enemies.get(entityId);
    if (e) measureBoss(zone, e);
  }
}

/** Time to get up and understand. He can be hit, but he does not hit yet. */
const ARRIVAL_MS = 3000;
/** Nobody ends up inside him: whoever stands closer than this to his skin is thrown this far from it. */
const SHOVE_WITHIN_M = 1.1;
const SHOVE_TO_M = 3;
const SHOVE_S = 0.35;
const SHOVE_HOP = 3.5;

/** He comes when he is due, whoever stands in his place. */
export function arriveBoss(zone: Zone, e: EnemyEntity): void {
  e.arrivedAt = zone.now + ARRIVAL_MS;
  measureBoss(zone, e);
  for (const p of zone.players.values()) {
    const dx = p.move.x - e.move.x, dz = p.move.z - e.move.z, gap = Math.hypot(dx, dz) - e.radius - p.radius;
    // Someone in the middle of a leap is on the way out. A second one on top would end far from where they see themselves.
    if (p.state === 'dead' || p.move.dashT > 0 || gap > SHOVE_WITHIN_M) continue;
    // Exactly in his place there is no "away": then it is everyone's own direction.
    const [x, z] = Math.hypot(dx, dz) > 0.05 ? [dx, dz] : [Math.sin(p.id * 2.4), Math.cos(p.id * 2.4)];
    startDash(p.move, x, z, SHOVE_TO_M - gap, SHOVE_S, SHOVE_HOP);
    emitAt(zone, { e: 'dash', id: p.id }, p.move.x, p.move.z);
  }
}
