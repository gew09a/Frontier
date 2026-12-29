import type { ClassId } from '../data/types.ts';
import { strongerBy } from '../frontline/gear/strength.ts';
import { AT_HOME } from '../which.ts';
import { ITEM_BASES } from './bases.ts';
import { gearChange, worthOf } from './stats.ts';
import { ITEM_SLOTS, RARITIES, type GearRole, type GearSlot, type ItemInstance, type ItemSlot, type ItemStats, type WornGear } from './types.ts';

/** Who may wear what and where it goes. Pure: the server decides with it, the client uses it to say no before asking. */

const PLACES: Readonly<Partial<Record<ItemSlot, readonly GearSlot[]>>> = { finger: ['finger1', 'finger2'], trinket: ['trinket1', 'trinket2'], twohand: ['mainhand'] };
export const placesOf = (slot: ItemSlot): readonly GearSlot[] => PLACES[slot] ?? [slot as GearSlot];

export type WearProblem = 'class' | 'level';
/** The class first: no level helps against that. */
export function wearProblem(item: ItemInstance, classId: ClassId, level: number): WearProblem | null {
  if (!canEquip(item, classId)) return 'class';
  return level < item.req ? 'level' : null;
}
/** By class alone. */
export function canEquip(item: Pick<ItemInstance, 'base'>, classId: ClassId): boolean {
  const base = Object.hasOwn(ITEM_BASES, item.base) ? ITEM_BASES[item.base] : undefined;
  return !!base && (!base.classes || base.classes.includes(classId));
}

export interface Swap { place: GearSlot; /** What has to come off: what is there, and what the other hand can no longer hold. */ off: GearSlot[] }
/**
 * Where a piece goes and what makes room for it. `wanted`: which finger; ignored where it makes no sense. Without it the free
 * finger, or else the one with the worse ring.
 */
export function swapFor(gear: WornGear, item: ItemInstance, wanted?: GearSlot, role: GearRole = 'damage'): Swap {
  const can = placesOf(item.slot);
  let place = wanted && can.includes(wanted) ? wanted : can.find((p) => gear[p] === null);
  // One of a kind can only be replaced by itself, wherever it sits.
  if (item.unique) place = can.find((p) => gear[p]?.unique === item.unique) ?? place;
  place ??= [...can].sort((a, b) => worthOf(gear[a]!.stats, role) - worthOf(gear[b]!.stats, role))[0]!;
  const off: GearSlot[] = gear[place] ? [place] : [];
  if (item.slot === 'twohand' && gear.offhand) off.push('offhand');
  if (item.slot === 'offhand' && gear.mainhand?.slot === 'twohand') off.push('mainhand');
  return { place, off };
}

export interface Belt { bag: readonly ItemInstance[]; gear: WornGear }
export type EquipFail = 'gone' | 'class' | 'level' | 'full';
export type EquipResult = { ok: true; bag: ItemInstance[]; gear: Record<GearSlot, ItemInstance | null>; item: ItemInstance; off: ItemInstance[] } | { ok: false; why: EquipFail };

/** From the bag onto the body. What comes off takes the free place, so a full bag never blocks a plain swap. */
export function equip({ bag, gear }: Belt, uid: string, who: { classId: ClassId; level: number; role?: GearRole }, size: number, wanted?: GearSlot): EquipResult {
  const at = bag.findIndex((i) => i.uid === uid), found = bag[at];
  if (!found) return { ok: false, why: 'gone' };
  const why = wearProblem(found, who.classId, who.level);
  if (why) return { ok: false, why };
  const { place, off } = swapFor(gear, found, wanted, who.role), gone = off.map((p) => gear[p]!);
  if (bag.length - 1 + gone.length > size && gone.length > 1) return { ok: false, why: 'full' };
  const item = found.bind === 'equip' && !found.bound ? { ...found, bound: true } : found, next = { ...gear };
  for (const p of off) next[p] = null;
  next[place] = item;
  return { ok: true, bag: [...bag.slice(0, at), ...gone, ...bag.slice(at + 1)], gear: next, item, off: gone };
}

