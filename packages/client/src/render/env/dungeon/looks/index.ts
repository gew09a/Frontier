import { ABBEY_LOOK } from './abbey.ts';
import type { Look } from './types.ts';

/** One line for each dungeon that is a world. (docs/dungeon-looks.md) Whatever is not in here is drawn room by room, as before. */
export const LOOKS: Readonly<Partial<Record<string, Look>>> = { drowned_abbey: ABBEY_LOOK };
export type { Look } from './types.ts';
