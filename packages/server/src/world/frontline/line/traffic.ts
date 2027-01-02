import { ENEMIES, OUT_OF_SIGHT_M, type EnemyId } from '@frontier/shared';
import { BUSY, foeFor, holds, idsOf, landOf, levelOf, linkBetween, linksOf, nodeOf, onRound, outside, phasesOf, pointsFrom, roundsOf, tierAt, whose, wornBy, type FoeRole, type News, type NodeId, type Round, type RoundKind, type Tier } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import { createEnemy, createNpc, type EnemyEntity } from '../../../sim/entities.ts';
import type { CellSpawn } from '../../../sim/regions.ts';
import { addEntity, createSlot, removeEntity, type SpawnSlot, type Zone } from '../../../sim/zone.ts';
import { goesHome } from '../war/retreat.ts';
import { leaveHim } from '../war/road.ts';
import { ON_NEWS, lendHand, luckOf, nearestTo, type FrontWar } from '../war/state.ts';
import { COMING } from './coming.ts';

/**
 * Their ground is busy: patrols, hunters, porters with guards, runners, columns, people who fell and carry (shared/src/frontline/line/rounds.ts says where).
 * Each is a number that walks on; only where somebody is near enough to see it are there men. When a place is ours its people go, and nobody new comes.
 */
interface Party { r: Round; at: number; n: number; /** Who of them has fallen, by his place in it, and when the last one did. */ down: Set<number>; downAt: number; backAt: number; /** Entity id and place. */ men: Map<number, number> | null; /** What the porters bring along: two oxen and a wagon, as one thing. */ cart: number | null }
/** A slot nobody looks after: it says to whom he belongs, and that he minds who goes by on a road (sim/ai/senses.ts). */
interface PartySpawn extends CellSpawn { party: string; stage: 0; camp: number }
interface Traffic { parties: Map<string, Party>; at: number; rolledAt: number; /** Wagons nobody goes with any more. */ left: Set<number> }
const all = new WeakMap<Zone, Traffic>(), trafficOf = (zone: Zone): Traffic => { let t = all.get(zone); if (!t) all.set(zone, t = { parties: new Map(), at: zone.now, rolledAt: zone.now, left: new Set() }); return t; };
const partyOf = (s: object | null | undefined): string | null => (s && 'party' in s ? (s as PartySpawn).party : null);

/** Whose ground lies so near that it is worth reckoning who is about there. */
const CARE_M = 1500, APPEAR_M = OUT_OF_SIGHT_M, VANISH_M = OUT_OF_SIGHT_M + 45, FILE_M = 2.1;
const WHO: Readonly<Record<RoundKind, readonly FoeRole[]>> = {
  patrol: ['foot', 'foot', 'shot', 'foot', 'beast', 'foot', 'caster', 'foot', 'shot', 'heavy'], hunters: ['shot', 'shot', 'beast', 'beast', 'foot'], porters: ['foot', 'shot', 'folk', 'folk', 'foot', 'foot', 'folk', 'foot'],
  runner: ['levy'], column: ['lead', 'foot', 'foot', 'foot', 'foot', 'foot', 'shot', 'shot', 'heavy', 'foot', 'foot', 'caster'], gang: ['folk', 'folk', 'folk', 'folk', 'foot', 'folk', 'shot', 'folk'], watch: ['foot', 'shot', 'foot', 'beast'],
};
const spot = { x: 0, z: 0, yaw: 0, next: 1, back: false };
/** The points still to come, once round, or to the end and back again. */
function ahead(r: Round, at: number): { x: number; z: number }[] {
  const { next, back } = onRound(r, at, { ...spot }), p = r.path, n = p.length, out: { x: number; z: number }[] = [];
  if (r.loop) for (let i = 0; i < n; i++) out.push({ ...p[(next + i) % n]! }); else { if (!back) for (let i = next; i < n; i++) out.push({ ...p[i]! }); for (let i = back ? next : n - 2; i >= 0; i--) out.push({ ...p[i]! }); }
  return out;
}
/** Metres along it nearest to somebody, not far from where he was thought to be. */
function nearestAt(r: Round, x: number, z: number, about: number): number { let best = about, d = Infinity; for (let m = about - 90; m <= about + 90; m += 6) { const q = onRound(r, m, spot), e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; best = m; } } return best; }

