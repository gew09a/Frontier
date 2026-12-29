import { randomUUID } from 'node:crypto';
import { INVENTORY_SIZE, basesFor, regionAt, rollItem, type ItemInstance } from '@frontier/shared';
import { TOP_STRENGTH, advanceTrouble, breached, builtOf, frontMaterial, gateCamp, gateClears, gateKey, gateLook, levelOf, nodeOf, rarityAt, sayTrouble, stageNow, tellOfTrouble, stepFor, troubleDeed, troubleFrom, wildOf, wireTroubles, type Trouble, type TroubleDeed, type TroubleNews, type Troubles } from '@frontier/shared/frontline';
import type { Family } from '@frontier/shared/crafts';
import { isActive } from '../../../sim/activity.ts';
import { sendInventory } from '../../../sim/combat/loot.ts';
import { grantXp } from '../../../sim/combat/progression.ts';
import { emitFire } from '../../../sim/combat/effects.ts';
import type { EnemyEntity, PlayerEntity } from '../../../sim/entities.ts';
import { buildOn } from '../../../sim/building.ts';
import { addLife, stir } from '../../../sim/regions.ts';
import { emitAt, removeEntity, type SpawnSlot, type Zone } from '../../../sim/zone.ts';
import { changePurse } from '../../purse.ts';
import type { FrontPart } from '../settle.ts';
import { act } from '../war/run.ts';
import { note, together, warIn } from '../war/state.ts';
import { tendFight } from './fight.ts';
import { roomOf, troubleLife, troubleSpawn } from './life.ts';
import { ON_TROUBLE, ON_TROUBLE_NEWS, setTrouble, troubleIn, type Live, type TroubleHere } from './state.ts';

/**
 * Trouble behind the lines as a part of the second world (settle.ts). Once a second the rules let time pass (shared/src/frontline/incidents/rules.ts)
 * and hear who is there; what comes out of it becomes posts, creatures and company for whoever is near, and deeds for the war.
 */
const STEP_MS = 1000, /** Whoever had a hand in it so long ago has gone on to something else. */ LATELY_MS = 12 * 60_000;
const freshLive = (): Live => ({ hands: new Map(), people: 0, pressed: new Set(), pressAt: 0, hit: new Map(), life: '' });
export const liveOf = (h: TroubleHere, id: number): Live => { let l = h.live.get(id); if (!l) h.live.set(id, l = freshLive()); return l; };

/** Something somebody has done, or ordered. */
export function doTrouble(h: TroubleHere, d: TroubleDeed): void { const r = troubleDeed(h.f.plan, h.q, d, Math.max(1, h.f.war.online)); take(h, r.q, r.news); }
function take(h: TroubleHere, q: Troubles, news: readonly TroubleNews[]): void {
  const was = h.q;
  h.q = q;
  for (const n of news) {
    const t = n.t === 'ended' ? n.was : q.list.find((o) => o.id === n.id) ?? was.list.find((o) => o.id === n.id);
    if (!t) continue;
    if (n.t === 'ended') { if (n.how === 'done') pay(h, t); leaveOff(h, t); }
    tell(h, n, t);
  }
  for (const hear of ON_TROUBLE_NEWS) hear(h.zone, news);
  if (news.length) { settleGates(h); settleLife(h, was); tellTroubles(h); act(h.f, { t: 'behind', nodes: breached(h.f.plan, h.f.war, q) }); h.f.saveAt = Math.min(h.f.saveAt, h.zone.now + 500); }
}
function tell(h: TroubleHere, n: TroubleNews, t: Trouble): void {
  const s = sayTrouble(h.f.plan, n, t);
  if (!s) return;
  const p = wildOf(h.f.plan, t.place)!, d = nodeOf(h.f.plan, t.node), reach = roomOf(p, t) + 20;
  for (const o of h.zone.players.values()) if (s.loud !== 'near' || Math.hypot(o.move.x - p.x, o.move.z - p.z) < reach || (n.t === 'does' && Math.hypot(o.move.x - d.x, o.move.z - d.z) < d.r + 70)) o.outbox.push({ t: 'notice', kind: s.bad ? 'siege' : s.loud === 'near' ? 'info' : 'zone', text: s.text });
  if (s.loud !== 'near') note(h.f, { node: t.node, kind: `trouble.${n.t}`, text: s.text });
}
/** The war gates as ground: what stands at each goes up with the stage and comes down with the gate. The page does the same by itself (client game/troubleGround.ts). */
function settleGates(h: TroubleHere): void {
  if (!h.zone.land) return;
  const now = new Map(h.q.list.flatMap((t) => { const look = gateLook(t); return look === null ? [] : [[t.place, look] as const]; }));
  for (const [place, look] of now) if (h.gates.get(place) !== look) { const p = wildOf(h.f.plan, place)!; h.gates.set(place, look); buildOn(h.zone, gateKey(place), builtOf(gateCamp(p, look), gateClears(p, look))); }
  for (const place of [...h.gates.keys()]) if (!now.has(place)) { h.gates.delete(place); buildOn(h.zone, gateKey(place), null); }
}
/** Cells are asked again wherever something has begun, changed or gone. */
function settleLife(h: TroubleHere, was: Troubles): void {
  for (const t of [...h.q.list, ...was.list.filter((o) => !h.q.list.some((q) => q.id === o.id))]) {
    const on = h.q.list.includes(t), l = liveOf(h, t.id), life = on ? `${t.turn}.${t.parts.join('')}.${t.keeper}` : '', p = wildOf(h.f.plan, t.place)!;
    if (l.life !== life) { l.life = life; stir(h.zone, p.x, p.z, roomOf(p, t)); }
    if (!on) h.live.delete(t.id);
  }
}
/** What has come out of it does not stay behind. */
function leaveOff(h: TroubleHere, t: Trouble): void { for (const id of liveOf(h, t.id).pressed) removeEntity(h.zone, id); }
function tellTroubles(h: TroubleHere, only?: PlayerEntity): void {
  const list = wireTroubles(h.q), text = JSON.stringify(list);
  if (only) { only.outbox.push({ t: 'trouble', list }); return; }
  if (text === h.told) return;
  h.told = text; tellOfTrouble(list);
  for (const p of h.zone.players.values()) p.outbox.push({ t: 'trouble', list });
}

