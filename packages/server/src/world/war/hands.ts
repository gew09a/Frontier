import { LOADS, TICK_MS, WORLD_ABILITIES, breathes, defenceOf, gripOn, holdsOf, regionAt, stillAbout, taleCoins, type HoldStrength, type InteractMeta } from '@frontier/shared';
import { sendInventory } from '../../sim/combat/loot.ts';
import { startWork } from '../../sim/combat/playerCasts.ts';
import { createNpc, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import { addEntity, emitAt, removeEntity, type Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';
import { watch } from '../townsfolk.ts';
import { openShop } from '../vale/trade.ts';
import { captainDown, clockOf, freeHold, ownerIn, struck, touch, watched } from './war.ts';
import type { Hold, War } from './types.ts';

/** What F does in a hold: the fire, the people, and the wagon nobody pulls any more. And what armed locals do by themselves. */

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };

/** Null: the fire can be put out. */
function whyNot(w: War, h: Hold): string | null {
  if (h.s.owner !== 'host') return 'It is out already.';
  const left = stillAbout(h.def.kind, h.s.held);
  if (!captainDown(w, h)) return `Not while whoever commands ${h.def.name} is on their feet.`;
  if (left > 0) return left === 1 ? 'One more of them, and nobody is left to light it again.' : `Too many of them are still about. ${left} fewer, and nobody would light it again.`;
  return null;
}

export function useHold(zone: Zone, p: PlayerEntity, e: NpcEntity, at: number): void {
  const w = zone.war, { hold, job } = e.hold!, h = w?.holds.get(hold);
  if (!w || !h) return;
  if (job === 'fire' || job === 'cart') {
    if (job === 'cart' && !w.carts.some((c) => c.npc === e.id)) return refuse(p, 'Its escort would like a word first.');
    const why = job === 'fire' ? whyNot(w, h) : null;
    if (why) return refuse(p, why);
    if (p.casting || p.mods.stunned) return;
    const def = job === 'fire' ? WORLD_ABILITIES.use_host_fire : WORLD_ABILITIES.use_host_wagon;
    if (p.control.moving) { emitAt(zone, { e: 'castStop', src: p.id, abil: def.id, reason: 'moved' }, p.move.x, p.move.z, p.id); return; }
    return startWork(zone, p, def, e.id, at);
  }
  const d = e.person;
  if (!d) return;
  e.move.yaw = Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z);
  if (job === 'merchant') openShop(zone, p, e.id, d.vendor!);
  const n = Math.floor(zone.now / 5000 + p.id), thanks = h.s.owner === 'free' && h.by.includes(p.name) && n % 2 === 0 ? THANKED[(n >> 1) % THANKED.length]!.replace('$', p.name) : null;
  emitAt(zone, { e: 'say', id: e.id, text: thanks ?? d.lines[n % d.lines.length]! }, e.move.x, e.move.z, p.id);
}
const THANKED = ['$, is it? Sit down. No, on the good crate.', 'We have a list of who gets the last of the beer. You are the list.', 'My mother asked who put it out. I said $. She said: eat something.', 'I would shake your hand, $, but look at mine.', 'You did that with one sword? I have seen six men fail to do that with a bucket.'];
/** The first of them who finds words, a moment after the fire has gone out. */
export function thankSoon(w: War): void {
  if (w.thanks.length === 0) return;
  const { zone } = w;
  w.thanks = w.thanks.filter((t) => {
    if (zone.now < t.at) return true;
    const p = zone.players.get(t.to), e = p && [...zone.npcs.values()].find((o) => o.hold?.hold === t.hold && o.hold.job === 'warden');
    if (!p || !e) return zone.now < t.at + 8000;
    e.move.yaw = Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z);
    emitAt(zone, { e: 'say', id: e.id, text: FIRST[p.id % FIRST.length]!.replace('$', p.name) }, e.move.x, e.move.z);
    return false;
  });
}
const FIRST = ['Out. It is out! Who did that? $? Somebody write that down.', '$. I will remember that name, and I am bad with names.', 'That was you, $? Then this is yours as much as ours. Mostly ours. But still.'];

// ── What people say elsewhere ───────────────────────────────────────────────────