export function manOf(f: FrontWar, of: NodeId, enemy: EnemyId, tier: Tier, x: number, z: number, yaw: number, spawn: { party: string; camp: number } & Partial<CellSpawn>): EnemyEntity {
  const { zone, plan } = f, level = levelOf(plan, of, tier, 'scout'), worn = wornBy(plan, landOf(of), enemy, tier), slot = createSlot({ key: spawn.party, enemy, x, z, level, roam: 3, respawnMs: 0, worn, stage: 0, ...spawn } as PartySpawn);
  const e = createEnemy(zone.nextId(), ENEMIES[enemy], level, x, z, yaw, 3, slot, zone.collision); slot.entityId = e.id; addEntity(zone, e); return e;
}
const walkOn = (e: EnemyEntity, path: { x: number; z: number }[], aside: number, run: number, tag: string): void => { e.march = { path: [{ x: e.move.x, z: e.move.z }, ...path], next: 1, aside, arrived: false, siege: tag, patrol: false, run, gate: 0, yard: null, prowlAt: 0 }; e.awakeUntil = Infinity; requestState(e, 'march'); };

function appear(f: FrontWar, p: Party): void {
  const { r } = p, tier = tierAt(f.plan, f.war, r.of), camp = Math.floor(luckOf(r.id) * 1000) * 1009 + r.path.length * 7 + 5_000_000, wide = r.kind === 'column' ? 4 : 2; p.men = new Map();
  for (let i = 0; i < p.n; i++) {
    if (p.down.has(i)) continue; const luck = luckOf(`${r.id}:${i}`), role = r.kind === 'column' && i > 0 ? WHO.column[1 + (i % (WHO.column.length - 1))]! : WHO[r.kind][i % WHO[r.kind].length]!, enemy = foeFor(tier === 0 && (role === 'heavy' || role === 'caster') ? 'foot' : role, levelOf(f.plan, r.of, tier, 'scout'), luck, { land: landOf(r.of), man: i, good: r.kind === 'gang' ? 'timber' : undefined }) as EnemyId;
    // Whoever fells timber stands about the tree; two of them carry.
    const sits = r.kind === 'watch', works = sits || (r.kind === 'gang' && i !== 1 && i !== 3), a = i * 1.7, aside = p.n === 1 ? 0 : ((i % wide) - (wide - 1) / 2) * (r.kind === 'porters' ? 5 : 1.7), q = onRound(r, works ? 0 : p.at - Math.floor(i / wide) * FILE_M, { ...spot }), x = works ? q.x + Math.cos(a) * (sits ? 2.4 : 3.4) : q.x + Math.cos(q.yaw) * aside, z = works ? q.z + Math.sin(a) * (sits ? 2.4 : 3.4) : q.z - Math.sin(q.yaw) * aside;
    const e = manOf(f, r.of, enemy, tier, x, z, q.yaw, { party: r.id, camp, ...(works ? { habit: { doing: sits ? (i === 0 ? 'watch' : 'sit') : role === 'folk' ? 'chop' : 'watch', x: q.x, z: q.z }, roam: 0 } : {}) }); p.men.set(e.id, i);
    if (works) { e.roam = 0; e.awakeUntil = Infinity; } else walkOn(e, ahead(r, p.at), aside, BUSY[r.kind].mps, `busy:${r.id}`);
  }
  if (r.kind === 'porters') { const q = onRound(r, p.at + CART_M, { ...spot }), e = createNpc(f.zone.nextId(), 'thing', 'Vhar Wagon', null, q.x, q.z, q.yaw, f.zone.collision, { body: 'front_team_3' }); e.kind = 'object'; e.wire.k = 'object'; e.awakeUntil = Infinity; addEntity(f.zone, e); p.cart = e.id; }
}
/** The wagon goes a little before those who walk beside its wheels; while they fight it stands. Nobody left: it stays where it is until nobody looks. */
const CART_M = 2.5;
function roll(f: FrontWar, p: Party, dt: number): void {
  const e = p.cart === null ? undefined : f.zone.npcs.get(p.cart); if (!e) return; const { mps } = BUSY[p.r.kind], fights = [...p.men?.keys() ?? []].some((id) => (f.zone.enemies.get(id)?.threat.entries.size ?? 0) > 0); if (!p.men || fights) { e.spd = 0; return; }
  p.at += mps * dt; const q = onRound(p.r, p.at + CART_M, spot), t = Math.atan2(Math.sin(q.yaw - e.move.yaw), Math.cos(q.yaw - e.move.yaw)); e.move.x = q.x; e.move.z = q.z; e.move.y = f.zone.collision.height(q.x, q.z); e.move.yaw += Math.max(-0.08, Math.min(0.08, t)); e.spd = mps;
}
/** Every tick: wheels turn. */
export function rollCarts(f: FrontWar): void {
  const { zone } = f, t = trafficOf(zone), dt = Math.min(1000, zone.now - t.rolledAt) / 1000; t.rolledAt = zone.now;
  for (const p of t.parties.values()) if (p.cart !== null) { if (p.men) roll(f, p, dt); else { t.left.add(p.cart); p.cart = null; } }
  if (t.left.size && zone.tick % 20 === 5) for (const id of t.left) { const e = zone.npcs.get(id); if (e) e.spd = 0; if (!e || nearestTo(zone, e.move.x, e.move.z) > VANISH_M) { if (e) removeEntity(zone, id); t.left.delete(id); } }
}
function tend(f: FrontWar, p: Party): void {
  const { zone } = f; let up = 0, lead: EnemyEntity | null = null, fights = false, d = Infinity;
  for (const id of p.men!.keys()) {
    const e = zone.enemies.get(id); if (!e || e.state === 'dead') { if (!e) p.men!.delete(id); continue; }
    up++; d = Math.min(d, nearestTo(zone, e.move.x, e.move.z)); if (e.threat.entries.size > 0) { fights = true; continue; }
    if (e.march?.arrived || (!e.march && p.r.kind !== 'gang' && p.r.kind !== 'watch')) walkOn(e, ahead(p.r, nearestAt(p.r, e.move.x, e.move.z, p.at)), e.march?.aside ?? 0, BUSY[p.r.kind].mps, `busy:${p.r.id}`);
    if (e.march) lead ??= e;
  }
  // Our line has come over their way: they turn round, and nobody goes that way again for a while.
  if (lead && !fights && f.war.front && whose(f.plan, f.war, lead.move.x, lead.move.z) === 'ours') { for (const id of p.men!.keys()) { const e = zone.enemies.get(id); if (e && e.state !== 'dead') goesHome(f, e); } if (p.cart !== null) { trafficOf(zone).left.add(p.cart); p.cart = null; } p.men = null; p.backAt = zone.now + BUSY.again; return; }
  if (lead && p.cart === null) p.at = nearestAt(p.r, lead.move.x, lead.move.z, p.at);
  if (up === 0) { p.men = null; p.backAt = zone.now + BUSY.again; p.down.clear(); return; }
  if (d > VANISH_M && !fights) { for (const id of p.men!.keys()) if (zone.enemies.get(id)?.state !== 'dead') removeEntity(zone, id); p.men = null; if (p.cart !== null) { removeEntity(zone, p.cart); p.cart = null; } }
}
const sizeOf = (r: Round, edge: boolean): number => { const [least, most] = edge ? BUSY[r.kind].edge : BUSY[r.kind].men; return Math.round(least + (most - least) * luckOf(`${r.id} n`)); };

