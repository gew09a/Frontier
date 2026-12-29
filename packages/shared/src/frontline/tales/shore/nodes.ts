import { nodeId, type NodeId } from '../../types.ts';
import type { SpotRow } from '../book.ts';

/** The Far Shore for those who write its quests: its nodes by name, so that their ids stand here and nowhere else. */
const at = (n: number): NodeId => nodeId('shore', n);
export const THRESHOLD = at(0), STAIR = at(1), MEADOW = at(2), BELLOWS = at(3), BOUGH = at(4), BRIDGE = at(5), WINDGATE = at(6), LANTERN = at(7), SEAT = at(8), TEETH = at(9), PITS = at(10), DRUMS = at(11), STEPS = at(12), DEAF = at(13);
/** Which of its countries (world.ts) each lies in. */
export const COUNTRY: Readonly<Partial<Record<NodeId, string>>> = { [THRESHOLD]: 'f_strand', [STAIR]: 'f_strand', [MEADOW]: 'f_longgrass', [BELLOWS]: 'f_bellows', [BOUGH]: 'f_underbough', [BRIDGE]: 'f_longgrass', [WINDGATE]: 'f_shoulder', [LANTERN]: 'f_shoulder', [SEAT]: 'f_seat', [TEETH]: 'f_teeth', [PITS]: 'f_fen', [DRUMS]: 'f_drums', [STEPS]: 'f_steps', [DEAF]: 'f_falls' };
/** The way out of it, behind the chair. */
export const NEXT_LAND = nodeId('larder', 0);
/** Places of the wild that somebody asks about by name (lands/shore.ts). */
export const CACHE = 'w_cache', WARGATE = 'w_rift_strand';

/** Round the portal: a hill from which one sees the smoke of all three places that lie next, and the outermost lamp of the camp (server/test/frontTales.test.ts goes and looks). */
export const HILL = '_hill', LAMP = { x: -2094, z: 640 } as const;
export const SPOTS: readonly SpotRow[] = [
  { node: THRESHOLD, part: HILL, name: 'The Bare Rise', blurb: 'Nothing on it but wind, and everything there is to be seen from it.', x: -1833, z: 434, r: 16 },
  { node: THRESHOLD, part: '_lamp', name: 'The Outermost Lamp', blurb: 'It goes out. Rufus says it is the wind.', ...LAMP, r: 10 },
  { node: THRESHOLD, part: '_round', name: 'Round the Portal', blurb: 'As far as one would go to look for a goat.', x: -2010, z: 560, r: 340 },
];
/** Where three of theirs sit and look down at us: north, east and south. Everybody gets there on foot (client/test/front-way.test.ts), and nobody else sits beside them. */
export const COUNTERS: readonly { readonly x: number; readonly z: number }[] = [{ x: -2071, z: 248 }, { x: -1759, z: 344 }, { x: -2263, z: 884 }];
