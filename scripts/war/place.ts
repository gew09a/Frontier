import { writeFileSync } from 'node:fs';
import { BOOKS, REGIONS, REGION_IDS, biomeAt, contHeight, contRoadDistance, contRoads, contSites, contSlope, edgeAt, hashString, planOf, regionAt, waterAt, type RegionId } from '@frontier/shared';
import { wildLevel } from '../../packages/shared/src/continent/wild.ts';
import type { HoldKind, WorksTrade } from '../../packages/shared/src/war/types.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { layGrid, spread } from './grid.ts';

/**
 * Looks for the spots of all holds: by rule, from the land's sites, its roads and hills, and from the gaps that
 * scripts/realm/reasons.ts shows. Writes a list to /tmp for whoever gives them names; the list with names is
 * packages/shared/src/war/defs.ts, and that one counts. Kept for the day the land changes.
 */
installRealLand();
const t0 = Date.now(), grid = layGrid(), dawnhold = contSites().find((s) => s.kind === 'capital')!, whole = spread(grid, dawnhold.x, dawnhold.z);
const reach = (x: number, z: number): boolean => { const i = grid.at(x, z); return Number.isFinite(whole.far[i]!) && Number.isFinite(grid.cost[i]!); };
console.log(`grid ${Date.now() - t0} ms`);
interface Pick { region: RegionId; kind: HoldKind; x: number; z: number; r: number; yaw: number; level: number; site?: string; trade?: WorksTrade; note: string }
const R: Readonly<Record<HoldKind, number>> = { watch: 16, camp: 26, works: 34, toll: 20, fort: 40, stronghold: 76, kiln: 160 };
/** How much the ground may rise within a hold: walls climb, tents do not. */
const RISE: Readonly<Record<HoldKind, number>> = { watch: 11, camp: 9, works: 15, toll: 8, fort: 13, stronghold: 24, kiln: 99 };
const picks: Pick[] = [], plans = BOOKS.map((b) => planOf(b.id)!), sites = contSites(), written = new Set(BOOKS.map((b) => b.id));
const hyp = Math.hypot, turnTo = (dx: number, dz: number): number => Math.round(Math.atan2(dx, dz) * 100) / 100;

