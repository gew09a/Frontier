import type { DungeonPiece } from '../list.ts';
import type { DungeonDef } from '../types.ts';
import { PROPS } from './dress.ts';
import { CHECKPOINTS, FLOORS, GATES, MARKS, POOLS, ROOMS, TURNS } from './layout.ts';
import { WRECK_ABILITIES, WRECK_AURAS, WRECK_ENEMIES } from './people.ts';
import { BOSSES, FIXTURES, HAZARDS, LOOT, PACKS, RULES, TRAPS } from './script.ts';

export const WRECKERS_DEEP: DungeonDef = {
  id: 'wreckers_deep', name: 'Wreckers\' Deep', levels: [18, 20], party: [1, 5], site: 'wreckers_deep',
  blurb: 'The draught smells of tar.',
  ending: 'All off',
  rooms: ROOMS, floors: FLOORS, gates: GATES, pools: POOLS, turns: TURNS, props: PROPS, fixtures: FIXTURES, packs: PACKS, traps: TRAPS, bosses: BOSSES, hazards: HAZARDS, rules: RULES, marks: MARKS, checkpoints: CHECKPOINTS, loot: LOOT,
};
export const WRECK = { def: WRECKERS_DEEP, enemies: WRECK_ENEMIES, abilities: WRECK_ABILITIES, auras: WRECK_AURAS } satisfies DungeonPiece;
