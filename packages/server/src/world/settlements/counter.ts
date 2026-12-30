import { coinText, type Fare, type InteractMeta, type TownService } from '@frontier/shared';
import { boonsOf, cutOf, isOpen, seatAt, type Boons, NO_BOONS } from '@frontier/shared/settlements';
import { applyAura } from '../../sim/combat/auras.ts';
import { sendInventory } from '../../sim/combat/loot.ts';
import { snapshotAttacker } from '../../sim/combat/rules.ts';
import type { NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { openBank } from '../bank.ts';
import { changePurse } from '../purse.ts';
import { inReach } from '../questGiver.ts';
import { servicesOf } from '../vale/talk.ts';
import { openBook } from './book.ts';
import type { Job } from './people.ts';
import { folkOf } from './towns.ts';
import type { Town, Towns } from './types.ts';

/** Talking to people in a settlement, and what their buildings are good for. */

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };

/** The settlement whose man or thing of that kind this player is standing at. */
export function standsAt(zone: Zone, w: Towns, p: PlayerEntity, job: Job): Town | null {
  if (p.state === 'dead') return null;
  for (const e of zone.grid.query(p.move.x, p.move.z, 7, [])) if (e.kind !== 'player' && e.kind !== 'enemy' && e.town?.job === job && inReach(p, e)) return w.all.get(e.town.town) ?? null;
  return null;
}

/** F on somebody or something that belongs to a settlement. */
export function townTalk(zone: Zone, p: PlayerEntity, e: NpcEntity): void {
  const w = zone.towns, t = w?.all.get(e.town!.town);
  if (!w || !t) return;
  const { job } = e.town!;
  if (job === 'board') return openBook(w, p, t, e.id, 'work');
  if (e.role === 'storehouse_chest') return openBank(p, e);
  if (job === 'guard') return;
  if (job === 'villager') { p.outbox.push({ t: 'townfolk', npc: e.id, town: t.s.id, name: e.name, title: '', text: gossip(t, e.id + Math.floor(zone.now / 9000)), services: [] }); return; }
  const d = e.person!;
  e.move.yaw = Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z);
  const services: TownService[] = [...servicesOf(zone, p, d)], home = folkOf(w, p).home === t.s.id;
  if (job === 'crier') { services.push('book'); if (t.s.stage >= 3 && !home) services.push('home'); }
  if (job === 'innkeeper' && !home) services.push('home');
  if (job === 'priest') services.push('bless');
  const fares = job === 'groom' ? faresFrom(w, p, t, 'stables') : job === 'harbourmaster' ? faresFrom(w, p, t, 'harbour') : null;
  if (fares) services.push(job === 'groom' ? 'coach' : 'ship');
  const wrong = d.trainer && d.trainer !== p.classId, text = job === 'crier' && t.s.news[0] ? `${d.lines[Math.floor(zone.now / 9000) % d.lines.length]!} ${t.s.news[0].text}` : wrong ? `I teach ${d.trainer}s, and you are none. ${d.lines[0]!}` : d.lines[Math.floor(zone.now / 6000 + p.id) % d.lines.length]!;
  p.outbox.push({ t: 'townfolk', npc: e.id, town: t.s.id, name: e.name, title: d.title, text, services, ...(fares ? { fares } : {}) });
}
const GOSSIP = ['They say it will be a town one day. They said that about my cousin\'s farm.', 'Do not walk on the beans.', 'I came for a week. That was before the roof.', 'It is quiet. I do not trust it, but I like it.', 'If you are going out there, count your fingers first. For comparison.'];
function gossip(t: Town, n: number): string {
  const { s } = t, own = s.steward ? [`${s.steward.name} runs it. Somebody has to, and it was not going to be me.`, s.tax > 12 ? `${s.tax} in a hundred. ${s.steward.name} must be building something very large.` : 'The taxes are bearable. I would not say that in front of the steward.'] : ['Nobody runs it. It runs downhill, mostly, like everything.'];
  const all = [...GOSSIP, ...own];
  return all[n % all.length]!;
}

/** What F does, for the prompt over the key. One object per kind, because snapshots compare by reference. */
const META = new Map<string, Record<string, string | number | boolean | null>>();
export function townMeta(zone: Zone, p: PlayerEntity, e: NpcEntity): Record<string, string | number | boolean | null> {
  const w = zone.towns, t = w?.all.get(e.town!.town), { job } = e.town!;
  const ready = job === 'board' && w && t ? folkOf(w, p).tasks.some((a) => (a.task.kind === 'deliver' ? a.task.to === t.s.id : a.task.town === t.s.id && a.have >= a.task.need)) : false;
  const services = e.person ? [...servicesOf(zone, p, e.person), ...(job === 'groom' ? ['travel'] : []), ...(job === 'harbourmaster' ? ['travel'] : [])].join() : '';
  const key = `${job}|${e.role}|${ready}|${services}|${e.person?.title ?? ''}`;
  let m = META.get(key);
  if (!m) {
    const use: InteractMeta['use'] = job === 'guard' ? null : e.role === 'storehouse_chest' ? 'bank' : 'talk';
    const meta: InteractMeta = { use, usable: use !== null, ms: 0, quest: ready ? 'ready' : null, mark: ready ? '?' : null, ...(e.person ? { title: e.person.title } : {}), ...(services ? { services } : {}), ...(job === 'board' ? { prompt: 'Read the notices' } : {}) };
    META.set(key, m = { ...meta, town: true, ...(job === 'board' ? { ghost: true } : {}) });
  }
  return m;
}

