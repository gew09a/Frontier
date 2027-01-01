import { ENEMIES, ENEMY_ABILITIES, FOOTPRINTS, clearThreat, type EnemyId } from '@frontier/shared';
import { ANSWER, aheadOf, behindWall, foeFor, hasEngine, idsOf, isBegun, landOf, levelOf, linkBetween, linksOf, mainGate, muster, nodeOf, pointsFrom, ringAt, streetsOf, tierAt, wornBy, type News, type NodeId, type Stage, type ThingKey } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import { damage } from '../../../sim/combat/damage.ts';
import { snapshotAttacker } from '../../../sim/combat/rules.ts';
import { stopCasting } from '../../../sim/combat/stopCasting.ts';
import { cancelTelegraphs, warnAt } from '../../../sim/combat/telegraphs.ts';
import { createEnemy, type EnemyEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity } from '../../../sim/zone.ts';
import { searchWay } from '../../realm/path.ts';
import { comeFrom } from './bell.ts';
import { leaveHim } from './road.ts';
import { frontSpawn } from './people.ts';
import { act } from './run.ts';
import { ON_NEWS, lendHand, nearestTo, luckOf, selfOf, type FrontWar, type Site } from './state.ts';

/**
 * The fight through a town of theirs while somebody is there to see it (shared/src/frontline/places/streets.ts says what its stages are, layouts/streets.ts
 * where). The rules count men; here they stand behind their barricade, come out of doors when somebody calls, and run when it breaks. Nobody is there all at
 * once, and nobody is gone all at once.
 */
interface Pt { x: number; z: number }
interface Come { from: Pt; /** With no door near. */ or?: Pt; until: number }
interface Town { /** Whoever is new, by the key of his place, and where he comes from. */ comers: Map<string, Come>; /** Where the next ones for each stage come from; without one, out of the nearest door. */ from: (Come | null)[]; pitchAt: number; engineAt: number; /** They have been told what comes out of the sky. */ found: boolean; out: boolean }
const towns = new WeakMap<Site, Town>();
const townOf = (s: Site): Town => { let t = towns.get(s); if (!t) towns.set(s, t = { comers: new Map(), from: [null, null, null], pitchAt: 0, engineAt: 0, found: false, out: false }); return t; };
const SEEN_M = 160, RUN = 5.4, COMING_MS = 6000, ORIGIN_MS = 16_000;
export const stageKey = (k: number, i: number): string => `st${k}.${i}`;

/** Out in the road before the gate through which one comes to it. */
function gateOf(f: FrontWar, id: NodeId, out = 5): Pt { const d = nodeOf(f.plan, id), r = ringAt(d), g = r.gates[mainGate(d, r.gates)] ?? d.banner, l = Math.hypot(g.x - d.x, g.z - d.z) || 1; return { x: g.x + ((g.x - d.x) / l) * out, z: g.z + ((g.z - d.z) / l) * out }; }
/** The nearest door that is not under somebody's nose. Behind the wall: whoever came out of a hut before it would stand there for good, and nobody in the town could get at him. */
const HOUSES: ReadonlySet<string> = new Set(['hide_hut', 'burrow_hut', 'byre', 'vhar_hall', 'war_tent', 'host_tent']);
export function doorNear(f: FrontWar, s: Pick<Site, 'id' | 'layout'>, p: Pt): Pt | null {
  const at = nodeOf(f.plan, s.id); let best: Pt | null = null, d = 60;
  for (const q of s.layout!.structures) if (HOUSES.has(q.kind)) { const b = FOOTPRINTS[q.kind], out = (b.k === 'box' ? b.hz : b.k === 'circle' ? b.r : 0) * q.s + 1, o = { x: q.x + Math.sin(q.yaw) * out, z: q.z + Math.cos(q.yaw) * out }, l = Math.hypot(o.x - p.x, o.z - p.z); if (l < d && l > 5 && behindWall(at, o) && nearestTo(f.zone, o.x, o.z) > 11) { d = l; best = o; } }
  return best;
}

/** Between the houses, and not through them: a man who runs knows his own town. */
function wayTo(f: FrontWar, a: Pt, b: Pt): Pt[] { const w = searchWay(f.zone.collision, { x: a.x, z: a.z }, { x: b.x, z: b.z }).advance(SEARCH); return w && w.length > 1 ? [...w.slice(1), { x: b.x, z: b.z }] : [{ x: b.x, z: b.z }]; }
/** Milliseconds he may think about it; then he runs straight on. */
const SEARCH = 4;

