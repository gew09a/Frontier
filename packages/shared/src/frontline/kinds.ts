import type { Footprint } from '../frontier/layout.ts';

/**
 * What only stands in the second world. Everything else there is built from what the old one has (layouts/).
 * `front_wagon`: four wheels, shafts towards +z; its look says what is on it: 0 nothing, 1 half, 2 all of it, under a sheet.
 * `front_portal`: what holds the portal open, and what came through with it; the wound itself draws itself (client render/frontline/portal.ts).
 */
export type FrontStructureKind = 'front_wagon' | 'front_portal';
export const FRONT_FOOTPRINTS: Readonly<Record<FrontStructureKind, Footprint>> = { front_wagon: { k: 'box', hx: 1.2, hz: 2.3, h: 1.5 }, front_portal: { k: 'gate', open: 4.3, hx: 7.6, hz: 1.5, h: 9 } };
export const WAGON_LOOKS = 3;
