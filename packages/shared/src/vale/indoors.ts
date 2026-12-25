import { atan2, cos, hypot, sin } from '../exact.ts';
import { FOOTPRINTS, type Structure } from '../frontier/layout.ts';
import { collisionOf } from './collision.ts';
import type { Errand } from './day.ts';
import { VALE_STRUCTURES } from './layout.ts';
import { roomOf, type Room } from './rooms.ts';
import { TOWN, areaAt, type AreaId } from './terrain.ts';

/**
 * Where the people of Larkwell are when they are not in the street: at the inn, or at home. Worked out from the houses
 * themselves, so whoever moves a house or a table moves whoever sits at it. Every place comes with the way in: a point
 * before the door and one behind it.
 */
const out = (s: Structure, u: number, v: number): { x: number; z: number } => { const c = cos(s.yaw), n = sin(s.yaw), k = FOOTPRINTS[s.kind].k === 'box' ? 1 : s.s; return { x: s.x + (u * c + v * n) * k, z: s.z + (-u * n + v * c) * k }; };
const BODY = 0.36;
const straight = (a: { x: number; z: number }, b: { x: number; z: number }): boolean => { const n = Math.ceil(hypot(b.x - a.x, b.z - a.z) / 0.25); for (let i = 0; i <= n; i++) if (!collisionOf().free(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, BODY)) return false; return true; };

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
  for (const [x0, x1, z0, z1] of r.floor) for (let u = x0 + 0.45; u < x1; u += 0.45) for (let v = z0 + 0.45; v < z1; v += 0.45) { const p = out(s, u, v); if (hypot(p.x - way.sill.x, p.z - way.sill.z) > 1.3 && collisionOf().free(p.x, p.z, BODY) && straight(way.sill, p)) free.push({ ...p, u, v }); }
  const taken: typeof free = [];
  while (taken.length < n && free.length > 0) {
    // As far from the others as the room allows: the first of them as far from the door.
    let best = free[0]!, most = -1;
    for (const p of free) { const d = Math.min(...(taken.length ? taken : [way.sill]).map((o) => hypot(o.x - p.x, o.z - p.z))); if (d > most) { most = d; best = p; } }
    if (taken.length > 0 && most < 1.15) break;
    taken.push(best);
  }
  return taken.map((p) => {
    let to = { u: 0, v: 0 }, near = Infinity;
    for (const [u, v] of r.things) { const d = hypot(u - p.u, v - p.v); if (d < near) { near = d; to = { u, v }; } }
    const at = out(s, to.u, to.v);
    return { x: p.x, z: p.z, yaw: atan2(at.x - p.x, at.z - p.z), doing: 'talk' as const, early: 0, day: 0, late: 0, via: [way.front, way.sill] };
  });
}

/** Who is at work indoors, by house: what they do there and when. */
const AT_WORK: Readonly<Partial<Record<Structure['kind'], Pick<Errand, 'doing' | 'early' | 'day' | 'late' | 'night'> & { n: number }>>> = {
  smithy: { n: 1, doing: 'hammer', early: 3, day: 5, late: 2 }, armory: { n: 1, doing: 'hammer', early: 2, day: 4, late: 1 }, store: { n: 2, doing: 'talk', early: 2, day: 4, late: 1 }, stables: { n: 1, doing: 'sweep', early: 5, day: 3, late: 2 },
  storehouse: { n: 1, doing: 'sweep', early: 2, day: 3, late: 1 }, guildhall: { n: 4, doing: 'talk', early: 0.5, day: 2.5, late: 3 }, chapel: { n: 2, doing: 'watch', early: 2, day: 1.5, late: 3, night: 0.6 }, watch_house: { n: 2, doing: 'warm', early: 2, day: 1, late: 3, night: 4 },
};
const HOMES: ReadonlySet<Structure['kind']> = new Set(['cottage', 'longhouse', 'townhouse', 'fine_house'] as const);

let known: { inn: readonly Errand[]; work: readonly Errand[]; homes: readonly Errand[] } | null = null;
export function indoors(): { /** Seats at the inn. */ inn: readonly Errand[]; /** At the anvil, between the shelves, on the guild's chairs. */ work: readonly Errand[]; /** Places in every house people live in: first one in each of them, then the second. */ homes: readonly Errand[] } {
  if (known) return known;
  const inn: Errand[] = [], work: Errand[] = [], homes: Errand[][] = [[], [], []];
  for (const s of VALE_STRUCTURES) {
    const r = hypot(s.x - TOWN.x, s.z - TOWN.z) < 52 ? roomOf(s) : null;
    if (!r) continue;
    const job = AT_WORK[s.kind];
    if (s.kind === 'inn') inn.push(...places(s, r, 9).map((q, i): Errand => ({ ...q, doing: i % 4 === 3 ? 'warm' : 'talk', day: 0.6, late: 5, night: 9 })));
    else if (job) { const { n, ...when } = job; work.push(...places(s, r, n).map((q): Errand => ({ ...q, ...when }))); }
    else if (HOMES.has(s.kind)) places(s, r, s.kind === 'longhouse' ? 3 : 2).forEach((q, i) => homes[i]!.push({ ...q, doing: i ? 'talk' : 'sweep', early: 0.8, day: 0.35, late: 0.5, home: true }));
  }
  return known = { inn, work, homes: homes.flat() };
}

/** Out in the villages one person belongs to a house, and is in it: goes from one thing to the next by day and sits down in the evening. Nobody does where the dead, the spiders or the Redsash are at home. */
const VILLAGES: ReadonlySet<AreaId> = new Set(['goldmeadow', 'orchard', 'hives', 'stillmere', 'dawnroad', 'northwatch'] as const);
const HOUSEFOLK: Readonly<Partial<Record<Structure['kind'], readonly [body: string, ...doing: Errand['doing'][]]>>> = {
  cottage: ['folk_farmwife', 'sweep', 'warm'], barn: ['folk_farmer', 'sweep', 'watch'], windmill: ['folk_grocer', 'sweep', 'watch'], stables: ['folk_carter', 'sweep', 'watch'], harbour_house: ['folk_fisher', 'warm', 'sweep'], chapel: ['folk_monk', 'watch', 'sweep'], smithy: ['folk_smith', 'hammer', 'warm'],
};
let atHome: readonly { body: string; places: readonly Errand[] }[] | null = null;
export function housefolk(): readonly { body: string; places: readonly Errand[] }[] {
  return atHome ??= VALE_STRUCTURES.flatMap((s) => {
    const r = roomOf(s), who = HOUSEFOLK[s.kind], area = areaAt(s.x, s.z);
    if (!r || !who || !area || !VILLAGES.has(area)) return [];
    const [body, ...doing] = who, all = places(s, r, 3).map((q, i): Errand => ({ ...q, doing: doing[i % doing.length]!, home: true, via: q.via && [q.via[1]!] }));
    return all.length ? [{ body, places: all }] : [];
  });
}
