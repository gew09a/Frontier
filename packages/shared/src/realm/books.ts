import type { RegionContent } from './author.ts';
import { HOLLOWDOWN } from './regions/hollowdown/index.ts';
import { SALLOWFEN } from './regions/sallowfen/index.ts';
import { SKERROW } from './regions/skerrow/index.ts';

/** Every region that is written so far. A new one: its folder under regions/, and one line here. */
export const BOOKS: readonly RegionContent[] = [HOLLOWDOWN, SALLOWFEN, SKERROW];
export const bookOf = (region: string | null): RegionContent | undefined => BOOKS.find((b) => b.id === region);