/** He breaks off and runs there; nobody he passes is his business. Whoever hits him once more has him. */
function flee(f: FrontWar, e: EnemyEntity, node: NodeId, stage: Stage | null, way: readonly Pt[], run = RUN): void {
  const { zone } = f;
  if (e.casting) { stopCasting(zone, e, 'cancelled'); cancelTelegraphs(zone, e.id, true); }
  clearThreat(e.threat); e.target = null; if (e.duel) e.duel.until = zone.now; if (e.slot) e.slot.entityId = null;
  delete e.perch; e.mild = true; e.ai.doing = null; e.state = 'idle';
  e.march = { path: [{ x: e.move.x, z: e.move.z }, ...way], next: 1, aside: ((e.id % 3) - 1) * 1.3, arrived: false, siege: 'flee', patrol: false, run, gate: 0, yard: null, prowlAt: 0 }; requestState(e, 'march');
  const had = f.foes.get(e.id); f.foes.set(e.id, { t: 'flee', node, stage, to: way.at(-1)!, since: had?.t === 'flee' ? had.since : zone.now });
}
const byKey = (f: FrontWar, id: NodeId, keys: ReadonlySet<string>): EnemyEntity[] => [...f.zone.enemies.values()].filter((e) => { const q = e.state === 'dead' ? null : frontSpawn(e.slot?.spawn); return q !== null && q.front === id && keys.has(q.key); });
/** A quarter has broken: whoever still stood in it runs to him who commands, and is not seen again. */
export function giveWay(f: FrontWar, s: Site, keys: readonly string[]): void { const c = nodeOf(f.plan, s.id).captain; for (const e of byKey(f, s.id, new Set(keys))) flee(f, e, s.id, null, wayTo(f, e.move, c)); }
/** The last ones of a camp before the walls (people.ts, roster). */
export function runForTheGate(f: FrontWar, s: Site, keys: readonly string[]): void { if (f.war.nodes[s.id].phase === 'enemy') for (const e of byKey(f, s.id, new Set(keys))) flee(f, e, s.id, Math.min(2, f.war.nodes[s.id].siege?.won ?? 0) as Stage, wayTo(f, e.move, gateOf(f, s.id, -2))); }

/** As many men in each stage as the rules say. Who has fallen in a fight is known already; whoever is added gets a number nobody has had, for a dead man still lies in his. */
export function streetRoster(f: FrontWar, s: Site): string {
  const n = f.war.nodes[s.id], q = n.phase === 'enemy' ? n.siege : undefined;
  if (!q) { s.streets.length = 0; return ''; }
  const t = townOf(s), seen = s.layout !== null && [nodeOf(f.plan, s.id).banner, ...s.layout.stages].some((o) => nearestTo(f.zone, o.x, o.z) < SEEN_M);
  q.stages.forEach((c, k) => {
    const men = Math.ceil(c.men), list = s.streets[k];
    if (!list || (!seen && !isBegun(q))) { s.streets[k] = Array.from({ length: men }, () => true); return; }
    let alive = list.filter(Boolean).length; const gone: string[] = [];
    for (let i = list.length - 1; i >= 0 && alive > men; i--) if (list[i]) { list[i] = false; alive--; gone.push(stageKey(k, i)); }
    // The stage has broken: back to the next one. Otherwise something burns that they want to save.
    if (gone.length && seen) { const broke = q.won > k, store = s.layout!.things.find((o) => o.key === 'street.store'), to = broke ? s.layout!.stages[k + 1] ?? nodeOf(f.plan, s.id).captain : store ?? nodeOf(f.plan, s.id).captain; for (const e of byKey(f, s.id, new Set(gone))) flee(f, e, s.id, broke && k < 2 ? (k + 1) as Stage : null, wayTo(f, e.move, to)); }
    for (; alive < men; alive++) { list.push(true); if (seen) { const o = t.from[k], at = o && o.until > f.zone.now ? o.from : null; t.comers.set(stageKey(k, list.length - 1), { from: at ?? { x: NaN, z: NaN }, until: f.zone.now + COMING_MS }); } }
  });
  return `${q.won}${q.down.join('')}${s.streets.map((l) => l.map(Number).join('')).join('.')}`;
}

