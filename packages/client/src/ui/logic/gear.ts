import {
  AT_HOME, ARMOR_NAMES, CLASSES, CLASS_ROLES, ITEM_BASES, SETS, UNIQUES, compare, emptyGear, gearChange, isRating, ratingShare, setCounts, swapFor, wearProblem, WEAPON_NAMES,
  type ClassId, type Comparison, type GearRole, type GearSlot, type InventoryState, type ItemInstance, type ItemSlot, type ItemStats, type StatId, type WornGear,
} from '@frontier/shared';

/** What gear is called, and what it would change. Pure, apart from remembering what I am after. */

export const PLACE_NAMES: Readonly<Record<GearSlot, string>> = {
  head: 'Head', neck: 'Neck', shoulders: 'Shoulders', back: 'Back', chest: 'Chest', wrists: 'Wrists', hands: 'Hands', waist: 'Waist', legs: 'Legs', feet: 'Feet',
  finger1: 'Finger', finger2: 'Finger', trinket1: 'Trinket', trinket2: 'Trinket', mainhand: 'Main hand', offhand: 'Off hand',
};
const SLOT_WORDS: Readonly<Record<ItemSlot, string>> = { ...PLACE_NAMES, finger: 'Finger', trinket: 'Trinket', twohand: 'Two hands' };
export const slotName = (s: ItemSlot): string => SLOT_WORDS[s];
/** "Mail", "Greatsword"; nothing for a ring, which is a ring. */
export function kindName(i: Pick<ItemInstance, 'base'>): string {
  const b = ITEM_BASES[i.base];
  return b?.weapon ? WEAPON_NAMES[b.weapon] : b?.armor ? ARMOR_NAMES[b.armor] : '';
}

export const STAT_ORDER: readonly StatId[] = ['armor', 'power', 'hp', 'crit', 'haste', 'guard', 'spirit'];
export const STAT_NAMES: Readonly<Record<StatId, string>> = { /** Over there power is what somebody has all told. */ power: AT_HOME ? 'Power' : 'Force', armor: 'Armor', hp: 'Health', crit: 'Critical', haste: 'Haste', guard: 'Guard', spirit: 'Spirit' };
export const STAT_WHY: Readonly<Record<StatId, string>> = {
  power: 'Raises all damage and healing you do.', armor: 'Takes the edge off physical hits. Less so against enemies of a higher level.', hp: 'How much you can take.',
  crit: 'How often a hit or a heal lands critically. Critical hits deal 75% more damage, critical heals mend half as much again.',
  haste: 'Attacks, casts and the pause between abilities take less time.', guard: 'Less damage from everything, fire and shadow included.', spirit: 'Heals mend more, and mana and focus come back faster.',
};

/** What spirit does for this class, or nothing: rage does not come back by itself, so there is nothing to hurry. */
export function spiritNote(c: ClassId): string {
  const { regen, name } = CLASSES[c].resource, back = regen > 0 ? `${name.toLowerCase()} comes back faster` : '';
  return CLASS_ROLES[c].includes('heal') ? ['better heals', back].filter(Boolean).join(', ') : back;
}

