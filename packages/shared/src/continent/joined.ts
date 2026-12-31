import { LAND_HALF } from '../frontline/near/switch.ts';
import type { BiomeId, BiomeMix, GroundSamples, LakeInfo, Land, RegionId, RiverLine, RoadLine, Site, WaterAt } from './api.ts';
import type { ScatterProp } from '../frontier/layout.ts';

/**
 * Several lands as one: which of them answers is a matter of place. The first is there always (the coast) and its ground is never touched. Each of the others has an area, a closed line on the
 * map, and answers within it, from a file of its own in metres of its own (`at`: where its middle lies). At the very line the ground is still the first one's to the bit; over the next
 * `BLEND_M` metres it becomes the other's. So there is no step and no gap whatever the other file says there, and what somebody has built before the line stays as it is.
 *
 * Roads, rivers, lakes and places of all of them are known from the beginning (`NearLines`, some kilobytes): the lists never change, and nobody who has worked something out of them has to do it
 * again. Heights, water, what grows: only while the file is there (`arrive`, `leave`). Without it the first land answers there too, as it did before it had neighbors.
 */
export interface NearPlace { readonly id: string; /** Where the middle of its file lies: whole cells of 64 m. */ readonly at: readonly [x: number, z: number]; /** Closed, in metres on the map. Two neighbors of each other overlap by `BLEND_M` at least, and the later one in the list is on top. */ readonly area: readonly (readonly [x: number, z: number])[] }
/** Of a neighbor's file, in its own metres: `lines.json` beside it (scripts/worldgen/near-lines.ts). Points: x, z, level, half, one after another. */
export interface NearLines { readonly hash: string; readonly roads: readonly { half: number; paved: boolean; path?: true; points: readonly number[] }[]; readonly rivers: readonly (Omit<RiverLine, 'points'> & { points: readonly number[] })[]; readonly lakes: readonly LakeInfo[]; readonly sites: readonly Site[] }
export interface JoinedLand extends Land {
  /** Its file is here: from now on it answers in its area. */
  arrive(id: string, land: Land): void; leave(id: string): void; has(id: string): boolean;
  /** The first land alone. */ readonly first: Land;
}
export const BLEND_M = 64;
const TILE = 64, WIDE = (2 * LAND_HALF) / TILE, CORNERS = 33, MIXED = 255, KEPT = 400, RIVER_N = 9;

