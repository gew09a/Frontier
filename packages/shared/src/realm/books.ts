import type { RegionContent } from './author.ts';
import { DAWNREACH } from './regions/dawnreach/index.ts';
import { HOLLOWDOWN } from './regions/hollowdown/index.ts';

/** Every region that is written so far. A new one: its folder under regions/, and one line here. */
export const BOOKS: readonly RegionContent[] = [HOLLOWDOWN, DAWNREACH];
export const bookOf = (region: string | null): RegionContent | undefined => BOOKS.find((b) => b.id === region);
