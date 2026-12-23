import type { RegionContent } from './author.ts';
import { AMBERVELDT } from './regions/amberveldt/index.ts';
import { CINDERLANDS } from './regions/cinderlands/index.ts';
import { DAWNREACH } from './regions/dawnreach/index.ts';
import { ELDERWOOD } from './regions/elderwood/index.ts';
import { FROSTMERE } from './regions/frostmere/index.ts';
import { GLOAMWOOD } from './regions/gloamwood/index.ts';
import { HIGHMARCH } from './regions/highmarch/index.ts';
import { HOLLOWDOWN } from './regions/hollowdown/index.ts';
import { JADEWATER } from './regions/jadewater/index.ts';
import { PALEWASTE } from './regions/palewaste/index.ts';
import { RIVEN } from './regions/riven/index.ts';
import { SALLOWFEN } from './regions/sallowfen/index.ts';
import { SKERROW } from './regions/skerrow/index.ts';
import { STORMCROWN } from './regions/stormcrown/index.ts';
import { SUNSCAR } from './regions/sunscar/index.ts';
import { WYRMSPINE } from './regions/wyrmspine/index.ts';

/** Every region that is written so far. A new one: its folder under regions/, an import, and one line here, in the order of levels. */
export const BOOKS: readonly RegionContent[] = [
  HOLLOWDOWN,
  SALLOWFEN,
  ELDERWOOD,
  SKERROW,
  DAWNREACH,
  HIGHMARCH,
  AMBERVELDT,
  JADEWATER,
  SUNSCAR,
  FROSTMERE,
  GLOAMWOOD,
  PALEWASTE,
  CINDERLANDS,
  STORMCROWN,
  WYRMSPINE,
  RIVEN,
];
export const bookOf = (region: string | null): RegionContent | undefined => BOOKS.find((b) => b.id === region);
