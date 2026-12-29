import { regionAt } from '../../continent/index.ts';
import { FRONT_PLAN } from '../plan.ts';
import { levelOf } from '../alert.ts';
import type { NodeId } from '../types.ts';
import { FAMILY_OF, frontMaterial, stepFor } from './materials.ts';
import { PACE } from './pace.ts';

/**
 * What land is good for: every place of ours has something put by for everybody who does something for it, of whatever the place lives on, as good as the place is far.
 * One takes it at any bench, once a day for each place where one has had a part in something within the week: a camp, a wagon, an hour's building, a quest.
 * It is to make things of: it can be neither handed over nor sold (InventoryState.kept, barter.ts `freeOf`); what is made of it can. A place that is lost puts nothing by. Three places are enough to keep a person in everyday gear
 * without his picking up a thing (test: frontMarks.test.ts, "six from three places"; measured with tests/bots/frontUpkeep.ts).
 */
export const SHARE = { each: PACE.share, /** A little less than a day, so that somebody who always comes in the evening finds it there. */ everyMs: 20 * 3_600_000, /** So long a deed there counts. */ deedMs: 7 * 24 * 3_600_000 } as const;
/** Kept where his mastery is kept: when he last took from this place, as a date. */
export const shareKey = (node: NodeId): string => `share:${node}`;
/** The same: when he last did something for it. */
export const deedKey = (node: NodeId): string => `deed:${node}`;
export interface Share { readonly node: NodeId; /** He has done something for it of late. Otherwise it keeps nothing for him. */ readonly earned: boolean; readonly id: string; readonly n: number; /** From when on it lies there, as a date. */ readonly at: number }
/** What each place gives; `ours`: is it one of ours now? The camp at the portal gives nothing: it eats. */
export function sharesOf(ours: (node: NodeId) => boolean, mine: Readonly<Record<string, number>> | undefined, now: number): Share[] {
  return FRONT_PLAN.nodes.filter((n) => n.ring > 0 && ours(n.id)).map((n) => ({ node: n.id, earned: now - (mine?.[deedKey(n.id)] ?? -Infinity) < SHARE.deedMs, id: frontMaterial(FAMILY_OF[n.good], stepFor(levelOf(FRONT_PLAN, n.id, 0)), regionAt(n.x, n.z)).id, n: SHARE.each, at: (mine?.[shareKey(n.id)] ?? -SHARE.everyMs) + SHARE.everyMs }));
}
