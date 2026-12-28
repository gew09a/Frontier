import { cos, hypot, sin } from '../exact.ts';
import { contHeight } from '../continent/index.ts';
import { setFloors } from '../continent/collision.ts';
import { FOOTPRINTS, structureColliders, type Structure, type StructureKind } from '../frontier/layout.ts';
import { onFloor, roomColliders, roomOf, within, type Room } from '../vale/rooms.ts';
import { restOf } from '../sense/lean.ts';
import type { Collider } from '../world.ts';
import type { RegionPlan } from './plan.ts';
import { boardsAt } from './spans.ts';
import { liftAt, openSurfaces } from './builtTown.ts';
import { giantFloor } from './giants/index.ts';
import { hangSigns } from './signs.ts';
import { sillSpots, type Sill } from './sills.ts';

/**
 * Every house in a town of the continent can be entered. Which walls it has inside is written once for everybody
 * (vale/rooms.ts); here is what a town on a slope needs besides: a floor that is level, and steps where the door has ended
 * up above the street. So can those round the heart of a place (hearts.ts), which are laid by hand like a town. Other farms
 * and hamlets keep their doors shut: things may stand right before them.
 */
const KINDS: ReadonlySet<StructureKind> = new Set<StructureKind>(['cottage', 'longhouse', 'lodge', 'inn', 'barn', 'chapel', 'townhouse', 'fine_house', 'smithy', 'store', 'armory', 'guildhall', 'storehouse', 'warehouse', 'stables', 'watch_house', 'harbour_house']);
export interface Home {
  readonly s: Structure; readonly room: Room;
  /** Metres from its middle to its front. */
  readonly front: number;
  /** Height of the floor above the sea: nowhere under it the ground looks through the boards. */
  readonly y: number;
  /** The lowest ground under its walls. */
  readonly low: number;
  /** How far the street lies below the sill. */
  readonly drop: number;
}
/** Metres down per metre out: the steps that are drawn (kit/city/bits.ts). */
const FALL = 0.19 / 0.3, STEP_HALF = 0.95, /** They go on until they meet the ground, or for so long. */ STEPS_LONG = 3.3;
/** Where the boards end: as far as the door goes into the wall. */
const SILL = 0.35;

const homes = new WeakMap<Structure, Home>(), BUCKET = 16;
let near = new Map<number, Home[]>(), all: Home[] = [];
const keyOf = (x: number, z: number): number => Math.floor(x / BUCKET) * 65536 + Math.floor(z / BUCKET);

function measure(s: Structure, room: Room, sill?: Sill): Home {
  const f = FOOTPRINTS[s.kind], hx = f.k === 'box' ? f.hx * s.s : 3, hz = f.k === 'box' ? f.hz : 3, c = cos(s.yaw), n = sin(s.yaw), ground = (u: number, v: number): number => contHeight(s.x + u * s.s * c + v * n, s.z - u * s.s * n + v * c);
  let known: { y: number; low: number; drop: number } | null = null;
  // Asked for when somebody comes near, not when the land is laid out: eight hundred houses are a second of work.
  const look = (): { y: number; low: number; drop: number } => {
    if (known) return known;
    let y = -Infinity, low = Infinity;
    for (const [x0, x1, z0, z1] of room.floor) for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) y = Math.max(y, ground(x0 + ((x1 - x0) * i) / 4, z0 + ((z1 - z0) * j) / 4));
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) low = Math.min(low, ground((i * hx) / s.s, j * hz));
    // Never lower than the pavement before it.
    const [a, b, d, e] = sillSpots(s, room).map(({ x, z }, i) => contHeight(x, z) + (sill ? sill[i]! : liftAt(x, z))) as [number, number, number, number], street = Math.min(a, b, d); y = Math.max(y + 0.04, e + 0.08);
    return (known = { y, low, drop: Math.max(0, y - street) });
  };
  return { s, room, front: hz, get y() { return look().y; }, get low() { return look().low; }, get drop() { return look().drop; } };
}

/** The floor here, or what leads up to it; minus infinity where there is only ground. Every step of the land asks: nothing is made on the way. */
function floorAt(x: number, z: number): number {
  const list = near.get(keyOf(x, z)); if (!list) return -Infinity;
  let y = -Infinity;
  for (let i = 0; i < list.length; i++) {
    const h = list[i]!, { s, front, room } = h, box = FOOTPRINTS[s.kind].k === 'box', k = box ? 1 : s.s, c = cos(s.yaw), n = sin(s.yaw), px = x - s.x, pz = z - s.z, u = (px * c - pz * n) / k / (box ? s.s : 1), v = (px * n + pz * c) / k, off = Math.abs(u - room.door[0]);
    if (onFloor(s, room, x, z, 0.25 * k) || (off < room.door[1] / 2 + 0.1 && v > 0 && v < front + SILL)) y = Math.max(y, h.y);
    else if (off < STEP_HALF && v >= front && v < front + SILL + STEPS_LONG && h.drop > 0.05) y = Math.max(y, h.y - (v - front - SILL) * FALL);
  }
  return y;
}

