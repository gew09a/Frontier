import { TICK_MS, addThreat, clearThreat, hiddenFromAbove, resolveCollisions } from '@frontier/shared';
import { DEEP, isCampGround, yardOf } from '@frontier/shared/frontline';
import { leavePlace } from '../../../sim/ai/place.ts';
import { requestState, type Stand } from '../../../sim/ai/types.ts';
import { CROUCHED, overlooks } from '../../../sim/ai/unseen.ts';
import { addThreatTo, joinFight } from '../../../sim/combat/threat.ts';
import { isAloft, type EnemyEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, rouse, type Zone } from '../../../sim/zone.ts';
import { searchWay, type Search } from '../../realm/path.ts';
import type { FrontWar } from '../war/state.ts';
import { outpostSpawn, type Camp, type Front } from './state.ts';
import { holderOf, walkTo } from './yards.ts';

/**
 * A camp of theirs fights as a camp (docs/FRONTLINE.md, "A camp under attack"). Somebody of them is hit, or sees one of us: a shout, and within a few seconds all of them know. At a camp with
 * tents everybody comes. Behind earthworks about half of them come out, the others man the works, strike over them and shoot; once half of those outside are down the rest falls back, and
 * one has to go in. In a fort the gate is shut and whoever shoots is up on a tower; a squad comes out at whoever stands off, and the gate stays open behind it. Nobody sits still to be shot.
 * Every one of them is as strong as anywhere else. A small node has no camp, and nobody is called there.
 */
const EVERY = 5, /** Whoever is so near is part of it; and with nobody left there for so long it is over, and they go back to their places. */ NEAR_M = 58, OVER_MS = 3500;
/** The shout gets to somebody after so long, and so much later for every metre. */
const HEARS_MS = 450, HEARS_M_MS = 75;
/** So many of ten come out from behind earthworks, and out of a fort; never fewer than that. */
const OUT = { works: 0.5, fort: 0.4, least: 3 } as const;
/** In a fort they come out when somebody has stood before it for so long; from behind works, and for the second time, when they are shot at by somebody they cannot get at. */
const STANDS_OFF_MS = 7000, SHOT_MS = 3500;
/** How far somebody reaches over the works; and how far from his place he goes for whoever has got in. */
const OVER_M = 3.4, IN_M = 11, RUN = 5.6, HIGH: Readonly<Record<string, number>> = { field_lookout: 4.5, host_tower: 6.5 };
/** From a lookout and from a tower one sees whoever comes so near, by stage; the arrow of the page leads further round them than that (client ui/frontline/avoid.ts). */
const SEES_M = [0, 0, 0, 30, 40] as const;
const CRIES = ['To arms! They are here!', 'Everyone up! We are under attack!', 'To your weapons! They are at the camp!'] as const, OUT_CRIES = ['Open the gate! Drive them off!', 'Out with you! Drive them off!'] as const, BACK_CRIES = ['Back! Behind the works!', 'Fall back! Let them come to us!'] as const;
interface Pt { readonly x: number; readonly z: number }
interface Fight {
  readonly since: number; readonly at: Pt; readonly high: Stand[]; readonly works: Stand[]; readonly inner: Stand[]; readonly gate: { readonly in: Pt; readonly out: Pt } | null; /** Who has heard it, by entity id. */ readonly heard: Set<number>;
  /** Those who are outside now, and how many they were. */ readonly out: Set<number>; sent: number; /** The gate stands open from now on. */ open: boolean; lastAt: number; /** When somebody last came out. */ outAt: number; /** Since when somebody in there is being shot by somebody he cannot get at, and his health then. */ shotAt: number; readonly hp: Map<number, number>;
  /** A squad that is on its way out: who, and for whom they are looking a way. */ squad: { readonly men: readonly number[]; readonly way: Search } | null;
}
const fights = new WeakMap<Camp, Fight>();
const live = (e: EnemyEntity | undefined): e is EnemyEntity => e !== undefined && e.state !== 'dead' && e.hp > 0, far = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.z - b.z), shoots = (e: EnemyEntity): boolean => e.def.preferredRange > 6;
/** Whoever commands there stays inside, and comes out when hardly anybody is left. */
const isChief = (e: EnemyEntity): boolean => outpostSpawn(e.slot?.spawn)?.chief === true, LAST = 2;
const stageOf = (c: Camp): number => Math.floor(c.wire.lvl / 4);
const isCamp = (f: FrontWar, c: Camp): boolean => c.wire.lvl >= 8 && holderOf(c) === 'theirs' && isCampGround(f.plan, c.d);
/** The gate of a fort is shut as long as somebody is there to shut it, until a squad has come out. */
export const isBarred = (f: FrontWar, c: Camp): boolean => c.wire.lvl >= 16 && isCamp(f, c) && c.wire.men >= 1 && !fights.get(c)?.open;
export const fightAt = (c: Camp): { readonly out: number; readonly open: boolean } | undefined => { const q = fights.get(c); return q && { out: q.out.size, open: q.open }; };

