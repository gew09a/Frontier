import { ABILITIES, GOODS, goodOf, type BarEntry, type GoodDef, type Goods } from '@frontier/shared';
import { bestGood } from './goods.ts';

/** What a place on the bar stands for right now. */
export type Lies = { k: 'none' } | { k: 'ability'; id: string } | { k: 'good'; def: GoodDef | null; /** "Whatever is best": of which kind. */ quick: 'potion' | 'food' | null };
const NONE: Lies = { k: 'none' };

export function liesThere(entry: BarEntry, goods: Goods, level: number): Lies {
  if (entry === null) return NONE;
  if (entry === 'quick:potion' || entry === 'quick:food') { const quick = entry.slice(6) as 'potion' | 'food'; return { k: 'good', def: bestGood(quick, goods, level), quick }; }
  const good = goodOf(entry);
  if (good !== null) return { k: 'good', def: GOODS[good] ?? null, quick: null };
  return Object.hasOwn(ABILITIES, entry) ? { k: 'ability', id: entry } : NONE;
}
