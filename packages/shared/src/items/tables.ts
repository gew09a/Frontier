import type { ClassId } from '../data/types.ts';
import type { Rng } from '../rng.ts';
import { ITEM_BASES, usableBy } from './bases.ts';
import { SLOT_SHARE } from './budget.ts';
import { basesFor, rollItem } from './generate.ts';
import { ITEM_SLOTS, type Bind, type ItemBase, type ItemInstance, type ItemSlot, type Rarity, type WornGear } from './types.ts';
import { UNIQUES, makeUnique } from './uniques.ts';
import { BASE_LIST } from './bases.ts';
import { placesOf } from './equip.ts';

/**
 * What enemies drop. An enemy names its table (`EnemyDef.loot`); everybody who fought rolls on it alone.
 * `rollTable(id, ctx)` is all anybody outside has to know. A table is a list of rolls, each with its own chance.
 */
export interface LootRoll {
  chance: number;
  /** This many times over. */
  times?: number;
  rarity?: Readonly<Partial<Record<Rarity, number>>>;
  /** Item level above that of whoever dropped it. */
  ilvl?: number;
  /** Only things for these places. */
  slots?: readonly ItemSlot[];
  /** Share of drops made for the looter's class. The rest is anything, to sell or to hand on. */
  mine?: number;
  /** Things from UNIQUES instead: one the looter can use, if there is one among them. */
  named?: readonly string[];
  bind?: Bind;
}
export type LootTable = readonly LootRoll[];

export interface LootContext {
  /** Of the enemy, or of the chest. */
  level: number;
  classId: ClassId;
  rng: Rng;
  uid: () => string;
  /** Pushes toward the better rarities: 0.1 is a very good day. */
  bonus?: number;
  /** What the looter wears: places with nothing in them come up more often. */
  gear?: WornGear;
}

/** How often a drop is something for the one who finds it. */
const MINE = 0.8;
/** Whoever has a name drops things for the one who beat them. */
const ALL_MINE = { mine: 1 } as const;
const roll = (chance: number, rarity: LootRoll['rarity'], ilvl = 0, more: Partial<LootRoll> = {}): LootRoll => ({ chance, rarity: rarity!, ilvl, ...more });
const named = (chance: number, ids: readonly string[], more: Partial<LootRoll> = {}): LootRoll => ({ chance, named: ids, ...more });
const suitOf = (...sets: readonly string[]): string[] => Object.values(UNIQUES).filter((u) => u.set !== undefined && sets.includes(u.set)).map((u) => u.id);

const COMMON: LootTable = [roll(0.36, { common: 0.62, uncommon: 0.33, rare: 0.05 })];
const ELITE: LootTable = [roll(0.85, { common: 0.2, uncommon: 0.58, rare: 0.2, epic: 0.02 }, 1), roll(0.25, { common: 0.6, uncommon: 0.4 })];
const CHAMPION: LootTable = [roll(1, { uncommon: 0.5, rare: 0.42, epic: 0.08 }, 2, { times: 2, ...ALL_MINE })];