/** In the villages of a country they talk about what goes on in it. Null: nothing new. */
export function gossip(zone: Zone, x: number, z: number, n: number): string | null {
  const w = zone.war, region = w ? regionAt(x, z) : null;
  if (!w || !region) return null;
  const now = clockOf(w), here = holdsOf(region).map((d) => w.holds.get(d.id)!), fresh = here.filter((h) => h.s.since > 0 && now - h.s.since < 6 * 3_600_000).sort((a, b) => b.s.since - a.s.since)[0], march = w.columns.find((c) => c.party && c.party.to.def.region === region), grip = gripOn(region, ownerIn(w)), out: string[] = [];
  if (march) out.push(`They are marching on ${march.party!.to.def.name}. My cousin counted ${march.men.length} of them, and he only counts what is there.`);
  if (fresh?.s.owner === 'free') out.push(fresh.by[0] ? `The fire at ${fresh.def.name} is out. ${fresh.by[0]} did that, they say. I would have liked to see it, from here.` : `The fire at ${fresh.def.name} is out. Nobody knows who, and everybody has an uncle who was there.`, `People have gone up to ${fresh.def.name} with pitchforks and a cheese. We will see which of the two runs out first.`);
  if (fresh?.s.owner === 'host') out.push(`They have ${fresh.def.name} back. It was nice while it lasted.`);
  if (breathes(region, ownerIn(w))) out.push('Flour has gone down. I do not know what to do with my face.');
  else if (grip < 0.6) out.push('There was no levy this week. I have packed anyway. Habit.');
  else if (grip > 0.98) out.push('They take one in five. They used to take one in four, so one says thank you.', 'If you see a white hand on a door, that one has paid. If you see no hand, they have only not been here yet.');
  return out.length ? out[n % out.length]! : null;
}

/** The bar is full. False: it does not count any more. */
export function finishHold(zone: Zone, p: PlayerEntity, e: NpcEntity): boolean {
  const w = zone.war, { hold, job } = e.hold!, h = w?.holds.get(hold);
  if (!w || !h) return false;
  if (job === 'fire') { if (whyNot(w, h)) return false; letGo(w, hold, p); return freeHold(w, hold, p); }
  if (job !== 'cart' || !w.carts.some((c) => c.npc === e.id)) return false;
  w.carts = w.carts.filter((c) => c.npc !== e.id);
  removeEntity(zone, e.id);
  const coins = taleCoins(h.def.level, 0.45);
  p.inv = changePurse(p.inv, coins);
  sendInventory(p);
  p.outbox.push({ t: 'notice', kind: 'info', text: `${h.def.trade ? `${LOADS[h.def.trade][0]!.toUpperCase()}${LOADS[h.def.trade].slice(1)}, and under it the pay chest.` : 'Boots, bread and the pay chest.'} ${h.def.name} will have to do without.` });
  // What does not arrive is missed.
  if (h.s.owner === 'host') { struck(w, h, 'elite', [p]); if (h.s.strength > 1 && !watched(w, h)) h.s = { ...h.s, strength: (h.s.strength - 1) as HoldStrength }; touch(w, h, false); }
  return true;
}

/** One object per kind: snapshots compare by reference. */
const META = new Map<string, Record<string, string | number | boolean | null>>();
export function holdMeta(zone: Zone, p: PlayerEntity, e: NpcEntity): Record<string, string | number | boolean | null> {
  void p;
  const { job, hold } = e.hold!, w = zone.war, free = job === 'cart' && !!w?.carts.some((c) => c.npc === e.id), h = w?.holds.get(hold), ready = job === 'fire' && !!w && !!h && whyNot(w, h) === null, key = `${job}|${free}|${ready}|${e.person?.title ?? ''}`;
  let m = META.get(key);
  if (!m) {
    const use: InteractMeta['use'] = job === 'fire' || free ? 'work' : job === 'cart' ? null : 'talk';
    const meta: InteractMeta = { use, usable: use !== null, ms: job === 'fire' ? WORLD_ABILITIES.use_host_fire.castMs : free ? WORLD_ABILITIES.use_host_wagon.castMs : 0, quest: null, mark: null, ...(e.person ? { title: e.person.title } : {}), ...(job === 'fire' ? { prompt: ready ? 'Put out the fire' : 'Put out the fire (not yet)' } : free ? { prompt: 'See what they were carrying' } : {}), ...(job === 'merchant' ? { services: 'trade' } : {}) };
    META.set(key, m = { ...meta, war: job });
  }
  return m;
}