/** Every tick; looks round four times a second. `told`: the gate of one of them stands another way now. */
export function defendCamps(f: FrontWar, o: Front, told: () => void): void {
  const { zone } = f; if (zone.tick % EVERY !== 2) return; let men: Map<string, EnemyEntity[]> | null = null, turned = false;
  for (const c of o.camps.values()) {
    if (!isCamp(f, c)) { fights.delete(c); continue; }
    if (!men) { men = new Map(); for (const s of zone.slots) { const q = s.entityId === null ? null : outpostSpawn(s.spawn), e = q ? zone.enemies.get(s.entityId!) : undefined; if (!q || !live(e)) continue; const l = men.get(q.outpost); if (l) l.push(e); else men.set(q.outpost, [e]); } }
    const all = men.get(c.d.id) ?? [], q = fights.get(c);
    if (!q) { const first = all.find((e) => e.threat.entries.size > 0 && e.ai.state !== 'evade'); if (first) begin(f, c, first); else if (c.wire.lvl >= 12 && all.length) spy(f, c, all); continue; }
    turned = tend(f, c, q, all) || turned;
  }
  if (turned) told();
}
/** The first of them who can speak. */
function cry(zone: Zone, of: readonly EnemyEntity[], lines: readonly string[]): void { const e = of.find((q) => !/hound|imp|bear|altar|pyre/.test(q.def.id)); if (e) emitAt(zone, { e: 'say', id: e.id, text: lines[(e.id + zone.tick) % lines.length]!, aside: true }, e.move.x, e.move.z); }