// ── Services ────────────────────────────────────────────────────────────────────

export function bless(zone: Zone, w: Towns, p: PlayerEntity): void {
  const t = standsAt(zone, w, p, 'priest');
  if (!t) return refuse(p, 'There is nobody here who could do that.');
  if (p.self.combat) return refuse(p, 'Not while something is trying to eat you.');
  applyAura(zone, p, boonsOf(t.s.policy).bless > 1 ? 'blessed_long' : 'blessed', snapshotAttacker(p), zone.now);
  p.outbox.push({ t: 'notice', kind: 'info', text: 'Something cold on your forehead, and a few words you only half understand. It helps.' });
}
/** Sleeping at home does more good than sleeping anywhere else. */
export function restAura(zone: Zone, p: PlayerEntity, npc: NpcEntity): string {
  const w = zone.towns;
  return w && npc.town && folkOf(w, p).home === npc.town.town ? 'at_home' : 'rested';
}

/** Copper for a metre as the crow flies; ships are slower and cheaper. */
const COACH_RATE = 0.055, SHIP_RATE = 0.04, LEAST_FARE = 25;
export function faresFrom(w: Towns, p: PlayerEntity, t: Town, by: 'stables' | 'harbour'): Fare[] {
  const { fares } = boonsOf(t.s.policy), free = (t.s.policy.trade ?? 0) >= 3 && folkOf(w, p).home === t.s.id;
  return [...w.all.values()].filter((o) => o !== t && isOpen(o.s, by)).map((o): Fare => {
    const far = Math.round(Math.hypot(o.s.x - t.s.x, o.s.z - t.s.z));
    return { to: o.s.id, name: o.s.name, far, cost: free ? 0 : Math.max(LEAST_FARE, Math.round(far * (by === 'harbour' ? SHIP_RATE : COACH_RATE) * (1 + p.level * 0.04) * fares)) };
  }).sort((a, b) => a.far - b.far);
}
export function ride(zone: Zone, w: Towns, p: PlayerEntity, to: string): void {
  for (const [job, by] of [['groom', 'stables'], ['harbourmaster', 'harbour']] as const) {
    const t = standsAt(zone, w, p, job), fare = t && faresFrom(w, p, t, by).find((f) => f.to === to), goal = w.all.get(to);
    if (!t || !fare || !goal) continue;
    if (p.self.combat) return refuse(p, 'You can\'t do that in combat.');
    if (p.inv.coins < fare.cost) return refuse(p, `That costs ${coinText(fare.cost)}. You have ${coinText(p.inv.coins)}.`);
    p.inv = changePurse(p.inv, -fare.cost);
    sendInventory(p);
    if (t.s.steward) { t.s.treasury += Math.floor(fare.cost / 2); w.dirty.add(t.s.id); if (p.characterId !== null) w.linked.add(p.characterId); w.saveSoon = true; }
    zone.departures.push({ player: p, to: zone.def.id, at: { ...wakeOf(goal), yaw: 0 } });
    return;
  }
  refuse(p, 'Nobody here is going there.');
}

/** Where one comes to in a settlement: before its waystone. */
export const wakeOf = (t: Town): { x: number; z: number } => (t.layout ? { x: t.layout.plan.greens.wake.x, z: t.layout.plan.greens.wake.z } : { x: t.s.x, z: t.s.z });

/** A merchant has sold something: the town gets its share. */
export function taxSale(zone: Zone, npcId: number, p: PlayerEntity, price: number): void {
  const w = zone.towns, e = zone.npcs.get(npcId), t = w && e?.town ? w.all.get(e.town.town) : undefined;
  if (!w || !t) return;
  const cut = cutOf(t.s, price);
  if (cut <= 0) return;
  t.s.treasury += cut;
  w.dirty.add(t.s.id);
  if (p.characterId !== null) w.linked.add(p.characterId);
  w.saveSoon = true;
}

// ── What a place's name is worth in its country ─────────────────────────────────

/** Asked for every blow, so it only looks at a table. */
export function boonsAt(zone: Zone, x: number, z: number): Boons {
  const w = zone.towns;
  if (!w?.country) return NO_BOONS;
  const seat = seatAt(w.country, x, z);
  if (!seat || seat.stage < 4) return NO_BOONS;
  const t = w.all.get(seat.id);
  if (!t || Object.keys(t.s.policy).length === 0) return NO_BOONS;
  return boonsOf(t.s.policy);
}
/** Back from the dead: at home if there is one, else the nearest settlement with a stone, else what the land offers. Null: nothing of ours is near enough. */
export function wakeUpAt(w: Towns, home: string | null, x: number, z: number, else_: number, mayStay: (at: { x: number; z: number }) => boolean = () => true): { x: number; z: number; yaw: number } | null {
  const h = home === null ? undefined : w.all.get(home), REACH = 1_800;
  let best: Town | null = h && h.s.stage >= 3 && Math.hypot(h.s.x - x, h.s.z - z) < REACH ? h : null, d = best ? 0 : else_;
  if (!best) for (const t of w.all.values()) { const q = Math.hypot(t.s.x - x, t.s.z - z); if (t.s.stage >= 3 && q < d && mayStay(t.s)) { d = q; best = t; } }
  return best ? { ...wakeOf(best), yaw: 0 } : null;
}
