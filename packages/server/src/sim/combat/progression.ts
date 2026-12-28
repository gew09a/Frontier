import { CLASSES, MAX_LEVEL, applyXp, gearStats, playerStats, talentMods, xpForKill, xpToNext } from '@frontier/shared';
import { shownStats, type EnemyEntity, type PlayerEntity } from '../entities.ts';
import { refreshBuild } from '../../world/talents.ts';
import { boonsAt } from '../../world/settlements/counter.ts';
import { emitAt, type Zone } from '../zone.ts';

/** Recompute stats after gear, level or talents changed. Keeps the health PERCENTAGE, so gear never heals or hurts. */
export function recalcStats(p: PlayerEntity): void {
  const fraction = p.hp / p.stats.maxHp;
  const gear = Object.values(p.inv.gear);
  p.stats = playerStats(p.classId, p.level, { gear, talents: p.talents });
  p.self.mres = CLASSES[p.classId].resource.max + talentMods(p.talents).self.maxResource;
  p.self.res = Math.min(p.self.res, p.self.mres);
  p.hp = p.state === 'dead' ? 0 : Math.max(1, fraction * p.stats.maxHp);
  p.self.stats = shownStats(p.stats);
  p.inv = { ...p.inv, total: gearStats(gear) };
}

/** Dev command `/xp 5`. Gone when they leave. */
const rates = new WeakMap<PlayerEntity, number>();
export const setXpRate = (p: PlayerEntity, factor: number): void => { rates.set(p, factor); };
export const xpRateOf = (p: PlayerEntity): number => rates.get(p) ?? 1;

export function grantXp(zone: Zone, p: PlayerEntity, amt: number, reason: 'kill' | 'quest' | 'objective' | 'discovery'): void {
  if (amt <= 0 || p.level >= MAX_LEVEL || zone.front) return;
  amt = Math.round(amt * (rates.get(p) ?? 1));
  emitAt(zone, { e: 'xp', amt, reason }, p.move.x, p.move.z, p.id);
  const next = applyXp(p.level, p.self.xp, amt);
  p.self.xp = next.xp;
  if (next.levelsGained > 0) setLevel(zone, p, next.level);
}

export function setLevel(zone: Zone, p: PlayerEntity, level: number): void {
  const up = level > p.level;
  p.level = level;
  p.self.xpNext = xpToNext(level);
  refreshBuild(p);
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
