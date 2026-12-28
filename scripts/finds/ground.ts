import { BOOKS, HOLDS, LOOSE, WADE, cellGround, contRoadDistance, contSites, contSlope, depthAt, edgeAt, heartOf, misfitOf, onFoot, outOf, piecesAt, planOf, regionAt, rimAt, roundOf, ruled, sitesOf, standOf, walkFrom, waterAt, type FindDef, type RegionId, type Site, type SpotRow } from '@frontier/shared';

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
  // Each far end once: one that hangs in a wall since the land has changed is not reached however often one sets out from it.
  const ropes = rows.filter((r) => r[0] === 'rope'), been = new Set<SpotRow>();
  for (let more = true; more;) { more = false; for (const r of ropes) { const to = ropes.find((o) => o[1] === r[6]); if (to && !been.has(to) && any(r[2], r[3], 4) && !any(to[2], to[3], 4)) { been.add(to); open(to[2], to[3]); more = true; } } }
  return { any, open };
}
/** The same for whoever looks for a new spot: wherever feet are held to the rule for walls, by that rule there and back (shared/realm/foot.ts). */
export function afoot(region: RegionId, rows: readonly SpotRow[]): { any: Reach; open(x: number, z: number): void } {
  const loose = reachOf(region, rows); if (!ruled(region)) return loose;
  const f = onFoot(region), ropes = rows.filter((r) => r[0] === 'rope'), been = new Set<SpotRow>();
  for (let more = true; more;) { more = false; for (const r of ropes) { const to = ropes.find((o) => o[1] === r[6]); if (to && !been.has(to) && f.reach(r[2], r[3], 4) && !f.reach(to[2], to[3], 4)) { been.add(to); f.open(to[2], to[3]); more = true; } } }
  return { any: (x, z, within) => loose.any(x, z, within) && f.reach(x, z, within), open: (x, z) => { loose.open(x, z); f.open(x, z); } };
}
/** What is wrong with a find where it lies: what packages/server/test/finds.test.ts asks of it, neither more nor less, but for its distance to the other finds. */
export function faultOf(f: FindDef, reach: Reach): string | null {
  if (f.kind === 'heart') return null;
  const at = standOf(f), wet = depthAt(f.x, f.z), slope = contSlope(at.x, at.z, 2), before = outOf(f, 0, 0);
  if (regionAt(f.x, f.z) !== f.region) return 'lies in another country';
  if (f.kind === 'raft' ? wet < 0.2 || wet > WADE : waterAt(f.x, f.z) !== null) return `${wet.toFixed(1)} m of water`;
  if (f.kind === 'fishing' && depthAt(f.x + Math.sin(f.yaw) * 2.9, f.z + Math.cos(f.yaw) * 2.9) < 0.15) return 'the float lies on dry land';
  // A notice may hang at the very edge; everything else would lie under the wheels.
  if (f.kind !== 'raft' && contRoadDistance(f.x, f.z) < (f.kind === 'notice' ? 0 : 0.6)) return 'lies in the road';
  if (rimAt(f.x, f.z)) return 'lies within the rim of a dungeon';
  if (f.kind !== 'raft' && !reach(f.x, f.z, 4)) return 'nobody can walk there';
  // What is left of a house has no water in its rooms.
  if (f.kind !== 'raft') for (const s of piecesAt(f)) if (/house|barn|hut/.test(s.kind)) { const r = roundOf(s); if ([0, 1, 2, 3, 4, 5, 6, 7].some((i) => depthAt(s.x + Math.sin(i * 0.785) * r, s.z + Math.cos(i * 0.785) * r) > 0.4)) return `a ${s.kind} of it stands in the water`; }
  if (f.kind !== 'raft' && slope > 0.8) return `a slope of ${slope.toFixed(2)}`;
  for (const h of HOLDS) if (Math.hypot(h.x - f.x, h.z - f.z) < h.r + 59) return `beside ${h.id}`;
  for (const b of BOOKS) { const p = planOf(b.id)!;
    for (const q of p.places.values()) { const o = heartOf(q.outline), dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz); if (d < o.r * 2 + 60 && d < edgeAt(o, Math.atan2(dx, dz)) + 58) return `beside ${q.row.id}`; }
    for (const s of p.structures) if (s.kind !== 'spring_head' && Math.abs(s.x - f.x) < 14 && Math.abs(s.z - f.z) < 14) return `between somebody's ${s.kind}`; }
  for (const s of piecesAt(f)) if (misfitOf(s) > LOOSE) return `the ${s.kind} hangs ${misfitOf(s).toFixed(2)} m off the ground`;
  if (Math.hypot(at.x - before.x, at.z - before.z) > 4) return 'stands beside itself';
  const cx = Math.floor(f.x / 64), cz = Math.floor(f.z / 64), trees = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((k) => cellGround(cx + i, cz + k).scatter));
  for (const s of piecesAt(f)) if (trees.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < q.r + 0.4)) return `a tree in the ${s.kind}`;
  return null;
}
