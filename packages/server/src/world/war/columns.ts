import { CELL_M, ENEMIES, HOLDS, breathes, fedBy, hashString, holdDef, holdLayout, hostFor, mulberry32, partySize, regionAt, waterAt, type EnemyId, type HoldDef, type HoldId } from '@frontier/shared';
import { requestState } from '../../sim/ai/types.ts';
import { createEnemy, createNpc, type EnemyEntity, type PlayerEntity } from '../../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../../sim/zone.ts';
import type { Column, MarchRecord, War, Way } from './types.ts';
import { alongAt, crowWay, marchWay, pointAt, supplyWay } from './ways.ts';
import { clockOf, ownerIn, repelled, settleUnseen, tellRegion, touch } from './war.ts';

/**
 * Everybody of the Host who is on the road: patrols and wagons between the holds, and war parties on their way to
 * take one back. Most of the time they are a number that grows by 2.4 metres a second. When somebody comes near, the
 * number becomes soldiers who walk on from there, and when nobody is near any more, whoever is left becomes a number.
 */
const PACE = 2.4;
/** They are there before one can see them, and stay until one cannot any more. */
const APPEAR_M = 118, VANISH_M = 175;
/** So long there is nobody on a road whose patrol has been beaten. */
const RELIEF_MS = 22 * 60_000;
/** The long roads from the Kiln have somebody on every so many metres. */
const SPACING_M = 1700;
const REST_MS = 40_000;
const FILE_M = 1.25, ROW_M = 2.3;

// ── Who marches where ───────────────────────────────────────────────────────────

const PATROL = (def: HoldDef, rng: () => number): EnemyId[] => {
  const l = def.level, strong = def.kind === 'fort' || def.kind === 'stronghold';
  return [hostFor('foot', l, rng), hostFor('foot', l, rng), ...(rng() < 0.55 ? [hostFor('hound', l, rng)] : [hostFor('shot', l, rng)]), ...(strong && rng() < 0.5 ? [hostFor('foot', l, rng)] : [])];
};
const ESCORT = (def: HoldDef, rng: () => number): EnemyId[] => [hostFor('foot', def.level, rng), hostFor('shot', def.level, rng), hostFor('foot', def.level, rng)];
export function musterParty(target: HoldDef, strength: number, rng: () => number): EnemyId[] {
  const n = partySize(target, strength), out: EnemyId[] = [];
  for (let i = 0; i < n; i++) out.push(hostFor(i % 6 === 5 ? 'heavy' : i % 3 === 2 ? 'shot' : i % 7 === 3 ? 'fire' : 'foot', target.level, rng));
  return out;
}

/** The regular traffic: one patrol to every way, a wagon to every works, and a string of both down from the Kiln. */
export function layColumns(w: War): void {
  for (const def of HOLDS) {
    const up = fedBy(def.id), way = supplyWay(def.id);
    if (!up || !way || way.length < 160) continue;
    const n = up.kind === 'kiln' ? Math.max(2, Math.round(way.length / SPACING_M)) : def.kind === 'works' && way.length > 500 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const id = `road:${def.id}:${k}`, rng = mulberry32(hashString(id)), kind = up.kind === 'kiln' ? (k % 2 ? 'wagon' : 'patrol') : def.kind === 'works' && k === 0 ? 'wagon' : 'patrol', s = way.length * ((k + 0.15 + rng() * 0.7) / n), at = pointAt(way, s);
      w.columns.push({ id, kind, way, from: up.id, to: def.id, s, dir: rng() < 0.5 ? 1 : -1, i: at.i, x: at.x, z: at.z, men: [], restUntil: 0, goneUntil: 0, real: null, party: null });
    }
  }
}
/** Is there anybody on this road at all? Both its ends have to be theirs, and somebody has to be left who gives orders. */
function runs(w: War, c: Column): boolean {
  if (c.party) return true;
  const owner = ownerIn(w), to = holdDef(c.to)!;
  if (owner(c.from) === 'free' || owner(c.to) === 'free' || clockOf(w) < c.goneUntil) return false;
  // A country without a stronghold sees half of them.
  return !(fedBy(c.to)?.kind !== 'kiln' && breathes(to.region, owner) && hashString(c.id) % 2 === 0);
}