/** Somebody new in a camp or a quarter while one of us looks on: nobody stands there all of a sudden. He runs in, out of the nearest door, or through the gate where there is none; to a camp before the walls out of the gate. */
export function comesIn(f: FrontWar, s: Site, key: string, to: Pt | undefined, outside: boolean): void {
  if (!to || s.layout === null || nearestTo(f.zone, to.x, to.z) > SEEN_M) return; const gate = gateOf(f, s.id, outside ? -2 : 5);
  townOf(s).comers.set(key, { from: outside ? gate : { x: NaN, z: NaN }, or: gate, until: f.zone.now + COMING_MS });
}
/** Where whoever belongs there starts from, if he is one of those who are new: put there at once, or he would be seen on his spot before he runs to it. */
export function comesFrom(f: FrontWar, s: Site, key: string, to: Pt): Pt | undefined {
  const c = towns.get(s)?.comers.get(key); if (!c || c.until < f.zone.now || !s.layout) return undefined; const from = Number.isNaN(c.from.x) ? doorNear(f, s, to) ?? c.or : c.from; return from && Math.hypot(from.x - to.x, from.z - to.z) > 4 ? { x: from.x, z: from.z } : undefined;
}
/** Every tick, after the spawner: those who are new run to where they belong. */
export function tendComers(f: FrontWar, s: Site): void {
  const t = towns.get(s); if (!t?.comers.size) return;
  for (const e of f.zone.enemies.values()) {
    const p = e.state === 'dead' ? null : frontSpawn(e.slot?.spawn); if (p?.front !== s.id || !t.comers.has(p.key)) continue; t.comers.delete(p.key); if (!p.comes || e.threat.entries.size > 0) continue;
    const from = { x: e.move.x, z: e.move.z }, way = wayTo(f, from, p); e.move.x = p.x; e.move.z = p.z; comeFrom(f, e, from, way);
  }
  for (const [key, c] of t.comers) if (c.until < f.zone.now) t.comers.delete(key);
}
/** Every tick, after the spawner: whoever is new comes from somewhere; whoever stands on a deck stands on it. */
export function tendStreetPeople(f: FrontWar, s: Site): void {
  const q = f.war.nodes[s.id].siege, t = towns.get(s); if (!q || !t || !s.layout) return;
  // Those who have the say come out of the keep.
  const out = s.wire.cap === 'out'; if (out && !t.out) { const c = nodeOf(f.plan, s.id).captain; for (const [i, key] of ['captain', 'guard.0', 'guard.1', 'guard.2', 'guard.3', 'guard.4'].entries()) { const r = (i % 3) - 1, b = 11 + (i > 2 ? 1.6 : 0); t.comers.set(key, { from: { x: c.x + Math.cos(c.yaw) * r * 1.8 - Math.sin(c.yaw) * b, z: c.z - Math.sin(c.yaw) * r * 1.8 - Math.cos(c.yaw) * b }, until: f.zone.now + COMING_MS }); } } t.out = out;
  for (const e of f.zone.enemies.values()) {
    const p = e.state === 'dead' ? null : frontSpawn(e.slot?.spawn); if (!p || p.front !== s.id) continue;
    if (p.up !== undefined && e.perch === undefined && e.slot?.entityId === e.id) { e.perch = f.zone.collision.height(p.x, p.z) + p.up; e.move.x = e.home.x = p.x; e.move.z = e.home.z = p.z; e.move.y = e.perch; }
  }
}

// ── What stands there and what it does ──────────────────────────────────────────

