/**
 * Money in the second world: who trades, what things are worth, and where coins come from. The machinery is the first world's (data/vendors.ts,
 * server/src/world/vale/trade.ts); here are only its numbers and names. A leaf: the oldest tables of the game ask it.
 *
 * What it is meant to come to: a first evening brings 12 to 15 silver, which buys three to five useful things. Whatever is for sale is
 * weaker than the first thing somebody makes himself: crafting is the point, a vendor is a help.
 */
type Rank = 'normal' | 'elite' | 'champion' | 'boss';

// ── Who trades ──────────────────────────────────────────────────────────────────

/** `sign`: the picture over the head and on the maps (client/src/ui/icons/vale.ts). `note`: said at the counter. */
interface Counter { id: `front:${string}`; title: string; sign: string; goods: readonly string[]; gear: readonly string[]; /** And a whole suit of each of these. */ suits?: readonly ('cloth' | 'leather' | 'mail')[]; note?: string; repairs?: true }
export const FRONT_COUNTERS: readonly Counter[] = [
  { id: 'front:store', title: 'General Goods', sign: 'general', goods: ['bread', 'stew', 'potion', 'swift'], gear: ['amulet', 'ring', 'charm', 'ember'] },
  { id: 'front:kitchen', title: 'Food', sign: 'inn', goods: ['bread', 'trout', 'stew'], gear: [] },
  { id: 'front:still', title: 'Potions', sign: 'herbs', goods: ['potion', 'swift', 'bark', 'might'], gear: [] },
  { id: 'front:forge', title: 'Blacksmith', sign: 'weapons', goods: [], gear: ['sword', 'shield', 'greataxe', 'staff', 'wand', 'orb', 'bow', 'quiver', 'crossbow'], suits: ['mail'], repairs: true, note: 'What you craft yourself is better than what I sell.' },
  { id: 'front:tailor', title: 'Clothing', sign: 'clothes', goods: [], gear: ['cloak'], suits: ['cloth', 'leather'], note: 'What you craft yourself is better than what I sell.' },
  { id: 'front:stables', title: 'Horses', sign: 'stables', goods: ['horse_brown', 'horse_grey', 'horse_black'], gear: [] },
  { id: 'front:depot', title: 'General Goods', sign: 'general', goods: ['bread', 'stew', 'potion', 'swift'], gear: [] },
];
interface Trade { vendor?: `front:${string}`; bank?: true; /** What stands under his name instead. */ title: string }
/** In the camp at the portal. */
const AT_CAMP: Readonly<Record<string, Trade>> = {
  'front:quartermaster': { vendor: 'front:store', title: 'General Goods' }, 'shore:hanna': { vendor: 'front:kitchen', title: 'Food' }, 'front:healer': { vendor: 'front:still', title: 'Potions' },
  'front:smith': { vendor: 'front:forge', title: 'Blacksmith' }, 'shore:lettice': { vendor: 'front:tailor', title: 'Clothing' }, 'shore:kit': { vendor: 'front:stables', title: 'Horses' }, 'front:carter': { bank: true, title: 'Storage' },
};
/** What somebody has to do with money, if anything. In every place that has been taken whoever has the say there trades, and looks after what people leave with him. */
export function tradeOf(p: { id: string; leads?: true }, atPortal: boolean): Trade | null {
  if (Object.hasOwn(AT_CAMP, p.id)) return AT_CAMP[p.id]!;
  return p.leads && !atPortal ? { vendor: 'front:depot', bank: true, title: 'General Goods' } : null;
}
/** What he says besides, now and then, and always at the counter. */
export const counterNote = (vendor: string | undefined): string | undefined => FRONT_COUNTERS.find((c) => c.id === vendor)?.note;

// ── What things are worth ───────────────────────────────────────────────────────

/** Copper for one piece of stuff, by its step. What is made of it brings about as much again, and never more than four times (server/test/frontTrade.test.ts). */
const STUFF = [1, 2, 4, 20] as const;
/** `needs`: 1, 5, 9 or 13 (gear/materials.ts). */
export const stuffWorth = (needs: number): number => STUFF[Math.round((needs - 1) / 4)] ?? 1;
/** Of what the same number would bring in the first world. There a level-twelve has been about for days. */
const GEAR = 0.4;
/** What the camp hands out, and what is for sale: no better, whatever its colour. */
const PLAIN = 12;
/** Of a thing somebody has made of the first step of stuff: that takes one short walk, and must not be how one earns his money. */
const STARTER = { upTo: 14, share: 0.35 } as const;
/** What a vendor pays for a piece of gear. `usual`: by the rule of the first world for a common thing, `rarity`: what its colour makes of it. */
export function gearWorth(i: { ilvl: number; rarity: string; made?: unknown }, usual: number, rarity: number): number {
  // Handed out for nothing, again and again: nobody pays for that.
  if (i.ilvl <= PLAIN && i.rarity === 'common' && !i.made) return 1;
  return Math.max(1, Math.round(usual * GEAR * (i.made && i.ilvl <= STARTER.upTo ? STARTER.share : 1) * (i.ilvl <= PLAIN ? 1 : rarity)));
}

// ── Where coins come from ───────────────────────────────────────────────────────

const PURSES: Readonly<Record<Rank, { /** How often he has any. */ often: number; /** Copper, least and most, at power 100. */ has: readonly [number, number] }>> = {
  normal: { often: 0.6, has: [8, 16] }, elite: { often: 0.9, has: [24, 40] }, champion: { often: 1, has: [120, 200] }, boss: { often: 1, has: [200, 350] },
};
/** Of what he has at power 100, for every 10 of power more. */
const RICHER = 0.15;
/** What one of theirs has in his purse, for everybody who had a part in beating him. Beasts have no pockets: whoever asks sees to that. */
export function purseOf(rank: Rank, strength: number, rng: () => number): number {
  const { often, has: [lo, hi] } = PURSES[rank];
  return rng() >= often ? 0 : Math.round((lo + rng() * (hi - lo)) * (1 + RICHER * Math.max(0, strength - PLAIN)));
}
/** Copper for a quest, by what it is worth (`deeds`, tales/write.ts), to the next five. */
export const questCoins = (deeds: number): number => Math.round((deeds * 1.5) / 5) * 5;

/** Names and prices of goods that have others here than in the first world. */
export const FRONT_GOODS: Readonly<Record<string, { name: string; desc?: string }>> = {
  bread: { name: 'Bread' }, stew: { name: 'Hot Stew' }, horse_brown: { name: 'Brown Horse', desc: 'Carries you 60% faster than you run.' },
  horse_grey: { name: 'Gray Horse', desc: 'Carries you 60% faster than you run.' }, horse_black: { name: 'Black Horse', desc: 'Carries you 60% faster than you run.' },
};