/** What others have put there, and how much room it wants from the edge of a hold. */
function clearOf(x: number, z: number, r: number, own?: string, soft = false): boolean {
  for (const p of plans) {
    for (const q of p.places.values()) { const d = hyp(q.outline.x - x, q.outline.z - z); if (d < q.outline.r * 2 + r + 150 && d < edgeAt(q.outline, Math.atan2(x - q.outline.x, z - q.outline.z)) * (soft && !q.hub ? 0.62 : 1) + r + (q.hub ? 130 : 6)) return false; }
    for (const s of p.safe) if (hyp(s.x - x, s.z - z) < s.r + r + (s.town ? 90 : 34)) return false;
    for (const s of p.things) if (hyp(s.x - x, s.z - z) < r + 14) return false;
    for (const s of p.spawns) if (hyp(s.x - x, s.z - z) < r + 24) return false;
    for (const s of p.sites) if (hyp(s.x - x, s.z - z) < r + s.r + 60) return false;
  }
  for (const s of sites) {
    if (s.id === own) continue;
    const bare = !written.has(s.region), room = { capital: 330, town: bare ? 250 : 170, village: bare ? 210 : 140, harbour: 120, camp: bare ? 80 : 26, ruin: bare ? 80 : 26, landmark: bare ? 60 : 24, dungeon: 80, gate: 130, waystone: 44, bridge: own === 'toll' ? 14 : 26, founding: 150 }[s.kind];
    if (hyp(s.x - x, s.z - z) < room + r) return false;
  }
  return true;
}
/** Share of the ground that can be built on, and how much it rises within. */
function ground(x: number, z: number, r: number): { good: number; rise: number } {
  let ok = 0, n = 0, lo = Infinity, hi = -Infinity;
  for (let k = 1; k <= 3; k++) for (let i = 0; i < 6 + k * 3; i++) { const a = (i / (6 + k * 3)) * Math.PI * 2 + k, px = x + Math.sin(a) * r * k / 3, pz = z + Math.cos(a) * r * k / 3, h = contHeight(px, pz); n++; if (!waterAt(px, pz) && contSlope(px, pz, 3) < 0.42) ok++; lo = Math.min(lo, h); hi = Math.max(hi, h); }
  return { good: ok / n, rise: hi - lo };
}
const over = (x: number, z: number, d: number): number => { let s = 0; for (let i = 0; i < 12; i++) s += contHeight(x + Math.sin(i * Math.PI / 6) * d, z + Math.cos(i * Math.PI / 6) * d); return contHeight(x, z) - s / 12; };
function levelAt(region: RegionId, x: number, z: number): number {
  const plan = planOf(region), [lo, hi] = REGIONS[region].levels;
  if (!plan) return wildLevel(x, z, region);
  let sum = 0, w = 0;
  for (const a of plan.places.values()) if (a.row.levels) { const d = Math.max(30, hyp(a.outline.x - x, a.outline.z - z) - a.outline.r), k = 1 / d ** 2; sum += k * (a.row.levels[0] + a.row.levels[1]) / 2; w += k; }
  return Math.max(lo, Math.min(hi, Math.round(w > 0 ? sum / w : lo)));
}
const TRADES: readonly (readonly [WorksTrade, readonly string[]])[] = [['timber', ['broadleaf', 'oldgrowth', 'conifer', 'taiga']], ['resin', ['jungle', 'gloam', 'mangrove']], ['peat', ['marsh', 'blight', 'heath']], ['salt', ['saltflat', 'beach']], ['ash', ['ashland', 'lavafield']], ['bone', ['badlands', 'tundra', 'glacier']], ['mine', ['stormrock', 'rift', 'mesa', 'snowpeak']], ['quarry', ['scree', 'alpine', 'scrub', 'seacliff']], ['tannery', ['steppe', 'savanna', 'downs', 'meadow']]];
const tradeAt = (x: number, z: number): WorksTrade => { const n = new Map<string, number>(); for (let i = 0; i < 24; i++) { const a = i * 2.4, d = 10 + i * 4, b = biomeAt(x + Math.sin(a) * d, z + Math.cos(a) * d); n.set(b, (n.get(b) ?? 0) + 1); } const top = [...n].sort((a, b) => b[1] - a[1])[0]![0]; return TRADES.find(([, l]) => l.includes(top))?.[0] ?? 'quarry'; };

const roadPoints: { x: number; z: number; yaw: number; region: RegionId }[] = [];
for (const road of contRoads()) { let since = 0; for (let i = 3; i < road.points.length - 3; i++) { const p = road.points[i]!, q = road.points[i - 1]!; since += hyp(p.x - q.x, p.z - q.z); if (since < 30) continue; since = 0; const a = road.points[i - 3]!, b = road.points[i + 3]!, region = regionAt(p.x, p.z); if (region) roadPoints.push({ x: p.x, z: p.z, yaw: turnTo(b.x - a.x, b.z - a.z), region }); } }
const nearRoad = (x: number, z: number): { d: number; yaw: number } => { let d = Infinity, yaw = 0; for (const p of roadPoints) { const e = hyp(p.x - x, p.z - z); if (e < d) { d = e; yaw = turnTo(p.x - x, p.z - z); } } return { d, yaw }; };

