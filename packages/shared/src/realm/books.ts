import type { RegionContent } from './author.ts';
import { ELDERWOOD } from './regions/elderwood/index.ts';
import { GLOAMWOOD } from './regions/gloamwood/index.ts';
import { HOLLOWDOWN } from './regions/hollowdown/index.ts';

/** Every region that is written so far. A new one: its folder under regions/, and one line here. */
export const BOOKS: readonly RegionContent[] = [HOLLOWDOWN, ELDERWOOD, GLOAMWOOD];
export const bookOf = (region: string | null): RegionContent | undefined => BOOKS.find((b) => b.id === region);
