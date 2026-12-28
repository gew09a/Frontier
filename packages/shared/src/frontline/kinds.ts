import type { Footprint } from '../frontier/layout.ts';

/**
 * What only stands in the second world. Everything else there is built from what the old one has (layouts/).
 * `front_wagon`: four wheels, shafts towards +z; its look says what is on it: 0 nothing, 1 half, 2 all of it, under a sheet.
 */
export type FrontStructureKind = 'front_wagon';
export const FRONT_FOOTPRINTS: Readonly<Record<FrontStructureKind, Footprint>> = { front_wagon: { k: 'box', hx: 1.2, hz: 2.3, h: 1.5 } };
export const WAGON_LOOKS = 3;
