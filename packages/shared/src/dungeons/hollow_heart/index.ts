import type { DungeonPiece } from '../list.ts';
import type { DungeonDef } from '../types.ts';
import { PROPS } from './dress.ts';
import { CHECKPOINTS, FLOORS, GATES, MARKS, POOLS, ROOMS, TURNS } from './layout.ts';
import { HEART_ABILITIES, HEART_AURAS, HEART_ENEMIES } from './people.ts';
import { BOSSES, FIXTURES, HAZARDS, LOOT, PACKS, RULES, TRAPS } from './script.ts';

export const HOLLOW_HEART: DungeonDef = {
  id: 'hollow_heart', name: 'The Hollow Heart', levels: [19, 20], party: [1, 5], site: 'hollow_heart',
  blurb: 'It was not hollow four years ago.',
  ending: 'There is a very small light on the floor',
  rooms: ROOMS, floors: FLOORS, gates: GATES, pools: POOLS, turns: TURNS, props: PROPS, fixtures: FIXTURES, packs: PACKS, traps: TRAPS, bosses: BOSSES, hazards: HAZARDS, rules: RULES, marks: MARKS, checkpoints: CHECKPOINTS, loot: LOOT,
};
export const HEART = { def: HOLLOW_HEART, enemies: HEART_ENEMIES, abilities: HEART_ABILITIES, auras: HEART_AURAS } satisfies DungeonPiece;
