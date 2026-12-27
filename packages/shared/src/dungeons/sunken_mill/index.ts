import type { DungeonPiece } from '../list.ts';
import type { DungeonDef } from '../types.ts';
import { PROPS } from './dress.ts';
import { CHECKPOINTS, FLOORS, GATES, MARKS, POOLS, ROOMS } from './layout.ts';
import { MILL_ABILITIES, MILL_AURAS, MILL_ENEMIES } from './people.ts';
import { BOSSES, FIXTURES, HAZARDS, LOOT, PACKS, RULES, TRAPS } from './script.ts';

export const SUNKEN_MILL: DungeonDef = {
  id: 'sunken_mill', name: 'The Sunken Mill', levels: [15, 17], site: 'sunken_mill',
  blurb: 'What nobody asks after in a year and a day.',
  ending: 'The stones stand still',
  rooms: ROOMS, floors: FLOORS, gates: GATES, pools: POOLS, props: PROPS, fixtures: FIXTURES, packs: PACKS, traps: TRAPS, bosses: BOSSES, hazards: HAZARDS, rules: RULES, marks: MARKS, checkpoints: CHECKPOINTS, loot: LOOT,
};
export const MILL = { def: SUNKEN_MILL, enemies: MILL_ENEMIES, abilities: MILL_ABILITIES, auras: MILL_AURAS } satisfies DungeonPiece;
