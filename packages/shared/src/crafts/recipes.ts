import type { GoodDef } from '../data/goods.ts';
import { FAR_RECIPES } from './recipesFar.ts';
import type { Bill, TradeId } from './types.ts';

/**
 * Patterns nobody teaches. Somebody who should not have had it carries it, and only whoever practises the trade can tell what it is.
 * A recipe is a good of its own kind: one of each is enough, it is never used up, and having it is knowing it. So it is saved with
 * the purse, and there is nothing new to migrate. Ids are for ever: never rename or remove one.
 */
export interface RecipeDef {
  /** The good, `recipe:...`. The pattern it teaches is `trade:...` with the same end. */
  good: string;
  pattern: string;
  trade: TradeId;
  /** A key of ITEM_BASES. */
  base: string;
  /** What the thing is called instead of its base: "Bloom Redsash Knife". */
  name: string;
  bill: Bill;
  /** Keys of ENEMIES. Nobody here is the end of a dungeon: what those give is better than anything in this list. */
  from: readonly string[];
  /** The same for whoever is looking for it. */
  where: string;
  desc: string;
}

/**
 * How much better than the usual pattern of the same stuff. The usual one is 1, a found thing 0.95 to 1.05, a boss's named thing 1.08:
 * this stays between them on purpose. The item level and the level it takes are those of the usual one.
 */
export const RECIPE_QUALITY = 1.06;
/** How likely somebody on the list has it with him, by rank. Forty of the ordinary ones, or three with a name. */
export const RECIPE_CHANCE: Readonly<Partial<Record<string, number>>> = { normal: 0.025, elite: 0.1, champion: 0.35 };

const recipe = (trade: TradeId, key: string, base: string, name: string, bill: Bill, from: readonly string[], where: string, desc: string): RecipeDef => ({ good: `recipe:${key}`, pattern: `${trade}:${key}`, trade, base, name, bill, from, where, desc });
/** The bills are a little longer than those of the usual patterns: it is worth a detour, and it asks for one. */
const list: readonly RecipeDef[] = [
  recipe('smith', 'redsash_knife', 'dagger', 'Redsash Knife', [['metal', 7], ['hide', 4]], ['cutthroat', 'rusk'], 'Redsash cutthroats, and their captain', 'Three drawings and a warning about thumbs.'),
  recipe('smith', 'barrow_greatsword', 'greatsword', 'Barrow Greatsword', [['metal', 12], ['hide', 4]], ['skeleton', 'barrow_guard'], 'The dead of the barrow', 'Scratched on a shin bone, by somebody with time.'),
  recipe('smith', 'toll_hauberk', 'plate', 'Toll Hauberk', [['metal', 11], ['fibre', 4]], ['hollowdown:tollman', 'hollowdown:mag_harrow'], 'Tollmen in Hollowdown, and Mag Harrow', 'It says how many rings, and who still owes for them.'),
  recipe('smith', 'bell_shield', 'shield', 'Bell Shield', [['metal', 6], ['timber', 4]], ['hollowdown:unclaimed', 'hollowdown:bell_walker'], 'The unclaimed dead and bell walkers of Hollowdown', 'A bell founder\'s page. He has crossed out the bell.'),
  recipe('leatherworker', 'poachers_jerkin', 'leather', 'Poacher\'s Jerkin', [['hide', 10], ['fibre', 4]], ['poacher', 'rusk'], 'Redsash poachers, and their captain', 'Eleven pockets, and none of them shows.'),
  recipe('leatherworker', 'stillmere_boots', 'leather_feet', 'Stillmere Boots', [['hide', 5], ['fibre', 3]], ['bogling', 'mudwallow'], 'Boglings at Stillmere', 'Drawn from below. They have seen many boots.'),
  recipe('leatherworker', 'harpy_quiver', 'quiver', 'Harpy Quiver', [['hide', 5], ['timber', 3]], ['hollowdown:harpy', 'hollowdown:harpy_scold', 'hollowdown:eldest_aunt'], 'Harpies on the tors of Hollowdown', 'It lined a nest. The fletcher wants it back.'),
  recipe('leatherworker', 'tor_leggings', 'leather_legs', 'Tor Leggings', [['hide', 8], ['fibre', 3]], ['hollowdown:tor_ogre', 'hollowdown:grumbald'], 'Ogres on the tors of Hollowdown', 'The measurements are for one leg.'),
  recipe('weaver', 'webwood_robe', 'robe', 'Webwood Robe', [['fibre', 10], ['hide', 4]], ['spinner', 'widow_lace'], 'Spinners in the Webwood', 'A tailor went in to ask how they do it. He took notes.'),
  recipe('weaver', 'barrow_cloak', 'cloak', 'Barrow Cloak', [['fibre', 6], ['hide', 3]], ['wight', 'barrow_guard'], 'Wights in the barrow', 'How to hem a shroud so that it lasts. It has.'),
  recipe('weaver', 'netters_trousers', 'cloth_legs', 'Netter\'s Trousers', [['fibre', 8], ['hide', 3]], ['hollowdown:low_water_netter', 'hollowdown:jess_low_water'], 'Netters of the Low Water in Hollowdown', 'The knots are the ones they use for people.'),
  recipe('weaver', 'penny_tome', 'tome', 'Penny Tome', [['fibre', 6], ['hide', 3]], ['hollowdown:penny_shade', 'hollowdown:almoner'], 'Penny shades in Hollowdown, and the Almoner', 'How to bind an account book that never closes.'),
  recipe('woodwright', 'diggers_staff', 'staff', 'Digger\'s Staff', [['timber', 12], ['fibre', 4]], ['burrowkin', 'fusetosser', 'tallowick'], 'Burrowkin, and Tallowick', 'It was a pit prop first. It says so twice.'),
  recipe('woodwright', 'tidecallers_wand', 'wand', 'Tidecaller\'s Wand', [['timber', 8], ['fibre', 3]], ['bogling_caller', 'long_tom'], 'Tidecallers at Stillmere', 'Written on a water-lily leaf, and still wet.'),
  recipe('woodwright', 'toll_bow', 'bow', 'Toll Bow', [['timber', 8], ['fibre', 3]], ['hollowdown:toll_archer', 'hollowdown:mag_harrow'], 'Toll archers in Hollowdown, and Mag Harrow', 'Made to be seen from the other side of a bridge.'),
  recipe('woodwright', 'croakers_orb', 'orb', 'Croaker\'s Orb', [['timber', 6], ['fibre', 3]], ['hollowdown:osier_croaker', 'hollowdown:keelback'], 'Croakers in the osiers of Hollowdown', 'Turn it until it hums. Then stop.'),
  ...FAR_RECIPES,
];
export const RECIPE_LIST = list;
const byGood = new Map(list.map((r) => [r.good, r])), byEnemy = new Map<string, RecipeDef[]>();
for (const r of list) for (const id of r.from) byEnemy.set(id, [...(byEnemy.get(id) ?? []), r]);
export const recipeOf = (good: string): RecipeDef | undefined => byGood.get(good);
/** What somebody of this kind may have with him. */
export const recipesFrom = (enemy: string): readonly RecipeDef[] => byEnemy.get(enemy) ?? [];

export const RECIPE_GOODS: readonly GoodDef[] = list.map((r) => ({ id: r.good, name: `Recipe: ${r.name}`, kind: 'recipe', desc: r.desc, price: 0, worth: 0, minLevel: 1 }));
