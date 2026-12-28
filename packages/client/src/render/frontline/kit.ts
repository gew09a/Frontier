import type { FrontStructureKind } from '@frontier/shared/frontline';
import type { KitEntry } from '../env/kit/structures.ts';
import { standingWagon } from './wagon.ts';

/** Models that only the second world has, for the kit (env/kit/structures.ts). */
export const FRONT_KIT: Readonly<Record<FrontStructureKind, KitEntry>> = { front_wagon: { variants: 3, build: standingWagon } };
