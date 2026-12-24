import { FOOTPRINTS, type Structure } from '../frontier/layout.ts';
import { collisionOf } from './collision.ts';
import type { Errand } from './day.ts';
import { VALE_STRUCTURES } from './layout.ts';
import { roomOf, type Room } from './rooms.ts';
import { TOWN } from './terrain.ts';

/**
 * Where the people of Larkwell are when they are not in the street: at the inn, or at home. Worked out from the houses
 * themselves, so whoever moves a house or a table moves whoever sits at it. Every place comes with the way in: a point
 * before the door and one behind it.
 */
const out = (s: Structure, u: number, v: number): { x: number; z: number } => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), k = FOOTPRINTS[s.kind].k === 'box' ? 1 : s.s; return { x: s.x + (u * c + v * n) * k, z: s.z + (-u * n + v * c) * k }; };
const BODY = 0.36;
const straight = (a: { x: number; z: number }, b: { x: number; z: number }): boolean => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25); for (let i = 0; i <= n; i++) if (!collisionOf().free(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, BODY)) return false; return true; };

/** The way through the door, or null for a house one cannot get into. */
function wayIn(s: Structure, r: Room): { front: { x: number; z: number }; sill: { x: number; z: number } } | null {
  const [u] = r.door, z1 = Math.max(...r.floor.filter(([x0, x1]) => u > x0 && u < x1).map((f) => f[3]));
  for (let more = 1.1; more < 4.5; more += 0.25) { const front = out(s, u, z1 + more); if (!collisionOf().free(front.x, front.z, 0.45)) continue; for (const less of [0.6, 0.9, 0.4]) { const sill = out(s, u, z1 - less); if (straight(front, sill)) return { front, sill }; } }
  return null;
}

/** Up to `n` places on the floor one can walk to in a straight line from the door, each with room round it, turned to what stands nearest. */
function places(s: Structure, r: Room, n: number): Errand[] {
  const way = wayIn(s, r);
  if (!way) return [];
  const free: { x: number; z: number; u: number; v: number }[] = [];
  for (const [x0, x1, z0, z1] of r.floor) for (let u = x0 + 0.45; u < x1; u += 0.45) for (let v = z0 + 0.45; v < z1; v += 0.45) { const p = out(s, u, v); if (Math.hypot(p.x - way.sill.x, p.z - way.sill.z) > 1.3 && collisionOf().free(p.x, p.z, BODY) && straight(way.sill, p)) free.push({ ...p, u, v }); }
  const taken: typeof free = [];
  while (taken.length < n && free.length > 0) {
    // As far from the others as the room allows: the first of them as far from the door.
    let best = free[0]!, most = -1;
    for (const p of free) { const d = Math.min(...(taken.length ? taken : [way.sill]).map((o) => Math.hypot(o.x - p.x, o.z - p.z))); if (d > most) { most = d; best = p; } }
    if (taken.length > 0 && most < 1.15) break;
    taken.push(best);
  }
  return taken.map((p) => {
    let to = { u: 0, v: 0 }, near = Infinity;
    for (const [u, v] of r.things) { const d = Math.hypot(u - p.u, v - p.v); if (d < near) { near = d; to = { u, v }; } }
    const at = out(s, to.u, to.v);
    return { x: p.x, z: p.z, yaw: Math.atan2(at.x - p.x, at.z - p.z), doing: 'talk' as const, early: 0, day: 0, late: 0, via: [way.front, way.sill] };
  });
}

let known: { inn: readonly Errand[]; homes: readonly Errand[] } | null = null;
export function indoors(): { /** Seats at the inn. */ inn: readonly Errand[]; /** One place in every house of the town that has a door. */ homes: readonly Errand[] } {
  if (known) return known;
  const inn: Errand[] = [], homes: Errand[] = [];
  for (const s of VALE_STRUCTURES) {
    const r = Math.hypot(s.x - TOWN.x, s.z - TOWN.z) < 52 ? roomOf(s) : null;
    if (!r) continue;
    if (s.kind === 'inn') inn.push(...places(s, r, 9).map((q, i): Errand => ({ ...q, doing: i % 4 === 3 ? 'warm' : 'talk', day: 0.6, late: 5, night: 9 })));
    else if (s.kind === 'cottage' || s.kind === 'longhouse') homes.push(...places(s, r, s.kind === 'cottage' ? 2 : 3).map((q, i): Errand => ({ ...q, doing: i ? 'talk' : 'sweep', early: 0.8, day: 0.35, late: 0.5, home: true })));
  }
  return known = { inn, homes };
}
