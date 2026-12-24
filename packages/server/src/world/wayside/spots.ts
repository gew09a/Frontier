import { AOI_ENTER, AREAS, ENEMIES, VALE_ROADS, areaAt, contRoads, lakeAt, regionAt, regionOf, PLACES, placeAt, planOf, valeSlope, contSlope, type WaysideDef, type WaysideLand } from '@frontier/shared';
import { isClear } from '../../sim/ai/steering.ts';
import { isAloft, type Entity, type PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { runningPieces } from '../vale/pieces.ts';

/** Where by the road something may happen: ahead of somebody, out of everybody's way, and never on top of anybody who is busy. */
export interface Way { points: readonly { x: number; z: number }[]; /** Where on it. */ i: number; /** Which way they go. */ dir: 1 | -1 }
export interface Spot extends Way { x: number; z: number; yaw: number; land: WaysideLand; level: number }

/** Further than anybody is shown (AOI_ENTER), so that nobody comes out of thin air: they are there when he gets there. */
const NEAR_M = AOI_ENTER + 4, FAR_M = 104, /** Between any two of them. */ APART_M = 150, /** From gates and safe ground. */ GATE_M = 26, /** From anybody one talks to. */ PERSON_M = 34, /** From whoever lives there anyway. */ CAMP_M = 17;
const CELL = 64, key = (x: number, z: number): number => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096;
type Road = readonly { x: number; z: number }[];
const maps = new WeakMap<object, Map<number, { road: Road; i: number }[]>>();
/** Every step of every road, by squares: worked out when somebody first wants to know. */
function roadsOf(zone: Zone): Map<number, { road: Road; i: number }[]> {
  const roads: readonly { points: Road }[] = zone.vale ? VALE_ROADS : contRoads(), had = maps.get(roads);
  if (had) return had;
  const m = new Map<number, { road: Road; i: number }[]>();
  for (const { points } of roads) points.forEach((p, i) => { const k = key(p.x, p.z), l = m.get(k); if (l) l.push({ road: points, i }); else m.set(k, [{ road: points, i }]); });
  maps.set(roads, m);
  return m;
}
const landAt = (zone: Zone, x: number, z: number): WaysideLand | null => (zone.vale ? 'briarvale' : zone.realm && regionAt(x, z) === 'hollowdown' ? 'hollowdown' : null);
/** How dangerous it is there: what the place says of itself, in the open what one has to expect on the way. */
export function levelAt(zone: Zone, x: number, z: number): number {
  if (zone.vale) { const a = areaAt(x, z), l = a && AREAS[a].levels; return l ? l[0] : z > 30 ? 2 : z > -70 ? 3 : 4; }
  const here = placeAt('continent', x, z), l = here && PLACES[here].levels, region = here ? regionOf(here) : regionAt(x, z);
  return l ? l[0] : region ? planOf(region)?.book.def.levels[0] ?? 8 : 8;
}

const about: Entity[] = [];
/** Nobody is disturbed: not in a fight, not in a town, not beside anybody one talks to or a board one reads. */
export function idle(zone: Zone, p: PlayerEntity): boolean {
  if (p.state !== 'idle' || p.self.combat || isAloft(p) || p.spd < 0.5) return false;
  if (zone.safe.some((s) => (s.x - p.move.x) ** 2 + (s.z - p.move.z) ** 2 < (s.r + 12) ** 2)) return false;
  return !zone.grid.query(p.move.x, p.move.z, 12, about).some((o) => o.kind === 'npc' && o.person !== null) && !runningPieces(zone).some((r) => r.crew.has(p.id)) && !zone.realm?.scenes.some((s) => s.crew.has(p.id));
}

export const foesAt = (def: WaysideDef, land: WaysideLand, level: number): readonly string[] | null => {
  if (level < (def.from?.[land] ?? 0)) return null;
  const row = def.foes[land]?.find((r) => level <= r.upto);
  return row ? row.who : null;
};

/** May something begin here? `others`: the middles of what is going on already. */
export function fits(zone: Zone, x: number, z: number, others: readonly { x: number; z: number }[]): boolean {
  if (others.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < APART_M ** 2)) return false;
  if (runningPieces(zone).some((r) => Math.hypot(r.piece.at.x - x, r.piece.at.z - z) < r.piece.r + 60) || zone.realm?.scenes.some((s) => Math.hypot(s.at.x - x, s.at.z - z) < 100)) return false;
  if (zone.safe.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < (s.r + GATE_M) ** 2)) return false;
  if ((zone.collision.water?.(x, z)?.depth ?? 0) > 0.1 || (zone.vale ? lakeAt(x, z) < 1.1 || valeSlope(x, z) > 0.45 : contSlope(x, z) > 0.5) || !isClear(zone.collision, x, z, 1)) return false;
  // In nobody's sight, not only out of his for whom it is meant.
  for (const p of zone.players.values()) if ((p.move.x - x) ** 2 + (p.move.z - z) ** 2 < AOI_ENTER ** 2) return false;
  for (const o of zone.grid.query(x, z, PERSON_M, about)) {
    const d = Math.hypot(o.move.x - x, o.move.z - z);
    if (o.kind === 'npc' ? o.person !== null || d < 14 : o.kind === 'enemy' && o.state !== 'dead' && d < CAMP_M) return false;
  }
  return true;
}