const list: Readonly<Record<string, LootTable>> = {
  none: [],
  /** Animals: now and then something in the stomach. */
  scant: [roll(0.14, { common: 0.72, uncommon: 0.28 })],
  common: COMMON,
  elite: ELITE,
  champion: CHAMPION,
  /** World bosses, and the last of a dungeon that has no table of its own. */
  boss: [roll(1, { uncommon: 0.1, rare: 0.6, epic: 0.3 }, 4, { times: 3, ...ALL_MINE })],

  // ── Briarvale: people with names ──
  greymaw: [named(0.4, ['greymaw_pelt', 'greymaw_fang']), ...ELITE],
  mudwallow: [named(0.45, ['wallow_boots', 'wallow_wraps', 'wallow_chain', 'wallow_pearl']), ...ELITE],
  tallowick: [named(0.5, ['last_keg', 'wickstaff', 'fuse_gloves', 'kettle_helm', 'tallow_stub']), roll(1, { uncommon: 0.55, rare: 0.45 }, 1, ALL_MINE)],
  silkmother: [named(0.6, [...suitOf('broodsilk'), 'clutch', 'spinner_bracers', 'webbed_plates', 'eighth_eye']), roll(1, { uncommon: 0.55, rare: 0.45 }, 1, ALL_MINE)],
  rusk: [named(0.6, [...suitOf('redsash'), 'red_argument', 'rusk_sabre', 'rusk_left', 'ransom_note', 'signal_mirror']), roll(1, { uncommon: 0.55, rare: 0.45 }, 1, ALL_MINE)],
  // The rare ones: whoever finds one goes home with something of its own.
  pudding: [named(1, ['pudding_ring', 'second_prize']), ...ELITE], harold: [named(1, ['harolds_reach', 'russet']), ...ELITE], reeves_stag: [named(1, ['eleventh_arrow', 'white_hide']), ...ELITE], long_tom: [named(1, ['ferry_bell', 'toms_waders']), ...ELITE],
  second_shift: [named(1, ['shift_lamp', 'overtime']), ...ELITE], widow_lace: [named(1, ['widow_veil', 'lace_cuffs']), ...ELITE], magistrate: [named(1, ['small_fine', 'black_cap']), ...ELITE], sergeant_nobody: [named(1, ['nobodys_whistle', 'number_three']), ...ELITE],
  /** The last chest of the starting zone. */
  hoard: [named(1, [...suitOf('barrow'), 'nobodys_oath', 'the_lid', 'kings_regret', 'barrow_yew', 'unnamed_ring', 'gravecloth', 'pallbearer', 'mourner_mantle']), roll(1, { uncommon: 0.4, rare: 0.5, epic: 0.1 }, 2, { times: 2, ...ALL_MINE })],

  // ── The Drowned Abbey, levels 10 to 14. `abbey_trash` for whatever stands about, one table for each boss, `abbey_last` for the end, and what is locked away. ──
  abbey_trash: [roll(0.3, { common: 0.3, uncommon: 0.58, rare: 0.12 }, 1), named(0.015, ['gull_ring', 'verger_key', 'cold_votive'])],
  abbey_boss_1: [named(0.7, ['bilge_axe', 'penitent_drape', 'gull_ring', 'reed_quiver', 'cantor_wand', ...piecesOf(['hands', 'waist', 'feet'])]), roll(1, { uncommon: 0.35, rare: 0.65 }, 2, ALL_MINE)],
  abbey_boss_2: [named(0.7, ['sexton_spade', 'verger_key', 'drowned_rosary', 'cold_votive', ...piecesOf(['legs', 'waist', 'hands'])]), roll(1, { uncommon: 0.35, rare: 0.65 }, 2, ALL_MINE)],
  abbey_boss_3: [named(0.8, ['wet_psalter', 'compline', 'tidewrack', 'drowned_rosary', ...piecesOf(['head', 'feet', 'legs'])]), roll(1, { uncommon: 0.25, rare: 0.7, epic: 0.05 }, 2, ALL_MINE)],
  abbey_last: [named(1, ['compline', 'drowned_shepherd', 'tidewrack', 'sanctuary_door', 'wet_psalter', ...piecesOf(['head', 'chest', 'shoulders'])]), named(0.35, piecesOf(['chest', 'shoulders'])), roll(1, { rare: 0.8, epic: 0.2 }, 3, ALL_MINE)],

  /** The one nobody has to fight. */
  abbey_cellar: [named(1, ['bung_hammer', 'stave_bow', 'tapsters_staff', 'cellar_key', 'bilge_axe', 'penitent_drape']), roll(1, { uncommon: 0.2, rare: 0.7, epic: 0.1 }, 2, ALL_MINE)],
  abbey_chest: [roll(1, { uncommon: 0.7, rare: 0.3 }, 1, ALL_MINE)],
  abbey_hoard: [roll(1, { uncommon: 0.4, rare: 0.55, epic: 0.05 }, 1, ALL_MINE), named(0.3, ['orla_shoes', 'inkwell', 'cold_votive', 'gull_ring'])],
  abbey_reliquary: [named(1, ['orla_token'])],

  // ── Bosses of far countries, until each has a dungeon with lists of its own ──
  sunscar_boss: [named(0.8, [...suitOf('sandveil', 'dunestrider', 'sunforged'), 'kingsun', 'the_sting']), roll(1, { rare: 0.75, epic: 0.25 }, 3, { times: 2, ...ALL_MINE })],
  gloam_boss: [named(0.8, [...suitOf('gloamshroud', 'gloamstalker'), 'nightfall', 'harrow']), roll(1, { rare: 0.7, epic: 0.3 }, 3, { times: 2, ...ALL_MINE })],
  palewaste_boss: [named(0.8, [...suitOf('gloamguard', 'gloamshroud', 'gloamstalker'), 'long_winter', 'harrow']), roll(1, { rare: 0.7, epic: 0.3 }, 3, { times: 2, ...ALL_MINE })],
  cinder_boss: [named(0.8, suitOf('emberweave', 'drakescale', 'cinderplate')), named(0.02, ['furnace', 'wyrmgut']), roll(1, { rare: 0.65, epic: 0.35 }, 3, { times: 2, ...ALL_MINE })],
  wyrm_boss: [named(1, suitOf('wyrmspeaker', 'wyrmstalker', 'wyrmbane')), named(0.03, ['furnace', 'daybreak', 'unstruck', 'wyrmgut', 'wyrmhead', 'saints_lamp']), roll(1, { rare: 0.5, epic: 0.5 }, 4, { times: 2, ...ALL_MINE })],
};
function piecesOf(places: readonly ItemSlot[]): string[] {
  return ['abbey_choir', 'abbey_eel', 'abbey_warden'].flatMap((s) => places.map((p) => `${s}_${p}`));
}
export const LOOT_TABLES: Readonly<Record<string, LootTable>> = list;

