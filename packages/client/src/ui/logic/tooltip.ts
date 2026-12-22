import type { ItemInstance, ItemStats } from '@frontier/shared';

/** Comparing pieces of gear. What abilities say is in abilityText.ts. */
export type StatKey = keyof ItemStats;
export const STAT_KEYS: readonly StatKey[] = ['power', 'armor', 'hp', 'crit'];
export const STAT_NAMES: Readonly<Record<StatKey, string>> = { power: 'Power', armor: 'Armor', hp: 'Health', crit: 'Critical chance' };

export function statText(k: StatKey, v: number): string {
  const sign = v > 0 ? '+' : v < 0 ? '−' : '';
  const n = Math.abs(v);
  return `${sign}${k === 'crit' ? `${Math.round(n * 1000) / 10}%` : Math.round(n)}`;
}

export interface StatDiff { k: StatKey; d: number }

/** Change in each stat if `item` replaced `worn`. Unchanged stats are left out. */
export function compareItems(item: ItemInstance, worn: ItemInstance | null): StatDiff[] {
  const out: StatDiff[] = [];
  for (const k of STAT_KEYS) {
    const d = (item.stats[k] ?? 0) - (worn?.stats[k] ?? 0);
    if (Math.abs(d) > 1e-6) out.push({ k, d });
  }
  return out;
}

/** Rough worth of a stat, only used to point an arrow up or down. */
const WORTH: Readonly<Record<StatKey, number>> = { power: 1, armor: 0.22, hp: 0.18, crit: 220 };
export function verdict(item: ItemInstance, worn: ItemInstance | null): 'better' | 'worse' | 'even' {
  let v = 0;
  for (const { k, d } of compareItems(item, worn)) v += d * WORTH[k];
  return v > 0.35 ? 'better' : v < -0.35 ? 'worse' : 'even';
}