/** Once a second. */
export function tendTraffic(f: FrontWar): void {
  const { zone, plan } = f, t = trafficOf(zone), dt = Math.min(5000, zone.now - t.at) / 1000, of = phasesOf(f.war), out = outside(plan, of); t.at = zone.now; if (!zone.players.size) return;
  for (const id of idsOf(plan)) {
    const d = nodeOf(plan, id); if (holds(of(id)) || d.ring === 0 || nearestTo(zone, d.x, d.z) > CARE_M) continue;
    const edge = out(id);
    for (const r of roundsOf(plan, id)) {
      // Into ground that is ours nobody of theirs walks as if nothing had happened.
      const n = sizeOf(r, edge); if (n === 0 || (r.to && (holds(of(r.to)) || out(r.to) !== edge))) continue;
      let p = t.parties.get(r.id); if (!p) t.parties.set(r.id, p = { r, at: luckOf(r.id) * r.length * 2, n, down: new Set(), downAt: 0, backAt: 0, men: null, cart: null });
      if (p.men) { tend(f, p); continue; }
      if (zone.now < p.backAt) continue; if (p.down.size && zone.now - p.downAt > BUSY.mended) p.down.clear();
      p.at += BUSY[r.kind].mps * dt; if (p.at > r.length * 4) p.at -= r.length * 4;
      const q = onRound(r, p.at, spot); if (f.war.front && whose(plan, f.war, q.x, q.z) === 'ours') continue; if (nearestTo(zone, q.x, q.z) < APPEAR_M && (zone.land?.warm(q.x, q.z, 14, 1) ?? 0) === 0) appear(f, p);
    }
  }
}
export function partyFell(f: FrontWar, slot: SpawnSlot | null, e: EnemyEntity, earners: readonly { id: number }[]): boolean {
  const id = partyOf(slot?.spawn), p = id && trafficOf(f.zone).parties.get(id); if (!id) return false; if (!p) return true; const k = p.men?.get(e.id); if (k !== undefined) { p.down.add(k); p.downAt = f.zone.now; }
  lendHand(f, `ground:${p.r.of}`, earners); return true;
}
COMING.push(function* (f) { for (const p of trafficOf(f.zone).parties.values()) if (p.men && p.r.to) for (const id of p.men.keys()) { const e = f.zone.enemies.get(id); if (e && e.state !== 'dead' && e.threat.entries.size === 0) yield e.move; } });

