import type { TreeId } from '../talents/types.ts';
import type { Kit } from './kits.ts';

/**
 * What a kind of fighter is worth against people, beyond what its abilities say: its blows do this much more, and blows of people
 * do that much less to it. Only among people: against enemies nothing changes, in no world. An ability that is wrong in itself is
 * to be put right where it stands; this is for what is fair against enemies and not against a person (a shield, for one).
 * Five numbers, because nobody is the same fighter before he has learned his trade: at rank 1, 4, 10 (every lesson, no talents),
 * 13 and 16 (every talent); in between it goes evenly from one to the next.
 * Measured by tests/bots/proving/duels.ts; what was found is in docs/guests/classes.md.
 */
export const EDGE: Readonly<Record<TreeId, readonly [number, number, number, number, number]>> = {
  bulwark: [0.91, 0.995, 0.944, 0.925, 0.927], red_harvest: [0.914, 0.99, 0.973, 1.005, 1.02], stormblood: [0.91, 0.988, 0.973, 1.003, 1.02],
  cinderwright: [1.087, 1.025, 1.075, 1.07, 1.085], starless: [1.08, 1.035, 1.057, 0.975, 1.01], hearthkeeper: [1.125, 0.985, 0.955, 0.98, 0.955],
  deadeye: [0.99, 0.945, 0.96, 0.942, 0.945], briarfoot: [0.994, 1.022, 1.032, 1.05, 1.025], packbond: [0.992, 0.931, 0.968, 0.981, 0.967],
};
/** Above 1: he hits harder and is hit harder by as much. Alone that is nearly the same; among many, whoever can take everything is worth more than he looks, and whoever mends and falls first is worth less. */
export const LEAN: Readonly<Partial<Record<TreeId, number>>> = { bulwark: 1.15, hearthkeeper: 0.75 };
const RANKS = [1, 4, 10, 13, 16] as const;

type Who = Pick<Kit, 'tree' | 'rank'> | null;
export function edgeOf({ tree, rank }: NonNullable<Who>): number {
  const e = EDGE[tree], i = Math.max(0, Math.min(RANKS.length - 2, RANKS.findLastIndex((r) => r <= rank))), share = Math.min(1, Math.max(0, (rank - RANKS[i]!) / (RANKS[i + 1]! - RANKS[i]!)));
  return e[i]! + (e[i + 1]! - e[i]!) * share;
}
const lean = (w: Who): number => (w && LEAN[w.tree]) ?? 1;
/** A blow of the one against the other. Nobody knows what somebody without a trade is worth: 1. */
export const edgeOver = (by: Who, foe: Who): number => ((by ? edgeOf(by) : 1) / (foe ? edgeOf(foe) : 1)) * lean(by) * lean(foe);
