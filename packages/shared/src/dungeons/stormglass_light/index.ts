import type { DungeonPiece } from '../list.ts';
import type { DungeonDef } from '../types.ts';
import { PROPS } from './dress.ts';
import { CHECKPOINTS, FLOORS, GATES, MARKS, POOLS, ROOMS } from './layout.ts';
import { GALE_ABILITIES, GALE_AURAS, GALE_ENEMIES } from './people.ts';
import { BOSSES, FIXTURES, HAZARDS, LOOT, PACKS, RULES } from './script.ts';

export const STORMGLASS_LIGHT: DungeonDef = {
  id: 'stormglass_light', name: 'The Stormglass Light', levels: [20, 22], party: [1, 1], site: 'stormglass_light',
  blurb: 'Mind the bottles.',
  ending: 'Out to sea',
  rooms: ROOMS, floors: FLOORS, gates: GATES, pools: POOLS, props: PROPS, fixtures: FIXTURES, packs: PACKS, traps: [], bosses: BOSSES, hazards: HAZARDS, rules: RULES, marks: MARKS, checkpoints: CHECKPOINTS, loot: LOOT,
};
export const GALE = { def: STORMGLASS_LIGHT, enemies: GALE_ENEMIES, abilities: GALE_ABILITIES, auras: GALE_AURAS } satisfies DungeonPiece;