/** What stands this near to where there is something to do in a place belongs to it. */
const HEART_M = 54;
/** From now on the houses in these towns stand open. */
export function openHomes(plans: readonly RegionPlan[]): void {
  const spans = plans.flatMap((p) => p.spans);
  near = new Map(); all = []; const known = new Set<Structure>();
  const hubs = plans.flatMap((p) => [...p.places.values()].flatMap((q) => (q.hub ? [q.hub] : []))), shut = new Set(hubs.flatMap((h) => (h.town ? h.structures.filter((_, i) => !h.open?.includes(i)) : []))); openSurfaces(hubs); hangSigns(plans);
  const sills = new Map(hubs.flatMap((h) => (h.sills ?? []).flatMap(([i, up]): [Structure, Sill][] => { const s = h.structures[i]; return s ? [[s, up]] : []; })));
  for (const p of plans) for (const s of [...[...p.places.values()].flatMap((q) => q.hub?.structures.filter((o) => !shut.has(o)) ?? []), ...p.structures.filter((o) => KINDS.has(o.kind) && p.hearts.some((h) => hypot(h.x - o.x, h.z - o.z) < HEART_M))]) {
    const room = KINDS.has(s.kind) && !known.has(s) ? roomOf(s) : null; if (!room) continue;
    known.add(s);
    const h = measure(s, room, sills.get(s)); homes.set(s, h); all.push(h);
    const seen = new Set<number>(); for (let dx = -12; dx <= 12; dx += 8) for (let dz = -12; dz <= 12; dz += 8) seen.add(keyOf(s.x + dx, s.z + dz));
    for (const k of seen) { const l = near.get(k); if (l) l.push(h); else near.set(k, [h]); }
  }
  for (const h of hubs) if (!h.town) for (const s of h.structures) if (s.kind === 'lamp_post') outOfTheWay(s);
  const streets = hubs.some((h) => h.town), over = (x: number, z: number): number => { if (!streets) return -Infinity; const up = liftAt(x, z); return up > 0 ? contHeight(x, z) + up : -Infinity; };
  setFloors((x, z) => Math.max(floorAt(x, z), giantFloor(x, z), over(x, z), spans.length ? boardsAt(spans, x, z) : -Infinity));
}
/** A lamp that came to stand before somebody's door, from the time when nobody went in there, steps a pace aside. */
function outOfTheWay(lamp: Structure): void {
  for (const h of near.get(keyOf(lamp.x, lamp.z)) ?? []) {
    const { s, front } = h, [u, v] = within(s, lamp.x, lamp.z), off = u - h.room.door[0], c = cos(s.yaw), n = sin(s.yaw);
    if (Math.abs(off) > ASIDE || v < front || v > front + 2.6) continue;
    const to = (h.room.door[0] + (off < 0 ? -ASIDE : ASIDE)) * s.s; lamp.x = s.x + to * c + v * n; lamp.z = s.z - to * n + v * c; return;
  }
}
/** How far from the middle of a door that is. */
const ASIDE = 1.7;
export const homeOf = (s: Structure): Home | null => homes.get(s) ?? null;
export const realmHomes = (): readonly Home[] => all;
/** The house whose room this is in, with so much to spare. Whoever puts people or beasts somewhere asks here first. */
export function insideHouse(x: number, z: number, spare = 0.4): Home | null {
  for (const h of near.get(keyOf(x, z)) ?? []) { const [u, v] = within(h.s, x, z); if (h.room.floor.some(([x0, x1, z0, z1]) => u > x0 - spare && u < x1 + spare && v > z0 - spare && v < z1 + spare)) return h; }
  return null;
}
const REST = restOf(contHeight);
/** What one bumps into: walls and tables where one can go in, else the block that a house used to be. */
export function solidOf(list: readonly Structure[]): Collider[] {
  const open = list.filter((s) => homes.has(s)); if (!open.length) return structureColliders(list, REST);
  return [...structureColliders(list.filter((s) => !homes.has(s)), REST), ...open.flatMap((s) => roomColliders(s, homes.get(s)!.room))];
}
