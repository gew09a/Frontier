import { regionAt } from '@frontier/shared';
import { BOUNTY_WORDS, MASTER, advise, councilFrom, frontMaterial, hourOf, nodeOf, type BountyFor, type OrderRecord, type WireWarning } from '@frontier/shared/frontline';
import { orderRecordSchema } from '@frontier/shared/frontline/orders';
import { isActive } from '../../../sim/activity.ts';
import { sendInventory } from '../../../sim/combat/loot.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { changePurse } from '../../purse.ts';
import { ON_TROUBLE, ON_TROUBLE_NEWS } from '../incidents/state.ts';
import { playing } from '../playing.ts';
import type { FrontPart } from '../settle.ts';
import { ON_DEED } from '../war/run.ts';
import { ON_NEWS, together, warIn } from '../war/state.ts';
import { followTrouble, followWar, resay, tableOf, tendOrders } from './carry.ts';
import { putDown } from './desk.ts';
import { cabinetIn, setCabinet, type Cabinet } from './state.ts';

/** The game master as a part of the second world (settle.ts): he counts what people do, sees to what has been said yes to, and now and then writes something down for the owner to decide on. */
const STEP_MS = 1000, TELL_MS = 60_000, THERE_M = 20;

function count(k: Cabinet, ms: number): void {
  const { zone, f } = k, h = hourOf(k.c, f.war.now); let on = 0;
  for (const q of playing(zone)) if (q.zone !== zone) { on++; h.minutes += ms / 60_000; }
  for (const p of zone.players.values()) {
    if (p.state === 'dead') { if (!k.dead.has(p.id)) { k.dead.add(p.id); h.deaths++; } } else k.dead.delete(p.id);
    if (!isActive(zone, p)) continue;
    on++; h.minutes += ms / 60_000;
    const at = f.plan.nodes.find((d) => Math.hypot(p.move.x - d.x, p.move.z - d.z) < d.r + THERE_M); if (at) h.at[at.id] = (h.at[at.id] ?? 0) + ms / 60_000;
  }
  h.most = Math.max(h.most, on);
  for (const id of k.dead) if (!zone.players.has(id)) k.dead.delete(id);
}
function warnings(k: Cabinet): WireWarning[] {
  const now = k.f.war.now;
  return k.c.orders.flatMap((r): WireWarning[] => {
    const o = r.order;
    if (o.type === 'night' && (r.status === 'approved' || r.status === 'running')) return [{ node: o.to, kind: 'night', text: `They have said they will come for ${nodeOf(k.f.plan, o.to).name}`, ms: Math.max(0, (r.dueAt ?? now) - now) }];
    if (o.type === 'rumour' && o.bounty && r.status === 'running') return [{ node: o.node, kind: 'bounty', text: `${o.bounty.pieces} pieces of good stuff, once, for ${BOUNTY_WORDS[o.bounty.for]}`, ms: Math.max(0, r.until! - now) }];
    return [];
  });
}
function tell(k: Cabinet, only?: PlayerEntity): void {
  const list = warnings(k), word = JSON.stringify(list.map((w) => ({ ...w, ms: 0 })));
  if (only) { only.outbox.push({ t: 'council', list }); return; }
  if (word === k.told && (list.length === 0 || k.zone.now < k.tellAt)) return;
  k.told = word; k.tellAt = k.zone.now + TELL_MS;
  for (const p of k.zone.players.values()) p.outbox.push({ t: 'council', list });
}
/** What each class wears most of. */
const OWN = { warrior: 'metal', mage: 'fibre', ranger: 'hide' } as const;
/** Once for each of them, whatever they do how often. */
function bounty(zone: Zone, p: PlayerEntity, what: BountyFor): void {
  const k = cabinetIn(zone);
  for (const r of k?.c.orders ?? []) {
    const o = r.order; if (r.status !== 'running' || o.type !== 'rumour' || o.bounty?.for !== what) continue;
    const key = p.characterId ?? p.name, had = r.paid ?? []; if (had.includes(key)) continue;
    // What he gets and the note that he has had them are written down together, or a restart would pay him again.
    r.paid = [...had, key]; k!.changed.add(r.id); const m = frontMaterial(OWN[p.classId], 1, regionAt(p.move.x, p.move.z)); p.inv = changePurse(p.inv, 0, { [m.id]: o.bounty.pieces }); sendInventory(p); together(k!.f, [p]);
    p.outbox.push({ t: 'notice', kind: 'info', text: `Somebody has kept his word: ${o.bounty.pieces} pieces of ${m.name}, as promised.` });
  }
}
ON_DEED.push((zone, p, deed) => { const what = deed === 'held' ? 'hold' : deed === 'escort' || deed === 'camp' ? deed : null; if (what) bounty(zone, p, what); });
ON_TROUBLE.push((zone, p) => { bounty(zone, p, 'trouble'); });
ON_NEWS.push((f, news) => {
  const k = cabinetIn(f.zone); if (!k) return;
  const h = hourOf(k.c, f.war.now);
  for (const n of news) { if (n.t === 'front' && n.fresh) h.taken++; else if (n.t === 'lost') h.lost++; else if (n.t === 'held' && n.why === 'keeping') h.held++; else if (n.t === 'supplied') h.sent++; else if (n.t === 'wagonLost') { h.sent++; h.robbed++; } }
  followWar(k, news);
});
ON_TROUBLE_NEWS.push((zone, news) => { const k = cabinetIn(zone); if (k) followTrouble(k, news); });