export function unequip({ bag, gear }: Belt, place: GearSlot, size: number, at?: number): EquipResult {
  const item = gear[place];
  if (!item) return { ok: false, why: 'gone' };
  if (bag.length >= size) return { ok: false, why: 'full' };
  const to = at === undefined ? bag.length : Math.max(0, Math.min(bag.length, at));
  return { ok: true, bag: [...bag.slice(0, to), item, ...bag.slice(to)], gear: { ...gear, [place]: null }, item, off: [item] };
}

/** One ring for the other, or nothing if that makes no sense. */
export function swapPlaces(gear: WornGear, a: GearSlot, b: GearSlot): Record<GearSlot, ItemInstance | null> | null {
  const same = (gear[a] ?? gear[b]) !== null && a !== b && placesOf((gear[a] ?? gear[b])!.slot).includes(a) && placesOf((gear[a] ?? gear[b])!.slot).includes(b);
  return same ? { ...gear, [a]: gear[b], [b]: gear[a] } : null;
}

// ── The bag ─────────────────────────────────────────────────────────────────────

/** Dropped onto something: they trade places. Dropped onto nothing: it goes to the end. */
export function moveInBag(bag: ItemInstance[], uid: string, to: number): ItemInstance[] {
  const from = bag.findIndex((i) => i.uid === uid);
  if (from < 0 || from === to || to < 0) return bag;
  const out = [...bag];
  if (to >= bag.length) { out.push(...out.splice(from, 1)); return out; }
  [out[from], out[to]] = [out[to]!, out[from]!];
  return out;
}

/** Weapons, armour from head to foot, jewellery; the best of each kind first. */
const ORDER: readonly ItemSlot[] = ['twohand', 'mainhand', 'offhand', ...ITEM_SLOTS.filter((s) => s !== 'twohand' && s !== 'mainhand' && s !== 'offhand' && s !== 'neck' && s !== 'finger' && s !== 'trinket'), 'neck', 'finger', 'trinket'];
export function sortBag(bag: ItemInstance[], classId: ClassId): ItemInstance[] {
  // What one cannot wear is for selling, and goes to the back.
  const key = (i: ItemInstance): number => (canEquip(i, classId) ? 0 : 1000) + ORDER.indexOf(i.slot) * 10 + (RARITIES.length - RARITIES.indexOf(i.rarity));
  const out = [...bag].sort((a, b) => key(a) - key(b) || b.ilvl - a.ilvl || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) || (a.uid < b.uid ? -1 : 1));
  return out.every((x, n) => x === bag[n]) ? bag : out;
}

// ── Comparing ───────────────────────────────────────────────────────────────────

export interface Comparison {
  place: GearSlot;
  /** What would come off. */
  off: readonly ItemInstance[];
  /** What would change, all told: both hands, set bonuses. */
  change: ItemStats;
  verdict: 'better' | 'worse' | 'even';
}
/** Points under which a difference is not worth an arrow. */
const EVEN = 0.25;
export function compare(gear: WornGear, item: ItemInstance, classId: ClassId | null, role: GearRole = 'damage', wanted?: GearSlot): Comparison {
  const { place, off } = swapFor(gear, item, wanted, role), gone = off.map((p) => gear[p]!), change = gearChange(Object.values(gear), item, gone), v = worthOf(change, role, classId);
  // In the second world strength decides, unless the numbers say the very opposite: a cloth hood is no gain to whoever wears mail.
  const more = AT_HOME ? 0 : strongerBy(gear, item, gone), w = more > 0.001 ? Math.max(v, v < -EVEN ? v : 1) : more < -0.001 ? Math.min(v, v > EVEN ? v : -1) : v;
  return { place, off: gone, change, verdict: w > EVEN ? 'better' : w < -EVEN ? 'worse' : 'even' };
}
