import { GEAR_SLOTS, MAX_LEVEL, applyXp, playerStats, xpForKill, xpToNext, type ItemStats } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../entities.ts';
import { boonsAt } from '../../world/settlements/counter.ts';
import { refreshKnown } from '../../world/vale/training.ts';
import { emitAt, type Zone } from '../zone.ts';

/** Recompute stats after gear or level changed. Keeps the health PERCENTAGE, so gear never heals or hurts. */
export function recalcStats(p: PlayerEntity): void {
  const fraction = p.hp / p.stats.maxHp;
  const gear = GEAR_SLOTS.map((slot) => p.inv.gear[slot]);
  p.stats = playerStats(p.classId, p.level, gear);
  p.hp = p.state === 'dead' ? 0 : Math.max(1, fraction * p.stats.maxHp);
  p.self.stats = { power: p.stats.power, armor: p.stats.armor, crit: p.stats.crit };
  const total: ItemStats = {};
  for (const item of gear) {
    if (!item) continue;
    for (const k of Object.keys(item.stats) as (keyof ItemStats)[]) total[k] = (total[k] ?? 0) + item.stats[k]!;
  }
  p.inv = { ...p.inv, total };
}

export function grantXp(zone: Zone, p: PlayerEntity, amt: number, reason: 'kill' | 'quest' | 'objective' | 'discovery'): void {
  if (amt <= 0 || p.level >= MAX_LEVEL) return;
  emitAt(zone, { e: 'xp', amt, reason }, p.move.x, p.move.z, p.id);
  const next = applyXp(p.level, p.self.xp, amt);
  p.self.xp = next.xp;
  if (next.levelsGained > 0) setLevel(zone, p, next.level);
}

export function setLevel(zone: Zone, p: PlayerEntity, level: number): void {
  const up = level > p.level;
  p.level = level;
  p.self.xpNext = xpToNext(level);
  refreshKnown(p);
  recalcStats(p);
  if (p.state !== 'dead') p.hp = p.stats.maxHp;
  if (up) emitAt(zone, { e: 'level', id: p.id, lvl: level }, p.move.x, p.move.z);
}

export function grantKillXp(zone: Zone, e: EnemyEntity, earners: readonly PlayerEntity[]): void {
  const lore = earners.length > 0 ? boonsAt(zone, e.move.x, e.move.z).xp : 1;
  for (const p of earners) {
    const rested = p.activeAuras.reduce((k, a) => k * (a.def.xpMult ?? 1), 1);
    grantXp(zone, p, Math.round(xpForKill(e.def.xp, e.level, p.level, earners.length) * rested * lore), 'kill');
  }
}
