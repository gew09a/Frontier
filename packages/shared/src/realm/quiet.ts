import { cos, hypot, sin } from '../exact.ts';
import { aggroReach } from '../aggro.ts';
import { contRoads } from '../continent/index.ts';
import { ENEMIES, type EnemyId } from '../data/enemies.ts';
import type { Spot } from './ground.ts';

/**
 * Roads are for getting somewhere. On a road or a cart track, and this far to either side of its middle, nobody attacks and
 * nobody lies in wait, and nobody further out notices whoever walks there, even if they are two levels too young. The land
 * is no emptier for it: whoever would stand there stands further back, where one sees them and may go to them.
 * Asked for by the owner on 2026-12-24: "Roads should be relatively safe from enemy mobs."
 */
export const QUIET_M = 28;

const G = 64, key = (i: number, k: number): number => (i + 4096) * 8192 + k + 4096;
type Piece = readonly [ax: number, az: number, bx: number, bz: number];
type Index = ReadonlyMap<number, readonly Piece[]>;
const built = new WeakMap<object, Index>();
/** Every piece of these lines by the squares it goes through. */
function indexOf(lines: readonly (readonly Spot[])[]): Index {
  let l = built.get(lines);
  if (l) return l;
  const m = new Map<number, Piece[]>();
  for (const line of lines) for (let n = 1; n < line.length; n++) {
    const a = line[n - 1]!, b = line[n]!, p: Piece = [a.x, a.z, b.x, b.z];
    for (let i = Math.floor(Math.min(a.x, b.x) / G); i <= Math.floor(Math.max(a.x, b.x) / G); i++) for (let k = Math.floor(Math.min(a.z, b.z) / G); k <= Math.floor(Math.max(a.z, b.z) / G); k++) { const q = key(i, k), at = m.get(q); if (at) at.push(p); else m.set(q, [p]); }
  }
  built.set(lines, l = m);
  return l;
}
let roadsOf: { of: unknown; lines: readonly (readonly Spot[])[] } | null = null;
const roadLines = (): readonly (readonly Spot[])[] => { const of = contRoads(); if (roadsOf?.of !== of) roadsOf = { of, lines: of.map((r) => r.points) }; return roadsOf.lines; };

/** Metres to the middle of the nearest of these ways; `most` where there is none so near. */
export function toLines(lines: readonly (readonly Spot[])[], x: number, z: number, most: number): number {
  const ix = indexOf(lines); let d = most;
  if (ix.size > 0) for (let i = Math.floor((x - d) / G); i <= Math.floor((x + d) / G); i++) for (let k = Math.floor((z - d) / G); k <= Math.floor((z + d) / G); k++) for (const [ax, az, bx, bz] of ix.get(key(i, k)) ?? []) {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), e = hypot(ax + dx * t - x, az + dz * t - z);
    if (e < d) d = e;
  }
  return d;
}
/** Metres to the middle of the nearest road or, of these, cart track. */
export const toRoad = (lanes: readonly (readonly Spot[])[], x: number, z: number, most = 60): number => toLines(lanes, x, z, toLines(roadLines(), x, z, most));

/** Half a road, and a step to its edge. */
const EDGE_M = 4;
/** How far the last of a group stands from its middle. */
const widthOf = (who: readonly EnemyId[]): number => (who.length === 1 ? 0 : 1.7 + who.length * 0.25);
/** So far from the middle of a road a group has its middle that attacks: it notices nobody on it, wherever it is roaming just then. */
export function standOff(who: readonly EnemyId[], level: number, roam: number, wide = widthOf(who)): number {
  let sees = 0;
  for (const id of who) { const def = ENEMIES[id]; if (def) sees = Math.max(sees, aggroReach(def, Math.max(level, def.level), Math.max(level, def.level) - 2)); }
  return Math.max(QUIET_M + wide, sees + roam + wide + EDGE_M);
}
/** The nearest spot round here that will do; null if there is none within `most` metres. */
export function furtherBack(from: Spot, most: number, good: (x: number, z: number) => boolean): Spot | null {
  for (let r = 3; r <= most; r += 3) { const n = Math.max(10, Math.round(r * 0.9)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r, x = from.x + sin(a) * r, z = from.z + cos(a) * r; if (good(x, z)) return { x, z }; } }
  return null;
}

/**
 * The same round a village or a town: from its last fence outwards nobody attacks for this many metres, and nobody stands in its
 * corn. Asked for on the same day, after three wolves had been seen twenty-five metres behind somebody's garden.
 */
export const TOWN_QUIET_M = 40;
/** What a plan says about where it is safe: `r` ends seven metres past the last fence, `fields` is as far as its strips reach. */
export interface Peaceful extends Spot { r: number; town: boolean; fields?: number }
/** Metres from the last fence of the nearest town, less than nothing inside; the end of its fields counts as thirty-six. */
export function fromTowns(safe: readonly Peaceful[], x: number, z: number): number {
  let d = Infinity; for (const s of safe) if (s.town) { const e = hypot(s.x - x, s.z - z); d = Math.min(d, e - s.r + 7, e - (s.fields ?? 0) + TOWN_QUIET_M - 4); } return d;
}
/** So far from that fence a group has its place that attacks: whoever weeds the last bed is not noticed either. */
export const standOffTown = (who: readonly EnemyId[], level: number, roam: number, wide = widthOf(who)): number => Math.max(TOWN_QUIET_M + wide, standOff(who, level, roam, wide));
