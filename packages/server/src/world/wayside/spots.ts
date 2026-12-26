import { getsUp, AOI_ENTER, AREAS, ENEMIES, OUT_OF_SIGHT_M, VALE_ROADS, contRoads, lakeAt, regionAt, regionOf, PLACES, placeAt, planOf, lineOfSightBlocked, valeRoadDistance, valeSlope, contSlope, type WaysideDef, type WaysideLand } from '@frontier/shared';
import { isClear } from '../../sim/ai/steering.ts';
import { isAloft, type Entity, type PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { runningPieces } from '../vale/pieces.ts';
import { MEETINGS } from '../vale/pieces/meetings.ts';

/** Where by the road something may happen: ahead of somebody, out of everybody's way, and never on top of anybody who is busy. */
export interface Way { points: readonly { x: number; z: number }[]; /** Where on it. */ i: number; /** Which way they go. */ dir: 1 | -1; /** Half as wide as the road is. */ half: number; /** So many metres beside the middle of it, to the left of whoever goes the way the points do; the road itself is for travellers. */ aside: number; /** Can one stand there? */ open(x: number, z: number): boolean }
export interface Spot extends Way { x: number; z: number; yaw: number; land: WaysideLand; level: number }

/** Further off than one has to do with anybody, and best where nobody can see them come out of thin air: they are there when he gets there. */
const NEAR_M = AOI_ENTER + 4, FAR_M = OUT_OF_SIGHT_M + 24, /** If it cannot be helped, from here on: a speck that was not there before. */ SPECK_M = 105, /** Between any two of them. */ APART_M = 150, /** From gates and safe ground. */ GATE_M = 26, /** From anybody one talks to. */ PERSON_M = 34, /** From whoever lives there anyway. */ CAMP_M = 17;
const CELL = 64, key = (x: number, z: number): number => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096;
type Road = readonly { x: number; z: number }[];
/** So far from the edge of a road things happen, the first of these where there is room; and those who walk along it. A hedge or a ditch beside it, and it is the other side, or behind the hedge. */
const ASIDES_M = [5, 4, 6.5, 8.5], BESIDE_M = 2.2;
interface Step { road: Road; i: number; half: number }
const maps = new WeakMap<object, Map<number, Step[]>>();
/** Every step of every road, by squares: worked out when somebody first wants to know. */
function roadsOf(zone: Zone): Map<number, Step[]> {
  const roads: readonly { points: Road; half?: number }[] = zone.vale ? VALE_ROADS : contRoads(), had = maps.get(roads);
  if (had) return had;
  const m = new Map<number, Step[]>();
  for (const { points, half = 2.5 } of roads) points.forEach((p, i) => { const k = key(p.x, p.z), l = m.get(k), q = { road: points, i, half }; if (l) l.push(q); else m.set(k, [q]); });
  maps.set(roads, m);
  return m;
}
const landAt = (zone: Zone, x: number, z: number): WaysideLand | null => (zone.vale ? 'briarvale' : zone.realm && regionAt(x, z) === 'hollowdown' ? 'hollowdown' : null);
/** How dangerous it is there: what the place says of itself, in the open what the nearest one says. */
export function levelAt(zone: Zone, x: number, z: number): number {
  if (zone.vale) { let near = Infinity, level = 1; for (const a of Object.values(AREAS)) if (a.levels) { const d = Math.hypot(a.x - x, a.z - z) - a.r; if (d < near) { near = d; level = a.levels[0]; } } return level; }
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

/** The six who come up to somebody by the road have it to themselves (vale/pieces/meetings.ts), and so has whatever somebody is sent to pick up. */
const MEETING_M = 42, THING_M = 14;
export const taken = (zone: Zone, x: number, z: number): boolean => !!zone.vale && MEETINGS.some((m) => (m.at.x - x) ** 2 + (m.at.z - z) ** 2 < MEETING_M ** 2);
/** How far the nearest player is. */
export const nearest = (zone: Zone, x: number, z: number): number => { let d = Infinity; for (const p of zone.players.values()) d = Math.min(d, Math.hypot(p.move.x - x, p.move.z - z)); return d; };
/** Nobody quarrels over a post, or buries a hen, where something looks on from the grass. */
const QUIET_M = 21;
export const quietAt = (zone: Zone, x: number, z: number): boolean => !zone.grid.query(x, z, QUIET_M, about).some((o) => o.kind === 'enemy' && o.state !== 'dead' && Math.hypot(o.move.x - x, o.move.z - z) < QUIET_M);

/** May something begin here? `others`: the middles of what is going on already. */
export function fits(zone: Zone, x: number, z: number, others: readonly { x: number; z: number }[]): boolean {
  if (others.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < APART_M ** 2)) return false;
  if (runningPieces(zone).some((r) => Math.hypot(r.piece.at.x - x, r.piece.at.z - z) < r.piece.r + 60) || zone.realm?.scenes.some((s) => Math.hypot(s.at.x - x, s.at.z - z) < 100)) return false;
  if (zone.safe.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < (s.r + GATE_M) ** 2) || taken(zone, x, z)) return false;
  if ((zone.collision.water?.(x, z)?.depth ?? 0) > 0.1 || (zone.vale ? lakeAt(x, z) < 1.1 || valeSlope(x, z) > 0.45 : contSlope(x, z) > 0.5) || !isClear(zone.collision, x, z, 1)) return false;
  // In nobody's sight, not only out of his for whom it is meant.
  for (const p of zone.players.values()) if ((p.move.x - x) ** 2 + (p.move.z - z) ** 2 < AOI_ENTER ** 2) return false;
  for (const o of zone.grid.query(x, z, PERSON_M, about)) {
    const d = Math.hypot(o.move.x - x, o.move.z - z);
    if (o.kind === 'object' && 'thing' in o && o.thing !== null && d < THING_M) return false;
    if (o.kind === 'npc' ? o.person !== null || d < 14 : o.kind === 'enemy' && o.state !== 'dead' && d < CAMP_M) return false;
  }
  return true;
}

