import type { TreeId } from '../talents/types.ts';

/**
 * What a kind of fighter is worth against people, beyond what its abilities say: its blows do this much more, and blows of people
 * do that much less to it. Only among people: against enemies nothing changes, in no world. An ability that is wrong in itself is
 * to be put right where it stands; this is for what is fair against enemies and not against a person (a shield, for one).
 * Measured by tests/bots/proving/duels.ts; what was found is in docs/guests/classes.md.
 */
export const EDGE: Readonly<Record<TreeId, number>> = {
  bulwark: 0.91, red_harvest: 1.02, stormblood: 1.01,
  cinderwright: 1.08, starless: 1.02, hearthkeeper: 1.04,
  deadeye: 0.97, briarfoot: 0.99, packbond: 0.97,
};
/** A blow of the one against the other. Nobody knows what somebody without a trade is worth: 1. */
export const edgeOver = (by: TreeId | null, foe: TreeId | null): number => (by ? EDGE[by] : 1) / (foe ? EDGE[foe] : 1);
