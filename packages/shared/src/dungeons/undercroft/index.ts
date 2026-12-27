import type { DungeonPiece } from '../list.ts';
import type { DungeonDef } from '../types.ts';
import { PROPS } from './dress.ts';
import { CHECKPOINTS, FLOORS, GATES, MARKS, PANS, POOLS, ROOMS, TURNS } from './layout.ts';
import { UNDERCROFT_ABILITIES, UNDERCROFT_AURAS, UNDERCROFT_ENEMIES } from './people.ts';
import { BOSSES, FIXTURES, HAZARDS, LOOT, PACKS, RULES, TRAPS } from './script.ts';

export const OLD_UNDERCROFT: DungeonDef = {
  id: 'undercroft', name: 'The Old Undercroft', levels: [21, 24], party: [1, 5], site: 'undercroft',
  blurb: 'The Society meets below. You would remember, if you were a member.',
  ending: 'Somebody up there is lighting a window',
  rooms: ROOMS, floors: FLOORS, gates: GATES, pools: POOLS, turns: TURNS, pans: PANS, props: PROPS, fixtures: FIXTURES, packs: PACKS, traps: TRAPS, bosses: BOSSES, hazards: HAZARDS, rules: RULES, marks: MARKS, checkpoints: CHECKPOINTS, loot: LOOT,
};
export const UNDERCROFT = { def: OLD_UNDERCROFT, enemies: UNDERCROFT_ENEMIES, abilities: UNDERCROFT_ABILITIES, auras: UNDERCROFT_AURAS } satisfies DungeonPiece;
