import type { DungeonDef } from '../types.ts';
import { PROPS } from './dress.ts';
import { CHECKPOINTS, FLOORS, GATES, MARKS, POOLS, ROOMS } from './layout.ts';
import { BOSSES, FIXTURES, HAZARDS, LOOT, PACKS, RULES, TRAPS } from './script.ts';

export const DROWNED_ABBEY: DungeonDef = {
  id: 'drowned_abbey', name: 'The Drowned Abbey', levels: [10, 14], site: 'drowned_abbey',
  blurb: 'The river moved. The Abbot did not.',
  ending: 'The bell hangs still',
  rooms: ROOMS, floors: FLOORS, gates: GATES, pools: POOLS, props: PROPS, fixtures: FIXTURES, packs: PACKS, traps: TRAPS, bosses: BOSSES, hazards: HAZARDS, rules: RULES, marks: MARKS, checkpoints: CHECKPOINTS, loot: LOOT,
};