/** Nobody lies in wait in the middle of another road. */
export const offRoad = (zone: Zone, x: number, z: number): boolean => !zone.vale || valeRoadDistance(x, z) > 1.2;
/** Can one go straight from here to there: no wall, no water, no bank too steep for paws? */
export function openWay(zone: Zone, ax: number, az: number, bx: number, bz: number): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5)); let was = zone.collision.height(ax, az);
  for (let i = 0; i <= n; i++) {
    const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, y = zone.collision.height(x, z);
    if (!isClear(zone.collision, x, z, 0.7) || (zone.collision.water?.(x, z)?.depth ?? 0) > 0.3 || Math.abs(y - was) > 1.1) return false;
    was = y;
  }
  // Nor a wall, up or down, and with something to spare: it is walked beside the line as often as on it.
  return getsUp(zone.scramble, ax, az, bx, bz, 0.85) && getsUp(zone.scramble, bx, bz, ax, az, 0.85);
}

/** Behind a house, a hill, or the edge of sight. */
const unseen = (zone: Zone, x: number, z: number): boolean => [...zone.players.values()].every((p) => Math.hypot(p.move.x - x, p.move.z - z) > OUT_OF_SIGHT_M || lineOfSightBlocked(zone.collision, p.move.x, p.move.z, x, z));
/** Ahead of him on a road, where he will come by and has not looked yet; null: not now. */
export function spotFor(zone: Zone, p: PlayerEntity, others: readonly { x: number; z: number }[]): Spot | null {
  const roads = roadsOf(zone), near: (Step & { d: number })[] = [], { x: px, z: pz } = p.move, l = Math.hypot(p.move.vx, p.move.vz) || 1, vx = p.move.vx / l, vz = p.move.vz / l;
  for (let x = px - FAR_M; x < px + FAR_M + CELL; x += CELL) for (let z = pz - FAR_M; z < pz + FAR_M + CELL; z += CELL) for (const q of roads.get(key(x, z)) ?? []) {
    const o = q.road[q.i]!, dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz);
    if (d > NEAR_M && d < FAR_M && (dx * vx + dz * vz) / d > 0.35) near.push({ ...q, d });
  }
  for (let n = 0; n < 8 && near.length > 0; n++) {
    const q = near[Math.floor(zone.rng() * near.length)]!, s = spotOn(zone, q.road, q.i, zone.rng() < 0.5 ? 1 : -1, q.half, zone.rng() < 0.5 ? 1 : -1);
    if (s && fits(zone, s.x, s.z, others) && (unseen(zone, s.x, s.z) || (n > 4 && nearest(zone, s.x, s.z) > SPECK_M))) return s;
  }
  return null;
}
/** So much road before them at least, if there is as much on either side: nobody sets out for a dead end. */
const ROOM_M = 90;
const metres = (w: Pick<Way, 'points' | 'i' | 'dir'>): number => { let m = 0; for (let i = w.i; i + w.dir >= 0 && i + w.dir < w.points.length && m < ROOM_M; i += w.dir) m += Math.hypot(w.points[i + w.dir]!.x - w.points[i]!.x, w.points[i + w.dir]!.z - w.points[i]!.z); return m; };
/** Which way a road goes at one of its points, the way its points do. */
const along = (road: Road, i: number): { x: number; z: number } => { const a = road[Math.max(0, i - 1)]!, b = road[Math.min(road.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: (b.x - a.x) / l, z: (b.z - a.z) / l }; };
const beside = (road: Road, i: number, aside: number): { x: number; z: number } => { const p = road[i]!, d = along(road, i); return { x: p.x + d.z * aside, z: p.z - d.x * aside }; };
export function spotOn(zone: Zone, road: Road, i: number, want: 1 | -1, half = 2.5, hand: 1 | -1 = 1): Spot | null {
  const o = road[i]!, land = landAt(zone, o.x, o.z), back = want === 1 ? -1 : 1, there = metres({ points: road, i, dir: want }), dir = there < ROOM_M && metres({ points: road, i, dir: back }) > there ? back : want, to = road[i + dir];
  if (!to || !land) return null;
  const open = (x: number, z: number): boolean => isClear(zone.collision, x, z, 0.8) && (zone.collision.water?.(x, z)?.depth ?? 0) < 0.3 && !(zone.vale && lakeAt(x, z) < 1.05);
  // Beside the road and not on it: whoever travels goes past, and stops if he wants to.
  for (const m of ASIDES_M) for (const s of [hand, -hand]) {
    const aside = s * (half + m), p = beside(road, i, aside), y = zone.collision.height(o.x, o.z);
    if (!isClear(zone.collision, p.x, p.z, 2) || Math.abs(zone.collision.height(p.x, p.z) - y) > 2.2 || [-3, 3].some((m) => { const d = along(road, i); return !open(p.x + d.x * m, p.z + d.z * m); })) continue;
    return { points: road, i, dir, half, aside, open, x: p.x, z: p.z, yaw: Math.atan2(to.x - o.x, to.z - o.z), land, level: levelAt(zone, o.x, o.z) };
  }
  return null;
}
/** The road nearest to here, for whoever wants something to happen right now. */
export function nearestSpot(zone: Zone, x: number, z: number, away: number, good: (s: Spot) => boolean = () => true): Spot | null {
  const all: { q: Step; d: number }[] = [];
  for (const list of roadsOf(zone).values()) for (const q of list) { const o = q.road[q.i]!, d = Math.abs(Math.hypot(o.x - x, o.z - z) - away); if (d < 60) all.push({ q, d }); }
  for (const { q } of all.sort((m, n) => m.d - n.d)) { const s = spotOn(zone, q.road, q.i, 1, q.half); if (s && good(s)) return s; }
  return null;
}
/** The next `metres` along the road from there, a point every few steps: beside it, and where there is no room for that, along its edge. */
export function ahead(w: Way, metres: number): { x: number; z: number }[] {
  const s = Math.sign(w.aside) || 1, at = (i: number): { x: number; z: number } => { for (const m of [w.half + BESIDE_M, w.half + 0.7, w.half - 0.7]) { const p = beside(w.points, i, s * m); if (w.open(p.x, p.z)) return p; } return w.points[i]!; };
  const out = [beside(w.points, w.i, w.aside)]; let gone = 0;
  for (let i = w.i + w.dir; i >= 0 && i < w.points.length && gone < metres; i += w.dir) { const p = at(i), q = out.at(-1)!, d = Math.hypot(p.x - q.x, p.z - q.z); if (d < 5) continue; gone += d; out.push(p); }
  return out.map((p) => ({ x: p.x, z: p.z }));
}
/** As far as they walk home: not into somebody's yard whom people come to talk to. */
const YARD_M = 17;
export function homeward(zone: Zone, way: { x: number; z: number }[]): { x: number; z: number }[] {
  const i = way.findIndex((p, k) => k > 1 && zone.grid.query(p.x, p.z, YARD_M, about).some((o) => o.kind === 'npc' && o.person !== null && Math.hypot(o.move.x - p.x, o.move.z - p.z) < YARD_M));
  const to = i < 0 ? way : way.slice(0, i), off = (q: { x: number; z: number }): number => (zone.vale ? valeRoadDistance(q.x, q.z) : 0);
  // And there they stand beside the road, cart and all. Where the lake or a wall leaves no room for that, they have stopped before it.
  for (let n = to.length; n > Math.max(2, to.length - 12); n--) {
    const a = to[n - 2]!, b = to[n - 1]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const aside = [6, 4.5, -6, -4.5].map((m) => ({ x: b.x + ((b.z - a.z) / l) * m, z: b.z - ((b.x - a.x) / l) * m })).filter((q) => (!zone.vale || off(q) > 3.2) && isClear(zone.collision, q.x, q.z, 2) && openWay(zone, b.x, b.z, q.x, q.z)).sort((q, r) => off(r) - off(q))[0];
    if (aside) return [...to.slice(0, n), aside];
  }
  return to;
}
/** Whether this enemy may stand there at that level: nobody is ever weaker than his kind. */
export const levelFor = (id: string, level: number): number => Math.max(level, ENEMIES[id as keyof typeof ENEMIES].level);
