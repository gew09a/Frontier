import { existsSync } from 'node:fs';
import { BOOKS, contSites, contSlope, planOf, regionAt, waterAt, type RegionId, type Site } from '@frontier/shared';

/** What reasons.ts asks of a country, for whoever lays out finds: which ground counts, and what is there already. */
export interface Round { x: number; z: number; r: number }
/** Ground somebody could stand on and wonder why they came. */
export const counts = (x: number, z: number, region: RegionId): boolean => regionAt(x, z) === region && !waterAt(x, z) && contSlope(x, z, 4) <= 0.9;

export interface Hold extends Round { region: RegionId; id: string }
/** The holds of the Host, once the stream war has said where they are. HOLDS=<path to defs.ts> to read them from somewhere else. */
export async function holdsOf(): Promise<readonly Hold[]> {
  const path = process.env.HOLDS ?? new URL('../../packages/shared/src/war/defs.ts', import.meta.url).pathname;
  if (!existsSync(path)) return [];
  return ((await import(path)) as { HOLDS?: readonly Hold[] }).HOLDS ?? [];
}

const NAMELESS = new Set<Site['kind']>(['camp', 'ruin', 'landmark']);
/** Everything there is already. `honest`: without the spots the land has a word for and nobody has done anything with. */
export function thereAlready(region: RegionId, honest: boolean): Round[] {
  const book = BOOKS.find((b) => b.id === region), plan = book ? planOf(region) : null, out: Round[] = [];
  const places = plan ? [...plan.places.values()] : [];
  for (const s of contSites()) {
    if (s.region !== region || s.kind === 'founding' || s.kind === 'bridge') continue;
    if (honest && NAMELESS.has(s.kind) && !places.some((p) => Math.hypot(p.outline.x - s.x, p.outline.z - s.z) < p.outline.r)) continue;
    out.push({ x: s.x, z: s.z, r: s.r });
  }
  if (!plan) return out;
  for (const p of places) out.push({ x: p.outline.x, z: p.outline.z, r: p.hub ? p.outline.r : 35 });
  for (const t of plan.things) out.push({ x: t.x, z: t.z, r: 0 });
  for (const s of plan.spawns) out.push({ x: s.x, z: s.z, r: 0 });
  return out;
}
