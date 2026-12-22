import {
  canEquip, coinText, GOODS, GOOD_IDS, GOOD_STACK, INVENTORY_SIZE, itemPrice, itemWorth, vendorGear, VENDORS,
  type ClassId, type GoodDef, type Goods, type InventoryState, type ItemInstance, type VendorId,
} from '@frontier/shared';
import { verdict } from './tooltip.ts';

/** What a merchant has for me. Prices are shared data: the counter shows them before anybody asks. */
export type Ware =
  | { readonly t: 'good'; readonly id: string; readonly price: number; readonly def: GoodDef }
  | { readonly t: 'gear'; readonly id: string; readonly price: number; readonly item: ItemInstance };

/** Food and draughts first, then gear, the cheap before the dear. */
export function waresOf(v: VendorId, c: ClassId): Ware[] {
  const goods = VENDORS[v].goods.flatMap((id): Ware[] => { const def = GOODS[id]; return def ? [{ t: 'good', id, price: def.price, def }] : []; });
  const gear = vendorGear(v, c).map((item): Ware => ({ t: 'gear', id: item.uid, price: itemPrice(item), item }));
  return [...goods, ...gear.sort((a, b) => a.price - b.price)];
}

type Pockets = Pick<InventoryState, 'coins' | 'goods' | 'bag'>;

/** How many of these I really get when I ask for `want`: as many as money and pockets allow. */
export function takes(w: Ware, want: number, inv: Pockets): number {
  const room = w.t === 'good' ? GOOD_STACK - (inv.goods[w.id] ?? 0) : INVENTORY_SIZE - inv.bag.length;
  return Math.max(0, Math.min(want, room, w.price > 0 ? Math.floor(inv.coins / w.price) : want));
}
/** Why not even one. Null when I can have it. */
export function buyRefusal(w: Ware, inv: Pockets): string | null {
  if (takes(w, 1, inv) > 0) return null;
  if (inv.coins < w.price) return `You need ${coinText(w.price - inv.coins)} more`;
  return w.t === 'good' ? `You cannot carry more than ${GOOD_STACK} of these` : 'Your bag is full';
}

/** A question before something leaves my bag that I might miss. Null: nobody would. */
export function sellQuestion(item: ItemInstance, worn: ItemInstance | null, c: ClassId | null): string | null {
  const better = c !== null && canEquip(item, c) && verdict(item, worn) === 'better';
  const rare = item.rarity === 'rare' || item.rarity === 'epic';
  if (!better && !rare) return null;
  return `Sell ${item.name} for ${coinText(itemWorth(item))}? ${better ? 'It is better than what you wear.' : `It is ${item.rarity}, and you will not see many of those.`}`;
}
/** The same for a handful of goods. Merchants do not sell goods back. */
export function sellGoodQuestion(def: GoodDef, n: number): string | null {
  return def.kind === 'junk' ? null : `Sell ${n > 1 ? `${n} of your ${def.name}` : def.name} for ${coinText(def.worth * n)}? New ones cost ${coinText(def.price)} each.`;
}

export interface Junk { readonly n: number; readonly coins: number }
export function junkOf(goods: Goods): Junk {
  let n = 0, coins = 0;
  for (const [id, have] of Object.entries(goods)) { const d = GOODS[id]; if (d?.kind === 'junk') { n += have; coins += d.worth * have; } }
  return { n, coins };
}

const KIND_ORDER = { potion: 0, food: 1, junk: 2 } as const;
/** What I carry by the handful, useful things first. */
export const carried = (goods: Goods): { def: GoodDef; n: number }[] =>
  GOOD_IDS.flatMap((id) => { const def = GOODS[id], n = goods[id] ?? 0; return def && n > 0 ? [{ def, n }] : []; }).sort((a, b) => KIND_ORDER[a.def.kind] - KIND_ORDER[b.def.kind]);