const one = <T>(from: readonly T[], rng: Rng): T => from[Math.min(from.length - 1, Math.floor(rng() * from.length))]!;

/** Worked out once: which bases there are for each place, for whom. */
const pools = new Map<string, readonly ItemBase[]>();
function poolFor(c: ClassId, mine: boolean, slot: ItemSlot): readonly ItemBase[] {
  const key = `${c}:${mine}:${slot}`;
  let p = pools.get(key);
  if (!p) pools.set(key, p = (mine ? basesFor(c) : BASE_LIST).filter((b) => b.slot === slot));
  return p;
}

/** Weapons are few and matter most, so they come up more often than one place in sixteen. */
const WEIGHT: Readonly<Partial<Record<ItemSlot, number>>> = { finger: 1.5, trinket: 1, mainhand: 1.3, twohand: 1.6, offhand: 1.1 };
/** A place with nothing in it. */
const EMPTY = 2.5;
function slotFor(r: LootRoll, c: LootContext, mine: boolean): ItemSlot {
  const can = (r.slots ?? ITEM_SLOTS).filter((s) => poolFor(c.classId, mine, s).length > 0);
  const weights = can.map((s) => (WEIGHT[s] ?? 1) * (mine && c.gear && SLOT_SHARE[s] > 0 && placesOf(s).some((p) => c.gear![p] === null) && !(s === 'offhand' && c.gear.mainhand?.slot === 'twohand') ? EMPTY : 1));
  let at = c.rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < can.length; i++) { at -= weights[i]!; if (at < 0) return can[i]!; }
  return can.at(-1)!;
}

function rarityOf(table: Readonly<Partial<Record<Rarity, number>>>, c: LootContext): Rarity {
  let die = Math.max(0, c.rng() - (c.bonus ?? 0)), got: Rarity = 'common';
  // Walk from the best rarity down so a bonus pushes toward it.
  for (const id of ['legendary', 'epic', 'rare', 'uncommon', 'common'] as const) {
    const share = table[id] ?? 0;
    if (share <= 0) continue;
    got = id;
    if (die < share) break;
    die -= share;
  }
  return got;
}

/** One of these, and rather one the looter can use. Nothing twice in one go. */
function pickNamed(ids: readonly string[], c: LootContext, had: ReadonlySet<string>): string | null {
  const left = ids.filter((id) => !had.has(id)), mine = left.filter((id) => usableBy(ITEM_BASES[UNIQUES[id]!.base]!, c.classId));
  // The best armour class a list has for somebody: a warrior does not want the choir's robe while there is mail.
  const best = mine.filter((id) => { const a = ITEM_BASES[UNIQUES[id]!.base]!.armor; return !a || basesFor(c.classId).some((b) => b.armor === a); }), pool = best.length > 0 ? best : mine.length > 0 ? mine : left;
  if (pool.length === 0) return null;
  // What they already wear is no news.
  const worn = c.gear ? new Set(Object.values(c.gear).map((i) => i?.unique)) : null, fresh = worn ? pool.filter((id) => !worn.has(id)) : pool;
  return one(fresh.length > 0 ? fresh : pool, c.rng);
}

/** Everything one looter gets out of a table. Throws for a table there is no such thing as: that is a slip in the data, and tests look for it. */
export function rollTable(tableId: string, c: LootContext): ItemInstance[] {
  const table = Object.hasOwn(LOOT_TABLES, tableId) ? LOOT_TABLES[tableId]! : undefined;
  if (!table) throw new Error(`unknown loot table ${tableId}`);
  const out: ItemInstance[] = [], had = new Set<string>();
  for (const r of table) for (let n = 0; n < (r.times ?? 1); n++) {
    if (c.rng() >= r.chance) continue;
    if (r.named) {
      const id = pickNamed(r.named, c, had);
      if (id) { had.add(id); out.push(makeUnique(id, c.uid())); }
      continue;
    }
    const mine = c.rng() < (r.mine ?? MINE), slot = slotFor(r, c, mine), base = one(poolFor(c.classId, mine, slot), c.rng);
    out.push(rollItem(base.id, c.level + (r.ilvl ?? 0), rarityOf(r.rarity ?? { common: 1 }, c), c.rng, c.uid(), { ...(mine ? { classId: c.classId } : {}), ...(r.bind ? { bind: r.bind } : {}) }));
  }
  return out;
}

/** One thing made for somebody: siege rewards, quests without a list, presents. */
export function rollReward(c: ClassId, ilvl: number, rarity: Rarity, rng: Rng, uid: string): ItemInstance {
  const pool = basesFor(c);
  return rollItem(one(pool, rng).id, ilvl, rarity, rng, uid, { classId: c, bind: rarity === 'common' ? 'none' : 'pickup' });
}