/** Can one go straight from here to there: no wall, no water, no bank too steep for paws? */
export function openWay(zone: Zone, ax: number, az: number, bx: number, bz: number): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5)); let was = zone.collision.height(ax, az);
  for (let i = 0; i <= n; i++) {
    const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, y = zone.collision.height(x, z);
    if (!isClear(zone.collision, x, z, 0.7) || (zone.collision.water?.(x, z)?.depth ?? 0) > 0.3 || Math.abs(y - was) > 1.1) return false;
    was = y;
  }
  return true;
}

/** Ahead of him on a road, where he will come by and has not looked yet; null: not now. */
export function spotFor(zone: Zone, p: PlayerEntity, others: readonly { x: number; z: number }[]): Spot | null {
  const roads = roadsOf(zone), near: { road: Road; i: number; d: number }[] = [], { x: px, z: pz } = p.move, l = Math.hypot(p.move.vx, p.move.vz) || 1, vx = p.move.vx / l, vz = p.move.vz / l;
  for (let x = px - FAR_M; x < px + FAR_M + CELL; x += CELL) for (let z = pz - FAR_M; z < pz + FAR_M + CELL; z += CELL) for (const q of roads.get(key(x, z)) ?? []) {
    const o = q.road[q.i]!, dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz);
    if (d > NEAR_M && d < FAR_M && (dx * vx + dz * vz) / d > 0.35) near.push({ ...q, d });
  }
  for (let n = 0; n < 6 && near.length > 0; n++) {
    const q = near[Math.floor(zone.rng() * near.length)]!, s = spotOn(zone, q.road, q.i, zone.rng() < 0.5 ? 1 : -1);
    if (s && fits(zone, s.x, s.z, others)) return s;
  }
  return null;
}
/** So much road before them at least, if there is as much on either side: nobody sets out for a dead end. */
const ROOM_M = 90;
const metres = (w: Way): number => { let m = 0; for (let i = w.i; i + w.dir >= 0 && i + w.dir < w.points.length && m < ROOM_M; i += w.dir) m += Math.hypot(w.points[i + w.dir]!.x - w.points[i]!.x, w.points[i + w.dir]!.z - w.points[i]!.z); return m; };
export function spotOn(zone: Zone, road: Road, i: number, want: 1 | -1): Spot | null {
  const o = road[i]!, land = landAt(zone, o.x, o.z), back = want === 1 ? -1 : 1, there = metres({ points: road, i, dir: want }), dir = there < ROOM_M && metres({ points: road, i, dir: back }) > there ? back : want, to = road[i + dir];
  if (!to || !land) return null;
  return { points: road, i, dir, x: o.x, z: o.z, yaw: Math.atan2(to.x - o.x, to.z - o.z), land, level: levelAt(zone, o.x, o.z) };
}
/** The road nearest to here, for whoever wants something to happen right now. */
export function nearestSpot(zone: Zone, x: number, z: number, away: number): Spot | null {
  let best: { road: Road; i: number } | null = null, off = Infinity;
  for (const list of roadsOf(zone).values()) for (const q of list) { const o = q.road[q.i]!, d = Math.abs(Math.hypot(o.x - x, o.z - z) - away); if (d < off) { off = d; best = q; } }
  return best && spotOn(zone, best.road, best.i, 1);
}
/** The next `metres` of road from there, a point every few steps. */
export function ahead(w: Way, metres: number): { x: number; z: number }[] {
  const out = [w.points[w.i]!]; let gone = 0;
  for (let i = w.i + w.dir; i >= 0 && i < w.points.length && gone < metres; i += w.dir) { const p = w.points[i]!, q = out.at(-1)!, d = Math.hypot(p.x - q.x, p.z - q.z); if (d < 5) continue; gone += d; out.push(p); }
  return out.map((p) => ({ x: p.x, z: p.z }));
}
/** Whether this enemy may stand there at that level: nobody is ever weaker than his kind. */
export const levelFor = (id: string, level: number): number => Math.max(level, ENEMIES[id as keyof typeof ENEMIES].level);
