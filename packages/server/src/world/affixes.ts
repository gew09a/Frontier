import { AFFIXES, AURAS, nodeAt, type MobAffix, type NodeId } from '@frontier/shared';
import { refreshAuras } from '../sim/combat/auras.ts';
import { snapshotAttacker } from '../sim/combat/rules.ts';
import type { EnemyEntity } from '../sim/entities.ts';
import type { Zone } from '../sim/zone.ts';
import { affixAt } from './modifiers.ts';

/**
 * Affixes on living enemies. New ones are born with it. Those who are already there get it, or lose
 * it, while nobody fights them: the rules never change in the middle of a fight.
 */
const CHECK_EVERY_TICKS = 20;

/** The node an enemy belongs to, wherever it has been lured. */
const homeOf = (e: EnemyEntity): NodeId | null => e.slot?.spawn.node ?? nodeAt(e.home.x, e.home.z);

export function giveAffix(e: EnemyEntity, affix: MobAffix | null): void {
  if (e.affix === affix) return;
  e.affix = affix;
  e.activeAuras = e.activeAuras.filter((a) => !a.def.innate);
  // Without an 'aura' event: this is what they are, not something that happens to them.
  if (affix) e.activeAuras.push({ def: AURAS[AFFIXES[affix].aura]!, by: snapshotAttacker(e), stacks: 1, end: Infinity, nextTick: Infinity, left: 0 });
  refreshAuras(e);
}

/** Bosses are a fight of their own. */
export function bornWith(zone: Zone, e: EnemyEntity): void {
  if (zone.living && e.def.rank !== 'boss') giveAffix(e, affixAt(zone.living, homeOf(e)));
}

export function tendAffixes(zone: Zone): void {
  if (zone.tick % CHECK_EVERY_TICKS !== 0) return;
  for (const e of zone.enemies.values()) if (e.state === 'idle') bornWith(zone, e);
}
