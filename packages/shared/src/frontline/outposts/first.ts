import { hypot } from '../../exact.ts';
import { hashString } from '../../rng.ts';
import { placeOf } from '../places/types.ts';
import { homeOf } from '../theatre.ts';
import type { FrontPlan, NodeDef } from '../types.ts';
import { netOf } from './net.ts';
import type { OutpostsWar, OutpostWar, Places } from './state.ts';
import { BEGIN, PRESS, STUFF } from './tuning.ts';
import type { Net, OutpostId } from './types.ts';

/** How it is on the first morning. */
/** Round the portal it is ours from the first morning on, and they never come so far. */
export const isHomely = (plan: FrontPlan, net: Net, site: number): boolean => homely(net, net.sites.findIndex((s) => s.id === homeOf(plan).id)).has(site);
const near = new WeakMap<Net, ReadonlySet<number>>();
/** All that is near enough and that one gets to on foot without leaving it: a rock whose only way up begins far outside is not round the portal, however near it stands. */
export function homely(net: Net, home: number): ReadonlySet<number> { const had = near.get(net); if (had) return had; const h = net.sites[home]!, out = new Set([home]), list = [home]; for (const i of list) for (const j of net.near[i]!) { const s = net.sites[j]!; if (!out.has(j) && s.post && hypot(s.x - h.x, s.z - h.z) < BEGIN.quiet) { out.add(j); list.push(j); } } near.set(net, out); return out; }
/** Whether this one is one of the gaps of the first days: never on a road, there somebody always sits. */
export const isGap = (net: Net, site: number): boolean => { const p = net.sites[site]!.post; return p !== null && !p.road && hashString(`gap ${p.id}`) % 100 < (p.lie === 'open' || p.lie === 'wood' ? BEGIN.bare : BEGIN.gaps); };
/**
 * Spots at which somebody who has only just arrived has something to do, and nothing to fear (tales/shore/nodes.ts puts them in here). As long as nobody fights near them no outpost within
 * `BEGIN.hush` of one has a fire: not theirs, or he would have three of them on him, and not ours, or his scouts would be dead before he comes.
 */
export const HUSHED: { readonly x: number; readonly z: number; /** Left out: `BEGIN.hush`. */ readonly r?: number }[] = [];
/** Ground outside our line to which the first evening leads: never behind the enemy's line (ask.ts, `cutOffAt`), so nobody loses anything there and nobody runs for help. */
export const EARLY: { readonly x: number; readonly z: number; readonly r: number }[] = [];
const hushed = new WeakMap<Net, ReadonlySet<number>>();
export function isHushed(net: Net, site: number): boolean {
  let h = hushed.get(net); if (h) return h.has(site); const round = near.get(net), at = round && net.sites[round.values().next().value!];
  // And a rock right beside the portal that nobody gets up to but through them: he who sat there would be the first one a newcomer sees, and nobody of ours could ever join him.
  h = new Set(net.sites.flatMap((s, i) => (s.post && (HUSHED.some((q) => hypot(q.x - s.x, q.z - s.z) < (q.r ?? BEGIN.hush)) || (at && hypot(at.x - s.x, at.z - s.z) < BEGIN.quiet && !round.has(i))) ? [i] : []))); if (round) hushed.set(net, h); return h.has(site);
}
/** Whether they have had time to pitch tents there before the first morning. */
export const isSettled = (net: Net, site: number): boolean => { const p = net.sites[site]!.post; return p !== null && p.road && hashString(`camp ${p.id}`) % 100 < BEGIN.camps; };
export const stuffKind = (n: NodeDef): keyof typeof STUFF.holds => (n.ring === 0 ? 'home' : placeOf(n));
/** Ours round the portal and round every place that is ours, all the rest theirs; nobody there yet (step.ts, `beginOutposts`). */
export function newOutposts(plan: FrontPlan, p: Pick<Places, 'side'>, now: number): OutpostsWar {
  const net = netOf(plan), posts: Record<OutpostId, OutpostWar> = {};
  net.sites.forEach((s, i) => { if (s.post) posts[s.post.id] = { by: isHomely(plan, net, i) || (s.post.of !== null && s.post.of !== homeOf(plan).id && p.side(s.post.of) === 'ours') ? 'ours' : 'theirs', at: now, men: 0, built: 0, stuff: 0, heat: 0 }; });
  return { key: net.key, posts, stock: Object.fromEntries(plan.nodes.map((n) => [n.id, STUFF.holds[stuffKind(n)]])), bands: [], ids: 1, lookAt: now, pressAt: now + PRESS.welcome, turn: 'ours' };
}
