import { GEAR_SLOTS, type ClassId, type GearSlot, type InventoryState, type ItemInstance } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import type { QuestLogState, RewardRecord } from '../world/types.ts';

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
  /** Shared and replaced as a whole, like `inv`. */
  quests: QuestLogState;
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
  state: CharacterState;
}

export function captureState(p: PlayerEntity): CharacterState {
  return {
    level: p.level, xp: Math.round(p.self.xp), zone: p.zoneId,
    at: { x: p.move.x, z: p.move.z, yaw: Math.atan2(Math.sin(p.move.yaw), Math.cos(p.move.yaw)) },
    hp: p.state === 'dead' ? 0 : p.hp, resource: p.self.res, inv: p.inv, quests: p.quests, claimed: p.claimedRewards,
  };
}

/** Anything worth a periodic save. Standing still and full costs nothing. */
export function hasChanged(a: CharacterState, b: CharacterState): boolean {
  return a.level !== b.level || a.inv !== b.inv || a.quests !== b.quests || a.claimed !== b.claimed || a.xp !== b.xp || a.zone !== b.zone || (a.hp === 0) !== (b.hp === 0)
    || Math.abs((a.hp ?? 0) - (b.hp ?? 0)) >= 1 || Math.abs((a.resource ?? 0) - (b.resource ?? 0)) >= 1
    || !a.at || !b.at || Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z) > 0.01 || Math.abs(a.at.yaw - b.at.yaw) > 0.01;
}

export type ItemPlace = { location: 'bag'; bag_pos: number } | { location: 'gear'; bag_pos: null };
export type ItemRow = ItemInstance & ItemPlace;

function* rowsOf(inv: InventoryState): Generator<ItemRow> {
  for (const [i, item] of inv.bag.entries()) yield { ...item, location: 'bag', bag_pos: i };
  for (const slot of GEAR_SLOTS) {
    const item = inv.gear[slot];
    if (item) yield { ...item, location: 'gear', bag_pos: null };
  }
}

export interface ItemChanges {
  /** `all`: we do not know what is stored, so everything is replaced. */
  remove: 'all' | string[];
  /** New or moved. Their old rows are removed first, so two items can trade places. */
  put: ItemRow[];
}

/** `stored` is what the database is known to hold, or null after a save whose outcome is unknown. */
export function diffItems(stored: InventoryState | null, now: InventoryState): ItemChanges {
  if (stored === now) return { remove: [], put: [] };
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

export function inventoryFrom(rows: readonly ItemRow[]): InventoryState {
  const gear: Record<GearSlot, ItemInstance | null> = { weapon: null, armor: null, trinket: null };
  const bag: ItemRow[] = [];
  for (const row of rows) if (row.location === 'gear') gear[row.slot] = instance(row); else bag.push(row);
  bag.sort((a, b) => a.bag_pos! - b.bag_pos!);
  return { bag: bag.map(instance), gear, total: {} };
}

const instance = ({ uid, base, name, slot, rarity, ilvl, stats }: ItemRow): ItemInstance => ({ uid, base, name, slot, rarity, ilvl, stats });
