import { CELL_M, FOOTPRINTS, findCell, holdOn, isHouse, plateOf, realmCell, roll, wornIn, type BiomeId, type Land, type ScatterProp, type Structure, type StructureKind } from '@frontier/shared';
import type { DressKind, DressProp } from '../kit/biomes/index.ts';
import { WIND } from './wear.ts';

/**
 * The skirt of whatever stands on the land: what has fallen off it, blown against it or come up along it because nobody gets at it with a scythe.
 * Every country has its own: snow lies behind a wall in the north and sand in the south, a wood blows its leaves against it, and in the mild
 * countries nettles stand there and ivy goes up it. No colliders, and nothing before a door.
 */
type Ground = Pick<Land, 'biome' | 'road' | 'water' | 'height'>;
const SNOWY: ReadonlySet<BiomeId> = new Set<BiomeId>(['taiga', 'glacier', 'snowpeak']), SANDY: ReadonlySet<BiomeId> = new Set<BiomeId>(['dunes', 'beach', 'saltflat']), RED: ReadonlySet<BiomeId> = new Set<BiomeId>(['mesa', 'badlands']), ASHY: ReadonlySet<BiomeId> = new Set<BiomeId>(['ashland', 'lavafield']);
const LEAFY: ReadonlySet<BiomeId> = new Set<BiomeId>(['broadleaf', 'oldgrowth', 'conifer', 'jungle', 'meadow', 'downs', 'marsh', 'mangrove', 'heath', 'alpine', 'gloam', 'blight']);
/** Where the ground is rich enough, and where it is wet enough for a wall to be green. */
const RANK: ReadonlySet<BiomeId> = new Set<BiomeId>(['meadow', 'downs', 'broadleaf', 'oldgrowth', 'marsh', 'alpine', 'seacliff', 'conifer', 'jungle', 'oasis', 'mangrove']), GREEN: ReadonlySet<BiomeId> = new Set<BiomeId>(['meadow', 'downs', 'broadleaf', 'oldgrowth', 'marsh', 'conifer', 'jungle', 'mangrove', 'gloam', 'seacliff']);
/** What has a side that one can lean something against; what is broken; what has burnt; and of what ivy likes. */
const SIDED = /wall|fence|hedge|palisade|^rubble$|hurdle|crypt|broken_tower|frozen_tower|abbey_tomb|temple_|wattle|peat_bank|cut_face|wagon_house|mine_entrance|quay/, BROKEN = /^(ruin_|abbey_wall|abbey_front|temple_wall|temple_face|tomb_wall|frozen_wall|broken_tower|frozen_tower|throne_ruin|colossus_head|chimney_stack|burnt_house|burnt_barn|burnt_frame|wall_broken|abbey_pillar|tomb_column|serpent_pillar|obelisk|fallen_bell)/, BURNT = /^burnt_(house|barn|frame)$/, CLIMBED = /^(abbey_wall|abbey_front|stone_wall|temple_wall|castle_wall|crypt|fold_wall|name_wall|quay_wall|cut_face|chapel|broken_tower)$/;
const OPEN = /fence|hurdle|wattle|spike|gate|arch/;
const MOST = 110;
/** Of what a wall was built, for the stones that have come out of it (kit/biomes/gathered.ts). */
const HEWN = (kind: string, b: BiomeId): number => (/frozen/.test(kind) ? 4 : /^burnt/.test(kind) || ASHY.has(b) ? 2 : /^tomb|^obelisk/.test(kind) || SANDY.has(b) ? 1 : RED.has(b) ? 3 : 0);