/** Somebody up there has seen one of us. */
function spy(f: FrontWar, c: Camp, all: readonly EnemyEntity[]): void {
  const { zone } = f, m = SEES_M[Math.min(4, stageOf(c)) as 0]; for (const p of zone.players.values()) {
    if (p.state === 'dead' || p.own?.unnoticed || isAloft(p) || p.aboard || far(p.move, c.d) > m || !highIn(f, c).some((h) => !hiddenFromAbove(zone.collision, h.x, zone.collision.height(h.x, h.z) + h.up!, h.z, p.move.x, p.move.y, p.move.z)) || (CROUCHED.has(p) && overlooks(zone, p, far(p.move, c.d), m, EVERY * TICK_MS, DEEP.sneak.earM, null, c.d))) continue;
    const e = [...all].filter((q) => q.ai.state !== 'evade').sort((a, b) => Number(shoots(b)) - Number(shoots(a)) || far(a.move, p.move) - far(b.move, p.move))[0]; if (e) { addThreatTo(zone, e, p.id, 1); begin(f, c, e); } return;
  }
}
/** Lookouts and towers that stand there. */
function highIn(f: FrontWar, c: Camp): Stand[] { const y = yardOf(f.plan, c.d, 'theirs'), at = c.wire.lvl / 4; return y.items.flatMap(({ it: t, from, to }): Stand[] => (HIGH[t.kind] === undefined || from < 0 || from > at + 1e-6 || at >= to ? [] : [{ x: t.x, z: t.z, r: 0, up: HIGH[t.kind]! }])); }
function begin(f: FrontWar, c: Camp, first: EnemyEntity): void {
  const { zone } = f, y = yardOf(f.plan, c.d, 'theirs'), at = c.wire.lvl / 4, fort = at >= 4, stands = y.items.filter((q) => !q.bar && q.from >= 0 && q.from <= at + 1e-6 && at < q.to).map((q) => q.it), free = (p: Pt): boolean => { const r = resolveCollisions(zone.collision, p.x, p.z, 0.5); return Math.hypot(r.x - p.x, r.z - p.z) < 0.25; }, { fire } = y;
  const high = highIn(f, c);
  // Two behind every length of the works, an arm's length from whoever comes up to it.
  const works = fort ? [] : stands.filter((t) => (t.kind === 'field_half_palisade' || t.kind === 'field_barricade') && far(t, fire) < 34).flatMap((t) => { const out = Math.atan2(t.x - fire.x, t.z - fire.z), s = Math.sin(out), k = Math.cos(out); return [-1.25, 1.25].flatMap((a): Stand[] => { const p = { x: t.x - s * 1.75 + k * a, z: t.z - k * 1.75 - s * a }; return free(p) ? [{ ...p, r: IN_M, out, over: OVER_M }] : []; }); });
  const g = fort ? stands.find((t) => t.kind === 'field_gate') : undefined, gate = g ? { in: { x: g.x - Math.sin(g.yaw) * 4, z: g.z - Math.cos(g.yaw) * 4 }, out: { x: g.x + Math.sin(g.yaw) * 4, z: g.z + Math.cos(g.yaw) * 4 } } : null, inner: Stand[] = [];
  // Inside: at the gate of a fort, and round the fire.
  for (let i = 0; i < 60 && inner.length < 18; i++) { const mid = gate && i % 2 ? { x: gate.in.x + (fire.x - gate.in.x) * 0.25, z: gate.in.z + (fire.z - gate.in.z) * 0.25 } : fire, r = 2.6 + i * 0.13, a = i * 2.399963, p = { x: mid.x + Math.sin(a) * r, z: mid.z + Math.cos(a) * r }; if (free(p) && !inner.some((o) => far(o, p) < 1.5)) inner.push({ ...p, r: IN_M + 2 }); }
  fights.set(c, { since: zone.now, at: { x: first.move.x, z: first.move.z }, high, works, inner, gate, heard: new Set(), out: new Set(), sent: 0, open: false, lastAt: zone.now, outAt: zone.now, shotAt: 0, hp: new Map(), squad: null }); cry(zone, [first], CRIES);
}
/** True: the gate has been opened. */
function tend(f: FrontWar, c: Camp, q: Fight, all: readonly EnemyEntity[]): boolean {
  const { zone } = f, { d } = c, stage = stageOf(c), us = [...zone.players.values()].filter((p) => p.state !== 'dead' && far(p.move, d) < NEAR_M && !p.own?.unnoticed && all.some((e) => e.threat.entries.has(p.id)));
  if (us.length) q.lastAt = zone.now; else if (zone.now - q.lastAt > OVER_MS) { for (const e of all) calm(zone, e); fights.delete(c); return q.open; } if (!us.length) return false;
  const nearest = (e: EnemyEntity): PlayerEntity => us.reduce((a, b) => (far(b.move, e.move) < far(a.move, e.move) ? b : a)), know = (e: EnemyEntity): void => { rouse(zone, e); if (!e.threat.entries.size) { if (e.march) e.march = null; joinFight(zone, e, nearest(e).id, 0); } for (const p of us) if (!e.threat.entries.has(p.id)) addThreat(e.threat, p.id, 1); };
  // The shout goes round. Whoever runs for it takes his place, or comes out.
  const fresh: EnemyEntity[] = [];
  for (const e of all) { if (e.ai.state === 'evade') { q.heard.delete(e.id); q.out.delete(e.id); continue; } if (q.squad?.men.includes(e.id) || (e.march && !e.march.arrived && !us.some((p) => far(p.move, e.move) < 13))) continue; if (!q.heard.has(e.id)) { if (e.threat.entries.size === 0 && zone.now < q.since + HEARS_MS + far(e.move, q.at) * HEARS_M_MS) continue; q.heard.add(e.id); fresh.push(e); } know(e); }
  const up = all.filter((e) => q.heard.has(e.id)), taken = new Set(up.map((e) => e.stand)), place = (e: EnemyEntity, lists: readonly (readonly Stand[])[]): void => { for (const l of lists) { const s = l.filter((p) => !taken.has(p)).sort((a, b) => far(a, e.move) - far(b, e.move))[0]; if (s) { taken.add(s); e.stand = s; requestState(e, 'stand'); return; } } /* No room left: where he is at home. */ e.stand = { x: e.home.x, z: e.home.z, r: IN_M }; requestState(e, 'stand'); };
  for (const e of fresh) if (isChief(e) && !e.stand) place(e, [q.inner]);
  const chief = up.find(isChief); if (chief?.stand && up.length === all.length && all.length - 1 <= LAST) { leavePlace(zone, chief); requestState(chief, 'chase'); q.out.add(chief.id); }
  if (stage >= 3 && fresh.length) {
    // As many of those who strike as are to come out are the nearest to us; whoever shoots gets up on something, if there is room.
    const most = stage >= 4 ? 0 : Math.max(OUT.least, Math.round(all.length * OUT.works)); for (const e of [...fresh].sort((a, b) => far(a.move, nearest(a).move) - far(b.move, nearest(b).move))) { if (e.stand) continue; if (shoots(e)) place(e, [q.high, q.works, q.inner]); else if (q.sent < most) { q.sent++; q.out.add(e.id); } else place(e, [q.works, q.inner]); }
  }
  if (stage < 3) return false; let opened = false;
  for (const id of q.out) if (!live(zone.enemies.get(id))) q.out.delete(id);
  // With half of them down whoever is still outside falls back.
  if (!q.squad && q.out.size > 0 && q.out.size <= q.sent / 2 && up.some((e) => e.stand)) { const back = [...q.out].map((id) => zone.enemies.get(id)!).filter((e) => !e.march || e.march.arrived); cry(zone, back, BACK_CRIES); for (const e of back) { if (isChief(e)) continue; q.out.delete(e.id); e.march = null; place(e, [q.works, q.inner]); } if (!q.out.size) { q.sent = 0; q.outAt = zone.now; } }
  // Shot at by somebody he cannot get at.
  let shot = false; for (const e of up) { const had = q.hp.get(e.id) ?? e.hp; if (e.hp < had - 1 && e.stand && e.ai.state === 'stand') shot = true; q.hp.set(e.id, e.hp); } if (shot) q.shotAt ||= zone.now; else if (q.shotAt && zone.now - q.shotAt > SHOT_MS * 2.5) q.shotAt = 0;
  const waits = up.filter((e) => e.stand && !shoots(e) && !isChief(e) && e.ai.state === 'stand'), due = (stage >= 4 && !q.open && zone.now - q.since > STANDS_OFF_MS) || (q.shotAt > 0 && zone.now - q.shotAt > SHOT_MS && zone.now - q.outAt > SHOT_MS);
  if (due && !q.squad && !q.out.size && waits.length) {
    const aim = us.reduce((a, b) => (far(b.move, d) > far(a.move, d) ? b : a)), n = Math.max(OUT.least, Math.round(waits.length * (stage >= 4 && !q.open ? OUT.fort / 0.6 : 0.5))), men = waits.sort((a, b) => far(a.move, q.gate?.in ?? aim.move) - far(b.move, q.gate?.in ?? aim.move)).slice(0, waits.length - n < 2 ? waits.length : n); q.shotAt = 0; q.outAt = zone.now; cry(zone, men, OUT_CRIES);
    // Out of a fort there is one way; from behind works they simply come.
    if (q.gate) { q.squad = { men: men.map((e) => e.id), way: searchWay(zone.collision, q.gate.out, { x: aim.move.x, z: aim.move.z }) }; if (!q.open) opened = q.open = true; } else for (const e of men) { delete e.stand; requestState(e, 'chase'); q.out.add(e.id); } q.sent = men.length;
  }
  if (q.squad) { const way = q.squad.way.advance(4); if (way) { const { squad, gate } = q; q.squad = null; squad.men.forEach((id, i) => { const e = zone.enemies.get(id); if (!live(e)) return; leavePlace(zone, e); clearThreat(e.threat); e.target = null; e.state = 'idle'; q.out.add(id); walkTo(zone, e, [gate!.in, gate!.out, ...way.slice(1)], RUN, `camp:${d.id}`, ((i % 3) - 1) * 0.8, null); }); } }
  // Only those up on something are left: they come down.
  if (up.length && up.length === all.length && up.every((e) => e.stand?.up !== undefined)) for (const e of up) { leavePlace(zone, e); requestState(e, 'chase'); q.out.add(e.id); }
  return opened;
}
/** It is over: everybody back to where he sits. */
function calm(zone: Zone, e: EnemyEntity): void {
  const s = e.slot?.spawn; if (s) { e.home.x = s.x; e.home.z = s.z; } if (e.march?.siege?.startsWith('camp:')) e.march = null; if (e.ai.state === 'evade') return; leavePlace(zone, e); if (e.threat.entries.size > 0 || far(e.move, e.home) > 3 || e.hp < e.stats.maxHp) requestState(e, 'evade');
}
