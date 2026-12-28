import { newWar, type ConvoyWar, type FrontPlan, type NodeId, type NodeWar, type War } from '@frontier/shared/frontline';
import type { FrontChange, FrontSaved } from '../types.ts';

/** The rules' state is plain data and goes into the rows as it is. What only the rules keep in mind of the land as a whole goes into `more`. */
const REST = ['dice', 'restUntil', 'onlineSince', 'wonAt'] as const;
export function changeOf(w: War, was: War | null, history: NonNullable<FrontChange['history']>): FrontChange {
  const nodes = Object.fromEntries(Object.entries(w.nodes).filter(([id, n]) => !was || JSON.stringify(n) !== JSON.stringify(was.nodes[id as NodeId])));
  return { alert: w.alert, budget: w.budget, now: w.now, next: w.ids, nodes, convoys: w.convoys, more: { decide: w.next, ...Object.fromEntries(REST.map((k) => [k, w[k]])) }, ...(history.length ? { history } : {}) };
}
/** Whatever is missing, or was written by an older version, is as on the first morning. */
export function warFrom(plan: FrontPlan, s: FrontSaved): War {
  const w = newWar(plan, s.now), more = s.more as Partial<Record<(typeof REST)[number] | 'decide', number | null>>;
  for (const [id, n] of Object.entries(s.nodes) as [NodeId, NodeWar][]) { const d = w.nodes[id]; w.nodes[id] = { ...d, ...n, camps: Array.isArray(n.camps) && n.camps.length === d.camps.length ? n.camps : d.camps }; }
  w.convoys = (s.convoys as ConvoyWar[]).filter((c) => typeof c.way === 'number' && plan.ways[c.way] !== undefined && typeof c.length === 'number');
  // A node whose wagons have not come along is loaded for once more (rules.ts).
  for (const n of Object.values(w.nodes)) if (n.loading?.convoy != null && n.loading.unpackAt === null && !w.convoys.some((c) => c.id === n.loading!.convoy)) n.loading = null;
  return { ...w, alert: s.alert, budget: { ...w.budget, ...s.budget }, now: s.now, ids: Math.max(1, s.next), next: more.decide ?? s.now, dice: more.dice ?? w.dice, restUntil: more.restUntil ?? w.restUntil, onlineSince: more.onlineSince ?? s.now, wonAt: more.wonAt ?? null, online: 0 };
}
