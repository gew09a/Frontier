import { nodeId, type NodeId } from '../../types.ts';
import type { SpotRow } from '../book.ts';
import { EARLY, HUSHED } from '../../outposts/hushed.ts';

/** The Far Shore for those who write its quests: its nodes by name, so that their ids stand here and nowhere else. */
const at = (n: number): NodeId => nodeId('shore', n);
export const THRESHOLD = at(0), STAIR = at(1), MEADOW = at(2), BELLOWS = at(3), BOUGH = at(4), BRIDGE = at(5), WINDGATE = at(6), LANTERN = at(7), SEAT = at(8), TEETH = at(9), PITS = at(10), DRUMS = at(11), STEPS = at(12), DEAF = at(13);
/** Which of its countries (world.ts) each lies in. */
export const COUNTRY: Readonly<Partial<Record<NodeId, string>>> = { [THRESHOLD]: 'f_strand', [STAIR]: 'f_underbough', [MEADOW]: 'f_longgrass', [BELLOWS]: 'f_longgrass', [BOUGH]: 'f_longgrass', [BRIDGE]: 'f_longgrass', [WINDGATE]: 'f_shoulder', [LANTERN]: 'f_fen', [SEAT]: 'f_longgrass', [TEETH]: 'f_strand', [PITS]: 'f_underbough', [DRUMS]: 'f_underbough', [STEPS]: 'f_fen', [DEAF]: 'f_longgrass' };
/** The way out of it, behind the chair. */
export const NEXT_LAND = nodeId('larder', 0);
/** Places of the wild that somebody asks about by name (lands/shore.ts). */
export const CACHE = 'w_cache', WARGATE = 'w_rift_strand';

/** Round the portal: a hill from which one sees the smoke of all three places that lie next, and the outermost lamp of the camp (server/test/frontTales.test.ts goes and looks). */
export const HILL = '_hill', LAMP = { x: -290, z: -680 } as const;
export const SPOTS: readonly SpotRow[] = [
  { node: THRESHOLD, part: HILL, name: 'Lookout Hill', blurb: 'A bare hill with a clear view of the land around the camp.', x: -130, z: -530, r: 14 },
  { node: THRESHOLD, part: '_lamp', name: 'The Shore Lamp', blurb: 'The last lamp of the camp, down by the water.', ...LAMP, r: 10 },
  { node: THRESHOLD, part: '_round', name: 'Around Portal Camp', blurb: 'The land around Portal Camp.', x: -90, z: -930, r: 430 },
];
/** Where three of theirs sit and look down at us, west, south and east, on high ground outside our line (../../haunts/theirs.ts says how far). Everybody gets there on foot (client/test/front-way.test.ts), and nobody else sits beside them. */
export const COUNTERS: readonly { readonly x: number; readonly z: number }[] = [{ x: -542, z: -1048 }, { x: -102, z: -404 }, { x: 342, z: -1034 }];
// None of the front's fires sits beside these as long as nobody fights there (outposts/hushed.ts): nor at the sawmill and along the road to it, nor at the iron diggings.
HUSHED.push(LAMP, ...SPOTS.filter((s) => s.part === HILL), ...COUNTERS, { x: 428, z: -790, r: 115 }, { x: 310, z: -712 }, { x: -38, z: -340, r: 92 });
// Whoever is there on his first evening is not behind anybody's line, whatever the net says of that ground.
EARLY.push({ x: 428, z: -790, r: 110 }, { x: -38, z: -340, r: 100 }, { x: -672, z: -950, r: 100 }, ...COUNTERS.map((c) => ({ ...c, r: 60 })));
