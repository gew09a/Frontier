import type { LandFamily } from '../gear/goods/types.ts';
import type { Good } from '../types.ts';

/**
 * What the country's own have on them besides a hide: meat for the pot and the stores, bones, and whatever they are made of themselves. A leaf: the
 * oldest tables of the game ask it.
 */
export interface FieldGood { readonly id: string; readonly name: string; readonly desc: string; readonly kind: 'food' | 'junk'; /** Of one's health, out of a fight. */ readonly eat?: number; /** In the stores of a place: so many of them make one of this. */ readonly store?: { readonly good: Good; readonly pieces: number } }
export const FIELD_GOODS: readonly FieldGood[] = [
  { id: 'game_meat', name: 'Game Meat', desc: 'Raw. Restores 20% of your health over 10 sec, and nobody will watch you eat it. A fire makes something better of it, and so do the stores of any place of ours.', kind: 'food', eat: 0.2, store: { good: 'grain', pieces: 3 } },
  { id: 'camp_roast', name: 'Camp Roast', desc: 'Off your own fire. Restores all of your health over 10 sec. Only out of combat.', kind: 'food', eat: 1 },
  { id: 'beast_bone', name: 'Good Bone', desc: 'Long, sound, and nobody is using it. The stores of a place of ours make hooks, needles and horns of it.', kind: 'junk', store: { good: 'horn', pieces: 3 } },
];
/** One of a good of a place, and what it takes for it, for whatever is no material to make gear of. */
export const fieldStore = (id: string): { good: Good; pieces: number } | null => FIELD_GOODS.find((g) => g.id === id)?.store ?? null;

/** By body: whoever is made of something leaves some of it. */
const MADE_OF: Readonly<Partial<Record<LandFamily, readonly string[]>>> = {
  metal: ['stone_elemental', 'stone_golem', 'magma_brute', 'tomb_guardian', 'revenant', 'frost_elemental', 'boat_crab', 'cinderling', 'fire_elemental'],
  timber: ['treant', 'osier', 'hedge_strawman', 'hill_giant', 'frost_giant', 'ogre', 'ogre_shaman'],
  fibre: ['spinner', 'spiderling', 'silkmother', 'moth_giant', 'sprite_swarm', 'shade', 'hollow_choir', 'embalmed', 'harpy', 'bog_wraith', 'fen_hag', 'storm_elemental', 'carrion_bird'],
};
const OF = new Map(Object.entries(MADE_OF).flatMap(([f, l]) => l.map((b) => [b, f as LandFamily] as const)));
export const madeOf = (body: string): LandFamily | null => OF.get(body) ?? null;
/** By the sort of creature (data/pastimes.ts): so often it has meat on it, and so often a bone worth taking. */
export const ON_IT: Readonly<Record<string, readonly [meat: number, bone: number]>> = {
  grazer: [0.55, 0.25], rooter: [0.65, 0.2], bird: [0.3, 0], loner: [0.6, 0.45], pack: [0, 0.3], claws: [0.35, 0], coils: [0.3, 0.1], lurker: [0.35, 0], ape: [0.2, 0.35], worm: [0.4, 0], drake: [0.3, 0.4], dead: [0, 0.35], camp: [0, 0.4],
};
/** How often one leaves what it is made of, by how it lives, and how many pieces. */
export const LEAVES = { small: 0.07, one: 0.28, giant: 0.95, back: 1 } as const;
