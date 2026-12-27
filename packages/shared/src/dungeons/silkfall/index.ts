import type { DungeonPiece } from '../list.ts';
import type { DungeonDef } from '../types.ts';
import { PROPS } from './dress.ts';
import { CHECKPOINTS, FLOORS, GATES, MARKS, POOLS, ROOMS } from './layout.ts';
import { SILK_ABILITIES, SILK_AURAS, SILK_ENEMIES } from './people.ts';
import { BOSSES, FIXTURES, HAZARDS, LOOT, PACKS, RULES } from './script.ts';

export const SILKFALL: DungeonDef = {
  id: 'silkfall', name: 'Silkfall', levels: [17, 19], party: [3, 5], site: 'silkfall',
  blurb: 'Please wipe your feet.',
  ending: 'Discharged',
  rooms: ROOMS, floors: FLOORS, gates: GATES, pools: POOLS, props: PROPS, fixtures: FIXTURES, packs: PACKS, traps: [], bosses: BOSSES, hazards: HAZARDS, rules: RULES, marks: MARKS, checkpoints: CHECKPOINTS, loot: LOOT,
};
export const SILK = { def: SILKFALL, enemies: SILK_ENEMIES, abilities: SILK_ABILITIES, auras: SILK_AURAS } satisfies DungeonPiece;
