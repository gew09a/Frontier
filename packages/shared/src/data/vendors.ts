import { BOOKS } from '../realm/books.ts';
import type { RealmId } from '../realm/ids.ts';
import { gearFor, type GearPay } from '../realm/rewards.ts';
import { plainly } from '../frontline/gear/plain.ts';
import { FRONT_COUNTERS } from '../frontline/trade.ts';
import { HORSES, STEEDS } from '../riding.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { AT_HOME } from '../which.ts';
import { GOODS } from './goods.ts';
import { ARMOR_SLOTS, ITEM_BASES, armorBase, bandOf, familiesOf, madeFor, rollItem, type ArmorSlot, type ItemInstance, type Rarity } from '../items/index.ts';
import type { ClassId } from './types.ts';

/** Merchants. Goods never run out; gear is always the same piece, made for the class of whoever asks. */
export interface VendorDef {
  id: VendorId;
  /** Over the counter. */
  title: string;
  goods: readonly string[];
  gear: readonly Stock[];
  /** The same for merchants of the regions: only the part of the body, and what that means for a class is not their business. */
  racks?: readonly GearPay[];
  /** What hangs over it, where that does not follow from its goods, and what is said at the counter: the second world. */
  sign?: string; note?: string; /** Mends what people wear, for coins. */ repairs?: true;
}
export type VendorId = RealmId | `front:${string}` | 'weapons' | 'armor' | 'general' | 'herbs' | 'inn' | 'fish' | 'peddler' | 'stables';

export interface Stock { base: string; ilvl: number; rarity: Rarity }
type Tier = readonly [ilvl: number, rarity: Rarity];
const rack = (bases: readonly string[], ...stock: Tier[]): Stock[] => bases.flatMap((base) => stock.map(([ilvl, rarity]) => ({ base, ilvl, rarity })));
/** What hangs beside each other changes from tier to tier, so that a wall of weapons is not twice the same three. */
const ARMS: readonly (readonly string[])[] = [['sword', 'shield', 'greatsword', 'staff', 'bow', 'quiver'], ['axe', 'offblade', 'maul', 'wand', 'orb', 'bow', 'quiver'], ['mace', 'shield', 'greataxe', 'dagger', 'tome', 'bow', 'quiver']];
export const armsRack = (...tiers: Tier[]): Stock[] => tiers.flatMap((t, i) => rack(ARMS[i % ARMS.length]!, t));
export const armorRack = (tiers: readonly Tier[], places: readonly ArmorSlot[] = ARMOR_SLOTS): Stock[] => tiers.flatMap((t) => (['cloth', 'leather', 'mail'] as const).flatMap((a) => rack(places.map((s) => armorBase(a, s)), t)));
/** For merchants of a country meant for these levels: plain things every third level, and a few better ones at the top of it. */
export function regionStock(kind: 'arms' | 'armor' | 'sundries', from: number, to: number): Stock[] {
  const plain: Tier[] = [];
  for (let l = from; l <= to; l += 3) plain.push([l, 'common']);
  const good: Tier = [to, 'uncommon'];
  if (kind === 'arms') return armsRack(...plain, good);
  if (kind === 'armor') return [...armorRack(plain), ...armorRack([good], ['chest', 'legs', 'head'])];
  return rack(['cloak', 'amulet', 'ring', 'charm', 'ember'], plain.at(-1)!, good);
}

export const VENDORS: Readonly<Record<VendorId, VendorDef>> = {
  weapons: { id: 'weapons', title: 'Ashhand Arms', goods: [], gear: armsRack([1, 'common'], [3, 'common'], [5, 'common'], [6, 'uncommon'], [8, 'uncommon']) },
  armor: { id: 'armor', title: 'Ashhand Armour', goods: [], gear: [...armorRack([[1, 'common'], [4, 'common'], [7, 'common']]), ...armorRack([[7, 'uncommon']], ['chest', 'legs', 'head'])] },
  general: { id: 'general', title: 'Barrowby\'s Sundries', goods: ['bread', 'potion', 'swift'], gear: rack(['cloak', 'amulet', 'ring', 'charm'], [3, 'common'], [6, 'uncommon']) },
  herbs: { id: 'herbs', title: 'The Still Room', goods: ['potion', 'swift', 'bark', 'might'], gear: [] },
  inn: { id: 'inn', title: 'The Gilded Lark', goods: ['bread', 'stew'], gear: [] },
  fish: { id: 'fish', title: 'Hesk\'s Smokehouse', goods: ['trout'], gear: [] },
  peddler: { id: 'peddler', title: 'Whatever Fell Off the Cart', goods: ['bread', 'potion', 'swift', 'bark'], gear: rack(['ember'], [5, 'uncommon'], [8, 'rare']) },
  stables: { id: 'stables', title: 'Strang\'s Stables', goods: HORSES ? STEEDS.map((h) => h.good) : [], gear: [] },
  ...Object.assign({}, ...BOOKS.map((b) => b.vendors)) as Record<RealmId, VendorDef>,
  // The second world: everything is as good as what the camp hands out, and a little (frontline/gear/plain.ts).
  ...Object.fromEntries((AT_HOME ? [] : FRONT_COUNTERS).map((c): [VendorId, VendorDef] => [c.id, { id: c.id, title: c.title, goods: c.goods, sign: c.sign, ...(c.note ? { note: c.note } : {}), ...(c.repairs ? { repairs: true as const } : {}), gear: rack([...c.gear, ...(c.suits ?? []).flatMap((a) => ARMOR_SLOTS.map((s) => armorBase(a, s)))], [13, 'common']) }])),
};

const stock = new Map<string, readonly ItemInstance[]>();
/**
 * What hangs on the wall for this class: what was made for it, not everything it could squeeze into. The `uid` of a piece on
 * sale names it: `stock:<vendor>:<n>`. Armour of one level comes in one colour, so that a suit from the smith looks like one.
 */
export function vendorGear(v: VendorId, c: ClassId): readonly ItemInstance[] {
  const key = `${v}:${c}`;
  let list = stock.get(key);
  if (!list) stock.set(key, list = VENDORS[v].racks ? VENDORS[v].racks.flatMap((g, i) => { const it = gearFor(g, c, `${v}:${i}`); return it ? [{ ...it, uid: `stock:${v}:${i}` }] : []; }) : VENDORS[v].gear.flatMap((g, i) => { const b = ITEM_BASES[g.base]; return b && madeFor(b, c) ? [rollItem(g.base, g.ilvl, g.rarity, mulberry32(hashString(`${key}:${i}`)), `stock:${v}:${i}`, { classId: c, ...(b.armor ? { palette: suitColour(b.armor, g.ilvl, key) } : {}) })] : []; }).map((i) => (AT_HOME ? i : plainly(i))));
  return list;
}
function suitColour(armor: 'cloth' | 'leather' | 'mail', ilvl: number, key: string): string {
  const { palettes } = familiesOf(armor)[bandOf(ilvl)]!;
  return palettes[hashString(`${key}:${ilvl}`) % palettes.length]!;
}
export const vendorGood = (v: VendorId, id: string): boolean => VENDORS[v].goods.includes(id) && GOODS[id] !== undefined;
/** What can be taken back after selling it by mistake. */
export const BUYBACK_SIZE = 8;