/** A party sets out. Null: there is no way to go. */
export function sendParty(w: War, from: HoldId, to: HoldId, strength: number, saved: MarchRecord | null = null): Column | null {
  const target = w.holds.get(to), src = holdDef(from);
  if (!target || !src) return null;
  const way = marchWay(from, to) ?? crowWay(from, to), s = saved?.s ?? 0, at = pointAt(way, s), id = saved?.id ?? `war:${to}:${Math.round(clockOf(w) / 1000).toString(36)}`;
  if (w.columns.some((c) => c.id === id || (c.party && c.to === to))) return null;
  const c: Column = { id, kind: 'party', way, from, to, s, dir: 1, i: at.i, x: at.x, z: at.z, men: saved ? [...saved.men] : musterParty(target.def, strength, w.zone.rng), restUntil: 0, goneUntil: 0, real: null, party: { to: target, strength, stormed: 0, warned: false } };
  w.columns.push(c);
  w.marchesDirty = w.tellSoon = w.saveSoon = true;
  return c;
}
/** Nobody has built a way there: they come by rope, and nobody meets them. */
const walkable = (c: Column): boolean => c.way.pts.length > 2;

// ── Once a second ───────────────────────────────────────────────────────────────

const nearbyKeys = new Set<number>(), SQUARE = CELL_M * 4, squareOf = (x: number, z: number): number => Math.floor(x / SQUARE + 512) * 1024 + Math.floor(z / SQUARE + 512);
export function runColumns(w: War, dtMs: number): void {
  const { zone } = w;
  nearbyKeys.clear();
  for (const p of zone.players.values()) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) nearbyKeys.add(squareOf(p.move.x + i * SQUARE, p.move.z + k * SQUARE));
  let over: Column[] | null = null;
  for (const c of w.columns) {
    if (c.real) { if (follow(w, c, dtMs)) (over ??= []).push(c); continue; }
    if (c.restUntil <= zone.now) step(w, c, (PACE * dtMs) / 1000);
    if (c.party && c.s >= c.way.length) { if (arrive(w, c)) (over ??= []).push(c); continue; }
    if (!nearbyKeys.has(squareOf(c.x, c.z)) || !walkable(c) || !runs(w, c)) continue;
    const d = nearestTo(zone, c.x, c.z);
    if (d < APPEAR_M && zone.land?.warm(c.x, c.z, 14, 1) === 0) appear(w, c);
  }
  if (over) { const gone = new Set(over); w.columns = w.columns.filter((c) => !gone.has(c)); w.marchesDirty = w.tellSoon = w.saveSoon = true; }
}
function nearestTo(zone: Zone, x: number, z: number): number { let d = Infinity; for (const p of zone.players.values()) d = Math.min(d, Math.hypot(p.move.x - x, p.move.z - z)); return d; }
const spot = { x: 0, z: 0, i: 0 };
function step(w: War, c: Column, by: number): void {
  c.s += by * c.dir;
  if (!c.party && (c.s >= c.way.length || c.s <= 0)) { c.s = Math.max(0, Math.min(c.way.length, c.s)); c.dir = c.dir === 1 ? -1 : 1; c.restUntil = w.zone.now + REST_MS; c.men = []; }
  pointAt(c.way, Math.min(c.s, c.way.length), c.i, spot);
  c.x = spot.x; c.z = spot.z; c.i = spot.i;
}

/** Arrived, and nobody near: it is settled by numbers. True: they are done. */
function arrive(w: War, c: Column): boolean {
  const { to, strength } = c.party!;
  if (to.s.owner === 'host') return true;
  if (walkable(c) && nearestTo(w.zone, to.def.x, to.def.z) < APPEAR_M + to.def.r) { if (w.zone.land?.warm(c.x, c.z, 14, 1) === 0) appear(w, c); return false; }
  settleUnseen(w, to, c.men.length, strength);
  return true;
}

