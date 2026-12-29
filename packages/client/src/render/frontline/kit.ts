import type { FrontStructureKind } from '@frontier/shared/frontline';
import type { KitEntry } from '../env/kit/structures.ts';
import { drum } from './drumKit.ts';
import { portalFrame } from './portalKit.ts';
import { fence, furnace, greathall, hall, mast, maw, painted, perch, rampart, rowhouse, seat, stakes, stretcher, towerhouse } from './nativeKit.ts';
import { standingWagon } from './wagon.ts';
import { wargate } from './wargateKit.ts';

/** Models that only the second world has, for the kit (env/kit/structures.ts). */
export const FRONT_KIT: Readonly<Record<FrontStructureKind, KitEntry>> = { front_wagon: { variants: 3, build: standingWagon }, front_portal: { variants: 1, build: portalFrame }, front_drum: { variants: 3, build: drum },
  vhar_hall: { variants: 3, build: hall, plume: () => ({ at: [0, 7.4, -1], size: 0.55, soot: 0.3 }) }, vhar_mast: { variants: 3, build: mast }, vhar_post: { variants: 4, build: painted }, vhar_fence: { variants: 3, build: fence }, vhar_hide: { variants: 2, build: stretcher }, vhar_furnace: { variants: 1, build: furnace, plume: () => ({ at: [-1.5, 6, -0.7], size: 0.9, soot: 0.85 }) },
  vhar_wall: { variants: 3, build: rampart }, vhar_gate: { variants: 1, build: maw }, vhar_tower: { variants: 2, build: perch, plume: () => ({ at: [0, 13, 0], size: 0.4, soot: 0.7 }) }, vhar_seat: { variants: 2, build: seat, plume: () => ({ at: [0, 18, 0], size: 1.2, soot: 0.6 }) },
  vhar_loft: { variants: 3, build: towerhouse, plume: () => ({ at: [0, 12, 0], size: 0.5, soot: 0.35 }) }, vhar_row: { variants: 3, build: rowhouse, plume: (v) => ({ at: [v * 2.6 - 2.6, 8.3, 0], size: 0.55, soot: 0.3 }) }, vhar_great: { variants: 3, build: greathall, plume: () => ({ at: [0, 14.2, 0], size: 1, soot: 0.4 }) }, vhar_stakes: { variants: 2, build: stakes },
  // The smoke over it is what one sees first: pale, because half of it is chalk.
  vhar_wargate: { variants: 1, build: (_v, d) => wargate(0, d), plume: () => ({ at: [0, 5.4, 0], size: 0.9, soot: 0.22 }) }, vhar_wargate_high: { variants: 1, build: (_v, d) => wargate(1, d), plume: () => ({ at: [0, 8, 0], size: 1.35, soot: 0.26 }) }, vhar_wargate_great: { variants: 1, build: (_v, d) => wargate(2, d), plume: () => ({ at: [0, 11.2, 0], size: 1.9, soot: 0.3 }) },
};