// ── A place changes hands ───────────────────────────────────────────────────────
/** By the road to the nearest place that is still theirs, or away from us down whatever road there is. */
function wayOut(f: FrontWar, id: NodeId): { x: number; z: number }[] {
  const l = [...linksOf(f.plan, id)].sort((a, b) => Number(f.war.nodes[b.to].phase === 'enemy') - Number(f.war.nodes[a.to].phase === 'enemy') || a.length - b.length)[0]; return l ? pointsFrom(f.plan, linkBetween(f.plan, id, l.to)!.way, id).filter((_, i) => i % 3 === 0).map(([x, z]) => ({ x, z })) : [];
}
/** Whoever of theirs is about on ground that has just become ours goes: at a run, and whoever is in a fight when it is over. */
function withdraw(f: FrontWar, id: NodeId): void {
  const t = trafficOf(f.zone), road = wayOut(f, id);
  for (const [key, p] of t.parties) {
    if (p.r.of !== id) continue; t.parties.delete(key); if (p.cart !== null) t.left.add(p.cart);
    for (const m of p.men?.keys() ?? []) { const e = f.zone.enemies.get(m); if (!e || e.state === 'dead') continue; let k = 0, best = Infinity; road.forEach((q, i) => { const d = Math.hypot(q.x - e.move.x, q.z - e.move.z) - i * 6; if (d < best) { best = d; k = i; } }); if (road.length) { walkOn(e, road.slice(k), ((m % 3) - 1) * 1.4, 4.2 + (m % 4) * 0.25, 'busy:gone'); f.stragglers.add(e.id); } else leaveHim(f, e); }
  }
}
ON_NEWS.push((f, news: readonly News[]) => { for (const n of news) if (n.t === 'loading' || n.t === 'front') withdraw(f, n.node); });
/** For whoever wants to know (tests, /line list). */
export const partiesNear = (f: FrontWar, x: number, z: number, m: number): { id: string; x: number; z: number; n: number; flesh: boolean }[] => [...trafficOf(f.zone).parties.values()].map((p) => { const q = onRound(p.r, p.at, { ...spot }); return { id: p.r.id, x: q.x, z: q.z, n: p.n - p.down.size, flesh: p.men !== null }; }).filter((p) => Math.hypot(p.x - x, p.z - z) < m);
