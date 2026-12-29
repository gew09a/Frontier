import { route } from '../paths.ts';
import { alertIn, campMen, type NodeWar } from '../state.ts';
import { aheadOf, isSeat, nodeOf } from '../theatre.ts';
import { landOf, type FrontPlan, type NodeId } from '../types.ts';
import type { Rousing } from './alarm.ts';

/**
 * What they do about us (DESIGN-2, B). The main place of a land is a town with a guard. Once the land has understood, columns set out for it
 * from the country behind, one after the other, along the roads; each puts up a part of a war camp before its walls. So the last fight in a
 * land is the larger the longer it took to get there, and whoever breaks a column on its way has one part less to storm.
 * A part is a camp like the outer ones (`camps`, after those of the plan): it falls like them, and stays down until the next column comes.
 */
const MIN = 60_000;
export const ANSWER = {
  /** Alert of the land at which the first column sets out. */ mark: 30,
  /** One in so long, by how many of us are on (up to two, four, eight, more), and with nobody on. */ each: [25 * MIN, 25 * MIN, 18 * MIN, 9 * MIN], night: 90 * MIN,
  party: 8, /** So many must be left where they come from. */ keeps: 12,
  /** Parts, by the same. */ most: [1, 3, 4, 6], /** Men in one, of what an outer camp has: they are there to guard something. */ size: 0.65,
  /** Every other one has an engine, and as long as its people stand it throws at whoever is before the gate or in the first street: one in so long, from so far. */ engineMs: 15_000, engineM: 26,
} as const;
export interface Answer { /** From when on the next column may set out, and the one that is on the road. */ nextAt: number; column: number | null }
const crowd = (online: number): 0 | 1 | 2 | 3 => (online <= 2 ? 0 : online <= 4 ? 1 : online <= 8 ? 2 : 3);
export const mostParts = (online: number): number => ANSWER.most[crowd(online)];
export const partsOf = (plan: FrontPlan, id: NodeId, n: Pick<NodeWar, 'camps'>): number => Math.max(0, n.camps.length - nodeOf(plan, id).camps.length);

export const partMen = (camp: number): number => Math.max(3, Math.round(camp * ANSWER.size));
/** Part `i` (from 0) has an engine: the layout puts it there (layouts/natives.ts). */
export const hasEngine = (i: number): boolean => i % 2 === 1;
/** Once a step. Writes to `w`. */
export function answer(s: Rousing, id: NodeId, n: NodeWar): void {
  const { plan, w, now } = s, d = nodeOf(plan, id), land = landOf(id), q = w.lands[land]!;
  if (!isSeat(d) || n.phase !== 'enemy' || q.wonAt !== null) return;
  if (n.answer === null) { if (alertIn(w, id) < ANSWER.mark) return; n.answer = { nextAt: now, column: null }; s.news.push({ t: 'answer', node: id }); }
  const a = n.answer = { ...n.answer };
  if (a.column !== null) { if (w.convoys.some((c) => c.id === a.column)) return; a.column = null; }
  const down = n.camps.findIndex((c, i) => i >= d.camps.length && c.men === 0), parts = partsOf(plan, id, n);
  const each = w.online > 0 ? ANSWER.each[crowd(w.online)] : ANSWER.night;
  // As long as all of it stands nobody is on his way, and whoever has just broken a part has that much time.
  if (down < 0 && parts >= mostParts(w.online)) { a.nextAt = Math.max(a.nextAt, now + each); return; }
  if (now < a.nextAt) return;
  a.nextAt = now + each;
  const ahead = aheadOf(plan, land), theirs = (o: NodeId): boolean => w.nodes[o].phase === 'enemy';
  // Behind the last land we know of there is more of their country, and no road of ours leads there: they simply come.
  if (ahead.length === 0) { pitch(s, id, n); return; }
  const from = ahead.flatMap((l) => l.nodes).filter((o) => theirs(o.id) && (w.budget[o.id] ?? 0) >= ANSWER.party + ANSWER.keeps).map((o) => ({ id: o.id, way: route(plan, o.id, id, theirs) })).filter((o) => o.way).sort((x, y) => x.way!.length - y.way!.length || w.budget[y.id]! - w.budget[x.id]!)[0];
  if (!from) return;
  w.budget[from.id]! -= ANSWER.party; a.column = s.march(from.id, from.way!, ANSWER.party);
  s.news.push({ t: 'column', node: id, from: from.id, men: ANSWER.party, convoy: a.column });
}
/** One more part stands, or one that has fallen stands again. */
function pitch(s: Pick<Rousing, 'plan' | 'w' | 'now' | 'news'>, id: NodeId, n: NodeWar): void {
  const d = nodeOf(s.plan, id), full = partMen(n.camps[0]?.full ?? campMen(d.ring, 0, 1)), at = n.camps.findIndex((c, i) => i >= d.camps.length && c.men === 0), fresh = { men: full, full, hitAt: s.now };
  if (at >= 0) n.camps[at] = fresh; else n.camps.push(fresh);
  s.news.push({ t: 'camped', node: id, parts: partsOf(s.plan, id, n) });
}
/** A column of theirs has arrived: true, it was one of these. */
export function cameToCamp(s: Pick<Rousing, 'plan' | 'w' | 'now' | 'news'>, id: NodeId, convoy: number): boolean {
  const n = s.w.nodes[id]; if (n.phase !== 'enemy' || n.answer?.column !== convoy) return false;
  n.answer = { ...n.answer, column: null }; pitch(s, id, n); return true;
}
