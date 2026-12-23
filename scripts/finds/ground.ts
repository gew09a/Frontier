import { BOOKS, contSites, contSlope, planOf, regionAt, sitesOf, walkFrom, waterAt, type RegionId, type Site, type SpotRow } from '@frontier/shared';

/** What reasons.ts asks of a country, for whoever lays out finds: which ground counts, and what is there already. */
export interface Round { x: number; z: number; r: number }
/** Ground somebody could stand on and wonder why they came. */
export const counts = (x: number, z: number, region: RegionId): boolean => regionAt(x, z) === region && !waterAt(x, z) && contSlope(x, z, 4) <= 0.9;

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

export type Reach = (x: number, z: number, within: number) => boolean;
/**
 * Where one can get to in a country on foot, and with the baskets that hang over its chasms: from the waystone, and
 * from the far end of every line whose near end one can walk to.
 */
export function reachOf(region: RegionId, rows: readonly SpotRow[]): { any: Reach; open(x: number, z: number): void } {
  const parts: Reach[] = [walkFrom(region, planOf(region)?.wakes[0] ?? sitesOf(region).find((s) => s.kind === 'waystone') ?? sitesOf(region)[0]!)], any: Reach = (x, z, within) => parts.some((p) => p(x, z, within)), open = (x: number, z: number): void => { parts.push(walkFrom(region, { x, z })); };
  const ropes = rows.filter((r) => r[0] === 'rope');
  for (let more = true; more;) { more = false; for (const r of ropes) { const to = ropes.find((o) => o[1] === r[6]); if (to && any(r[2], r[3], 4) && !any(to[2], to[3], 4)) { open(to[2], to[3]); more = true; } } }
  return { any, open };
}
