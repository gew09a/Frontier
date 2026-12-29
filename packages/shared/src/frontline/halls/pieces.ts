import type { DungeonPiece } from '../../dungeons/list.ts';
import { HALLS } from './list.ts';
import { hammerAfter, hammerTheirs } from './hammer.ts';
import { lampAfter, lampTheirs } from './lamp.ts';
import { tallyAfter, tallyTheirs } from './tally.ts';
import { HALL } from './tuning.ts';
import type { HallPieces, HallZone } from './types.ts';

/** What a hall is inside, by the names in its `lives`. */
const INSIDE: Readonly<Record<string, () => DungeonPiece>> = { hall_tally: tallyTheirs, hall_tally_after: tallyAfter, hall_hammer: hammerTheirs, hall_hammer_after: hammerAfter, hall_lamp: lampTheirs, hall_lamp_after: lampAfter };

/** For the list of all dungeons (dungeons/list.ts): both lives of every hall, behind one door. Worked out only where they are played. */
export const hallPieces = (): HallPieces => Object.fromEntries(HALLS.flatMap((h) => h.lives.map((zone, life): [HallZone, DungeonPiece] => {
  const p = INSIDE[zone]?.(); if (!p) throw new Error(`nobody has said what ${zone} is inside`);
  return [zone, { ...p, def: { ...p.def, site: h.lives[0], front: h.front, mild: HALL.mild, ...(life === 0 ? { at: h.at } : {}) } }];
})));