// ── Real ones ───────────────────────────────────────────────────────────────────

/** How dangerous they are where they are: a column from the Kiln does not walk through sheep country at level fifty. */
function levelOf(c: Column): number {
  if (c.party) return c.party.to.def.level;
  const region = regionAt(c.x, c.z), way = holdDef(c.to)!;
  if (region === way.region) return way.kind === 'stronghold' ? way.level - 2 : way.level;
  let best = way.level, d = Infinity;
  for (const h of HOLDS) if (h.region === region && h.kind !== 'kiln') { const q = Math.hypot(h.x - c.x, h.z - c.z); if (q < d) { d = q; best = h.level; } }
  return best;
}
/** The way as they walk it, and which point of it comes next. Patrols keep all of it, to turn round at its ends; a party has only what is left, and goes on through the gate to the fire. */
function ahead(c: Column): { path: { x: number; z: number }[]; next: number } {
  const { pts } = c.way;
  if (!c.party) return c.dir === 1 ? { path: pts.map((p) => ({ ...p })), next: c.i + 1 } : { path: pts.map((p) => ({ ...p })).reverse(), next: pts.length - 1 - c.i };
  const path = [{ x: c.x, z: c.z }, ...pts.slice(c.i + 1).map((p) => ({ ...p }))];
  { const { def, s } = c.party.to, l = holdLayout(def, s.owner, s.strength), g = l.gates[0]; if (g) path.push({ x: g.x - Math.sin(g.yaw) * 5, z: g.z - Math.cos(g.yaw) * 5 }); path.push({ x: def.x, z: def.z }); }
  return { path, next: 1 };
}

function appear(w: War, c: Column): void {
  const { zone } = w, level = levelOf(c), rng = mulberry32(hashString(`${c.id}:${Math.round(clockOf(w) / 1000)}`)), def = { ...holdDef(c.to)!, level };
  if (c.men.length === 0) c.men = c.kind === 'wagon' ? ESCORT(def, rng) : PATROL(def, rng);
  const { path, next } = ahead(c), a = { x: c.x, z: c.z }, b = path[next] ?? a, yaw = Math.atan2(b.x - a.x, b.z - a.z), sin = Math.sin(yaw), cos = Math.cos(yaw), ids = new Set<number>(), cart = c.kind === 'wagon';
  c.men.forEach((kind, i) => {
    const alone = c.men.length === 1, aside = alone ? 0 : i % 2 ? FILE_M : -FILE_M, row = Math.floor(i / 2) + (cart && i >= 2 ? 2 : 0), back = row * ROW_M, on = pointAt(c.way, Math.max(0, Math.min(c.way.length, c.s - back * c.dir)), c.i), x = on.x + cos * aside, z = on.z - sin * aside;
    const deep = waterAt(x, z), e = createEnemy(zone.nextId(), ENEMIES[kind], level, deep && deep.depth > 1 ? a.x : x, deep && deep.depth > 1 ? a.z : z, yaw, 0, null, zone.collision);
    const yard = c.party ? { x: c.party.to.def.x, z: c.party.to.def.z, from: 3, to: Math.max(9, c.party.to.def.r * 0.55) } : null;
    e.march = { path, next: Math.min(next, path.length - 1), aside, arrived: false, siege: c.id, patrol: c.party === null, gate: 0, yard, prowlAt: 0 };
    e.awakeUntil = Infinity;
    requestState(e, 'march');
    addEntity(zone, e);
    ids.add(e.id);
    w.soldiers.set(e.id, c);
  });
  let wagon: number | null = null;
  if (cart) { const on = pointAt(c.way, Math.max(0, Math.min(c.way.length, c.s - ROW_M * 1.6 * c.dir)), c.i), e = createNpc(zone.nextId(), 'thing', 'Host Wagon', null, on.x, on.z, yaw, zone.collision, { body: 'war_wagon' }); e.kind = 'object'; e.wire.k = 'object'; e.hold = { hold: c.to, job: 'cart' }; e.awakeUntil = Infinity; addEntity(zone, e); wagon = e.id; }
  c.real = { ids, cart: wagon, cartS: Math.max(0, Math.min(c.way.length, c.s - ROW_M * 1.6 * c.dir)), since: zone.now };
}
export function vanish(w: War, c: Column): void {
  if (!c.real) return;
  for (const id of c.real.ids) { w.soldiers.delete(id); if (w.zone.enemies.has(id)) removeEntity(w.zone, id); }
  if (c.real.cart !== null) removeEntity(w.zone, c.real.cart);
  c.real = null;
}
const living = (w: War, c: Column): EnemyEntity[] => { const out: EnemyEntity[] = []; for (const id of c.real!.ids) { const e = w.zone.enemies.get(id); if (e && e.state !== 'dead') out.push(e); } return out; };

