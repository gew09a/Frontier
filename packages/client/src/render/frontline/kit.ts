import type { FrontStructureKind } from '@frontier/shared/frontline';
import type { KitEntry } from '../env/kit/structures.ts';
import { drum } from './drumKit.ts';
import { fieldBarricade, fieldCart, fieldGate, fieldHalfPalisade, fieldLookout, fieldPalisade, fieldStakes, fieldStumps } from './fieldKit.ts';
import { oldBridgehead, oldGate, oldShutGate, oldTower, oldWall, oldWatchtower } from './oldKit.ts';
import { portalFrame } from './portalKit.ts';
import { altar, burntStandard, cages, firetower, greatDrum, hanging, loneTusk, maskPost, shackles, spikes, standard, streamers, torch, tuskGate } from './empireKit.ts';
import { abatis, bank, baskets, deck, flag, forge, gate as ourGate, kitchen, litters, pale, sackWall, spikes as ourSpikes, stores, tent, toppled, tower as ourTower } from './oursKit.ts';
import { fireOf, mountain } from './templeKit.ts';
import { fence, furnace, greathall, hall, mast, maw, painted, perch, rampart, rowhouse, seat, stakes, stretcher, towerhouse } from './nativeKit.ts';
import { bell, house, names, pen, wall as firstWall } from './refugeHouse.ts';
import { halfTent, kitchen as commonKitchen, saved, sawpit, tent as wornTent } from './refugeKit.ts';
import { standingWagon } from './wagon.ts';
import { wargate } from './wargateKit.ts';