const readable = (l: readonly unknown[] | undefined): OrderRecord[] => (l ?? []).flatMap((o) => { const r = orderRecordSchema.safeParse(o); return r.success ? [r.data] : []; });
export const masterOfTheShore: FrontPart = {
  id: 'master',
  settle(zone, o) {
    const f = warIn(zone);
    if (!f) return;
    const front = o.snapshot?.front, c = councilFrom(f.war.now, (front?.trouble as { council?: unknown } | undefined)?.council, readable(front?.orders)), k: Cabinet = { zone, f, c, stepAt: 0, lastAt: f.war.now, changed: new Set(), told: '[]', tellAt: 0, dead: new Set(), alone: o.store?.saveFront !== undefined };
    setCabinet(zone, k);
    let savedAt = 0;
    f.also.push(() => { const orders = c.orders.filter((r) => k.changed.has(r.id)); k.changed.clear(); while (c.orders.length > 200) c.orders.shift(); 
      // A week of hours is not written down again every five seconds.
      const due = orders.length > 0 || zone.now - savedAt >= TELL_MS; if (due) savedAt = zone.now;
      return { ...(due ? { council: { hours: c.hours, nextAt: c.nextAt, nightAt: c.nightAt } } : {}), ...(orders.length ? { orders } : {}) };
    });
    resay(k);
  },
  run(zone) {
    const k = cabinetIn(zone);
    if (!k || zone.now < k.stepAt) return;
    k.stepAt = zone.now + STEP_MS;
    const { war } = k.f, ms = Math.max(0, war.now - k.lastAt); k.lastAt = war.now;
    count(k, ms); tendOrders(k); tell(k);
    // By himself he only ever writes a proposal down.
    if (!k.alone || war.now < k.c.nextAt || war.online === 0) return;
    k.c.nextAt = war.now + MASTER.every;
    if (k.c.orders.some((r) => r.status === 'waiting')) return;
    const idea = advise(tableOf(k), war); if (idea) putDown(k, idea.order, idea.why, 'rules');
  },
  arrived(zone, p) { const k = cabinetIn(zone); if (k) tell(k, p); },
  fell(zone, _e, _slot, earners) { const k = cabinetIn(zone); if (k && earners.length) hourOf(k.c, k.f.war.now).kills++; },
};