/** Real ones, once a second. True: there is nobody left of a party, or it has done what it came for. */
function follow(w: War, c: Column, dtMs: number): boolean {
  const { zone } = w, alive = living(w, c);
  if (alive.length === 0) return beaten(w, c);
  let s = c.dir === 1 ? -Infinity : Infinity, near = Infinity, busy = false;
  for (const e of alive) { const k = alongAt(c.way, e.move.x, e.move.z, c.s); s = c.dir === 1 ? Math.max(s, k) : Math.min(s, k); near = Math.min(near, nearestTo(zone, e.move.x, e.move.z)); busy ||= e.threat.entries.size > 0; }
  // Turned round at the end of the road.
  if (!c.party) { const first = alive[0]!.march?.path[0], a = c.way.pts[0]!; if (first) c.dir = Math.hypot(first.x - a.x, first.z - a.z) < 0.01 ? 1 : -1; }
  c.s = s;
  pointAt(c.way, c.s, c.i, spot); c.x = spot.x; c.z = spot.z; c.i = spot.i;
  if (near > VANISH_M && !busy) { c.men = alive.map((e) => e.def.id); vanish(w, c); if (c.party) w.marchesDirty = true; return false; }
  return c.party ? storm(w, c, alive, dtMs) : false;
}
/** Every tick: the wagon rolls between its escorts while nobody bothers them. */
export function rollCarts(w: War, dtMs: number): void {
  for (const c of w.columns) {
    const r = c.real, e = r && r.cart !== null ? w.zone.npcs.get(r.cart) : null;
    if (!r || !e) continue;
    let fight = false, lead = c.dir === 1 ? -Infinity : Infinity;
    for (const id of r.ids) { const m = w.zone.enemies.get(id); if (!m || m.state === 'dead') continue; fight ||= m.threat.entries.size > 0; }
    lead = c.s - ROW_M * 1.2 * c.dir;
    const behind = (lead - r.cartS) * c.dir;
    if (fight || behind < -6) { e.spd = 0; continue; }
    const v = PACE * (behind > 4 ? 1.35 : behind < -2 ? 0.6 : 1), was = r.cartS;
    r.cartS = Math.max(0, Math.min(c.way.length, r.cartS + ((v * dtMs) / 1000) * c.dir));
    const on = pointAt(c.way, r.cartS, c.i), dx = on.x - e.move.x, dz = on.z - e.move.z;
    if (r.cartS === was) { e.spd = 0; continue; }
    e.move.x = on.x; e.move.z = on.z; e.move.y = w.zone.collision.height(on.x, on.z); e.spd = v;
    const turn = Math.atan2(Math.sin(Math.atan2(dx, dz) - e.move.yaw), Math.cos(Math.atan2(dx, dz) - e.move.yaw));
    if (Math.hypot(dx, dz) > 0.01) e.move.yaw += Math.max(-0.06, Math.min(0.06, turn));
  }
}
/** Seconds the ground has to be theirs until the place is. */
const STORM_S = 50;
function storm(w: War, c: Column, alive: readonly EnemyEntity[], dtMs: number): boolean {
  const p = c.party!, { to } = p, { def } = to;
  if (to.s.owner === 'host') { disband(w, c, alive); return true; }
  const there = alive.filter((e) => Math.hypot(e.move.x - def.x, e.move.z - def.z) < def.r * 0.8 + 6);
  if (!p.warned && alive.some((e) => Math.hypot(e.move.x - def.x, e.move.z - def.z) < def.r + 70)) { p.warned = true; tellRegion(w, def.region, `The Host is at ${def.name}. ${c.men.length} of them.`, 'siege', { x: def.x, z: def.z, r: def.r + 220 }); }
  if (there.length < Math.max(1, Math.ceil(c.men.length * 0.3))) { p.stormed = Math.max(0, p.stormed - dtMs / 2000); return false; }
  // Whoever stands there and fights holds them up; whoever only watches does not.
  let defended = false;
  for (const e of there) if (e.threat.entries.size > 0) { defended = true; break; }
  p.stormed += (dtMs / 1000) * (defended ? 0.35 : 1);
  if (p.stormed < STORM_S * (1 + to.s.strength * 0.35)) return false;
  disband(w, c, alive);
  w.taken.push({ hold: def.id, strength: Math.max(0, p.strength - 2) });
  return true;
}
/** What is left of them stays where it stands, until nobody looks. */
function disband(w: War, c: Column, alive: readonly EnemyEntity[]): void {
  for (const e of alive) { w.soldiers.delete(e.id); e.march = null; e.home.x = e.move.x; e.home.z = e.move.z; e.roam = 5; requestState(e, 'idle'); w.stragglers.add(e.id); }
  if (c.real?.cart != null) removeEntity(w.zone, c.real.cart);
  c.real = null;
}
export function tendStragglers(w: War): void {
  for (const id of w.stragglers) { const e = w.zone.enemies.get(id); if (!e || e.state === 'dead') w.stragglers.delete(id); else if (e.threat.entries.size === 0 && nearestTo(w.zone, e.move.x, e.move.z) > 95) { removeEntity(w.zone, id); w.stragglers.delete(id); } }
}
function beaten(w: War, c: Column): boolean {
  for (const id of c.real!.ids) w.soldiers.delete(id);
  // The wagon stays where it is for whoever wants to look into it.
  if (c.real!.cart !== null) { const e = w.zone.npcs.get(c.real!.cart); if (e) w.carts.push({ npc: e.id, until: w.zone.now + 90_000 }); }
  c.real = null; c.men = [];
  if (c.party) { repelled(w, c.party.to); return true; }
  c.goneUntil = clockOf(w) + RELIEF_MS * (0.7 + w.zone.rng() * 0.6);
  // The next ones set out from one of the ends.
  c.s = w.zone.rng() < 0.5 ? 0 : c.way.length; c.dir = c.s === 0 ? 1 : -1; c.i = 0;
  step(w, c, 0);
  return false;
}
/** One of those on the road has fallen: whoever has done it has done something for the place they were going to. */
export function soldierFell(w: War, e: EnemyEntity, earners: readonly PlayerEntity[]): void {
  const c = w.soldiers.get(e.id);
  if (!c) return;
  w.soldiers.delete(e.id);
  if (c.party) { const h = c.party.to; for (const p of earners) { const k = h.hands.get(p.id) ?? { kills: 0, at: 0 }; h.hands.set(p.id, { kills: k.kills + 1, at: w.zone.now }); } w.marchesDirty = true; touch(w, h, false); }
}
export function forgetColumns(w: War): void { for (const c of w.columns) vanish(w, c); w.columns = w.columns.filter((c) => !c.party); }
export type { Way };