// ── People who go home ──────────────────────────────────────────────────────────

/** What happens in the moment before the place changes hands: cages open, and somebody looks for words. */
export function letGo(w: War, hold: string, p: PlayerEntity): void { const h = w.holds.get(hold)!; letOut(w, h); w.thanks.push({ to: p.id, hold, at: w.zone.now + 2600 }); }
const THANKS = ['Is it out? Is it really out?', 'I am going home. Nobody is to count me.', 'My hands have forgotten what else they are for.', 'If my wife asks, I was very brave.', 'Eleven weeks. I kept count, so that they would not be the only ones.'];
/** The cages are open. Those in them walk out by the gate and off down the road; the figures of the hold are about to be exchanged for others. */
function letOut(w: War, h: Hold): void {
  const { zone } = w, l = h.layout;
  if (!l) return;
  l.people.filter((q) => q.kind === 'prisoner' || q.kind === 'worker').slice(0, 7).forEach((q, i) => {
    const g = l.gates[0], e = createNpc(zone.nextId(), 'person', 'Prisoner', null, q.x, q.z, q.yaw, zone.collision, { body: q.look });
    e.hold = { hold: h.def.id, job: 'prisoner' };
    addEntity(zone, e);
    const out = { x: l.door.x - h.def.x, z: l.door.z - h.def.z }, len = Math.hypot(out.x, out.z) || 1, far = 60 + i * 5;
    w.walkers.push({ npc: e.id, path: [...(g ? [{ x: g.x - Math.sin(g.yaw) * 4, z: g.z - Math.cos(g.yaw) * 4 }] : []), { x: l.door.x, z: l.door.z }, { x: l.door.x + (out.x / len) * far, z: l.door.z + (out.z / len) * far }], next: 0, pace: 1.7 + i * 0.13 });
    if (i < 2) emitAt(zone, { e: 'say', id: e.id, text: THANKS[(e.id + i) % THANKS.length]! }, q.x, q.z);
  });
}
export function walkHome(w: War): void {
  if (w.walkers.length === 0) return;
  const { zone } = w;
  w.walkers = w.walkers.filter((k) => {
    const e = zone.npcs.get(k.npc), to = k.path[k.next];
    if (!e) return false;
    if (!to) { removeEntity(zone, e.id); return false; }
    const dx = to.x - e.move.x, dz = to.z - e.move.z, d = Math.hypot(dx, dz), step = (k.pace * TICK_MS) / 1000;
    if (d <= step) { k.next++; return true; }
    e.move.x += (dx / d) * step; e.move.z += (dz / d) * step; e.move.y = zone.collision.height(e.move.x, e.move.z); e.move.yaw = Math.atan2(dx, dz); e.spd = k.pace;
    return true;
  });
}

const armed = new Map<string, number>();
/** Zone system: whoever has picked up a pike keeps an eye on the road. */
export function runHoldFolk(zone: Zone): void {
  const w = zone.war;
  if (!w || zone.players.size === 0) return;
  armed.clear();
  for (const e of zone.npcs.values()) if (e.hold && (e.hold.job === 'guard' || e.hold.job === 'warden')) armed.set(e.hold.hold, (armed.get(e.hold.hold) ?? 0) + 1);
  if (armed.size === 0) return;
  for (const e of zone.npcs.values()) {
    if (!e.hold || (e.hold.job !== 'guard' && e.hold.job !== 'warden') || zone.now < e.nextSwingAt) continue;
    const h = w.holds.get(e.hold.hold);
    // They are farmers with crossbows. A handful holds up a party; it takes a well held place, or a player, to beat it.
    if (h) watch(zone, e, 6, defenceOf(h.def, h.s.strength) / armed.get(e.hold.hold)!);
  }
}