/** "+4", "−6". */
export const signed = (v: number): string => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v))}`;
export const share = (v: number): string => { const p = v * 100; return `${p < 9.95 ? Math.round(p * 10) / 10 : Math.round(p)}%`; };
/** What a rating comes to for me: "1.4%". Empty for plain amounts. */
export const amounts = (k: StatId, v: number, level: number): string => (isRating(k) ? share(ratingShare(k, Math.abs(v), level)) : '');

export interface StatDiff { k: StatId; d: number }
export const diffsOf = (change: ItemStats): StatDiff[] => STAT_ORDER.flatMap((k) => (change[k] ? [{ k, d: change[k]! }] : []));
/** "+4 Power, −2 Armor": what putting it on would change, in a line. */
export const lineOf = (change: ItemStats, most = 3): string => [...diffsOf(change)].sort((a, b) => Number(b.k === 'power') - Number(a.k === 'power')).slice(0, most).map(({ k, d }) => `${signed(d)} ${STAT_NAMES[k]}`).join(', ');

// ── What I am after ─────────────────────────────────────────────────────────────

export const ROLE_NAMES: Readonly<Record<GearRole, string>> = { damage: 'Damage', tank: 'Guarding', heal: 'Healing' };
const KEY = 'frontier.gear.role';
let chosen: Partial<Record<ClassId, GearRole>> | null = null;
function known(): Partial<Record<ClassId, GearRole>> {
  if (!chosen) { try { chosen = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Record<ClassId, GearRole>>; } catch { chosen = {}; } }
  return chosen;
}
/** Decides which way the arrows point. The numbers beside them are the same for everybody. */
export function roleOf(c: ClassId | null): GearRole { const r = c ? known()[c] : undefined; return c && r && CLASS_ROLES[c].includes(r) ? r : 'damage'; }
export function setRole(c: ClassId, r: GearRole): void {
  chosen = { ...known(), [c]: r };
  try { localStorage.setItem(KEY, JSON.stringify(chosen)); } catch { /* private mode: lasts for this visit */ }
}

// ── Comparing ───────────────────────────────────────────────────────────────────

const NAKED: WornGear = emptyGear();
export const comparison = (item: ItemInstance, inv: InventoryState | null, c: ClassId | null, place?: GearSlot): Comparison => compare(inv?.gear ?? NAKED, item, c, roleOf(c), place);
export type Verdict = Comparison['verdict'] | /** I cannot, or not yet. */ 'no';
/** What the arrow says. Something I can never wear has none, and neither has something for later. */
export function verdictOf(item: ItemInstance, inv: InventoryState | null, c: ClassId | null, level: number): Verdict {
  if (c && wearProblem(item, c, level)) return 'no';
  return comparison(item, inv, c).verdict;
}
/** Two rings are worn: what would change with the other one. */
export function otherPlace(item: ItemInstance, gear: WornGear, c: ClassId | null): { off: ItemInstance; change: ItemStats } | null {
  if (item.slot !== 'finger' && item.slot !== 'trinket' || item.unique) return null;
  const { place } = swapFor(gear, item, undefined, roleOf(c)), other = (place.endsWith('1') ? place.replace('1', '2') : place.replace('2', '1')) as GearSlot, off = gear[other];
  return off && gear[place] ? { off, change: gearChange(Object.values(gear), item, [off]) } : null;
}

// ── Sets and stories ────────────────────────────────────────────────────────────

export interface SetView { name: string; worn: number; pieces: readonly { name: string; worn: boolean }[]; bonuses: readonly { pieces: number; text: string; on: boolean }[] }
export function setOf(item: ItemInstance, gear: WornGear | null): SetView | null {
  const id = item.unique ? UNIQUES[item.unique]?.set : undefined, set = id ? SETS[id] : undefined;
  if (!set) return null;
  const on = new Set(gear ? Object.values(gear).map((i) => i?.unique) : []), worn = gear ? setCounts(Object.values(gear)).get(set.id) ?? 0 : 0;
  return {
    name: set.name, worn, pieces: set.pieces.map((p) => ({ name: UNIQUES[p]!.name, worn: on.has(p) })),
    bonuses: set.bonuses.map((b) => ({ pieces: b.pieces, on: worn >= b.pieces, text: diffsOf(b.stats).map(({ k, d }) => `${signed(d)} ${STAT_NAMES[k]}`).join(', ') })),
  };
}
export const storyOf = (item: ItemInstance): string => (item.unique ? UNIQUES[item.unique]?.text ?? '' : '');

/** Average item level over all places. What is not there counts as nothing; two hands count for both. */
export function averageLevel(gear: WornGear): number {
  let sum = 0;
  const places = Object.keys(gear) as GearSlot[];
  for (const s of places) sum += gear[s]?.ilvl ?? (s === 'offhand' && gear.mainhand?.slot === 'twohand' ? gear.mainhand.ilvl : 0);
  return places.length ? Math.round(sum / places.length) : 0;
}
