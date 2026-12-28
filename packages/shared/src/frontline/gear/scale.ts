/**
 * How much gear is worth in the second world (docs/FRONTLINE-GEAR.md). A leaf: imports nothing, because the oldest tables of the game ask it.
 *
 * There are no levels there. Everybody has the body of somebody of today's level 12, and what he wears lifts him to what is level 19 today, and no
 * further. So a thing's item level is its STRENGTH, 12 to 19, and says everything: what it holds goes by that number alone, whatever its colour.
 */
export const BASE_LEVEL = 12;
export const TOP_STRENGTH = 19;
const STEPS = TOP_STRENGTH - BASE_LEVEL;
/** Of a whole outfit, in points of items/budget.ts: at 12 what ordinary clothes of level 12 hold today; at 19 those of level 19, and what seven levels give the body besides. */
const CRUDE_POINTS = 54.4, BEST_POINTS = 123;
/** Armour comes with the stuff: at 19 a suit has this many times what it has at 12. */
const CRUDE_BULK = 17.55, BEST_BULK = 2.05;
/** Below what the camp hands out there is nothing but rags: worth little, and never less than nothing. */
const clamp = (s: number): number => Math.max(4, Math.min(TOP_STRENGTH, s));

export const outfitPoints = (strength: number): number => CRUDE_POINTS + ((BEST_POINTS - CRUDE_POINTS) * (clamp(strength) - BASE_LEVEL)) / STEPS;
/**
 * Seven levels give a body health as well as strength, and here gear has to do that. The better a thing, the more of its points go
 * where levels would have put them, whatever it is cut for: by how much of an outfit's points stands for the body.
 */
const BODY_POINTS = 45;
export const bodyShare = (strength: number): number => (BODY_POINTS * Math.max(0, clamp(strength) - BASE_LEVEL)) / STEPS / outfitPoints(strength);
/** Of those, how many are health: what warriors, rangers and mages gain by a level. */
export const BODY_HEALTH = { mail: 0.42, leather: 0.62, cloth: 0.55, any: 0.5 } as const;
/** What stands for `(ilvl + 1) * rarity` of the old world wherever armour is worked out. */
export const outfitBulk = (strength: number): number => CRUDE_BULK * (1 + ((BEST_BULK - 1) * (clamp(strength) - BASE_LEVEL)) / STEPS);
/** One percent of crit, haste or guard costs more on somebody who is stronger, as it does with levels: from what it costs at 12 today to what makes the best outfit give as much of it as one of level 19. */
export const onePercentAt = (strength: number): number => Math.max(0.6, 0.912 + (0.85 * (strength - BASE_LEVEL)) / STEPS);
