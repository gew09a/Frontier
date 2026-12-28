import type { NodeId } from '../../types.ts';

/** The Far Shore for those who write its quests: its nodes by name, so that their ids stand here and nowhere else. */
export const THRESHOLD: NodeId = 'n0', STAIR: NodeId = 'n1', MEADOW: NodeId = 'n2', BELLOWS: NodeId = 'n3', BOUGH: NodeId = 'n4', BRIDGE: NodeId = 'n5', WINDGATE: NodeId = 'n6', LANTERN: NodeId = 'n7', SEAT: NodeId = 'n8';
/** Which of its countries (world.ts) each lies in. */
export const COUNTRY: Readonly<Partial<Record<NodeId, string>>> = { [THRESHOLD]: 'f_strand', [STAIR]: 'f_strand', [MEADOW]: 'f_longgrass', [BELLOWS]: 'f_bellows', [BOUGH]: 'f_underbough', [BRIDGE]: 'f_longgrass', [WINDGATE]: 'f_shoulder', [LANTERN]: 'f_shoulder', [SEAT]: 'f_seat' };
