import { LIEUTENANTS, MASTER, linkBetween, meansAt, nodeOf, objections, route, willOf, type News, type NodeId, type OrderRecord, type OrderStatus, type Table, type TroubleNews } from '@frontier/shared/frontline';
import { doTrouble } from '../incidents/run.ts';
import { troubleIn } from '../incidents/state.ts';
import { act } from '../war/run.ts';
import { note } from '../war/state.ts';
import type { Cabinet } from './state.ts';

/**
 * The only place where an order touches the war, and only one that a person has said yes to (desk.ts). It does so by the deeds of the war and of trouble,
 * which take men from where they are and send them by road; what they cannot do is not done.
 */
const HOUR = 3_600_000;
export const tableOf = (k: Cabinet): Table => ({ plan: k.f.plan, war: k.f.war, trouble: troubleIn(k.zone)!.q, council: k.c });
export function set(k: Cabinet, r: OrderRecord, to: Partial<OrderRecord>): void { Object.assign(r, to); k.changed.add(r.id); k.f.saveAt = Math.min(k.f.saveAt, k.zone.now + 500); }
const end = (k: Cabinet, r: OrderRecord, status: OrderStatus, outcome: string): void => { set(k, r, { status, outcome }); resay(k); };
/** What he has them want is told to the war again whenever it changes, and after a start. */
export function resay(k: Cabinet): void { act(k.f, { t: 'will', will: willOf(k.c, k.f.war.now) }); }
/** Everybody hears it, and it is in the book for whoever comes tomorrow. */
export function cry(k: Cabinet, node: NodeId | null, kind: string, text: string, bad = false): void {
  for (const p of k.zone.players.values()) p.outbox.push({ t: 'notice', kind: bad ? 'siege' : 'zone', text });
  note(k.f, { node, kind: `master.${kind}`, text });
}
/** Metres and time to there, by the road they would take now. */
function onTheRoad(k: Cabinet, from: NodeId, to: NodeId, mps: number): number {
  const way = route(k.f.plan, from, to, (o) => k.f.war.nodes[o].phase === 'enemy') ?? []; let m = 0, at = from;
  for (const o of way) { m += linkBetween(k.f.plan, at, o)?.length ?? 0; at = o; }
  return (m / mps) * 1000;
}

