import type { FindStructureKind } from '@frontier/shared';
import type { Detail } from '../../../kit/carpentry.ts';
import type { Prop } from '../../../kit/prop.ts';
import type { KitEntry } from '../../../kit/structures.ts';
import { LOOKS } from './dress.ts';
import { fruit, herb, hive, ore, rod } from './growing.ts';
import { winch } from './winch.ts';
import { boatRibs, cairn, cloak, dugout, goat, greatBones, hostWagon, lookout, pennant, raft, snare, spill, strongbox, trapdoor } from './left.ts';
import { alarmBell, askingStone, basin, bottle, carved, diceTable, idol, loneGrave, mound, nest, notice, page, ribbonTree, shrine } from './spoken.ts';

/** Models of what stands at finds. Those that differ from country to country have one look for each (dress.ts). */
const of = (variants: number, build: (v: number, d: Detail) => Prop): KitEntry => ({ variants, build });
export const FIND_KIT: Readonly<Record<FindStructureKind, KitEntry>> = {
  f_cairn: of(LOOKS, cairn), f_pennant: of(4, pennant), f_wagon: of(2, hostWagon), f_spill: of(3, spill), f_ribs: of(3, boatRibs), f_cloak: of(1, cloak), f_trapdoor: of(1, trapdoor), f_strongbox: of(2, strongbox), f_dugout: of(4, dugout), f_lookout: of(2, lookout), f_raft: of(4, raft),
  f_page: of(3, page), f_carved: of(LOOKS, carved), f_grave: of(LOOKS, loneGrave), f_bottle: of(3, bottle), f_notice: of(3, notice), f_shrine: of(LOOKS, shrine), f_basin: of(4, basin), f_ribbons: of(3, ribbonTree), f_idol: of(LOOKS, idol), f_asking: of(LOOKS, askingStone), f_bell: of(1, alarmBell), f_snare: of(1, snare), f_hive: of(1, hive), f_nest: of(3, nest), f_mound: of(LOOKS, mound),
  f_herb: of(6, herb), f_ore: of(6, ore), f_fruit: of(5, fruit), f_rod: of(3, rod), f_goat: of(3, goat), f_bones: of(3, greatBones), f_dice: of(1, diceTable), f_winch: of(2, winch),
};
