import { FRONT_ON, isNode, linkBetween, newWar, type ConvoyWar, type FrontPlan, type NodeId, type LineState, type NodeWar, type OutpostsWar, type War } from '@frontier/shared/frontline';
import type { FrontChange, FrontOutposts, FrontSaved } from '../types.ts';

/** The rules' state is plain data and goes into the rows as it is. What only the rules keep in mind of the land as a whole goes into `more`. */
const REST = ['dice', 'onlineSince', 'pickets'] as const;
/** Of the front that moves: what belongs to all of it, and whoever has changed since the last time; after the first morning, or on another land, all of them. */
function outpostsOf(o: OutpostsWar, was: OutpostsWar | undefined): FrontOutposts {
  const same = (a: object, b: object | undefined): boolean => { if (!b) return false; const p = a as Record<string, unknown>, q = b as Record<string, unknown>; for (const k in p) if (p[k] !== q[k] && (typeof p[k] !== 'object' || JSON.stringify(p[k]) !== JSON.stringify(q[k]))) return false; for (const k in q) if (!(k in p)) return false; return true; };
  const { key, posts, ...rest } = o, anew = was?.key !== key; return { key, anew, rest, posts: anew ? posts : Object.fromEntries(Object.entries(posts).filter(([id, p]) => !same(p, was!.posts[id as keyof typeof posts]))) };
}
/** A war written down before this one was fought by other rules, on another land: it begins anew. Characters are not touched. */
const EDITION = 3;
export function changeOf(w: War, was: War | null, history: NonNullable<FrontChange['history']>): FrontChange {
  const nodes = Object.fromEntries(Object.entries(w.nodes).filter(([id, n]) => !was || JSON.stringify(n) !== JSON.stringify(was.nodes[id as NodeId])));
  return { lands: w.lands, budget: w.budget, now: w.now, next: w.ids, nodes, convoys: w.convoys, more: { edition: EDITION, decide: w.next, ...Object.fromEntries(REST.map((k) => [k, w[k]])), ...(w.line ? { line: w.line } : {}) }, ...(w.front ? { outposts: outpostsOf(w.front, was?.front) } : {}), ...(history.length ? { history } : {}) };
}
/** Whatever is missing, or was written by an older version, is as on the first morning; what belongs to a land that is not there is left where it lies. */
export function warFrom(plan: FrontPlan, s: FrontSaved): War {
  const w = newWar(plan, s.now), more = s.more as { edition?: number; decide?: number | null; dice?: number; onlineSince?: number; pickets?: War['pickets'] };
  if (more.edition !== EDITION) return w;
  for (const [id, n] of Object.entries(s.nodes) as [NodeId, NodeWar][]) { if (!isNode(plan, id)) continue; const d = w.nodes[id]; w.nodes[id] = { ...d, ...n, camps: Array.isArray(n.camps) && n.camps.length >= d.camps.length ? n.camps : d.camps, quarters: Array.isArray(n.quarters) && n.quarters.length === d.quarters.length ? n.quarters : d.quarters }; }
  for (const [id, l] of Object.entries(s.lands)) if (w.lands[id]) w.lands[id] = { ...w.lands[id], ...l };
  // A way's place in the plan is another one as soon as there is another land.
  w.convoys = (s.convoys as ConvoyWar[]).flatMap((c) => { const l = isNode(plan, c.from) && c.via.length && c.via.every((id) => isNode(plan, id)) ? linkBetween(plan, c.from, c.via[0]!) : null; return l ? [{ ...c, way: l.way, length: l.length, at: Math.min(c.at, l.length) }] : []; });
  // A node whose wagons have not come along is loaded for once more (rules.ts).
  for (const n of Object.values(w.nodes)) if (n.loading?.convoy != null && n.loading.unpackAt === null && !w.convoys.some((c) => c.id === n.loading!.convoy)) n.loading = null;
  return { ...w, budget: { ...w.budget, ...Object.fromEntries(Object.entries(s.budget).filter(([id]) => isNode(plan, id))) }, now: s.now, ids: Math.max(1, s.next), next: more.decide ?? s.now, dice: more.dice ?? w.dice, pickets: { ...w.pickets, ...Object.fromEntries(Object.entries(more.pickets ?? {}).filter(([id]) => w.pickets[id])) }, onlineSince: more.onlineSince ?? s.now, online: 0, ...(s.more.line ? { line: s.more.line as LineState } : {}), /* Looked through where it is opened (outposts/part.ts): of another land, it begins anew. */ ...(FRONT_ON && s.outposts ? { front: s.outposts as OutpostsWar } : {}) };
}