export function skirtCell(land: Ground, cx: number, cz: number, trees: (cx: number, cz: number) => readonly ScatterProp[]): DressProp[] {
  const here = realmCell(cx, cz).structures; if (!here.length) return [];
  const out: DressProp[] = [], all: Structure[] = [], wood: ScatterProp[] = []; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { all.push(...realmCell(cx + i, cz + k).structures); wood.push(...trees(cx + i, cz + k)); }
  const plates = all.map(plateOf), worn = wornIn(cx, cz), finds = findCell(cx, cz).clearings;
  /** Is there room? `own` does not count: it leans on that. */
  const bare = (x: number, z: number, r: number, own: Structure): boolean => land.road(x, z) < 0.8 + r || land.water(x, z) !== null || holdOn(x, z, 4) !== null || worn.some((w) => (w.x - x) ** 2 + (w.z - z) ** 2 < (w.r * 0.85 + r * 0.4) ** 2) || finds.some((f) => (f.x - x) ** 2 + (f.z - z) ** 2 < (f.r + r) ** 2)
    || plates.some((p) => { if (p.s === own) return false; const dx = x - p.cx, dz = z - p.cz; if (dx * dx + dz * dz > (p.r + r) ** 2) return false; return Math.abs(dx * p.c - dz * p.n) < p.hx + r * 0.3 && Math.abs(dx * p.n + dz * p.c) < p.hz + r * 0.3; });
  const put = (own: Structure, kind: DressKind, x: number, z: number, yaw: number, s: number, seed: number, room: number): void => { if (out.length >= MOST || Math.floor(x / CELL_M) !== cx || Math.floor(z / CELL_M) !== cz || bare(x, z, room, own)) return; out.push({ kind, x, z, yaw, s, seed }); };

  for (const o of here) {
    const house = isHouse(o.kind), broken = BROKEN.test(o.kind); if (!house && !broken && !SIDED.test(o.kind)) continue;
    const p = plateOf(o), f = FOOTPRINTS[o.kind as StructureKind], dice = (n: number): number => roll(Math.round(o.x * 9), Math.round(o.z * 9), 400 + n), biome = land.biome(p.cx, p.cz), high = f && 'h' in f ? f.h : 1.5;
    const blown: readonly [DressKind, number] | null = SNOWY.has(biome) ? ['drift', 0] : SANDY.has(biome) ? ['drift', 1] : RED.has(biome) ? ['drift', 2] : LEAFY.has(biome) && wood.some((t) => t.h > 5 && (t.x - p.cx) ** 2 + (t.z - p.cz) ** 2 < 260) ? ['leafdrift', 0] : null;
    for (let side = 0; side < 4; side++) {
      // Along x before and behind, along z to the left and the right.
      const flat = side < 2, sign = side % 2 ? -1 : 1, nu = flat ? 0 : sign, nv = flat ? sign : 0, nx = nu * p.c + nv * p.n, nz = -nu * p.n + nv * p.c, half = flat ? p.hx : p.hz, deep = flat ? p.hz : p.hx, yaw = Math.atan2(nx, nz), lee = nx * WIND.x + nz * WIND.z; if (half < 0.7) continue;
      const n = Math.max(1, Math.round((half * 2) / 2.3)), at = (u: number, d: number): [number, number] => [p.cx + nx * (deep + d) + nz * u, p.cz + nz * (deep + d) - nx * u];
      for (let k = 0; k < n; k++) {
        const foot = house && f && f.k === 'box' ? (flat ? f.hz : f.hx * o.s) - (flat ? p.hz : p.hx) : 0, u = ((k + 0.5) / n * 2 - 1) * half + (dice(side * 40 + k * 5) - 0.5) * 0.9, d = (c: number): number => dice(side * 40 + k * 5 + c); if (house && side === 0) { const [x, z] = at(u, 0); if (Math.abs((x - o.x) * p.c - (z - o.z) * p.n) < 2.3) continue; }
        // The wind has lain down behind it, and a little round both corners.
        if (blown && !OPEN.test(o.kind) && high > 0.7 && lee > -0.25 && d(1) < 0.12 + 0.72 * Math.max(0, lee)) { const [x, z] = at(u * (house ? 0.8 : 1), foot + 0.02), s = (high < 1.4 ? 0.7 : 0.9) + 0.45 * d(2); put(o, blown[0], x, z, yaw + (d(3) - 0.5) * 0.24, s, blown[0] === 'drift' ? blown[1] + (d(4) < 0.45 && high > 1.4 ? 4 : 0) : Math.floor(d(4) * 1e6), 0.7); continue; }
        // Nobody mows here. Thicker behind a house than before it.
        if (RANK.has(biome) && !BURNT.test(o.kind) && d(1) > 1 - (house ? (side === 0 ? 0.1 : 0.42) : broken ? 0.4 : 0.26)) { const [x, z] = at(u, house ? 0.12 : 0.05); put(o, 'nettles', x, z, yaw + (d(2) - 0.5) * 0.3, 0.72 + 0.5 * d(3), Math.floor(d(4) * 1e6), 0.5); }
      }
      // Up the wall itself, sooner on the side the sun does not see.
      if (GREEN.has(biome) && CLIMBED.test(o.kind) && half > 1 && dice(200 + side) < (nz < 0.2 ? 0.5 : 0.24) && f && f.k === 'box') { const w = (flat ? f.hz : f.hx * o.s) - 0.02, u = (dice(210 + side) - 0.5) * half * 0.9; put(o, 'ivy', o.x + nx * w + nz * u, o.z + nz * w - nx * u, yaw, Math.min(1.35, Math.max(0.5, high / 2.6)) * (0.8 + 0.25 * dice(220 + side)), Math.floor(dice(230 + side) * 1e6), 0.15); }
    }
    if (broken) {
      // It has come down to the same side on which the ground is strewn with it (wear.ts), the large pieces near, the small ones further.
      const side = roll(Math.round(o.x * 4), Math.round(o.z * 4), 311) < 0.5 ? 1 : -1, n = high > 5 || p.r > 3 ? 6 : 4, of = HEWN(o.kind, biome);
      for (let k = 0; k < n; k++) { const u = (dice(240 + k) - 0.5) * 2.1 * p.hx, d = 0.25 + dice(250 + k) ** 1.5 * (1.4 + 0.3 * Math.min(high, 6)), s = k % 4 === 3 ? -side : side, x = p.cx + p.n * s * (p.hz + d) + p.c * u, z = p.cz + p.c * s * (p.hz + d) - p.n * u; put(o, 'masonry', x, z, dice(280 + k) * 6.283, (0.7 + 0.75 * dice(290 + k)) * (1.15 - 0.12 * d) * (high > 3 ? 1.15 : 0.9), of + (dice(300 + k) < 0.5 ? 5 : 0), 0.25); }
    }
    if (BURNT.test(o.kind)) for (let k = 0; k < 3; k++) { const a = dice(310 + k) * 6.283, x = p.cx + Math.sin(a) * (p.hx + 0.3 + dice(320 + k) * 1.3), z = p.cz + Math.cos(a) * (p.hz + 0.3 + dice(320 + k) * 1.3); put(o, 'charred', x, z, dice(330 + k) * 6.283, 0.75 + 0.4 * dice(340 + k), Math.floor(dice(350 + k) * 1e6), 0.4); }
  }
  return out;
}