/** Metres from a point to the line round an area; negative outside of it. */
export function withinArea(area: NearPlace['area'], x: number, z: number): number {
  let near = Infinity, inside = false;
  for (let i = 0, j = area.length - 1; i < area.length; j = i++) {
    const [ax, az] = area[i]!, [bx, bz] = area[j]!, dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let t = ((x - ax) * dx + (z - az) * dz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez; if (d < near) near = d;
    if (az > z !== bz > z && x < ax + ((z - az) * dx) / dz) inside = !inside;
  }
  return inside ? Math.sqrt(near) : -Math.sqrt(near);
}
const share = (d: number): number => { if (d <= 0) return 0; if (d >= BLEND_M) return 1; const u = d / BLEND_M; return u * u * (3 - 2 * u); };
const moved = (points: readonly number[], [ox, oz]: NearPlace['at'], n: number): number[][] => { const out: number[][] = []; for (let i = 0; i < points.length; i += n) out.push([points[i]! + ox, points[i + 1]! + oz, ...points.slice(i + 2, i + n)]); return out; };

export function joinLands(first: Land, near: readonly { readonly place: NearPlace; readonly lines: NearLines }[]): JoinedLand {
  interface One { place: NearPlace; ox: number; oz: number; land: Land | null; /** Tile by tile: 0 outside, 1 at its line, 2 well within. */ tiles: Uint8Array; /** Its biomes, as numbers of the common list. */ ids: Uint8Array }
  const names: BiomeId[] = [...(first.biomeNames ?? [])];
  const all: One[] = near.map(({ place }) => {
    const tiles = new Uint8Array(WIDE * WIDE), half = TILE / Math.SQRT2; if (place.at.some((v) => v % TILE !== 0)) throw new Error(`${place.id}: its middle has to lie on whole cells of ${TILE} m`);
    for (let r = 0; r < WIDE; r++) for (let c = 0; c < WIDE; c++) { const d = withinArea(place.area, (c + 0.5) * TILE - LAND_HALF, (r + 0.5) * TILE - LAND_HALF); tiles[r * WIDE + c] = d < -half ? 0 : d > BLEND_M + half ? 2 : 1; }
    return { place, ox: place.at[0], oz: place.at[1], land: null, tiles, ids: new Uint8Array(0) };
  });
  /** Who answers in a tile: 0 the first land, k the k-th of the others all alone, MIXED at a line. */
  const who = new Uint8Array(WIDE * WIDE);
  const sort = (): void => { who.fill(0); all.forEach((o, k) => { if (o.land) for (let i = 0; i < who.length; i++) { const t = o.tiles[i]!; if (t === 2) who[i] = k + 1; else if (t === 1) who[i] = MIXED; } }); };
  const tileAt = (x: number, z: number): number => { const c = Math.floor((x + LAND_HALF) / TILE), r = Math.floor((z + LAND_HALF) / TILE); return (r < 0 ? 0 : r >= WIDE ? WIDE - 1 : r) * WIDE + (c < 0 ? 0 : c >= WIDE ? WIDE - 1 : c); };
  /** The last of the others with more than half a say here; null: the first land. */
  const owner = (x: number, z: number): One | null => { const w = who[tileAt(x, z)]!; if (w === 0) return null; if (w !== MIXED) return all[w - 1]!; for (let k = all.length - 1; k >= 0; k--) { const o = all[k]!; if (o.land && share(withinArea(o.place.area, x, z)) >= 0.5) return o; } return null; };

  // At a line: the same corners two metres apart as everywhere, each between the two grounds, kept tile by tile.
  const mixed = new Map<number, Float32Array>(); let lastTile = -1, last: Float32Array = new Float32Array(0);
  const corner = (x: number, z: number): number => { let h = first.height(x, z); for (const o of all) if (o.land) { const t = share(withinArea(o.place.area, x, z)); if (t > 0) h += (o.land.height(x - o.ox, z - o.oz) - h) * t; } return h; };
  function bake(tile: number): Float32Array {
    const g = new Float32Array(CORNERS * CORNERS), x0 = (tile % WIDE) * TILE - LAND_HALF, z0 = Math.floor(tile / WIDE) * TILE - LAND_HALF;
    for (let r = 0; r < CORNERS; r++) for (let c = 0; c < CORNERS; c++) g[r * CORNERS + c] = corner(x0 + c * 2, z0 + r * 2);
    if (mixed.size >= KEPT) mixed.delete(mixed.keys().next().value!); mixed.set(tile, g); return g;
  }
  function height(x: number, z: number): number {
    const tile = tileAt(x, z), w = who[tile]!; if (w === 0) return first.height(x, z);
    if (w !== MIXED) { const o = all[w - 1]!; return o.land!.height(x - o.ox, z - o.oz); }
    const g = tile === lastTile ? last : (last = mixed.get(tile) ?? bake(tile)); lastTile = tile;
    const gx = (x + LAND_HALF - (tile % WIDE) * TILE) / 2, gz = (z + LAND_HALF - Math.floor(tile / WIDE) * TILE) / 2, c = Math.min(31, Math.max(0, Math.floor(gx))), r = Math.min(31, Math.max(0, Math.floor(gz))), u = gx - c, v = gz - r, i = r * CORNERS + c, a = g[i]!, d = g[i + CORNERS + 1]!;
    if (u >= v) { const b = g[i + 1]!; return a + (b - a) * u + (d - b) * v; }
    const e = g[i + CORNERS]!; return a + (d - e) * u + (e - a) * v;
  }

  function water(x: number, z: number): WaterAt | null {
    const o = owner(x, z), w = o ? o.land!.water(x - o.ox, z - o.oz) : first.water(x, z); if (!w || who[tileAt(x, z)] !== MIXED) return w;
    const depth = w.level - height(x, z); return depth > 0 ? { ...w, depth } : null;
  }

  // Grids: whole squares go to whoever has them; at a line both are asked and laid over one another, point by point.
  const got = (n: number, out: GroundSamples): GroundSamples => ({ height: new Float32Array(n), ...(out.waterLevel || out.waterKind ? { waterLevel: new Float32Array(n), waterKind: new Uint8Array(n) } : {}), ...(out.flow ? { flow: new Float32Array(n * 2) } : {}), ...(out.biomeIds ? { biomeIds: new Uint8Array(n * 3), biomeWeights: new Float32Array(n * 3) } : {}), ...(out.road ? { road: new Float32Array(n) } : {}) });
  const rename = (o: One, ids: Uint8Array): void => { for (let i = 0; i < ids.length; i++) ids[i] = o.ids[ids[i]!]!; };
  const id = new Int32Array(6), wt = new Float64Array(6);
  function sampleGrid(x0: number, z0: number, step: number, n: number, out: GroundSamples): void {
    const lo = tileAt(x0, z0), hi = tileAt(x0 + step * (n - 1), z0 + step * (n - 1)), w = who[lo]!; let one = w !== MIXED;
    for (let r = Math.floor(lo / WIDE); one && r <= Math.floor(hi / WIDE); r++) for (let c = lo % WIDE; c <= hi % WIDE; c++) if (who[r * WIDE + c] !== w) { one = false; break; }
    if (one) { if (w === 0) first.sampleGrid!(x0, z0, step, n, out); else { const o = all[w - 1]!; o.land!.sampleGrid!(x0 - o.ox, z0 - o.oz, step, n, out); if (out.biomeIds) rename(o, out.biomeIds.subarray(0, n * n * 3)); } return; }
    first.sampleGrid!(x0, z0, step, n, out);
    const lv = out.waterLevel;
    for (const o of all) {
      if (!o.land) continue; let any = false;
      for (let r = Math.floor(lo / WIDE); !any && r <= Math.floor(hi / WIDE); r++) for (let c = lo % WIDE; c <= hi % WIDE; c++) if (o.tiles[r * WIDE + c]) { any = true; break; }
      if (!any) continue;
      const g = got(n * n, out); o.land.sampleGrid!(x0 - o.ox, z0 - o.oz, step, n, g); if (g.biomeIds) rename(o, g.biomeIds);
      for (let i = 0; i < n * n; i++) {
        const t = share(withinArea(o.place.area, x0 + (i % n) * step, z0 + Math.floor(i / n) * step)); if (t === 0) continue;
        const h = out.height[i] = out.height[i]! + (g.height[i]! - out.height[i]!) * t;
        if (g.waterKind) {
          // Its level, not its ground, says how deep it is here; and what lies higher than its water is dry.
          if (t >= 0.5) { if (out.waterKind) out.waterKind[i] = g.waterKind[i]!; if (lv) lv[i] = g.waterLevel![i]!; if (out.flow) { out.flow[2 * i] = g.flow![2 * i]!; out.flow[2 * i + 1] = g.flow![2 * i + 1]!; } }
          const level = t >= 0.5 ? g.waterLevel![i]! : lv ? lv[i]! : Infinity; if (!(level > h)) { if (out.waterKind) out.waterKind[i] = 0; if (lv) lv[i] = NaN; if (out.flow) out.flow[2 * i] = out.flow[2 * i + 1] = 0; }
        }
        if (out.road) out.road[i] = t < 0.5 ? Math.min(out.road[i]!, g.road![i]!) : g.road![i]!;
        if (out.biomeIds) { for (let q = 0; q < 3; q++) { id[q] = out.biomeIds[3 * i + q]!; wt[q] = out.biomeWeights![3 * i + q]! * (1 - t); id[3 + q] = g.biomeIds![3 * i + q]!; wt[3 + q] = g.biomeWeights![3 * i + q]! * t; } three(); for (let q = 0; q < 3; q++) { out.biomeIds[3 * i + q] = id[q]!; out.biomeWeights![3 * i + q] = wt[q]!; } }
      }
    }
  }
  /** Of six shares the three largest, one of a kind, first the largest: in the first three places. */
  function three(): void {
    for (let q = 1; q < 6; q++) for (let p = 0; p < q; p++) if (id[p] === id[q] && wt[p]! > 0) { wt[p]! += wt[q]!; wt[q] = 0; break; }
    for (let k = 0; k < 3; k++) { let m = k; for (let q = k + 1; q < 6; q++) if (wt[q]! > wt[m]!) m = q; const i = id[k]!, v = wt[k]!; id[k] = id[m]!; wt[k] = wt[m]!; id[m] = i; wt[m] = v; }
    const sum = wt[0]! + wt[1]! + wt[2]!; for (let k = 0; k < 3; k++) { wt[k]! /= sum; if (wt[k] === 0) id[k] = id[0]!; }
  }
  const other: BiomeMix = { a: 'meadow', b: 'meadow', c: 'meadow', wa: 1, wb: 0, wc: 0 };
  function biomes(x: number, z: number, out: BiomeMix): BiomeMix {
    const w = who[tileAt(x, z)]!; if (w !== MIXED) { const o = w ? all[w - 1]! : null; return o ? o.land!.biomes(x - o.ox, z - o.oz, out) : first.biomes(x, z, out); }
    first.biomes(x, z, out);
    for (const o of all) {
      const t = o.land ? share(withinArea(o.place.area, x, z)) : 0; if (t === 0) continue; const m = o.land!.biomes(x - o.ox, z - o.oz, other), at = (b: BiomeId): number => names.indexOf(b);
      id[0] = at(out.a); id[1] = at(out.b); id[2] = at(out.c); id[3] = at(m.a); id[4] = at(m.b); id[5] = at(m.c); wt[0] = out.wa * (1 - t); wt[1] = out.wb * (1 - t); wt[2] = out.wc * (1 - t); wt[3] = m.wa * t; wt[4] = m.wb * t; wt[5] = m.wc * t; three();
      out.a = names[id[0]!]!; out.b = names[id[1]!]!; out.c = names[id[2]!]!; out.wa = wt[0]!; out.wb = wt[1]!; out.wc = wt[2]!;
    }
    return out;
  }
  const mix: BiomeMix = { ...other };

  function scatter(cx: number, cz: number): readonly ScatterProp[] {
    const w = who[tileAt((cx + 0.5) * TILE, (cz + 0.5) * TILE)]!, of = (o: One): ScatterProp[] => o.land!.scatter(cx - o.ox / TILE, cz - o.oz / TILE).map((p) => ({ ...p, x: p.x + o.ox, z: p.z + o.oz }));
    if (w === 0) return first.scatter(cx, cz); if (w !== MIXED) return of(all[w - 1]!);
    return [...first.scatter(cx, cz).filter((p) => owner(p.x, p.z) === null), ...all.flatMap((o) => (o.land ? of(o).filter((p) => owner(p.x, p.z) === o) : []))];
  }

  /** The first land's roads run a little way over its border, to nowhere: from there on they are the neighbor's. */
  const ends = first.roads.map((r): RoadLine => { let n = r.points.length; while (n > 0 && all.some((o) => withinArea(o.place.area, r.points[n - 1]!.x, r.points[n - 1]!.z) > 4)) n--; return n === r.points.length || n < 2 ? r : { ...r, points: r.points.slice(0, n) }; });
  const roads = [...ends, ...near.flatMap(({ place, lines }) => lines.roads.map((r): RoadLine => ({ half: r.half, paved: r.paved, ...(r.path ? { path: true as const } : {}), points: moved(r.points, place.at, 4).map(([x, z, y, half]) => ({ x: x!, z: z!, y: y!, half: half! })) })))];
  const rivers = [...first.rivers, ...near.flatMap(({ place, lines }) => lines.rivers.map((r): RiverLine => ({ ...r, points: moved(r.points, place.at, RIVER_N).map(([x, z, level, half, bedL, bedR, deep, bank, crust]) => ({ x: x!, z: z!, level: level!, half: half!, bedL: bedL!, bedR: bedR!, deep: deep!, bank: bank!, crust: crust! })) })))];
  const changed = (): void => { sort(); mixed.clear(); lastTile = -1; };
  return {
    first, height, water, biomes, scatter, sampleGrid,
    biome: (x, z) => biomes(x, z, mix).a,
    region(x, z): RegionId | null { for (let k = all.length - 1; k >= 0; k--) { const o = all[k]!; if (o.land && o.tiles[tileAt(x, z)] && withinArea(o.place.area, x, z) > 0) return o.land.region(x - o.ox, z - o.oz); } return first.region(x, z); },
    road(x, z) { const w = who[tileAt(x, z)]!; if (w === 0) return first.road(x, z); const o = owner(x, z); if (o) return o.land!.road(x - o.ox, z - o.oz); let d = first.road(x, z); for (const q of all) if (q.land && share(withinArea(q.place.area, x, z)) > 0) d = Math.min(d, q.land.road(x - q.ox, z - q.oz)); return d; },
    field(x, z) { const o = owner(x, z); return o ? o.land!.field?.(x - o.ox, z - o.oz) ?? null : first.field?.(x, z) ?? null; },
    roads, rivers, lakes: [...first.lakes, ...near.flatMap((q) => q.lines.lakes)], sites: [...first.sites, ...near.flatMap(({ place, lines }) => lines.sites.map((s) => ({ ...s, x: s.x + place.at[0], z: s.z + place.at[1] })))],
    biomeNames: names, ...(first.hash === undefined ? {} : { hash: first.hash }),
    has: (q) => all.some((o) => o.place.id === q && o.land !== null),
    arrive(q, land) {
      const o = all.find((l) => l.place.id === q); if (!o) throw new Error(`no neighbor is called ${q}`);
      // Added behind the others: a number that somebody has kept goes on meaning the same.
      o.ids = Uint8Array.from(land.biomeNames!, (b) => { let i = names.indexOf(b); if (i < 0) i = names.push(b) - 1; return i; }); o.land = land; changed();
    },
    leave(q) { const o = all.find((l) => l.place.id === q); if (o) { o.land = null; changed(); } },
  };
}
