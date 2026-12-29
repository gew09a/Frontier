import { AT_HOME, CLASSES, MAX_LEVEL, applyXp, gearStats, playerStats, talentMods, xpForKill, xpToNext } from '@frontier/shared';
import { DEEDS, isOldOne, isWild, rankOf, strengthOf } from '@frontier/shared/frontline';
import { shownStats, traitsOf, type EnemyEntity, type PlayerEntity } from '../entities.ts';
import { setCrafts } from '../../world/crafts/state.ts';
import { craftsOfRank } from '../../world/frontline/gear/hand.ts';
import { refreshBuild } from '../../world/talents.ts';
import { boonsAt } from '../../world/settlements/counter.ts';
import { emitAt, type Zone } from '../zone.ts';

/** Recompute stats after gear, level or talents changed. Keeps the health PERCENTAGE, so gear never heals or hurts. */
export function recalcStats(p: PlayerEntity): void {
  const fraction = p.hp / p.stats.maxHp;
  const gear = Object.values(p.inv.gear);
  // In the second world the number beside a name is what he wears.
  if (!AT_HOME) { p.level = strengthOf(p.inv.gear); refreshBuild(p); }
  p.stats = playerStats(p.classId, p.level, { gear, talents: traitsOf(p) });
  p.self.mres = CLASSES[p.classId].resource.max + talentMods(traitsOf(p)).self.maxResource;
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
  if (amt <= 0 || (AT_HOME && p.level >= MAX_LEVEL)) return;
  amt = Math.round(amt * (rates.get(p) ?? 1));
  if (!AT_HOME) return addDeeds(zone, p, amt, reason);
  emitAt(zone, { e: 'xp', amt, reason }, p.move.x, p.move.z, p.id);
  const next = applyXp(p.level, p.self.xp, amt);
  p.self.xp = next.xp;
  if (next.levelsGained > 0) setLevel(zone, p, next.level);
}

/** The second world: what somebody has done over there, all told. A rank more brings what ranks bring, and makes nobody stronger. */
function addDeeds(zone: Zone, p: PlayerEntity, amt: number, reason: 'kill' | 'quest' | 'objective' | 'discovery'): void {
  emitAt(zone, { e: 'xp', amt, reason }, p.move.x, p.move.z, p.id);
  setDeeds(zone, p, p.self.xp + amt);
}
export function setDeeds(zone: Zone, p: PlayerEntity, deeds: number): void {
  const was = rankOf(p.self.xp), before = p.build.known;
  p.self.xp = deeds;
  p.front = { ...p.front ?? { mastery: {} }, deeds };
  const crafts = craftsOfRank(p.crafts, deeds);
  if (crafts !== p.crafts) setCrafts(p, crafts);
  const rank = rankOf(deeds);
  if (rank === was) return;
  refreshBuild(p);
  recalcStats(p);
  if (rank < was) return;
  emitAt(zone, { e: 'level', id: p.id, lvl: rank }, p.move.x, p.move.z);
  for (const abil of Object.keys(p.build.known)) if (!before[abil]) emitAt(zone, { e: 'learned', abil, rank: 1 }, p.move.x, p.move.z, p.id);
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
    grantXp(zone, p, Math.round((AT_HOME ? xpForKill(e.def.xp, e.level, p.level, earners.length) : DEEDS[isOldOne(e.def.id) ? 'old' : isWild(e.def.id) ? 'wild' : e.def.rank === 'normal' ? 'kill' : e.def.rank]) * rested * lore), 'kill');
  }
}
