import { randomUUID } from 'node:crypto';
import { LIEUTENANTS, MASTER, advise, meansAt, nodeOf, objections, openings, placeOfOrder, saidOf, snapshotOf, type Order, type OrderRecord, type WarSnapshot } from '@frontier/shared/frontline';
import type { CouncilAsk } from '@frontier/shared/frontline/orders';
import { begin, set, tableOf } from './carry.ts';
import { recordOf, type Cabinet } from './state.ts';

/**
 * What the owner's desk asks the second world, and what it is told (admin/front.ts, over http or from the first server). A proposal is only paper:
 * `yes` is the one way from here into the war, it wants the very order the person has seen, and it checks once more.
 */
export interface CouncilRow extends OrderRecord { said: string; objections: string[]; place: string | null }
export interface CouncilView {
  snapshot: WarSnapshot; orders: CouncilRow[];
  /** What there is to choose from: who could send how many, grounds for a tear, names. */ means: { id: string; name: string; can: number }[]; ours: { id: string; name: string }[]; grounds: { id: string; near: string }[]; lieutenants: { id: string; name: string }[];
}
export type CouncilAnswer = { ok: true; view: CouncilView; id?: string } | { ok: false; reason: string };
const SHOWN = 40, WAITING = 6;

export function viewOf(k: Cabinet): CouncilView {
  const t = tableOf(k), { plan, war } = k.f, name = (id: string): string => plan.nodes.find((n) => n.id === id)?.name ?? id;
  return {
    snapshot: snapshotOf(t),
    orders: k.c.orders.slice(-SHOWN).reverse().map((r) => { const at = placeOfOrder(plan, r.order); return { ...r, said: saidOf(plan, r.order), objections: r.status === 'waiting' ? objections(t, r.order) : [], place: at ? name(at) : null }; }),
    means: plan.nodes.map((n) => ({ id: n.id, name: n.name, can: meansAt(war, n.id) })).filter((n) => n.can >= MASTER.least), ours: plan.nodes.filter((n) => n.ring > 0 && ['front', 'pacified'].includes(war.nodes[n.id].phase)).map((n) => ({ id: n.id, name: n.name })),
    grounds: openings(plan, war, t.trouble).filter((o) => o.kind === 'rift').map((o) => ({ id: o.place.id, near: nodeOf(plan, o.place.near).name })), lieutenants: Object.entries(LIEUTENANTS).map(([id, l]) => ({ id, name: l.name })),
  };
}
export function putDown(k: Cabinet, order: Order, why: string, by: OrderRecord['by']): OrderRecord {
  const r: OrderRecord = { id: randomUUID(), at: Date.now(), by, why, order, status: 'waiting', note: null, decidedAt: null, dueAt: null, until: null, convoy: null, trouble: null, outcome: null };
  k.c.orders.push(r); set(k, r, {});
  return r;
}
const same = (a: Order, b: Order): boolean => { const flat = (o: object): string => JSON.stringify(Object.entries(o).sort(([x], [y]) => (x < y ? -1 : 1)).map(([n, v]) => [n, v && typeof v === 'object' ? flat(v as object) : (v as unknown)])); return flat(a) === flat(b); };

export function askCouncil(k: Cabinet, a: CouncilAsk): CouncilAnswer {
  const no = (reason: string): CouncilAnswer => ({ ok: false, reason }), yes = (id?: string): CouncilAnswer => ({ ok: true, view: viewOf(k), ...(id ? { id } : {}) });
  if (a.do === 'look') return yes();
  if (a.do === 'propose') {
    if (k.c.orders.filter((r) => r.status === 'waiting').length >= WAITING) return no('Say yes or no to what is lying here first.');
    const idea = a.order ? { order: a.order, why: a.why?.trim() || 'Written at the desk.' } : advise(tableOf(k), k.f.war);
    return idea ? yes(putDown(k, idea.order, idea.why, a.order ? 'hand' : 'rules').id) : no('He has looked at everything and would leave it alone for now.');
  }
  const r = recordOf(k, a.id);
  if (!r) return no('There is no such order.');
  if (r.status !== 'waiting') return no(`This has been decided already: ${r.status}.`);
  if (a.do === 'edit') { set(k, r, { order: a.order, by: 'hand' }); return yes(r.id); }
  if (a.do === 'no') { set(k, r, { status: 'rejected', note: a.note?.trim() || null, decidedAt: Date.now() }); return yes(r.id); }
  if (!same(r.order, a.order)) return no('Somebody has changed this order in the meantime. Look at it again.');
  const against = objections(tableOf(k), r.order);
  if (against.length) return no(against.join(' '));
  set(k, r, { note: a.note?.trim() || null, decidedAt: Date.now() });
  begin(k, r);
  return yes(r.id);
}
