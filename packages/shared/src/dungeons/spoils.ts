import { ENEMIES } from '../data/enemies.ts';
import type { ClassId } from '../data/types.ts';
import { RARITY_MULT } from '../items/budget.ts';
import { LOOT_TABLES, namedPool, type LootRoll, type LootTable } from '../items/tables.ts';
import { RARITIES, type ItemInstance, type Rarity } from '../items/types.ts';
import { UNIQUES, UNIQUE_QUALITY } from '../items/uniques.ts';
import { membersFor } from './packs.ts';
import { DUNGEON_MAX_PLAYERS, clampPlayers } from './scaling.ts';
import type { DungeonDef, DungeonLoot } from './types.ts';

/**
 * What a dungeon gives, by how many have earned it. One rule for all of them: whoever comes with more
 * finds more and better, and the best only a full five. A dungeon names what its bosses and boxes have
 * of their own (`DungeonLoot`); how much of it somebody sees is written here and nowhere else.
 *
 * The number is that of the people who took part in the fight, never more than it was measured for
 * (server: world/instances/share.ts). Coins, goods, experience and quests do not go by it.
 */
export type SpoilsKind = /** Whoever stands about. For each of them. */ 'pack' | 'boss' | /** The one at the end. */ 'last' | 'chest' | /** What stands behind the last of them, or is hidden. */ 'hoard';

export interface SpoilsRow {
  /** Chance of a thing with a name, a rare one at best. */
  named: number;
  /** Chance of a thing with a name that is better than rare, where the list has one. */
  prize: number;
  /** So many others. What is left over after whole ones is a chance. */
  pieces: number;
  rarity: Readonly<Partial<Record<Rarity, number>>>;
  /** Item level above that of the box, or of whoever dropped it. */
  ilvl: number;
}
const row = (named: number, prize: number, pieces: number, rarity: SpoilsRow['rarity'], ilvl: number): SpoilsRow => ({ named, prize, pieces, rarity, ilvl });

/** For one, two, three, four and five. Every line at least as good as the one above it: dungeonSpoils.test.ts sees to that. */
export const SPOILS_BY_SIZE: Readonly<Record<SpoilsKind, readonly SpoilsRow[]>> = {
  pack: [
    row(0, 0, 0.3, { common: 0.42, uncommon: 0.58 }, 1),
    row(0.004, 0, 0.3, { common: 0.38, uncommon: 0.57, rare: 0.05 }, 1),
    row(0.008, 0, 0.3, { common: 0.34, uncommon: 0.57, rare: 0.09 }, 1),
    row(0.012, 0, 0.3, { common: 0.3, uncommon: 0.57, rare: 0.13 }, 1),
    row(0.018, 0, 0.3, { common: 0.25, uncommon: 0.57, rare: 0.18 }, 1),
  ],
  boss: [
    row(0, 0, 1, { uncommon: 0.85, rare: 0.15 }, 1),
    row(0.25, 0, 1, { uncommon: 0.7, rare: 0.3 }, 1),
    row(0.45, 0.05, 1.1, { uncommon: 0.48, rare: 0.5, epic: 0.02 }, 2),
    row(0.65, 0.12, 1.3, { uncommon: 0.29, rare: 0.65, epic: 0.06 }, 2),
    row(0.85, 0.25, 1.6, { uncommon: 0.1, rare: 0.78, epic: 0.12 }, 3),
  ],
  last: [
    row(0.12, 0, 1, { uncommon: 0.6, rare: 0.4 }, 2),
    row(0.35, 0, 1, { uncommon: 0.3, rare: 0.7 }, 2),
    row(0.5, 0.25, 1.2, { rare: 0.96, epic: 0.04 }, 2),
    row(0.6, 0.55, 1.5, { rare: 0.9, epic: 0.1 }, 3),
    row(0.7, 1, 2, { rare: 0.78, epic: 0.22 }, 3),
  ],
  chest: [
    row(0, 0, 1, { uncommon: 1 }, 1),
    row(0, 0, 1, { uncommon: 0.88, rare: 0.12 }, 1),
    row(0, 0, 1, { uncommon: 0.74, rare: 0.26 }, 1),
    row(0, 0, 1.2, { uncommon: 0.58, rare: 0.42 }, 1),
    row(0, 0, 1.5, { uncommon: 0.4, rare: 0.55, epic: 0.05 }, 2),
  ],
  hoard: [
    row(0, 0, 1, { uncommon: 0.8, rare: 0.2 }, 1),
    row(0.25, 0, 1, { uncommon: 0.68, rare: 0.32 }, 1),
    row(0.45, 0.04, 1, { uncommon: 0.5, rare: 0.48, epic: 0.02 }, 1),
    row(0.7, 0.1, 1.2, { uncommon: 0.33, rare: 0.62, epic: 0.05 }, 2),
    row(1, 0.2, 1.5, { uncommon: 0.15, rare: 0.75, epic: 0.1 }, 2),
  ],
};

