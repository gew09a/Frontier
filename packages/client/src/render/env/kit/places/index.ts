import type { PlaceStructureKind } from '@frontier/shared';
import type { KitEntry } from '../structures.ts';
import { ABBEY } from './abbey.ts';
import { DESERT } from './desert.ts';
import { ELDER } from './elder.ts';
import { JUNGLE } from './jungle.ts';
import { NORTH } from './north.ts';
import { RIDERS } from './riders.ts';
import { WATERSIDE } from './water.ts';

/** What the peoples of the continent have built. One file for each of them. */
export const PLACE_KIT: Readonly<Record<PlaceStructureKind, KitEntry>> = { ...ABBEY, ...DESERT, ...NORTH, ...RIDERS, ...WATERSIDE, ...JUNGLE, ...ELDER };
