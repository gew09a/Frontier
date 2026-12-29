import type { News } from '../news.ts';
import { linksOf, route } from '../paths.ts';
import { isOurs, type NodeWar, type War } from '../state.ts';
import { aheadOf, depthOf, isSeat, nodeOf } from '../theatre.ts';
import { WAR } from '../tuning.ts';
import { landOf, type FrontPlan, type NodeId } from '../types.ts';

/**
 * How a place wakes up (DESIGN-2, B). The first step it takes by itself: somebody rings a bell, and whoever has an axe comes out with it.
 * For the others soldiers have to come, from deeper in the land and along the roads: until they are there nothing has changed, and whoever
 * stops them on the way has bought himself time. Left alone long enough they forget again, a step at a time.
 */
const MIN = 60_000;
export const ROUSE = {
  /** Alert of the place from which on the bell rings: a camp that has fallen is worth three, a man a quarter. From `holds` on, or with us next door, they send for soldiers. */
  warnAt: 2.5, holds: 12,
  /** So long awake before the next party sets out, by ring, and how many it is. */
  heldAfter: [0, 14 * MIN, 5 * MIN, 4 * MIN, 3 * MIN], besiegedAfter: [0, 45 * MIN, 25 * MIN, 20 * MIN, 15 * MIN], party: [0, 4, 6, 8, 10],
  /** With one or two of us on they take it less seriously: so much longer, and so much of a party. */ few: { longer: 2, party: 0.5 },
  /** Whoever sends keeps so much of his own; a party that never came is missed after so long. */
  keeps: 0.4, again: 6 * MIN,
  /** Nobody has bothered them for so long: a step back to sleep. */
  forget: 90 * MIN,
} as const;

/** What the rules of the war lend to these: `march` sends a party out of `from` and says its number. */
export interface Rousing { readonly plan: FrontPlan; readonly w: War; readonly now: number; readonly news: News[]; march(from: NodeId, via: readonly NodeId[], men: number): number }
/** One of ours is next door; the camp at the portal does not count: they have not understood yet what it is. */
const nextDoor = (plan: FrontPlan, w: War, id: NodeId): boolean => linksOf(plan, id).some((l) => nodeOf(plan, l.to).ring > 0 && isOurs(w.nodes[l.to]));

/** Once a step for every node. Writes to `w`. */
export function rouse(s: Rousing, id: NodeId, n: NodeWar): void {
  const { plan, w, now } = s;
  if (n.phase !== 'enemy') { if (n.phase === 'front' || n.phase === 'pacified') { n.ready = 0; n.readyAt = now; n.column = null; } return; }
  const ring = nodeOf(plan, id).ring, near = nextDoor(plan, w, id);
  const few = w.online <= 2, wait = (n.ready <= 1 ? ROUSE.heldAfter : ROUSE.besiegedAfter)[ring]! * (few ? ROUSE.few.longer : 1);
  if (n.column !== null) { if (w.convoys.some((c) => c.id === n.column)) return; n.column = null; n.readyAt = now - wait + ROUSE.again; }
  if (n.ready === 0) { if (near || n.alert >= ROUSE.warnAt) { n.ready = 1; n.readyAt = now; s.news.push({ t: 'bell', node: id }); } return; }
  if (!near && n.alert < ROUSE.warnAt && now - Math.max(n.readyAt, n.stirredAt) > ROUSE.forget) { n.ready--; n.readyAt = now; return; }
  const want = n.ready === 1 ? (near || n.alert >= ROUSE.holds) && now - n.readyAt >= wait
    // For a siege they get ready only while somebody is on, and only when we have walls next door.
    : n.ready === 2 && w.online > 0 && now - n.readyAt >= wait && linksOf(plan, id).some((l) => nodeOf(plan, l.to).ring > 0 && isOurs(w.nodes[l.to]) && w.nodes[l.to].growth >= 2);
  if (!want) return;
  const theirs = (o: NodeId): boolean => w.nodes[o].phase === 'enemy', men = Math.ceil(ROUSE.party[ring]! * (few ? ROUSE.few.party : 1)), spare = (o: NodeId): number => (w.budget[o] ?? 0) - WAR.troops.most[nodeOf(plan, o).ring]! * ROUSE.keeps;
  const deep = depthOf(plan, id), from = plan.nodes.filter((o) => { const d = depthOf(plan, o.id); return o.id !== id && (d > deep || (d === deep && ring >= 2)) && theirs(o.id) && spare(o.id) >= men; }).map((o) => ({ id: o.id, deep: depthOf(plan, o.id), way: route(plan, o.id, id, theirs) })).filter((q) => q.way).sort((a, b) => a.way!.length - b.way!.length || b.deep - a.deep)[0];
  // Behind the last land we know of there is more of their country, and no road that leads there: they simply come.
  if (!from && isSeat(nodeOf(plan, id)) && aheadOf(plan, landOf(id)).length === 0) { n.ready++; n.readyAt = now; s.news.push({ t: 'manned', node: id, ready: n.ready }); return; }
  // Nobody to send: they stay as awake as they are.
  if (!from) { n.readyAt = now - wait + ROUSE.again; return; }
  w.budget[from.id]! -= men; n.column = s.march(from.id, from.way!, men);
  s.news.push({ t: 'called', node: id, from: from.id, men, convoy: n.column });
}
/** A party of theirs has come to one of their own places: true, it was one of these. */
export function cameIn(s: Pick<Rousing, 'w' | 'now' | 'news'>, id: NodeId, convoy: number): boolean {
  const n = s.w.nodes[id]; if (n.phase !== 'enemy' || n.column !== convoy) return false;
  n.column = null; n.readyAt = s.now; if (n.ready < 3) n.ready++; s.news.push({ t: 'manned', node: id, ready: n.ready }); return true;
}