const isPrize = (id: string): boolean => RARITIES.indexOf(UNIQUES[id]!.rarity) > RARITIES.indexOf('rare');

/** The table so many people roll on, each for himself. */
export function spoilsTable(l: Pick<DungeonLoot, 'kind' | 'named' | 'sure'>, size: number): LootTable {
  if (l.sure) return [{ chance: 1, named: l.sure }];
  const r = SPOILS_BY_SIZE[l.kind][clampPlayers(size) - 1]!, ids = l.named ?? [], plain = ids.filter((id) => !isPrize(id)), prizes = ids.filter(isPrize), out: LootRoll[] = [];
  if (r.prize > 0 && prizes.length > 0) out.push({ chance: r.prize, named: prizes });
  if (r.named > 0 && plain.length > 0) out.push({ chance: r.named, named: plain });
  const whole = Math.floor(r.pieces), rest = r.pieces - whole, piece = { rarity: r.rarity, ilvl: r.ilvl, ...(l.kind === 'pack' ? {} : { mine: 1 }) };
  if (whole > 0) out.push({ chance: 1, times: whole, ...piece });
  if (rest > 1e-9) out.push({ chance: rest, ...piece });
  return out;
}

/** What to tell somebody who stands before the door with so many. */
export function spoilsWords(size: number): string {
  const n = clampPlayers(size);
  if (n === 1) return 'For one alone: fewer and lesser finds. Five find the best of it.';
  if (n === DUNGEON_MAX_PLAYERS) return 'For five: the best of it.';
  return `For ${['two', 'three', 'four'][n - 2]}: better finds than alone. Five find the best of it.`;
}

// ── What it comes to ────────────────────────────────────────────────────────────

/** What a thing is worth whatever place it is worn in: item level times rarity. */
export const itemStrength = (i: Pick<ItemInstance, 'ilvl' | 'rarity' | 'unique'>): number => (i.ilvl + 1) * RARITY_MULT[i.rarity] * (i.unique ? UNIQUE_QUALITY : 1);

/** Pieces in the mean, by rarity, their strength added up, and the strongest there can be. */
export interface SpoilsWorth { pieces: number; by: Record<Rarity, number>; strength: number; best: number; bestRarity: Rarity }
export const noSpoils = (): SpoilsWorth => ({ pieces: 0, by: { common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 0 }, strength: 0, best: 0, bestRarity: 'common' });
export function addSpoils(to: SpoilsWorth, w: SpoilsWorth, times = 1): SpoilsWorth {
  to.pieces += w.pieces * times; to.strength += w.strength * times;
  for (const r of RARITIES) to.by[r] += w.by[r] * times;
  if (times > 0 && w.best > to.best) { to.best = w.best; to.bestRarity = w.bestRarity; }
  return to;
}

/** Not rolled but worked out. For somebody who wears nothing yet. */
export function spoilsWorth(table: LootTable, level: number, classId: ClassId): SpoilsWorth {
  const out = noSpoils(), add = (share: number, rarity: Rarity, strength: number): void => { if (share <= 0) return; out.pieces += share; out.by[rarity] += share; out.strength += share * strength; if (strength > out.best) { out.best = strength; out.bestRarity = rarity; } };
  for (const r of table) {
    const n = r.chance * (r.times ?? 1);
    if (r.named) { const pool = namedPool(r.named, classId); for (const id of pool) add(n / pool.length, UNIQUES[id]!.rarity, itemStrength({ ...UNIQUES[id]!, unique: id })); continue; }
    const shares = Object.entries(r.rarity ?? { common: 1 }) as [Rarity, number][], all = shares.reduce((s, [, v]) => s + v, 0);
    for (const [rarity, v] of shares) add((n * v) / all, rarity, itemStrength({ ilvl: level + (r.ilvl ?? 0), rarity }));
  }
  return out;
}

/** Everything one of so many gets out of a dungeon from door to door: every pack, every boss, every box. What lies there instead of what a boss has, or for a single one of them, is not counted. */
export function spoilsOfRun(def: DungeonDef, size: number, classId: ClassId): SpoilsWorth {
  const out = noSpoils();
  for (const p of def.packs) for (const m of membersFor(p, size)) {
    const e = ENEMIES[m.enemy], own = def.loot[e.loot];
    addSpoils(out, spoilsWorth(own ? spoilsTable(own, size) : LOOT_TABLES[e.loot]!, m.level ?? e.level, classId));
  }
  for (const id of [...def.bosses.map((b) => b.loot), ...def.fixtures.flatMap((f) => (f.loot && !f.mine && !def.bosses.some((b) => b.loot === f.loot) ? [f.loot] : []))]) addSpoils(out, spoilsWorth(spoilsTable(def.loot[id]!, size), def.loot[id]!.level, classId));
  return out;
}
