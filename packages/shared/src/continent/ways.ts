import type { Site } from './api.ts';
import { contSites } from './index.ts';

/** Waystones: where one can travel to once one has been there, and where the dead wake up. */
const HAS_WAYSTONE: ReadonlySet<Site['kind']> = new Set(['waystone', 'gate', 'capital', 'town', 'village', 'harbour']);
/** Places people have made where the land had nothing to offer. They have a stone like all the others. */
let raised: readonly Site[] = [], all: readonly Site[] = [], allOf: readonly Site[] | null = null;
export function raiseSites(list: readonly Site[]): void { raised = list; allOf = null; }
export function waystoneSites(): readonly Site[] {
  if (allOf !== contSites()) { allOf = contSites(); all = [...allOf.filter((s) => HAS_WAYSTONE.has(s.kind)), ...raised]; }
  return all;
}
/** A site of the land, or a place that has been raised. */
export const wayById = (id: string): Site | undefined => waystoneSites().find((s) => s.id === id) ?? contSites().find((s) => s.id === id);

export interface WayPoint { x: number; z: number; yaw: number }
const moved = new Map<string, WayPoint>();
/** Whoever lays out a town may put its waystone somewhere better than right in the middle. Once, when their module is loaded. */
export function placeWaystone(site: string, at: WayPoint): void { moved.set(site, at); }
export const waystoneAt = (s: Site): WayPoint => moved.get(s.id) ?? { x: s.x, z: s.z, yaw: s.yaw };

const names = new Map<string, string>();
/** What people call a place, for signs, lists and maps. */
export function nameSites(table: Readonly<Record<string, string>>): void { for (const [id, name] of Object.entries(table)) names.set(id, name); }
const SMALL: ReadonlySet<string> = new Set(['of', 'the', 'and', 'in', 'on', 'at']);
export const siteName = (s: Site): string => names.get(s.id) ?? (s as { name?: string }).name
  ?? s.id.split('_').map((w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');

nameSites({ briarvale_gate: 'The Briarvale Gate', hollowdown_town: 'Hollowdown', drowned_abbey: 'The Drowned Abbey', dawnhold: 'Dawnhold' });