/** Somebody has said yes. What is announced waits for its hour; everything else begins. */
export function begin(k: Cabinet, r: OrderRecord): void {
  const { order: o } = r, { war, plan } = k.f, name = (id: NodeId): string => nodeOf(plan, id).name;
  if (o.type === 'night') {
    const dueAt = war.now + o.inHours * HOUR; k.c.nightAt = dueAt;
    set(k, r, { status: 'approved', dueAt });
    const h = Math.round(o.inHours); cry(k, o.to, 'night', `A prisoner has talked: in about ${h === 1 ? 'an hour' : `${h} hours`} they come for ${name(o.to)}, and they do not care whether we sleep. Goods and gear in store are safe. The walls are not.`, true);
    return;
  }
  const no = objections(tableOf(k), o, true);
  if (no.length) { end(k, r, 'failed', `It could not be done any more: ${no.join(' ')}`); return; }
  switch (o.type) {
    case 'aim': set(k, r, { status: 'running', until: war.now + o.hours * HOUR }); resay(k); break;
    case 'raid': set(k, r, { status: 'running', until: war.now + o.hours * HOUR }); resay(k); break;
    case 'lieutenant': { const l = LIEUTENANTS[o.who]!; if (march(k, r, o.from, o.to, o.men, l.foe)) cry(k, o.to, 'lieutenant', `${l.name} has set out from ${name(o.from)}. ${l.said}`, true); break; }
    case 'siege': march(k, r, o.from, o.to, o.men); break;
    case 'rift': { const h = troubleIn(k.zone)!, was = h.q.ids; doTrouble(h, { t: 'open', kind: 'rift', place: o.place, by: 'master' }); const t = h.q.list.find((x) => x.id >= was); if (t) set(k, r, { status: 'running', trouble: t.id }); else end(k, r, 'failed', 'The ground did not give.'); break; }
    case 'rumour': cry(k, o.node, 'rumour', o.text); if (o.bounty) set(k, r, { status: 'running', until: war.now + o.bounty.hours * HOUR }); else end(k, r, 'done', 'Everybody has heard it.'); break;
  }
}
function march(k: Cabinet, r: OrderRecord, from: NodeId, to: NodeId, men: number, lead?: string, night?: true): boolean {
  const c = act(k.f, { t: 'order', from, to, men, ...(lead ? { lead } : {}), ...(night ? { night } : {}) }).find((n): n is Extract<News, { t: 'marching' }> => n.t === 'marching');
  if (!c) { end(k, r, 'failed', 'They had nobody left to send, or no road.'); return false; }
  set(k, r, { status: 'running', convoy: c.convoy });
  return true;
}
/** Once a second: what is due, what is over, and what nobody has answered. */
export function tendOrders(k: Cabinet): void {
  const { plan } = k.f;
  for (const r of k.c.orders) {
    // Asked for anew each time: an order that begins makes another war of it.
    const { order: o } = r, { war } = k.f;
    if (r.status === 'waiting' && Date.now() - r.at > MASTER.stale) set(k, r, { status: 'stale', outcome: 'Nobody has said yes or no.' });
    if (r.status === 'approved' && o.type === 'night' && war.now >= r.dueAt! - onTheRoad(k, o.from, o.to, 2)) {
      // As many as there are by now, never more than was announced.
      const men = Math.min(o.men, meansAt(war, o.from)), no = objections(tableOf(k), { ...o, men }, true).filter((t) => !/hardly become|Hardly anybody/.test(t));
      if (no.length) { k.c.nightAt = null; end(k, r, 'failed', `They did not come: ${no.join(' ')}`); cry(k, o.to, 'night', `They have not come for ${nodeOf(plan, o.to).name}. Nobody complains.`); } else march(k, r, o.from, o.to, men, undefined, true);
    }
    if (r.status !== 'running' || war !== k.f.war) continue;
    if (r.until !== null && war.now >= r.until) end(k, r, 'done', o.type === 'rumour' ? `${r.paid?.length ?? 0} have had the bounty.` : 'The time is over.');
    else if (r.convoy !== null && 'to' in o && !war.convoys.some((c) => c.id === r.convoy) && !war.nodes[o.to].contest) end(k, r, 'done', 'They have gone home.');
    else if (r.trouble !== null && !troubleIn(k.zone)!.q.list.some((t) => t.id === r.trouble)) end(k, r, 'done', 'It is over.');
  }
}
/** What the war says of his parties. */
export function followWar(k: Cabinet, news: readonly News[]): void {
  const name = (id: NodeId): string => nodeOf(k.f.plan, id).name;
  for (const n of news) for (const r of k.c.orders) {
    if (r.status !== 'running' || r.convoy === null || !('to' in r.order)) continue;
    if (n.t === 'beaten' && n.convoy === r.convoy) end(k, r, 'done', 'Beaten on the road.');
    else if (n.t === 'held' && n.why === 'keeping' && n.node === r.order.to) end(k, r, 'done', `${name(n.node)} has held.`);
    else if (n.t === 'lost' && n.node === r.order.to) end(k, r, 'done', `${name(n.node)} has fallen.`);
  }
}
export function followTrouble(k: Cabinet, news: readonly TroubleNews[]): void {
  for (const n of news) if (n.t === 'ended') { const r = k.c.orders.find((o) => o.status === 'running' && o.trouble === n.id); if (r) end(k, r, 'done', n.how === 'done' ? `Closed by people at stage ${n.was.stage + 1}.` : n.how === 'gone' ? 'It has closed by itself.' : 'The place beside it is not ours any more.'); }
}
