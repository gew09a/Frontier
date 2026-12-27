import type { DungeonPiece } from '../list.ts';
import type { DungeonDef } from '../types.ts';
import { PROPS } from './dress.ts';
import { CHECKPOINTS, FLOORS, GATES, LIFTS, MARKS, POOLS, ROOMS, VENTS } from './layout.ts';
import { SHAFT_ABILITIES, SHAFT_AURAS, SHAFT_ENEMIES } from './people.ts';
import { BOSSES, FIXTURES, HAZARDS, LOOT, PACKS, RULES, TRAPS } from './script.ts';

export const NUMBER_NINE: DungeonDef = {
  id: 'griffon_shaft', name: 'Griffon Shaft', levels: [24, 25], party: [1, 5], site: 'griffon_shaft',
  blurb: 'Number Nine. The wheel is turning, and there is nobody at it.',
  ending: 'Forty families can go back to work on Monday',
  rooms: ROOMS, floors: FLOORS, gates: GATES, pools: POOLS, lifts: LIFTS, vents: VENTS, props: PROPS, fixtures: FIXTURES, packs: PACKS, traps: TRAPS, bosses: BOSSES, hazards: HAZARDS, rules: RULES, marks: MARKS, checkpoints: CHECKPOINTS, loot: LOOT,
};
export const SHAFT = { def: NUMBER_NINE, enemies: SHAFT_ENEMIES, abilities: SHAFT_ABILITIES, auras: SHAFT_AURAS } satisfies DungeonPiece;
