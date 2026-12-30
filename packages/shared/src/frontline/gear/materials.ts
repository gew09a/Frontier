import type { RegionId } from '../../continent/api.ts';
import type { Family, MaterialDef } from '../../crafts/types.ts';
import type { Rarity } from '../../items/types.ts';
import type { Good } from '../types.ts';
import { LAND_GOODS, homeNow, type LandFamily, type LandGoods } from './goods/index.ts';

/**
 * What a land gives (the lists: goods/). Four steps in each of four families, numbered 1, 5, 9 and 13 as a hand would be in the old world. The first
 * three lie about; the fourth only their best people have on them, and the beasts nobody has come home from. Whoever
 * knows a stuff makes a thing of it one strength better (crafts/make.ts, `handFor`). The steps are the same in every land, or whoever comes last would be the strongest.
 */
export const STEP_RANKS = [1, 5, 9, 13] as const;
const STRENGTH = [13, 15, 17, 19] as const;
/** Which step a stuff is, 0 to 3. */
export const stepOfStuff = (m: Pick<MaterialDef, 'needs'>): number => Math.max(0, STEP_RANKS.indexOf(m.needs as (typeof STEP_RANKS)[number]));
/** So far above what a stuff needs is the hand that makes it one strength better; the best is the best. */
export const FRONT_STEP = 3;
const FAMILIES: readonly LandFamily[] = ['metal', 'timber', 'fibre', 'hide'];
export const materialsOf = (g: LandGoods): MaterialDef[] => FAMILIES.flatMap((family) => g.rows[family].map(([id, name, word, region, lean, palettes, good, desc], i) => ({ id, name, family, word, region: (region === null ? null : homeNow(region)) as RegionId | null, ilvl: STRENGTH[i]!, needs: STEP_RANKS[i]!, lean, palettes, good, desc })));

const BY_LAND: readonly { goods: LandGoods; list: readonly MaterialDef[] }[] = LAND_GOODS.map((goods) => ({ goods, list: materialsOf(goods) }));
export const FRONT_MATERIALS: readonly MaterialDef[] = BY_LAND.flatMap((l) => l.list);
const landOf = (country: string | null | undefined): (typeof BY_LAND)[number] => BY_LAND.find((l) => country && l.goods.countries.includes(country)) ?? BY_LAND[0]!;
/** The material of this family and step (0 to 3) in the land this country belongs to. */
export const frontMaterial = (family: Family, step: number, country?: string | null): MaterialDef => landOf(country).list.filter((m) => m.family === family)[step]!;
/** What stands below it in its own family and land, and itself: whatever is made of the better one has all that the plainer one gave (grown.ts). */
export const ladderOf = (m: MaterialDef): readonly MaterialDef[] => BY_LAND.find((l) => l.list.includes(m))?.list.filter((x) => x.family === m.family && x.ilvl <= m.ilvl) ?? [m];
/** Everything the land gives that this is from; of no land in particular: the first one's. */
export const sameLand = (m?: MaterialDef): readonly MaterialDef[] => (BY_LAND.find((l) => m !== undefined && l.list.includes(m)) ?? BY_LAND[0]!).list;
/** Whether somebody who has these goods has ever been in the land this is from. Everybody comes through the first one. */
export const knowsLand = (m: MaterialDef, goods: Readonly<Record<string, number>>): boolean => { const l = sameLand(m); return l === BY_LAND[0]!.list || l.some((x) => (goods[x.id] ?? 0) > 0); };
/** Where the fourth step of whatever land this is from comes from, in words. */
export const bestOf = (id: string): string => BY_LAND.find((l) => l.list.some((m) => m.id === id))?.goods.best ?? '';

/** From this strength of whoever has it on him it is this step: whoever is of 125 has what makes things of 110 and 120, from 126 on it is good for 130 and 140, from 146 on for 150 and 160. So nobody is dressed out of what he is a match for already. */
const STUFF_FROM: readonly number[] = [1, 14.6, 16.6];
/** From this strength of a beast on it wears this step of its land's hides. */
export const HIDE_FROM: readonly number[] = STUFF_FROM;
export const frontHides = (country?: string | null): readonly (readonly [number, string])[] => HIDE_FROM.map((from, i) => [from, frontMaterial('hide', i, country).id] as const);
/** What a made thing shows of how good it is. */
export const rarityAt = (strength: number): Rarity => (strength <= 12 ? 'common' : strength <= 14 ? 'uncommon' : strength <= 16 ? 'rare' : strength <= 18 ? 'epic' : 'legendary');
/** At a bench in a tent only so much can be done. For more somebody has to build a workshop (a node's plot). */
export const BENCH_NEEDS = STEP_RANKS[1];
/** The step of a family that belongs to somebody or something this strong: 0 to 2. Never the fourth: that is not found by the way. */
export const stepFor = (strength: number): 0 | 1 | 2 => (strength < STUFF_FROM[1]! ? 0 : strength < STUFF_FROM[2]! ? 1 : 2);
/** What a place lives on, as stuff to make things of: whoever holds a mine has iron on him, whoever holds a mill has cloth. */
export const FAMILY_OF: Readonly<Record<Good, LandFamily>> = { iron: 'metal', stone: 'metal', timber: 'timber', herbs: 'fibre', grain: 'fibre', hides: 'hide', salt: 'hide', horn: 'hide' };