/** Models that only the second world has, for the kit (env/kit/structures.ts). */
export const FRONT_KIT: Readonly<Record<FrontStructureKind, KitEntry>> = { front_wagon: { variants: 3, build: standingWagon }, front_portal: { variants: 1, build: portalFrame }, front_drum: { variants: 3, build: drum },
  vhar_hall: { variants: 3, build: hall, plume: () => ({ at: [0, 7.4, -1], size: 0.55, soot: 0.3 }) }, vhar_mast: { variants: 3, build: mast }, vhar_post: { variants: 4, build: painted }, vhar_fence: { variants: 3, build: fence }, vhar_hide: { variants: 2, build: stretcher }, vhar_furnace: { variants: 1, build: furnace, plume: () => ({ at: [-1.5, 6, -0.7], size: 0.9, soot: 0.85 }) },
  vhar_wall: { variants: 3, build: rampart }, vhar_gate: { variants: 1, build: maw }, vhar_tower: { variants: 2, build: perch, plume: () => ({ at: [0, 13, 0], size: 0.4, soot: 0.7 }) }, vhar_seat: { variants: 2, build: seat, plume: () => ({ at: [0, 18, 0], size: 1.2, soot: 0.6 }) },
  vhar_loft: { variants: 3, build: towerhouse, plume: () => ({ at: [0, 12, 0], size: 0.5, soot: 0.35 }) }, vhar_row: { variants: 3, build: rowhouse, plume: (v) => ({ at: [v * 2.6 - 2.6, 8.3, 0], size: 0.55, soot: 0.3 }) }, vhar_great: { variants: 3, build: greathall, plume: () => ({ at: [0, 14.2, 0], size: 1, soot: 0.4 }) }, vhar_stakes: { variants: 2, build: stakes },
  // The smoke over it is what one sees first: pale, because half of it is chalk.
  vhar_wargate: { variants: 1, build: (_v, d) => wargate(0, d), plume: () => ({ at: [0, 5.4, 0], size: 0.9, soot: 0.22 }) }, vhar_wargate_high: { variants: 1, build: (_v, d) => wargate(1, d), plume: () => ({ at: [0, 8, 0], size: 1.35, soot: 0.26 }) }, vhar_wargate_great: { variants: 1, build: (_v, d) => wargate(2, d), plume: () => ({ at: [0, 11.2, 0], size: 1.9, soot: 0.3 }) },
  // What says whose land it is: over their own houses and over other people's walls. What the art team has a model for is played by that: one row each in artKit.ts.
  vhar_banner: { variants: 3, build: standard }, vhar_burnt_banner: { variants: 2, build: burntStandard }, vhar_hanging: { variants: 4, build: hanging }, vhar_torch: { variants: 2, build: torch }, vhar_mask: { variants: 4, build: maskPost }, vhar_shackles: { variants: 2, build: shackles }, vhar_streamers: { variants: 2, build: streamers }, vhar_cages: { variants: 2, build: cages }, vhar_tusk: { variants: 2, build: loneTusk }, vhar_altar: { variants: 2, build: altar }, vhar_spikes: { variants: 3, build: spikes }, vhar_drum: { variants: 1, build: greatDrum },
  vhar_tusk_gate: { variants: 1, build: (_v, d) => tuskGate(0, d) }, vhar_great_tusk_gate: { variants: 1, build: (_v, d) => tuskGate(1, d) }, vhar_firetower: { variants: 2, build: firetower, plume: () => ({ at: [0, 13.4, 0], size: 0.9, soot: 0.8 }) },
  vhar_pyre: { variants: 1, build: (_v, d) => mountain('vhar_pyre', false, d), plume: () => ({ at: [0, fireOf('vhar_pyre')[1] + 1.4, fireOf('vhar_pyre')[2]], size: 1.5, soot: 0.85, tall: 2 }) }, vhar_pyre_cold: { variants: 1, build: (_v, d) => mountain('vhar_pyre', true, d) },
  vhar_temple: { variants: 1, build: (_v, d) => mountain('vhar_temple', false, d), plume: () => ({ at: [0, fireOf('vhar_temple')[1] + 5, fireOf('vhar_temple')[2]], size: 3.4, soot: 0.95, tall: 2.6 }) }, vhar_temple_cold: { variants: 1, build: (_v, d) => mountain('vhar_temple', true, d) },
  // Stone that has always stood there, and timber that has not: the two are never to be taken for each other.
  old_wall: { variants: 4, build: oldWall }, old_tower: { variants: 2, build: oldTower }, old_watchtower: { variants: 1, build: oldWatchtower, plume: () => ({ at: [0, 14, 0], size: 0.5, soot: 0.6 }) }, old_gate: { variants: 1, build: oldGate }, old_shut_gate: { variants: 1, build: oldShutGate }, old_bridgehead: { variants: 1, build: oldBridgehead },
  field_palisade: { variants: 3, build: fieldPalisade }, field_half_palisade: { variants: 2, build: fieldHalfPalisade }, field_gate: { variants: 1, build: fieldGate }, field_lookout: { variants: 2, build: fieldLookout }, field_stakes: { variants: 2, build: fieldStakes }, field_barricade: { variants: 2, build: fieldBarricade }, field_cart: { variants: 2, build: fieldCart }, field_stumps: { variants: 3, build: fieldStumps },
  // Our own line: whatever there was, dragged across and dug in.
  ours_bank: { variants: 3, build: bank }, ours_baskets: { variants: 2, build: baskets }, ours_wagon: { variants: 2, build: toppled }, ours_abatis: { variants: 3, build: abatis }, ours_pale: { variants: 3, build: pale }, ours_sacks: { variants: 2, build: sackWall }, ours_stores: { variants: 2, build: stores }, ours_spikes: { variants: 2, build: ourSpikes },
  ours_deck: { variants: 3, build: deck }, ours_tower: { variants: 2, build: ourTower }, ours_gate: { variants: 1, build: ourGate }, ours_tent: { variants: 3, build: tent }, ours_banner: { variants: 2, build: flag }, ours_litters: { variants: 1, build: litters }, ours_forge: { variants: 1, build: forge, plume: () => ({ at: [-0.85, 1.1, -0.45], size: 0.3, soot: 0.5 }) }, ours_kitchen: { variants: 1, build: kitchen, plume: () => ({ at: [0, 1.4, 0], size: 0.26, soot: 0.15 }) },
  // A people that has fled, putting itself up.
  refuge_tent: { variants: 4, build: wornTent }, refuge_half_tent: { variants: 2, build: halfTent }, refuge_house_1: { variants: 3, build: (v, d) => house(1, v, d) }, refuge_house_2: { variants: 3, build: (v, d) => house(2, v, d) }, refuge_house_3: { variants: 3, build: (v, d) => house(3, v, d) },
  refuge_house_4: { variants: 3, build: (v, d) => house(4, v, d), plume: (v) => ({ at: [(v % 2 ? -1 : 1) * [3.1, 2.9, 3.4][v % 3]!, 4.1, -0.1], size: 0.4, soot: 0.35 }) }, refuge_wall: { variants: 2, build: firstWall }, refuge_saw: { variants: 1, build: sawpit }, refuge_kitchen: { variants: 1, build: commonKitchen, plume: () => ({ at: [-0.4, 2.3, -1.6], size: 0.6, soot: 0.4 }) },
  refuge_saved: { variants: 4, build: saved }, refuge_bell: { variants: 1, build: bell }, refuge_names: { variants: 1, build: names }, refuge_pen: { variants: 1, build: pen },
};
