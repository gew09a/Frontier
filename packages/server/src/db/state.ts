import { GEAR_SLOTS, type ActionBar, type AreaId, type ClassId, type GearSlot, type InventoryState, type ItemInstance, type Known, type Talents } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import type { QuestLogState, RewardRecord } from '../world/types.ts';
import type { TaleLog } from '../world/vale/tales.ts';

/** What survives a restart, as plain data. Everything else about a player starts fresh. */
export interface CharacterState {
  level: number;
  xp: number;
  zone: string;
  /** Null until the first time in the world. */
  at: { x: number; z: number; yaw: number } | null;
  /** 0 = dead. Null = never played, so full. */
  hp: number | null;
  resource: number | null;
  /** Shared with the live entity: inventories are replaced, never mutated (see entities.ts). */
  inv: InventoryState;
  /** In the order they lie in the bank. Replaced as a whole as well. */
  bank: readonly ItemInstance[];
  /** Shared and replaced as a whole, like `inv`. */
  quests: QuestLogState;
  /** The quests of Briarvale, what a trainer has taught, places seen. Shared and replaced as a whole, all three. */
  tales: TaleLog;
  skills: Known | null;
  seen: readonly AreaId[];
  /** Shared and replaced as wholes, both. Bar: null while they have never arranged it. */
  talents: Talents;
  bar: ActionBar | null;
  /** Rewards from the time away that have been paid since entering the world. Replaced as a whole. */
  claimed: readonly string[];
}

/** Earned while offline, and not collected yet. */
export type WaitingReward = Pick<RewardRecord, 'id' | 'payload'>;

/** A character taken out of the database for playing. */
export interface LoadedCharacter {
  id: string;
  name: string;
  classId: ClassId;
  /** Proof that we are the ones who may save it, and the version to count up from. */
  lease: string;
  version: number;
  rewards: readonly WaitingReward[];
  /** The places in the bag or the bank are not counted through in the database, as they are in `state`. The first save has to write them all. */
  gaps?: boolean;
  /** Their talents did not add up any more and are forgotten: they should be told. */
  forgot?: boolean;
  state: CharacterState;
}

export function captureState(p: PlayerEntity): CharacterState {
  return {
    level: p.level, xp: Math.round(p.self.xp), zone: p.zoneId,
    at: { x: p.move.x, z: p.move.z, yaw: Math.atan2(Math.sin(p.move.yaw), Math.cos(p.move.yaw)) },
    hp: p.state === 'dead' ? 0 : p.hp, resource: p.self.res, inv: p.inv, bank: p.bank, quests: p.quests, tales: p.tales, skills: p.skills, seen: p.seen, talents: p.talents, bar: p.barSaved ? p.self.bar : null, claimed: p.claimedRewards,
  };
}

/** Anything worth a periodic save. Standing still and full costs nothing. */
export function hasChanged(a: CharacterState, b: CharacterState): boolean {
  return a.level !== b.level || a.inv !== b.inv || a.bank !== b.bank || a.quests !== b.quests || a.tales !== b.tales || a.skills !== b.skills || a.seen !== b.seen || a.talents !== b.talents || a.bar !== b.bar || a.claimed !== b.claimed || a.xp !== b.xp || a.zone !== b.zone || (a.hp === 0) !== (b.hp === 0)
    || Math.abs((a.hp ?? 0) - (b.hp ?? 0)) >= 1 || Math.abs((a.resource ?? 0) - (b.resource ?? 0)) >= 1
    || !a.at || !b.at || Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z) > 0.01 || Math.abs(a.at.yaw - b.at.yaw) > 0.01;
}

/** Everything a character owns. */
export interface Belongings { inv: InventoryState; bank: readonly ItemInstance[] }
export type ItemPlace = { location: 'bag' | 'bank'; bag_pos: number } | { location: 'gear'; bag_pos: null };
export type ItemRow = ItemInstance & ItemPlace;

function* rowsOf({ inv, bank }: Belongings): Generator<ItemRow> {
  for (const [i, item] of inv.bag.entries()) yield { ...item, location: 'bag', bag_pos: i };
  for (const slot of GEAR_SLOTS) {
    const item = inv.gear[slot];
    if (item) yield { ...item, location: 'gear', bag_pos: null };
  }
  for (const [i, item] of bank.entries()) yield { ...item, location: 'bank', bag_pos: i };
}

export interface ItemChanges {
  /** `all`: we do not know what is stored, so everything is replaced. */
  remove: 'all' | string[];
  /** New or moved. Their old rows are removed first, so two items can trade places. */
  put: ItemRow[];
}

/** `stored` is what the database is known to hold, or null after a save whose outcome is unknown. */
export function diffItems(stored: Belongings | null, now: Belongings): ItemChanges {
  if (stored?.inv === now.inv && stored.bank === now.bank) return { remove: [], put: [] };
  if (stored === null) return { remove: 'all', put: [...rowsOf(now)] };
  const before = new Map([...rowsOf(stored)].map((r) => [r.uid, r]));
  const remove: string[] = [], put: ItemRow[] = [];
  for (const row of rowsOf(now)) {
    const old = before.get(row.uid);
    before.delete(row.uid);
    // An item never changes after it dropped; only its place does.
    if (old && old.location === row.location && old.bag_pos === row.bag_pos) continue;
    if (old) remove.push(row.uid);
    put.push(row);
  }
  return { remove: [...remove, ...before.keys()], put };
}

export function belongingsFrom(rows: readonly ItemRow[]): Belongings {
  const gear: Record<GearSlot, ItemInstance | null> = { weapon: null, armor: null, trinket: null };
  for (const row of rows) if (row.location === 'gear') gear[row.slot] = instance(row);
  return { inv: { bag: inOrder(rows, 'bag').map(instance), gear, total: {}, coins: 0, goods: {} }, bank: inOrder(rows, 'bank').map(instance) };
}
export const inventoryFrom = (rows: readonly ItemRow[]): InventoryState => belongingsFrom(rows).inv;
const inOrder = (rows: readonly ItemRow[], where: 'bag' | 'bank'): ItemRow[] => rows.filter((r) => r.location === where).sort((a, b) => a.bag_pos! - b.bag_pos!);
/** Something is missing in between: see LoadedCharacter.gaps. */
export const hasGaps = (rows: readonly ItemRow[]): boolean => (['bag', 'bank'] as const).some((where) => inOrder(rows, where).some((r, i) => r.bag_pos !== i));

const instance = ({ uid, base, name, slot, rarity, ilvl, stats }: ItemRow): ItemInstance => ({ uid, base, name, slot, rarity, ilvl, stats });
