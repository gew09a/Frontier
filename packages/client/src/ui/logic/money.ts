import {
  AT_HOME, askedAt, coinText, GOODS, GOOD_IDS, GOOD_STACK, INVENTORY_SIZE, itemPrice, itemWorth, RARITIES, vendorGear, VENDORS,
  type ClassId, type GoodDef, type Goods, type InventoryState, type ItemInstance, type VendorId,
} from '@frontier/shared';
import type { Verdict } from './gear.ts';

/** What a merchant has for me. Prices are shared data: the counter shows them before anybody asks. */
export type Ware =
  | { readonly t: 'good'; readonly id: string; readonly price: number; readonly def: GoodDef }
  | { readonly t: 'gear'; readonly id: string; readonly price: number; readonly item: ItemInstance };

const tier = (i: ItemInstance): number => i.ilvl * 10 + RARITIES.indexOf(i.rarity);
/** Food and draughts first, then gear by its level. */
export function waresOf(v: VendorId, c: ClassId, rate = 1): Ware[] {
  const goods = VENDORS[v].goods.flatMap((id): Ware[] => { const def = GOODS[id]; return def ? [{ t: 'good', id, price: askedAt(def.price, rate), def }] : []; });
  const gear = vendorGear(v, c).map((item): Ware => ({ t: 'gear', id: item.uid, price: askedAt(itemPrice(item), rate), item }));
  // By what they are for, and the cheap before the dear within that.
  return [...goods, ...gear.sort((a, b) => (a.t === 'gear' && b.t === 'gear' ? tier(a.item) - tier(b.item) : 0) || a.price - b.price)];
}

/** As many as there are number keys. */
export const PAGE = 9;
export interface WarePage { readonly name: string; readonly wares: readonly Ware[] }
/**
 * A smith has a suit for every few levels. Things of one level and quality stay together, and small shelves share a page, so
 * that every page can be read at a glance and reached with the number keys.
 */
export function pagesOf(wares: readonly Ware[]): WarePage[] {
  const shelves = new Map<string, Ware[]>();
  for (const w of wares) { const k = w.t === 'good' ? 'goods' : AT_HOME ? `${w.item.ilvl}:${w.item.rarity}` : sortOf(w.item.slot), s = shelves.get(k); if (s) s.push(w); else shelves.set(k, [w]); }
  const pages: Ware[][] = [], row = AT_HOME ? [...shelves.values()] : ['goods', 'Weapons', 'Armor', 'Jewelry'].flatMap((k) => (shelves.has(k) ? [shelves.get(k)!] : []));
  for (const s of row) for (let i = 0; i < s.length; i += PAGE) { const part = s.slice(i, i + PAGE), last = pages.at(-1); if (last && last.length + part.length <= PAGE) last.push(...part); else pages.push(part); }
  return pages.map((p) => ({ wares: p, name: nameOf(p) }));
}
/** The second world knows no levels: there a shelf goes by what one does with the things on it. */
const sortOf = (slot: ItemInstance['slot']): string => (slot === 'mainhand' || slot === 'offhand' || slot === 'twohand' ? 'Weapons' : slot === 'finger' || slot === 'neck' || slot === 'trinket' ? 'Jewelry' : 'Armor');
function nameOf(p: readonly Ware[]): string {
  if (!AT_HOME) return [...new Set(p.map((w) => (w.t === 'good' ? 'Goods' : sortOf(w.item.slot))))].join(' and ');
  const levels = p.flatMap((w) => (w.t === 'gear' ? [w.item.req] : [])), lo = Math.min(...levels), hi = Math.max(...levels), fine = p.every((w) => w.t === 'gear' && w.item.rarity !== 'common');
  return levels.length === 0 ? 'Provisions' : `${fine ? 'Fine, level' : 'Level'} ${lo === hi ? lo : `${lo} to ${hi}`}`;
}

type Pockets = Pick<InventoryState, 'coins' | 'goods' | 'bag'>;

/** How many of these I really get when I ask for `want`: as many as money and pockets allow. */
export function takes(w: Ware, want: number, inv: Pockets): number {
  const room = w.t === 'good' ? (w.def.kind === 'horse' ? 1 : GOOD_STACK) - (inv.goods[w.id] ?? 0) : INVENTORY_SIZE - inv.bag.length;
  return Math.max(0, Math.min(want, room, w.price > 0 ? Math.floor(inv.coins / w.price) : want));
}
/** Why not even one. Null when I can have it. */
export function buyRefusal(w: Ware, inv: Pockets): string | null {
  if (takes(w, 1, inv) > 0) return null;
  if (inv.coins < w.price) return `You need ${coinText(w.price - inv.coins)} more`;
  return w.t === 'good' && w.def.kind === 'horse' ? 'You have that one already' : w.t === 'good' ? `You cannot carry more than ${GOOD_STACK} of these` : 'Your bag is full';
}

/** A question before something leaves my bag that I might miss. Null: nobody would. */
export function sellQuestion(item: ItemInstance, verdict: Verdict): string | null {
  const better = verdict === 'better', rare = item.rarity === 'rare' || item.rarity === 'epic' || item.rarity === 'legendary';
  if (!better && !rare) return null;
  return `Sell ${item.name} for ${coinText(itemWorth(item))}? ${better ? 'It is better than what you wear.' : `It is ${item.rarity}, and you will not see many of those.`}`;
}
/** The same for a handful of goods. Merchants do not sell goods back. */
export function sellGoodQuestion(def: GoodDef, n: number): string | null {
  if (!AT_HOME && def.kind === 'material') return `Sell ${n > 1 ? `${n} ` : ''}${def.name} for ${coinText(def.worth * n)}? You need it for crafting.`;
  if (!AT_HOME && def.price === 0 && def.kind !== 'junk') return `Sell ${n > 1 ? `${n} ` : ''}${def.name} for ${coinText(def.worth * n)}?`;
  return def.kind === 'junk' ? null : `Sell ${n > 1 ? `${n} of your ${def.name}` : def.name} for ${coinText(def.worth * n)}? New ones cost ${coinText(def.price)} each.`;
}

export interface Junk { readonly n: number; readonly coins: number }
export function junkOf(goods: Goods): Junk {
  let n = 0, coins = 0;
  for (const [id, have] of Object.entries(goods)) { const d = GOODS[id]; if (d?.kind === 'junk') { n += have; coins += d.worth * have; } }
  return { n, coins };
}

const KIND_ORDER = { camp: 0, horse: 0, potion: 1, food: 2, recipe: 3, rare: 4, junk: 5, material: 6 } as const;
/** What I carry by the handful, useful things first. Materials are in the stores (windows/craft/). */
export const carried = (goods: Goods): { def: GoodDef; n: number }[] =>
  GOOD_IDS.flatMap((id) => { const def = GOODS[id], n = goods[id] ?? 0; return def && n > 0 && def.kind !== 'material' ? [{ def, n }] : []; }).sort((a, b) => KIND_ORDER[a.def.kind] - KIND_ORDER[b.def.kind]);
