import { nodeId, type NodeId } from '../../types.ts';

/** The Larder for those who write its quests: its nodes by name, so that their ids stand here and nowhere else. */
const at = (n: number): NodeId => nodeId('larder', n);
export const CUTTING = at(0), MILL = at(1), GREEN = at(2), WEIR = at(3), TABLE = at(4);
/** Where one comes from, and who has the say there. */
export const SEAT = nodeId('shore', 8), SENDS = 'shore:steward8';
export const COUNTRY = 'f_larder';
