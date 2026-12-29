import { regionAt } from '../../continent/index.ts';
import { FRONT_PLAN } from '../plan.ts';
import { levelOf } from '../alert.ts';
import type { NodeId } from '../types.ts';
import { FAMILY_OF, frontMaterial, stepFor } from './materials.ts';

/**
 * What land is good for: every place of ours has something put by for everybody who fights for it, of whatever the place lives on, as good as the place is far.
 * One takes it at any bench, once a day for each place. A place that is lost puts nothing by. Three places are enough to keep a person in everyday gear
 * without his picking up a thing (test: frontMarks.test.ts, "six from three places"; measured with tests/bots/frontUpkeep.ts).
 */
export const SHARE = { each: 4, /** A little less than a day, so that somebody who always comes in the evening finds it there. */ everyMs: 20 * 3_600_000 } as const;
/** Kept where his mastery is kept: when he last took from this place, as a date. */
export const shareKey = (node: NodeId): string => `share:${node}`;
export interface Share { readonly node: NodeId; readonly id: string; readonly n: number; /** From when on it lies there, as a date. */ readonly at: number }
/** What each place gives; `ours`: is it one of ours now? The camp at the portal gives nothing: it eats. */
export function sharesOf(ours: (node: NodeId) => boolean, mine: Readonly<Record<string, number>> | undefined): Share[] {
  return FRONT_PLAN.nodes.filter((n) => n.ring > 0 && ours(n.id)).map((n) => ({ node: n.id, id: frontMaterial(FAMILY_OF[n.good], stepFor(levelOf(FRONT_PLAN, n.id, 0)), regionAt(n.x, n.z)).id, n: SHARE.each, at: (mine?.[shareKey(n.id)] ?? -SHARE.everyMs) + SHARE.everyMs }));
}
