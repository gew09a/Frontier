import type { ClassId } from './types.ts';

export type GearSlot = 'weapon' | 'armor' | 'trinket';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic';
export const GEAR_SLOTS: readonly GearSlot[] = ['weapon', 'armor', 'trinket'];

export interface ItemStats { power?: number; armor?: number; hp?: number; crit?: number }

/** A template. Drops roll an item level and rarity on top (see rollItem). */
export interface ItemBase {
  id: string;
  name: string;
  slot: GearSlot;
  classes: ClassId[] | null;
  /** Stat weight per item level. */
  weights: ItemStats;
}

/** A concrete dropped item. This exact shape is what gets persisted. */
export interface ItemInstance {
  uid: string;
  base: string;
  name: string;
  slot: GearSlot;
  rarity: Rarity;
  ilvl: number;
  stats: ItemStats;
}

const ANY = null;
const list: ItemBase[] = [
  { id: 'sword', name: 'Blade', slot: 'weapon', classes: ['warrior'], weights: { power: 1.1, hp: 1.5 } },
  { id: 'staff', name: 'Staff', slot: 'weapon', classes: ['mage'], weights: { power: 1.35 } },
  { id: 'bow', name: 'Longbow', slot: 'weapon', classes: ['ranger'], weights: { power: 1.2, crit: 0.0012 } },
  { id: 'plate', name: 'Plate', slot: 'armor', classes: ['warrior'], weights: { armor: 5, hp: 5 } },
  { id: 'robe', name: 'Robe', slot: 'armor', classes: ['mage'], weights: { armor: 1.5, hp: 3.5, power: 0.25 } },
  { id: 'leather', name: 'Leathers', slot: 'armor', classes: ['ranger'], weights: { armor: 2.8, hp: 4 } },
  { id: 'charm', name: 'Charm', slot: 'trinket', classes: ANY, weights: { power: 0.4, hp: 2.5 } },
  { id: 'ember', name: 'Ember Core', slot: 'trinket', classes: ANY, weights: { power: 0.55, crit: 0.001 } },
];
export const ITEM_BASES: Readonly<Record<string, ItemBase>> = Object.fromEntries(list.map((i) => [i.id, i]));

export const RARITY: Readonly<Record<Rarity, { mult: number; color: string; prefixes: string[] }>> = {
  common: { mult: 1, color: '#d6d3cb', prefixes: ['Worn', 'Plain', 'Sturdy'] },
  uncommon: { mult: 1.35, color: '#6fd35b', prefixes: ['Keen', 'Tempered', 'Warden\'s'] },
  rare: { mult: 1.8, color: '#4fa3ff', prefixes: ['Runed', 'Stormforged', 'Vigilant'] },
  epic: { mult: 2.4, color: '#c46bff', prefixes: ['Cinderbane', 'Heartland-Forged', 'Dawnbringer\'s'] },
};

export interface LootTable { chance: number; rolls: number; rarity: Record<Rarity, number>; ilvlBonus: number }
export const LOOT_TABLES: Readonly<Record<string, LootTable>> = {
  none: { chance: 0, rolls: 0, rarity: { common: 1, uncommon: 0, rare: 0, epic: 0 }, ilvlBonus: 0 },
  /** Animals: now and then something in the stomach. */
  scant: { chance: 0.12, rolls: 1, rarity: { common: 0.8, uncommon: 0.2, rare: 0, epic: 0 }, ilvlBonus: 0 },
  /** The last chest of the starting zone. */
  hoard: { chance: 1, rolls: 3, rarity: { common: 0, uncommon: 0.35, rare: 0.52, epic: 0.13 }, ilvlBonus: 2 },
  common: { chance: 0.34, rolls: 1, rarity: { common: 0.7, uncommon: 0.26, rare: 0.04, epic: 0 }, ilvlBonus: 0 },
  elite: { chance: 0.8, rolls: 1, rarity: { common: 0.25, uncommon: 0.55, rare: 0.18, epic: 0.02 }, ilvlBonus: 1 },
  champion: { chance: 1, rolls: 2, rarity: { common: 0, uncommon: 0.5, rare: 0.42, epic: 0.08 }, ilvlBonus: 2 },
  boss: { chance: 1, rolls: 3, rarity: { common: 0, uncommon: 0.1, rare: 0.6, epic: 0.3 }, ilvlBonus: 4 },
};

export const INVENTORY_SIZE = 24;
/** Bank places per character, reached at the storehouse of any settlement. Like the bag, never touched by a lost siege. */
export const BANK_SIZE = 48;

const round = (v: number, step: number) => Math.round(v / step) * step;

export function rollItem(baseId: string, ilvl: number, rarity: Rarity, rng: () => number, uid: string): ItemInstance {
  const base = ITEM_BASES[baseId];
  if (!base) throw new Error(`unknown item base ${baseId}`);
  const r = RARITY[rarity];
  const stats: ItemStats = {};
  for (const [k, w] of Object.entries(base.weights) as [keyof ItemStats, number][]) {
    const v = w * (ilvl + 1) * r.mult * (0.92 + rng() * 0.16);
    stats[k] = k === 'crit' ? round(v, 0.001) : Math.max(1, Math.round(v));
  }
  return { uid, base: baseId, name: `${r.prefixes[Math.floor(rng() * r.prefixes.length)]} ${base.name}`, slot: base.slot, rarity, ilvl, stats };
}

/** Roll a table for one looter. Drops are always usable by the looter's class. */
export function rollLoot(tableId: string, enemyLevel: number, classId: ClassId, rng: () => number, uid: () => string, rarityBonus = 0): ItemInstance[] {
  const table = LOOT_TABLES[tableId];
  if (!table) throw new Error(`unknown loot table ${tableId}`);
  const pool = list.filter((b) => !b.classes || b.classes.includes(classId));
  const out: ItemInstance[] = [];
  for (let i = 0; i < table.rolls; i++) {
    if (rng() >= table.chance) continue;
    let roll = Math.max(0, rng() - rarityBonus);
    let rarity: Rarity = 'common';
    // Walk from the best rarity down so a bonus pushes toward it.
    for (const id of ['epic', 'rare', 'uncommon', 'common'] as const) {
      if (table.rarity[id] <= 0) continue;
      rarity = id;
      if (roll < table.rarity[id]) break;
      roll -= table.rarity[id];
    }
    out.push(rollItem(pool[Math.floor(rng() * pool.length)]!.id, enemyLevel + table.ilvlBonus, rarity, rng, uid()));
  }
  return out;
}

export function canEquip(item: ItemInstance, classId: ClassId): boolean {
  const base = ITEM_BASES[item.base];
  return !!base && (!base.classes || base.classes.includes(classId));
}