const WEARS: Readonly<Record<PlayerEntity['classId'], Family>> = { warrior: 'metal', mage: 'fibre', ranger: 'hide' }, OTHERS: readonly Family[] = ['metal', 'timber', 'fibre', 'hide'];
/** Everybody who has had a hand in it lately gets the same: deeds, and what one cannot pick up beside the road. */
function pay(h: TroubleHere, t: Trouble): void {
  const { zone } = h, w = stageNow(t).pays, p = wildOf(h.f.plan, t.place)!, country = regionAt(p.x, p.z), level = levelOf(h.f.plan, t.node, 0);
  for (const [id, at] of liveOf(h, t.id).hands) {
    const o = zone.players.get(id);
    if (!o || zone.now - at > LATELY_MS) continue;
    const own = WEARS[o.classId], other = OTHERS.filter((f) => f !== own)[Math.floor(zone.rng() * 3)]!, goods: Record<string, number> = {}, give = (family: Family, step: number, n: number): void => { if (n > 0) { const m = frontMaterial(family, step, country); goods[m.id] = (goods[m.id] ?? 0) + n; } };
    give(own, 3, w.best); give(other, 3, w.other); give(own, stepFor(level), w.stuff);
    // Whoever has shut a great one has earned something to wear as well.
    const items: ItemInstance[] = [];
    if (t.stage > 0 && o.inv.bag.length < INVENTORY_SIZE) { const ilvl = Math.min(TOP_STRENGTH, level + t.stage), all = basesFor(o.classId); items.push(rollItem(all[Math.floor(zone.rng() * all.length)]!.id, ilvl, rarityAt(ilvl), zone.rng, randomUUID(), { classId: o.classId })); }
    o.inv = changePurse({ ...o.inv, bag: [...o.inv.bag, ...items] }, 0, goods);
    emitAt(zone, { e: 'loot', items, goods, from: 'quest' }, o.move.x, o.move.z, o.id); sendInventory(o);
    grantXp(zone, o, w.deeds, 'objective');
    // That it is over and what he has for it are one thing: else a server that falls at the wrong moment lets him have it twice.
    together(h.f, [o]);
    for (const tell of ON_TROUBLE) tell(zone, o, t.kind, t.stage, t.place);
  }
}

function run(zone: Zone): void {
  const h = troubleIn(zone);
  if (!h || zone.now < h.stepAt) return;
  h.stepAt = zone.now + STEP_MS;
  const there: Record<number, number> = {}, who = new Map<number, PlayerEntity[]>();
  for (const t of h.q.list) {
    const p = wildOf(h.f.plan, t.place)!, r = p.r + stageNow(t).far + 12, at = [...zone.players.values()].filter((o) => o.state !== 'dead' && isActive(zone, o) && Math.hypot(o.move.x - p.x, o.move.z - p.z) < r);
    who.set(t.id, at); there[t.id] = at.length; liveOf(h, t.id).people = at.length;
  }
  const r = advanceTrouble(h.f.plan, h.f.war, h.q, { now: h.f.war.now, online: h.f.war.online, there });
  if (r.news.length) take(h, r.q, r.news); else h.q = r.q;
  for (const d of r.deeds) act(h.f, d);
  for (const t of h.q.list) tendFight(h, t, liveOf(h, t.id), who.get(t.id) ?? []);
}

export const troubleOfTheShore: FrontPart = {
  id: 'trouble',
  settle(zone, o) {
    const f = warIn(zone);
    if (!f) return;
    const h: TroubleHere = { zone, f, q: troubleFrom(f.plan, f.war.now, o.snapshot?.front?.trouble), stepAt: 0, told: '[]', live: new Map(), gates: new Map() };
    setTrouble(zone, h); settleGates(h);
    f.also.push(() => ({ trouble: h.q }));
    addLife(zone, troubleLife(h));
    act(f, { t: 'behind', nodes: breached(f.plan, f.war, h.q) });
  },
  run,
  arrived(zone, p) { const h = troubleIn(zone); if (h) tellTroubles(h, p); },
  fell(zone: Zone, e: EnemyEntity, slot: SpawnSlot | null, earners: readonly PlayerEntity[]) {
    const h = troubleIn(zone);
    if (!h) return;
    const s = troubleSpawn(slot?.spawn);
    if (!s) { for (const [id, l] of h.live) if (l.pressed.delete(e.id)) lend(h, id, earners); return; }
    lend(h, s.trouble, earners);
    if (s.part !== null) { if (e.def.still) emitFire(zone, e, 'drum_burst', null, zone.now); doTrouble(h, { t: 'part', id: s.trouble, i: s.part }); } else if (s.keeper) doTrouble(h, { t: 'keeper', id: s.trouble }); else doTrouble(h, { t: 'touch', id: s.trouble });
  },
};
function lend(h: TroubleHere, id: number, who: readonly PlayerEntity[]): void { if (h.q.list.some((t) => t.id === id)) for (const p of who) liveOf(h, id).hands.set(p.id, h.zone.now); }
