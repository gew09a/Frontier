import { hypot } from '../exact.ts';
import type { Site } from './api.ts';
import { contSites } from './index.ts';

/** Waystones: where one can travel to once one has been there, and where the dead wake up. */
const HAS_WAYSTONE: ReadonlySet<Site['kind']> = new Set(['waystone', 'gate', 'capital', 'town', 'village', 'harbour']);
/** Places people have made where the land had nothing to offer. They have a stone like all the others. */
/** Two of them a few steps apart would be one place twice in the list. */
const apart = (list: readonly Site[]): Site[] => { const out: Site[] = []; for (const s of list) if (out.every((o) => hypot(o.x - s.x, o.z - s.z) >= 40)) out.push(s); return out; };
let raised: readonly Site[] = [], all: readonly Site[] = [], allOf: readonly Site[] | null = null;
export function raiseSites(list: readonly Site[]): void { raised = list; allOf = null; }
export function waystoneSites(): readonly Site[] {
  if (allOf !== contSites()) { allOf = contSites(); all = apart([...allOf.filter((s) => HAS_WAYSTONE.has(s.kind)), ...raised]); }
  return all;
}
/** A site of the land, or a place that has been raised. */
export const wayById = (id: string): Site | undefined => waystoneSites().find((s) => s.id === id) ?? contSites().find((s) => s.id === id);

export interface WayPoint { x: number; z: number; yaw: number }
const moved = new Map<string, WayPoint>();
/** Whoever lays out a town may put its waystone somewhere better than right in the middle. Once, when their module is loaded. */
export function placeWaystone(site: string, at: WayPoint): void { moved.set(site, at); }
export const waystoneAt = (s: Site): WayPoint => moved.get(s.id) ?? { x: s.x, z: s.z, yaw: s.yaw };

/** Metres it has to spare him: half a minute, and the asking takes some of that. */
const SPARES = 200;
/**
 * From here to there by the stones he knows: to the nearest one on foot, and on from the one nearest to where he is going.
 * Null: walk. With every step towards the stone it stays at least as good, so nobody is sent back half way.
 */
export function byStone(at: { x: number; z: number }, to: { x: number; z: number }, knows: (id: string) => boolean): { from: Site; to: Site } | null {
  const all = Math.hypot(to.x - at.x, to.z - at.z); if (all <= SPARES) return null;
  let from: Site | null = null, on: Site | null = null, near = Infinity, there = Infinity;
  for (const s of waystoneSites()) {
    if (!knows(s.id)) continue;
    const w = waystoneAt(s), a = Math.hypot(w.x - at.x, w.z - at.z), b = Math.hypot(w.x - to.x, w.z - to.z);
    if (a < near) { near = a; from = s; } if (b < there) { there = b; on = s; }
  }
  return from && on && from !== on && near + there + SPARES < all ? { from, to: on } : null;
}

const names = new Map<string, string>();
/** What people call a place, for signs, lists and maps. */
export function nameSites(table: Readonly<Record<string, string>>): void { for (const [id, name] of Object.entries(table)) names.set(id, name); }
const SMALL: ReadonlySet<string> = new Set(['of', 'the', 'and', 'in', 'on', 'at']);
/** A stone by the roadside is called after the nearest place that has a name: "Stone west of Oxcombe". */
function byTheRoad(s: Site): string | null {
  let best: Site | null = null, bestD = Infinity;
  for (const o of contSites()) {
    if (o === s || !(names.has(o.id) || o.name)) continue;
    const d = hypot(o.x - s.x, o.z - s.z);
    if (d < bestD) { best = o; bestD = d; }
  }
  if (!best) return null;
  const ew = s.x - best.x, ns = s.z - best.z, a = Math.abs(ew), b = Math.abs(ns), way = `${b > a * 0.41 ? (ns < 0 ? 'north' : 'south') : ''}${a > b * 0.41 ? (ew < 0 ? 'west' : 'east') : ''}`;
  return `Stone ${way} of ${(names.get(best.id) ?? best.name)!.replace(/^The /, 'the ')}`;
}
/** Asked for by lists and nameplates, so the search above is done once. */
const found = new WeakMap<Site, string>();
export function siteName(s: Site): string {
  const own = names.get(s.id) ?? s.name;
  if (own) return own;
  let name = found.get(s);
  if (!name) found.set(s, name = (s.kind === 'waystone' ? byTheRoad(s) : null) ?? spelled(s.id));
  return name;
}
const spelled = (id: string): string => id.split('_').map((w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');