const PITCH = { everyMs: 24_000, firstMs: 7000, reachM: 13, burnsM: 11, share: 0.62 } as const;
/** While the ward hangs those behind the first barricade leave whoever speaks before the gate to those who come out at him. */
const BEHIND_WARD_M = 7;
/** Once a second: the kettle over the street, as long as somebody is there to tip it. */
export function tendPitch(f: FrontWar, s: Site): void {
  const warded = f.gates.has(s.id); for (const e of f.zone.enemies.values()) { const p = frontSpawn(e.slot?.spawn); if (p?.front === s.id && p.stage === 0) { p.own ??= p.ear ?? null; if (warded) p.ear = BEHIND_WARD_M; else if (p.own === null) delete p.ear; else p.ear = p.own; } }
  const q = f.war.nodes[s.id].siege, t = townOf(s), { zone } = f; if (!q || q.won > 0 || q.done.includes('pitch') || !s.layout) return;
  const k = s.layout.things.find((o) => o.key === 'street.pitch'); if (!k) return;
  const by = [...zone.enemies.values()].find((e) => e.state !== 'dead' && e.threat.entries.size > 0 && frontSpawn(e.slot?.spawn)?.front === s.id && frontSpawn(e.slot?.spawn)?.stage === 0 && Math.hypot(e.move.x - k.x, e.move.z - k.z) < 22);
  if (!by) { t.pitchAt = Math.max(t.pitchAt, zone.now + PITCH.firstMs); return; }
  if (zone.now < t.pitchAt) return;
  const there = [...zone.players.values()].filter((p) => p.state !== 'dead' && Math.hypot(p.move.x - k.x, p.move.z - k.z) < PITCH.reachM); if (!there.length) return;
  t.pitchAt = zone.now + PITCH.everyMs; for (const p of there.slice(0, 3)) warnAt(zone, by, ENEMY_ABILITIES.e_cinderfall!, p.move.x, p.move.z);
}
/** Once a second: whoever comes for a stage that we have just taken, as many as the rules count. Out of the next one, or out of the houses if we stand there already. */
export function tendPush(f: FrontWar, s: Site): void {
  const { zone, plan } = f, q = f.war.nodes[s.id], push = q.phase === 'enemy' ? q.siege?.push : undefined, men: EnemyEntity[] = [];
  for (const [id, r] of f.foes) if (r.t === 'push' && r.node === s.id) { const e = zone.enemies.get(id); if (!e) { f.foes.delete(id); continue; } if (e.state === 'dead') continue; if (!push || push.until === null) { f.foes.delete(id); leaveHim(f, e); } else men.push(e); }
  if (!push || push.until === null || !s.layout) return;
  const to = s.layout.stages[push.stage], c = nodeOf(plan, s.id).captain, next = s.layout.stages[push.stage + 1] ?? { x: c.x - Math.sin(c.yaw) * 11, z: c.z - Math.cos(c.yaw) * 11 }; if (!to || nearestTo(zone, to.x, to.z) > SEEN_M) return;
  const tier = tierAt(plan, f.war, s.id), level = levelOf(plan, s.id, tier), want = Math.ceil(push.men), kinds = muster(tier, Math.max(2, want), false), door = nearestTo(zone, next.x, next.z) > 16 ? next : doorNear(f, s, next) ?? next; let way: Pt[] | null = null;
  for (let i = men.length; i < want; i++) {
    const a = Math.atan2(to.x - door.x, to.z - door.z), r = ((i % 3) - 1) * 1.8, b = Math.floor(i / 3) * 1.9, x = door.x + Math.cos(a) * r - Math.sin(a) * b, z = door.z - Math.sin(a) * r - Math.cos(a) * b;
    const e = createEnemy(zone.nextId(), ENEMIES[foeFor(kinds[i % kinds.length]!, level, luckOf(`${s.id}:push${push.stage}:${i}`), { land: landOf(s.id), man: i, good: nodeOf(plan, s.id).good }) as EnemyId], level, x, z, a, 0, null, zone.collision);
    way ??= wayTo(f, door, to);
    e.worn = wornBy(plan, landOf(s.id), e.def.id, tier); e.awakeUntil = Infinity; e.march = { path: [{ x, z }, ...way], next: 1, aside: r * 0.6, arrived: false, siege: `push:${s.id}`, patrol: false, run: 4.6, gate: 0, yard: { x: to.x, z: to.z, from: 1.5, to: 8 }, prowlAt: 0 }; requestState(e, 'march'); addEntity(zone, e);
    f.foes.set(e.id, { t: 'push', node: s.id });
  }
}
/** Once a second: the engines of a war camp before the walls find whoever is before the gate or in the first street, as long as their people stand. */
export function tendEngines(f: FrontWar, s: Site): void {
  const n = f.war.nodes[s.id], t = townOf(s), { zone } = f, first = nodeOf(f.plan, s.id).camps.length; if (n.phase !== 'enemy' || !s.layout || zone.now < t.engineAt || (n.siege?.won ?? 0) > 0) return;
  const parts = new Set(n.camps.flatMap((c, i) => (i >= first && hasEngine(i - first) && c.men >= 1 ? [i] : []))); if (!parts.size) return;
  const g = gateOf(f, s.id, 9), o = s.layout.stages[0] ?? g, there = [...zone.players.values()].filter((p) => p.state !== 'dead' && Math.min(Math.hypot(p.move.x - g.x, p.move.z - g.z), Math.hypot(p.move.x - o.x, p.move.z - o.z)) < ANSWER.engineM * 0.6 && (zone.now - p.lastCombatAt < 8000 || p.casting !== null)); if (!there.length) return;
  const by = [...zone.enemies.values()].find((e) => { const q = e.state === 'dead' ? null : frontSpawn(e.slot?.spawn); return q?.front === s.id && typeof q.camp_ === 'number' && parts.has(q.camp_); }); if (!by) return;
  t.engineAt = zone.now + ANSWER.engineMs; for (let i = 0; i < parts.size; i++) { const p = there[Math.floor(zone.rng() * there.length)]!, a = zone.rng() * 6.28, r = i ? 3.5 : 0; warnAt(zone, by, ENEMY_ABILITIES.e_cinderfall!, p.move.x + Math.sin(a) * r, p.move.z + Math.cos(a) * r); }
  if (!t.found) { t.found = true; for (const p of there) p.outbox.push({ t: 'notice', kind: 'siege', text: 'A Vhar siege engine is targeting you. Destroy its camp outside the walls to stop it.' }); }
}
/** Somebody has seen to one of the things there. */
export function seeTo(f: FrontWar, id: NodeId, key: ThingKey, p: PlayerEntity): void {
  const s = f.sites.get(id)!, at = s.layout?.things.find((o) => o.key === `street.${key}`);
  lendHand(f, id, [p]); act(f, { t: 'thing', node: id, key });
  if (key !== 'pitch' || !at) return;
  // It runs where they stand.
  const a = snapshotAttacker(p); for (const e of [...f.zone.enemies.values()]) if (e.state !== 'dead' && frontSpawn(e.slot?.spawn)?.front === id && Math.hypot(e.move.x - at.x, e.move.z - at.z) < PITCH.burnsM * (/* down to the first barricade, however far beside it there was room for the kettle */ frontSpawn(e.slot?.spawn)?.stage === 0 ? 2 : 1)) damage(f.zone, a, e, { base: e.stats.maxHp * PITCH.share, coeff: 0, school: 'fire', abil: 'use_front_tip', kind: 'direct', sure: true });
}
export const thingOf = (f: FrontWar, id: NodeId, key: string): ReturnType<typeof find> => find(f, id, key.slice('street.'.length));
const find = (f: FrontWar, id: NodeId, key: string) => streetsOf(nodeOf(f.plan, id))?.things.find((t) => t.key === key) ?? null;

