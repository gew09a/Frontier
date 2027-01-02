import { ITEM_BASES } from '../../items/bases.ts';
import { statsOf } from '../../items/generate.ts';
import type { ItemInstance, ItemStats } from '../../items/types.ts';
import { BASE_LEVEL } from './scale.ts';

/**
 * What is for sale in the camp: half of what the first step of stuff gives on top of the camp's own things, and no more power than those. So it is a
 * help to whoever has lost a thing, and never what one saves for: the first thing somebody makes himself is better (power 110).
 */
export function plainly(i: ItemInstance): ItemInstance {
  const crude = statsOf(ITEM_BASES[i.base]!, BASE_LEVEL, 'common', {}), stats: ItemStats = { ...crude };
  for (const [k, v] of Object.entries(i.stats) as [keyof ItemStats, number][]) { const had = crude[k] ?? 0, more = Math.floor((v - had) / 2); if (more > 0) stats[k] = had + more; }
  // Small things gain less than one of anything. There is always a little.
  stats.hp = Math.max(stats.hp ?? 0, (crude.hp ?? 0) + 1);
  return { ...i, name: `Plain ${ITEM_BASES[i.base]!.name}`, ilvl: BASE_LEVEL, rarity: 'uncommon', stats };
}
