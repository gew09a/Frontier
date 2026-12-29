import { streetsOf } from './places/streets.ts';
import { nodeOf } from './theatre.ts';
import type { War } from './state.ts';
import type { FrontPlan, NodeId } from './types.ts';

/**
 * What hangs in a gate of theirs: their singers' work, and as long as it hangs whoever commands there stays behind it. It takes several
 * voices to speak it down (gear/chorus.ts), and they do not let one speak in peace. A main place always has one, any other place when it is
 * ready for a siege.
 */
export const WARD = {
  /** So long after it has fallen it is hung again, if the place is still theirs. */ againMs: 60 * 60_000,
  /** They come out at whoever speaks: the first so long after he has begun, then one party after the other, while there is anybody left. */ firstMs: 3500, everyMs: 10_000,
  /** How many at once: so many for one voice, and more for each further player there. */ men: 1.4, perPerson: 0.6, most: 6,
  /** The circle stands so far before the gate. */ outM: 9,
} as const;
export const wardStands = (plan: FrontPlan, w: War, id: NodeId): boolean => { const n = w.nodes[id]; return n.phase === 'enemy' && n.captain === 'hidden' && /* With a foot of ours in the streets nobody hangs it again. */ !n.siege?.won && (n.ready >= 3 || streetsOf(nodeOf(plan, id)) !== null) && w.now - (n.wardDown ?? -Infinity) > WARD.againMs; };
