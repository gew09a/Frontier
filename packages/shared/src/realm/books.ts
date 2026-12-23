import type { RegionContent } from './author.ts';
import { ELDERWOOD } from './regions/elderwood/index.ts';
import { GLOAMWOOD } from './regions/gloamwood/index.ts';
import { HIGHMARCH } from './regions/highmarch/index.ts';
import { HOLLOWDOWN } from './regions/hollowdown/index.ts';
import { SALLOWFEN } from './regions/sallowfen/index.ts';
import { STORMCROWN } from './regions/stormcrown/index.ts';

/** Every region that is written so far. A new one: its folder under regions/, an import, and one line here, in the order of levels.
 * Skerrow has its folder but no line yet: it is still being written. */
export const BOOKS: readonly RegionContent[] = [
  HOLLOWDOWN,
  SALLOWFEN,
  ELDERWOOD,
  HIGHMARCH,
  GLOAMWOOD,
  STORMCROWN,
];
export const bookOf = (region: string | null): RegionContent | undefined => BOOKS.find((b) => b.id === region);
