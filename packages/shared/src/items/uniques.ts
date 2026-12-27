import { ITEM_BASES } from './bases.ts';
import { levelNeeded } from './budget.ts';
import { statsOf } from './generate.ts';
import { MAKES, STYLES, bandOf, familiesOf, lookKey, type Band } from './looks.ts';
import type { ItemBase, ItemInstance } from './types.ts';
import { ABBEY_SUITS, ABBEY_UNIQUES } from './uniques/abbey.ts';
import { GALE_SUITS, GALE_UNIQUES } from './uniques/stormglass_light.ts';
import { FAR_SUITS, FAR_UNIQUES } from './uniques/far.ts';
import { HEART_SUITS, HEART_UNIQUES } from './uniques/hollow_heart.ts';
import { UNDERCROFT_SUITS, UNDERCROFT_UNIQUES } from './uniques/undercroft.ts';
import { SHAFT_SUITS, SHAFT_UNIQUES } from './uniques/griffon_shaft.ts';
import { MILL_SUITS, MILL_UNIQUES } from './uniques/sunken_mill.ts';
import { NAMED_SUITS, NAMED_UNIQUES } from './uniques/named_items.ts';
import type { SetDef, UniqueDef } from './uniques/make.ts';
import { DOWN_UNIQUES } from './uniques/down.ts';
import { VALE_SUITS, VALE_UNIQUES } from './uniques/vale.ts';

/** Things made by hand. To add some: a file in uniques/, and a line here. An id is saved with the item, so it is for good. */
export type { SetBonus, SetDef, UniqueDef } from './uniques/make.ts';
const suits = [...VALE_SUITS, ...ABBEY_SUITS, ...FAR_SUITS, ...MILL_SUITS, ...GALE_SUITS, ...HEART_SUITS, ...UNDERCROFT_SUITS, ...SHAFT_SUITS, ...NAMED_SUITS];
export const UNIQUES: Readonly<Record<string, UniqueDef>> = Object.fromEntries([...suits.flatMap((s) => s.items), ...VALE_UNIQUES, ...DOWN_UNIQUES, ...ABBEY_UNIQUES, ...FAR_UNIQUES, ...MILL_UNIQUES, ...GALE_UNIQUES, ...HEART_UNIQUES, ...UNDERCROFT_UNIQUES, ...SHAFT_UNIQUES, ...NAMED_UNIQUES].map((u) => [u.id, u]));
export const UNIQUE_IDS: readonly string[] = Object.keys(UNIQUES);
export const SETS: Readonly<Record<string, SetDef>> = Object.fromEntries(suits.map((s) => [s.set.id, s.set]));

/** A little more than anything that falls out of a table: it has a name, after all. */
export const UNIQUE_QUALITY = 1.08;
const usualLook = (b: ItemBase, band: Band): string => (b.weapon ? `${b.weapon}_${MAKES[band]}` : b.armor ? familiesOf(b.armor)[band]!.id : b.slot === 'back' ? familiesOf('cloak')[band]!.id : 'jewel');

/** Always the same thing, whoever finds it. It is theirs from that moment on. */
export function makeUnique(id: string, uid: string): ItemInstance {
  const u = Object.hasOwn(UNIQUES, id) ? UNIQUES[id]! : undefined;
  if (!u) throw new Error(`unknown unique ${id}`);
  const base = ITEM_BASES[u.base]!, [style = '', palette = ''] = (u.look ?? '').split('/'), usual = usualLook(base, bandOf(u.ilvl));
  const shown = u.look ? style : usual;
  return {
    uid, base: u.base, name: u.name, slot: base.slot, rarity: u.rarity, ilvl: u.ilvl, req: levelNeeded(u.ilvl, u.rarity), stats: statsOf(base, u.ilvl, u.rarity, u.shares, UNIQUE_QUALITY),
    look: lookKey(base.slot, shown, u.look ? palette : STYLES[shown]!.palettes.at(-1)!), bind: 'pickup', bound: true, unique: id,
  };
}