for (const region of REGION_IDS) {
  const mine: Pick[] = [], dry: { x: number; z: number; need: boolean }[] = [], spots: { x: number; z: number; r: number }[] = [], plan = planOf(region);
  for (const s of sites) if (s.region === region && s.kind !== 'founding' && s.kind !== 'bridge') spots.push(s);
  if (plan) { for (const p of plan.places.values()) spots.push({ x: p.outline.x, z: p.outline.z, r: p.hub ? p.outline.r : 60 }); for (const p of [...plan.things, ...plan.spawns]) spots.push({ x: p.x, z: p.z, r: 0 }); }
  for (let x = -5090; x < 5120; x += 60) for (let z = -5090; z < 5120; z += 60) if (regionAt(x, z) === region && !waterAt(x, z) && contSlope(x, z, 4) <= 0.9) dry.push({ x, z, need: spots.every((s) => hyp(s.x - x, s.z - z) - s.r >= 100) });
  const area = dry.length * 0.0036, total = Math.max(9, Math.min(14, Math.round(8 + area * 0.92)));
  const all = (): Pick[] => [...picks, ...mine];
  const gain = (x: number, z: number, r: number): number => { let n = 0; for (const p of dry) if (p.need && hyp(p.x - x, p.z - z) < 170 + r * 0.6) n++; return n; };
  let small = 0;
  const size = (kind: HoldKind): number => (kind === 'stronghold' && area < 2.6 ? 62 - small : R[kind]);
  const inside = (x: number, z: number, r: number): boolean => [0, 1, 2, 3, 4, 5].every((i) => regionAt(x + Math.sin(i * 1.047) * (r + 20), z + Math.cos(i * 1.047) * (r + 20)) === region);
  const apart = (x: number, z: number, d: number): boolean => all().every((h) => hyp(h.x - x, h.z - z) > (h.kind === 'stronghold' || h.kind === 'kiln' ? Math.max(d, 430) : d) + (h.kind === 'kiln' ? 200 : 0));
  const put = (kind: HoldKind, x: number, z: number, more: Partial<Pick> = {}): void => {
    const near = nearRoad(x, z), bump = kind === 'stronghold' ? 99 : kind === 'fort' ? 1 : kind === 'toll' ? 1 : 0, h: Pick = { region, kind, x: Math.round(x), z: Math.round(z), r: size(kind), yaw: more.yaw ?? (near.d < 400 ? near.yaw : turnTo(-Math.sin(over(x, z, 60)), 1)), level: Math.min(REGIONS[region].levels[1], levelAt(region, x, z) + bump), note: '', ...more };
    { const g = ground(h.x, h.z, h.r); h.note = `good ${g.good.toFixed(2)} rise ${g.rise.toFixed(0)} `; }
    h.note += `${biomeAt(x, z)} h${Math.round(contHeight(x, z))} road ${Math.round(near.d)} over ${Math.round(over(x, z, 150))}`;
    mine.push(h); for (const p of dry) if (hyp(p.x - x, p.z - z) < 100 + h.r) p.need = false;
  };
  /** The best spot of a kind; candidates on a grid of 40 m, shifted a little by hash so that nothing stands in rows. */
  const best = (kind: HoldKind, distance: number, worth: (x: number, z: number, g: { good: number; rise: number }) => number): boolean => [[1, 0], [0.84, 0.09], [0.7, 0.18], [0.6, 0.26]].some(([k, less]) => seek(kind, distance * k!, less!, worth));
  const seek = (kind: HoldKind, distance: number, less: number, worth: (x: number, z: number, g: { good: number; rise: number }) => number): boolean => {
    let top = -Infinity, at: { x: number; z: number } | null = null;
    for (const p of dry) for (let k = 0; k < 2; k++) {
      const h = hashString(`${p.x} ${p.z} ${k} ${kind}`), x = p.x + (h % 57) - 28, z = p.z + ((h >>> 8) % 57) - 28, r = size(kind);
      if (!apart(x, z, distance) || !inside(x, z, r) || !reach(x, z)) continue;
      const g = ground(x, z, r); if (g.rise > RISE[kind] * (1 + less * 2) || g.good < (kind === 'stronghold' ? 0.74 : 0.86) - less || contRoadDistance(x, z) < Math.min(36, r + 3) || (r > 36 && nearRoad(x, z).d < r + 6)) continue;
      const w = worth(x, z, g); if (w <= top || !clearOf(x, z, r, undefined, less > 0.1)) continue;
      top = w; at = { x, z };
    }
    if (at) put(kind, at.x, at.z, kind === 'works' ? { trade: tradeAt(at.x, at.z) } : {});
    return at !== null;
  };
  if (region === 'cinderlands') put('kiln', 3270, -3195, { level: 50, yaw: 0.85 });
  // 1. The land's founding sites: the Host sits on every one of them.
  for (const s of sites) if (s.region === region && s.kind === 'founding') { if (!clearOf(s.x, s.z, R.camp, s.id)) console.log(`  founding ${s.id} is crowded`); put('camp', s.x, s.z, { site: s.id }); }
  // 2. Gates over the roads: at a bridge, at the border, where the hills come close.
  const tolls = Math.min(area > 3.5 ? 2 : 1, 2), edge = (x: number, z: number): boolean => [150, 260].some((d) => [0, 1, 2, 3, 4, 5, 6, 7].some((i) => { const q = regionAt(x + Math.sin(i * 0.785) * d, z + Math.cos(i * 0.785) * d); return q !== null && q !== region; }));
  for (let t = 0; t < tolls; t++) {
    let top = -Infinity, at: (typeof roadPoints)[number] | null = null;
    for (const p of roadPoints) {
      if (p.region !== region || !apart(p.x, p.z, 380) || !inside(p.x, p.z, 10) || !reach(p.x, p.z)) continue;
      const g = ground(p.x, p.z, R.toll); if (g.good < 0.7 || g.rise > 8) continue;
      const bridge = sites.some((s) => s.kind === 'bridge' && hyp(s.x - p.x, s.z - p.z) < 70), narrow = Math.min(12, Math.max(0, -over(p.x, p.z, 90)));
      const w = gain(p.x, p.z, R.toll) * 0.12 + (bridge ? 5 : 0) + (edge(p.x, p.z) ? 4 : 0) + narrow * 0.35 - g.rise * 0.3;
      if (w <= top || !clearOf(p.x, p.z, R.toll, 'toll')) continue;
      top = w; at = p;
    }
    if (at) put('toll', at.x, at.z, { yaw: at.yaw });
  }
  // 3. Strongholds on high ground, by a road, where the country is emptiest.
  const strongholds = area > 4.6 ? 2 : 1, forts = area > 5 ? 3 : 2, watches = 2, works = area > 3 ? 3 : 2;
  for (let i = 0; i < strongholds; i++) { const go = (): boolean => best('stronghold', i ? 1100 : 380, (x, z, g) => gain(x, z, 76) * 0.4 + Math.min(14, over(x, z, 200)) * 0.5 - g.rise * 0.7 - Math.max(0, nearRoad(x, z).d - 160) * 0.02 + g.good * 6); if (!go() && !((small = 12), go()) && !((small = 20), go())) console.log(`  ${region}: no room for stronghold ${i + 1}`); }
  // 4. Forts on the roads.
  for (let i = 0; i < forts; i++) best('fort', 400, (x, z, g) => gain(x, z, 40) * 0.5 - g.rise * 0.6 - Math.max(0, nearRoad(x, z).d - 90) * 0.03 + Math.min(8, over(x, z, 120)) * 0.4);
  // 5. Beacons on hills with a view.
  for (let i = 0; i < watches; i++) best('watch', 340, (x, z) => gain(x, z, 16) * 0.35 + Math.min(40, over(x, z, 170)) * 0.7);
  // 6. Works and camps fill what is left.
  let w = 0;
  while (mine.filter((h) => h.kind !== 'kiln').length < total) { const kind = w < works ? 'works' : 'camp'; if (!best(kind, 330, (x, z, g) => gain(x, z, 30) - g.rise * 0.35)) { if (kind === 'works') { w = 99; continue; } break; } w++; }
  const left = dry.filter((p) => p.need).length;
  console.log(`${region.padEnd(12)} ${area.toFixed(1)} km2 ${mine.length} of ${total}: ${(['kiln', 'stronghold', 'fort', 'toll', 'watch', 'works', 'camp'] as const).map((k) => `${mine.filter((h) => h.kind === k).length} ${k}`).join(', ')}; still empty ${Math.round(100 * left / dry.length)} %`);
  picks.push(...mine);
}
console.log(`${picks.length} holds, ${Date.now() - t0} ms`);
writeFileSync('/tmp/w-logs/war/picks.json', JSON.stringify(picks, null, 0).replaceAll('},{', '},\n{'));
