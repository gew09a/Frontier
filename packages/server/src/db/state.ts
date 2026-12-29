import { GEAR_SLOTS, emptyGear, type ActionBar, type PlaceId, type ClassId, type GearSlot, type InventoryState, type ItemInstance, type Known, type Talents } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import type { QuestLogState, RewardRecord } from '../world/types.ts';
import type { CraftState, Made } from '@frontier/shared/crafts';
import type { FindLog } from '../world/finds/log.ts';
import type { TaleLog } from '../world/vale/tales.ts';
import type { FrontPerson } from '../world/frontline/types.ts';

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
  seen: readonly PlaceId[];
  /** Waystones of the continent. The same. */
  ways: readonly string[];
  /** Finds of the continent, see world/finds/log.ts. */
  finds: FindLog;
  /** Trades, and what has been made and emptied. */
  crafts: CraftState;
  /** Shared and replaced as wholes, both. Bar: null while they have never arranged it. */
  talents: Talents;
  bar: ActionBar | null;
  /** Rewards from the time away that have been paid since entering the world. Replaced as a whole. */
  claimed: readonly string[];
  /** Second world only: what he has done, learned and woken (world/frontline/types.ts). Shared and replaced as a whole. */
  front?: FrontPerson | null;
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
  /** How long ago they were last stored. Null: never. */
  awayMs?: number | null;
  /** How long he has been played so far, as far as anybody has counted (migration 022). */
  playedMs?: number;
  state: CharacterState;
}

export function captureState(p: PlayerEntity): CharacterState {
  return {
    // A place inside a private copy means nothing once the copy is gone: stored is the doorstep.
    level: p.level, xp: Math.round(p.self.xp), zone: p.outside?.zone ?? p.zoneId,
    at: p.outside ? { x: p.outside.x, z: p.outside.z, yaw: p.outside.yaw } : { x: p.move.x, z: p.move.z, yaw: Math.atan2(Math.sin(p.move.yaw), Math.cos(p.move.yaw)) },
    hp: p.state !== 'dead' ? p.hp : p.outside ? Math.ceil(p.stats.maxHp * 0.4) : 0, resource: p.self.res, inv: p.inv, bank: p.bank, quests: p.quests, tales: p.tales, skills: p.skills, seen: p.seen, ways: p.ways, finds: p.finds, crafts: p.crafts, talents: p.talents, bar: p.barSaved ? p.self.bar : null, claimed: p.claimedRewards, ...(p.front ? { front: p.front } : {}),
  };
}

/** Anything worth a periodic save. Standing still and full costs nothing. */
export function hasChanged(a: CharacterState, b: CharacterState): boolean {
  return a.level !== b.level || a.front !== b.front || a.inv !== b.inv || a.bank !== b.bank || a.quests !== b.quests || a.tales !== b.tales || a.skills !== b.skills || a.seen !== b.seen || a.ways !== b.ways || a.finds !== b.finds || a.crafts !== b.crafts || a.talents !== b.talents || a.bar !== b.bar || a.claimed !== b.claimed || a.xp !== b.xp || a.zone !== b.zone || (a.hp === 0) !== (b.hp === 0)
    || Math.abs((a.hp ?? 0) - (b.hp ?? 0)) >= 1 || Math.abs((a.resource ?? 0) - (b.resource ?? 0)) >= 1
    || !a.at || !b.at || Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z) > 0.01 || Math.abs(a.at.yaw - b.at.yaw) > 0.01;
}

/** Everything a character owns. */
export interface Belongings { inv: InventoryState; bank: readonly ItemInstance[] }
export type ItemPlace = { location: 'bag' | 'bank'; bag_pos: number; gear_place: null } | { location: 'gear'; bag_pos: null; gear_place: GearSlot };
/** What it has been through and what is marked on it (second world). */
interface Beside { worn?: number; mark?: string }
/** As in the table: what an item only sometimes has is null there. */
export type ItemRow = Omit<ItemInstance, 'bound' | 'unique' | 'made' | 'worn' | 'mark'> & { bound: boolean; unique_id: string | null; made?: Made | (Partial<Made> & Beside) | null } & ItemPlace;

/** What it has been through (second world) is kept beside who made it: `made` is all a table of the old world has room for. */
export const itemRow = ({ bound, unique, made, worn, mark, ...i }: ItemInstance, place: ItemPlace): ItemRow => ({ ...i, bound: bound ?? false, unique_id: unique ?? null, made: worn || mark ? { ...made, ...(worn ? { worn } : {}), ...(mark ? { mark } : {}) } : made ?? null, ...place });
const wornIn = (m: ItemRow['made']): number => (m && 'worn' in m ? m.worn ?? 0 : 0), markIn = (m: ItemRow['made']): string | undefined => (m && 'mark' in m ? m.mark : undefined);
function* rowsOf({ inv, bank }: Belongings): Generator<ItemRow> {
  for (const [i, item] of inv.bag.entries()) yield itemRow(item, { location: 'bag', bag_pos: i, gear_place: null });
  for (const place of GEAR_SLOTS) {
    const item = inv.gear[place];
    if (item) yield itemRow(item, { location: 'gear', bag_pos: null, gear_place: place });
  }
  for (const [i, item] of bank.entries()) yield itemRow(item, { location: 'bank', bag_pos: i, gear_place: null });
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
    // After it dropped, only four things about an item ever change: where it is, that it now belongs to somebody, and in the second world how worn it is and what is marked on it.
    if (old && old.location === row.location && old.bag_pos === row.bag_pos && old.gear_place === row.gear_place && old.bound === row.bound && wornIn(old.made) === wornIn(row.made) && markIn(old.made) === markIn(row.made)) continue;
    if (old) remove.push(row.uid);
    put.push(row);
  }
  return { remove: [...remove, ...before.keys()], put };
}

export function belongingsFrom(rows: readonly ItemRow[]): Belongings {
  const gear = emptyGear();
  for (const row of rows) if (row.location === 'gear') gear[row.gear_place] = instance(row);
  return { inv: { bag: inOrder(rows, 'bag').map(instance), gear, total: {}, coins: 0, goods: {} }, bank: inOrder(rows, 'bank').map(instance) };
}
export const inventoryFrom = (rows: readonly ItemRow[]): InventoryState => belongingsFrom(rows).inv;
const inOrder = (rows: readonly ItemRow[], where: 'bag' | 'bank'): ItemRow[] => rows.filter((r) => r.location === where).sort((a, b) => a.bag_pos! - b.bag_pos!);
/** Something is missing in between: see LoadedCharacter.gaps. */
export const hasGaps = (rows: readonly ItemRow[]): boolean => (['bag', 'bank'] as const).some((where) => inOrder(rows, where).some((r, i) => r.bag_pos !== i));

const instance = ({ uid, base, name, slot, rarity, ilvl, req, stats, look, bind, bound, unique_id, made }: ItemRow): ItemInstance => ({
  uid, base, name, slot, rarity, ilvl, req, stats, look, bind, ...(bound ? { bound } : {}), ...(unique_id ? { unique: unique_id } : {}), ...(made?.by !== undefined ? { made: madeOf(made as Made) } : {}), ...(wornIn(made) > 0 ? { worn: wornIn(made) } : {}), ...(markIn(made) ? { mark: markIn(made)! } : {}),
});
function madeOf(m: Made & Beside): Made { if (m.worn === undefined && m.mark === undefined) return m; const { worn: _, mark: __, ...made } = m; return made; }
