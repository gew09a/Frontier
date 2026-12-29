import { nodeId, type NodeId } from '../../types.ts';

/** The Far Shore for those who write its quests: its nodes by name, so that their ids stand here and nowhere else. */
const at = (n: number): NodeId => nodeId('shore', n);
export const THRESHOLD = at(0), STAIR = at(1), MEADOW = at(2), BELLOWS = at(3), BOUGH = at(4), BRIDGE = at(5), WINDGATE = at(6), LANTERN = at(7), SEAT = at(8);
/** Which of its countries (world.ts) each lies in. */
export const COUNTRY: Readonly<Partial<Record<NodeId, string>>> = { [THRESHOLD]: 'f_strand', [STAIR]: 'f_strand', [MEADOW]: 'f_longgrass', [BELLOWS]: 'f_bellows', [BOUGH]: 'f_underbough', [BRIDGE]: 'f_longgrass', [WINDGATE]: 'f_shoulder', [LANTERN]: 'f_shoulder', [SEAT]: 'f_seat' };
/** The way out of it, behind the chair. */
export const NEXT_LAND = nodeId('larder', 0);
/** Places of the wild that somebody asks about by name (lands/shore.ts). */
export const CACHE = 'w_cache', WARGATE = 'w_rift_strand';
