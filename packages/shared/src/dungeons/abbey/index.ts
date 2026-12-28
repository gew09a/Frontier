import type { DungeonPiece } from '../list.ts';
import type { DungeonDef } from '../types.ts';
import { PROPS } from './dress.ts';
import { FOLK } from './folk.ts';
import { CHECKPOINTS, DEEPS, FLOORS, GATES, LANDS, MARKS, POOLS, ROOMS, SHEETS, STRETCHES } from './layout.ts';
import { ABBEY_ABILITIES, ABBEY_AURAS, ABBEY_ENEMIES } from './people.ts';
import { BESIDES, BOSSES, CLOCKS, FIXTURES, GUISE, HAZARDS, LEAVES_US, LOOT, PACKS, RULES, SENSES, TRAPS } from './script.ts';

export const DROWNED_ABBEY: DungeonDef = {
  id: 'drowned_abbey', name: 'The Drowned Abbey', levels: [10, 14], site: 'drowned_abbey',
  blurb: 'The river moved. The Abbot did not.',
  ending: 'The bell hangs still',
  warns: { below: 14, text: 'Cut into the door: from level fourteen. Below it, scratched: I am twelve, how bad can it be. Below that, nothing. Knock again if you still want to go in.' },
  rooms: ROOMS, lands: LANDS, floors: FLOORS, deeps: DEEPS, sheets: SHEETS, stretches: STRETCHES, gates: GATES, pools: POOLS, props: PROPS, clocks: CLOCKS, senses: SENSES, guise: GUISE, besides: BESIDES, ...(LEAVES_US ? { leaves: LEAVES_US } : {}), folk: FOLK, fixtures: FIXTURES, packs: PACKS, traps: TRAPS, bosses: BOSSES, hazards: HAZARDS, rules: RULES, marks: MARKS, checkpoints: CHECKPOINTS, loot: LOOT,
};
export const ABBEY = { def: DROWNED_ABBEY, enemies: ABBEY_ENEMIES, abilities: ABBEY_ABILITIES, auras: ABBEY_AURAS } satisfies DungeonPiece;
