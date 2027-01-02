import type { GoodDef } from '../data/goods.ts';
import { FRONT_MATERIALS } from '../frontline/gear/materials.ts';
import { stuffWorth } from '../frontline/trade.ts';
import { AT_HOME } from '../which.ts';
import { FAR_MATERIALS } from './materialsFar.ts';
import type { Family, MaterialDef } from './types.ts';

/**
 * What things are made of. A country's materials have a character of their own: a colour, a lean, and something people say
 * about them. Ids are saved with every purse and every made thing: never rename or remove one.
 */
const material = (id: string, name: string, family: Family, word: string, m: Omit<MaterialDef, 'id' | 'name' | 'family' | 'word'>): MaterialDef => ({ id, name, family, word, ...m });
const ours: readonly MaterialDef[] = [
  // ── Briarvale: what a poor country has ──
  material('bloom', 'Red Bloom', 'metal', 'Bloom', { region: 'briarvale', ilvl: 4, needs: 1, palettes: ['rust', 'russet', 'walnut', 'iron'], lean: 'hp', good: 'Soft, and it gives before it breaks.', desc: 'Bog iron. It grows in the banks of the Lark like a scab, and it bends before it breaks.' }),
  material('lark_ash', 'Lark Ash', 'timber', 'Ash', { region: 'briarvale', ilvl: 4, needs: 1, palettes: ['walnut', 'dun', 'russet'], lean: 'haste', good: 'Light in the hand.', desc: 'Fallen ash from the low woods. Every spade in the vale has a handle of it, and lately every spade has been busy.' }),
  material('nettle', 'Nettle Fibre', 'fibre', 'Nettle', { region: 'briarvale', ilvl: 4, needs: 1, palettes: ['moss', 'undyed', 'dun'], lean: 'hp', good: 'Rough, and holds for years.', desc: 'Nettles grow where people have lived. There are more of them every year.' }),
  material('thin_hide', 'Thin Hide', 'hide', 'Hide', { region: null, ilvl: 4, needs: 1, palettes: ['walnut', 'dun', 'russet', 'undyed'], lean: 'hp', good: 'Better than a shirt.', desc: 'From something young. It had other plans.' }),
  material('candle_iron', 'Candle Iron', 'metal', 'Candle Iron', { region: 'briarvale', ilvl: 8, needs: 5, palettes: ['soot', 'iron', 'blackiron', 'walnut'], lean: 'crit', good: 'Hard. It keeps an edge.', desc: 'Grey ore from the rock of the upland. Forty men went down for it. The price has gone up since.' }),
  material('ridge_fir', 'Ridge Fir', 'timber', 'Fir', { region: 'briarvale', ilvl: 8, needs: 5, palettes: ['walnut', 'soot', 'forest', 'iron'], lean: 'power', good: 'Stiff. All of it arrives.', desc: 'Wind-thrown, and dry before it fell. It grew slowly, because nothing up there does otherwise.' }),
  material('heath_flax', 'Heath Flax', 'fibre', 'Flax', { region: 'briarvale', ilvl: 8, needs: 5, palettes: ['undyed', 'teal', 'slate', 'dun'], lean: 'spirit', good: 'Cool and even.', desc: 'It has seeded itself out of fields that nobody works any more. Shirts, sails, shrouds.' }),
  material('sound_hide', 'Sound Hide', 'hide', 'Sound Hide', { region: null, ilvl: 8, needs: 5, palettes: ['walnut', 'soot', 'forest', 'russet'], lean: 'crit', good: 'Tight to the arm.', desc: 'Whole, and thick where it matters. Whoever wore it before was good at it.' }),
  // ── Hollowdown: sheep, chalk, and what the river leaves ──
  material('ewe_iron', 'Ewe Iron', 'metal', 'Ewe Iron', { region: 'hollowdown', ilvl: 12, needs: 9, palettes: ['iron', 'steel', 'soot', 'rust'], lean: 'guard', good: 'Turns a blade aside.', desc: 'Pale iron out of the chalk. Down here they say that the hill gave it up to be left alone.' }),
  material('hedge_elm', 'Hedge Elm', 'timber', 'Elm', { region: 'hollowdown', ilvl: 12, needs: 9, palettes: ['walnut', 'russet', 'moss', 'iron'], lean: 'hp', good: 'Will not split, whatever one does.', desc: 'Out of hedges older than the farms. Coffins are made of it, because it lasts where it is wet.' }),
  material('down_wool', 'Down Wool', 'fibre', 'Wool', { region: 'hollowdown', ilvl: 12, needs: 9, palettes: ['undyed', 'moss', 'russet', 'slate'], lean: 'hp', good: 'Warm when it is wet.', desc: 'Combed off thorns, one lock at a time. The sheep it comes from is mostly somewhere else by now.' }),
  material('heavy_hide', 'Heavy Hide', 'hide', 'Heavy Hide', { region: null, ilvl: 12, needs: 9, palettes: ['walnut', 'moss', 'soot', 'russet'], lean: 'guard', good: 'Teeth stop in it.', desc: 'It takes two to turn it over, and a good knife to argue with it.' }),
  ...FAR_MATERIALS,
];
/** The second world has a list of its own. */
const list = AT_HOME ? ours : FRONT_MATERIALS;
export const MATERIALS: Readonly<Record<string, MaterialDef>> = Object.fromEntries(list.map((m) => [m.id, m]));
export const MATERIAL_LIST = list;
export const materialOf = (id: string): MaterialDef | undefined => (Object.hasOwn(MATERIALS, id) ? MATERIALS[id] : undefined);

/** A merchant gives next to nothing for it: it is worth something to whoever knows what to do with it. Beyond item level 12 it grows as things do,
 *  or the anvil would print money there: the thing brings at most four times what the stuff does. */
const worth = (m: MaterialDef): number => (!AT_HOME ? stuffWorth(m.needs) : Math.max(1, Math.round(Math.max(m.ilvl * 0.45, m.ilvl * m.ilvl * 0.019 + m.ilvl * 0.18))));
export const MATERIAL_GOODS: readonly GoodDef[] = list.map((m) => ({ id: m.id, name: m.name, kind: 'material', desc: m.desc, price: 0, worth: worth(m), minLevel: 1 }));
/** How many of one kind go into the stores. */
export const MATERIAL_STACK = 999;
export const FAMILY_NAMES: Readonly<Record<Family, string>> = { metal: 'Metal', timber: 'Timber', hide: 'Hide', fibre: 'Fibre', herb: 'Herbs' };
