import type { ClassId } from '../data/types.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { basesFor, rollItem } from './generate.ts';
import { isArm, profilesFor, type Profile } from './profiles.ts';
import type { ItemBase, ItemInstance, ItemSlot, Rarity } from './types.ts';

/**
 * Gear that is promised before it is given: quest rewards above all. The same seed always makes the same thing, on both sides,
 * so that it can be shown before anybody says yes. The `uid` is only a name for the promise; whoever hands the thing over
 * gives it one of its own (`{ ...item, uid: randomUUID() }`).
 */
export type RewardSlot = Exclude<ItemSlot, 'mainhand' | 'twohand' | 'finger'> | /** One hand or two, whatever the class fights with. */ 'weapon' | 'ring';
export const REWARD_SLOTS: readonly RewardSlot[] = ['weapon', 'offhand', 'head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet', 'back', 'neck', 'ring', 'trinket'];
export interface RewardSpec { slot: RewardSlot; ilvl: number; rarity: Rarity }

const basesAt = (slot: RewardSlot, c: ClassId): ItemBase[] => basesFor(c).filter((b) => (slot === 'weapon' ? isArm(b.slot) : b.slot === (slot === 'ring' ? 'finger' : slot)));

/** One thing for this class. Null when it has nothing for that place. */
export const itemFor = (slot: RewardSlot, ilvl: number, rarity: Rarity, classId: ClassId, seed: string | number): ItemInstance | null => itemChoices(slot, ilvl, rarity, classId, seed, 1)[0] ?? null;

/** Up to `count` different things for this class to choose one of: first one for each purpose it may have (to hurt, to guard, to heal), then variety. */
export function itemChoices(slot: RewardSlot, ilvl: number, rarity: Rarity, classId: ClassId, seed: string | number, count = 3): ItemInstance[] {
  const key = `${seed}:${classId}`, rng = mulberry32(hashString(`${key}:order`)), out: ItemInstance[] = [];
  // Common things have no purpose, so there only what it is can differ.
  const plans = basesAt(slot, classId).flatMap((base): { base: ItemBase; profile: Profile | null }[] => (rarity === 'common' ? [{ base, profile: null }] : profilesFor(base, classId).map((profile) => ({ base, profile }))));
  const order = plans.map((p) => ({ ...p, at: rng() })).sort((a, b) => a.at - b.at), roles = new Set<string>(), used = new Set<string>();
  const first = order.filter((p) => { const r = p.profile?.role ?? 'any'; if (roles.has(r)) return false; roles.add(r); return true; });
  for (const { base, profile } of [...first, ...order]) {
    if (out.length >= count) break;
    // Two staves that both hit harder are no choice.
    const what = profile?.id ?? base.id;
    if (used.has(what)) continue;
    const item = rollItem(base.id, ilvl, rarity, mulberry32(hashString(`${key}:${base.id}:${profile?.id ?? ''}`)), `reward:${key}:${out.length}`, { classId, ...(profile ? { profile: profile.id } : {}), bind: rarity === 'common' ? 'none' : 'pickup' });
    // Nor are two belts whose fractions came out the same. A plain sword and a plain axe are: they look different.
    const same = JSON.stringify(item.stats);
    if (profile && out.some((i) => JSON.stringify(i.stats) === same)) continue;
    used.add(what);
    out.push(item);
  }
  return out;
}
