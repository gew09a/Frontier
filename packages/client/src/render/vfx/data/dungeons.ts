import { ABBEY_FX } from './abbey.ts';
import { SHAFT_FX } from './griffon_shaft.ts';
import { HEART_FX } from './hollow_heart.ts';
import { GALE_FX } from './stormglass_light.ts';
import { MILL_FX } from './sunken_mill.ts';
import type { AbilityFx } from './types.ts';
import { UNDERCROFT_FX } from './undercroft.ts';

/** How it looks when somebody strikes who lives in a dungeon: a line for each. */
export const DUNGEON_FX: Readonly<Record<string, AbilityFx>> = {
  ...ABBEY_FX,
  ...MILL_FX,
  ...GALE_FX,
  ...HEART_FX,
  ...UNDERCROFT_FX,
  ...SHAFT_FX,
};