// ── When something happens ──────────────────────────────────────────────────────

/** Where they go when the town has fallen: into the land ahead, or away from us down whatever road is left. */
function roadOut(f: FrontWar, id: NodeId): Pt[] {
  const { plan } = f, ahead = new Set(aheadOf(plan, landOf(id)).map((l) => l.id)), l = [...linksOf(plan, id)].sort((a, b) => Number(ahead.has(landOf(b.to))) - Number(ahead.has(landOf(a.to))) || Number(f.war.nodes[b.to].phase === 'enemy') - Number(f.war.nodes[a.to].phase === 'enemy') || b.length - a.length)[0];
  return l ? pointsFrom(plan, linkBetween(plan, id, l.to)!.way, id).slice(0, 60).filter((_, i) => i % 2 === 1).map(([x, z]) => ({ x, z })) : [];
}
const STUCK_MS = 5000, LONGEST_MS = 40_000, FLEES = 14, FOLK = ['front:hand', 'front:elder', 'front:hand', 'front:militia', 'front:hand', 'front:dog'] as const;
/** The land has fallen: whoever is still on his feet runs, and out of the houses come those who live there. */
function townFalls(f: FrontWar, id: NodeId): void {
  const { zone, plan } = f, s = f.sites.get(id), d = nodeOf(plan, id); if (!s?.layout || nearestTo(zone, d.x, d.z) > d.r + 60) return;
  const road = roadOut(f, id); if (!road.length) return;
  const way = (p: Pt): Pt[] => { let k = 0, best = Infinity; road.slice(0, 12).forEach((q, i) => { const l = Math.hypot(q.x - p.x, q.z - p.z); if (l < best) { best = l; k = i; } }); return [...wayTo(f, p, road[k]!), ...road.slice(k + 1)]; };
  for (const e of [...zone.enemies.values()]) if (e.state !== 'dead' && (frontSpawn(e.slot?.spawn)?.front === id || f.foes.get(e.id)?.t === 'push') && Math.hypot(e.move.x - d.x, e.move.z - d.z) < d.r) flee(f, e, id, null, way(e.move), 5 + (e.id % 4) * 0.3);
  const doors = s.layout.structures.filter((q) => HOUSES.has(q.kind) && Math.hypot(q.x - d.x, q.z - d.z) < 95), level = levelOf(plan, id, 0), tier = tierAt(plan, f.war, id);
  for (let i = 0; i < FLEES && doors.length; i++) {
    const h = doors[(i * 5) % doors.length]!, b = FOOTPRINTS[h.kind], out = (b.k === 'box' ? b.hz : b.k === 'circle' ? b.r : 0) * h.s + 1 + (i % 2) * 0.8, x = h.x + Math.sin(h.yaw) * out, z = h.z + Math.cos(h.yaw) * out, kind = FOLK[i % FOLK.length]!;
    const e = createEnemy(zone.nextId(), ENEMIES[kind as EnemyId], level, x, z, h.yaw, 0, null, zone.collision); e.worn = wornBy(plan, landOf(id), e.def.id, tier); e.awakeUntil = Infinity; addEntity(zone, e); flee(f, e, id, null, way(e.move), 4.4 + (i % 5) * 0.25);
  }
}
/** Once a second: whoever has got to where he ran, or is out of everybody's sight. */
export function tendFlight(f: FrontWar): void {
  for (const [id, r] of f.foes) {
    if (r.t !== 'flee') continue;
    const e = f.zone.enemies.get(id); if (!e) { f.foes.delete(id); continue; } if (e.state === 'dead') continue;
    // Held up by a soldier, or by somebody who has long lost sight of him: nobody stands about in a town that has fallen.
    if (f.zone.now - r.since > LONGEST_MS && nearestTo(f.zone, e.move.x, e.move.z) > (r.stage === null ? 9 : 25)) { f.foes.delete(id); removeEntity(f.zone, id); continue; }
    if (e.threat.entries.size > 0) continue;
    if (Math.hypot(e.move.x - r.to.x, e.move.z - r.to.z) < 4 || (r.stage === null && nearestTo(f.zone, e.move.x, e.move.z) > 85)) { f.foes.delete(id); removeEntity(f.zone, id); continue; }
    // Wedged behind somebody's woodpile: another way, and if that does not help either he has hidden in it.
    const was = r.was ??= { x: e.move.x, z: e.move.z, at: f.zone.now, tries: 0 };
    if (f.zone.now - was.at > STUCK_MS) { if (Math.hypot(e.move.x - was.x, e.move.z - was.z) > 4) Object.assign(was, { x: e.move.x, z: e.move.z, at: f.zone.now, tries: 0 }); else if (was.tries > 1 && nearestTo(f.zone, e.move.x, e.move.z) > 14) { f.foes.delete(id); removeEntity(f.zone, id); continue; } else { was.at = f.zone.now; was.tries++; const a = was.tries * 2.4 + e.id, by = { x: e.move.x + Math.sin(a) * 6, z: e.move.z + Math.cos(a) * 6 }; if (e.march) e.march = { ...e.march, path: [{ x: e.move.x, z: e.move.z }, by, ...wayTo(f, by, r.to)], next: 1 }; } }
    if (e.state === 'idle' && e.march === null) flee(f, e, r.node, r.stage, wayTo(f, e.move, r.to)); else if (e.march?.arrived) { f.foes.delete(id); removeEntity(f.zone, id); }
  }
}
ON_NEWS.push((f, news: readonly News[]) => {
  for (const n of news) {
    if (n.t === 'street' || n.t === 'sent' || n.t === 'campFell') {
      const s = f.sites.get(n.node), q = f.war.nodes[n.node].siege; if (!s || !q || !s.layout) continue;
      const t = townOf(s), until = f.zone.now + ORIGIN_MS;
      if (n.t === 'street') {
        // Those who come to the next stage now are those who have run from this one.
        if (n.stage < 2 && n.left > 0) t.from[n.stage + 1] = { from: { ...s.layout.stages[n.stage + 1]! }, until };
        // Whoever has taken it may call again: they have heard that it goes well.
        const d = nodeOf(f.plan, n.node); for (const p of f.zone.players.values()) if (Math.hypot(p.move.x - d.x, p.move.z - d.z) < d.r && (f.hornAt.get(selfOf(p)) ?? 0) > f.zone.now && !f.squads.has(p.id)) { f.hornAt.delete(selfOf(p)); f.zone.players.get(p.id)?.outbox.push({ t: 'notice', kind: 'info', text: 'The cooldown of your war horn has been reset.' }); }
      } else if (q.won < 3) t.from[q.won] = { from: gateOf(f, n.node), until };
    } else if (n.t === 'won') { const id = idsOf(f.plan).find((o) => landOf(o) === n.land && nodeOf(f.plan, o).ring === 4); if (id) townFalls(f, id); }
  }
});
