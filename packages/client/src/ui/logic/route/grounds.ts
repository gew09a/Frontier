import {
  isHere, AREAS, BOOKS, CONTINENT_CLIMB, DEEP, FOOTPRINTS, SPOTS, VALE_BOUNDS, VALE_CLIMB, VALE_ROADS, WALL, wallIn, WATER_KINDS, areaAt, brookAt, contRoads, edgeAt, holdOn, lakeAt, planOf, theLand, troddenOf, valeHeight, valeLanes, valeStanding, wondersOf,
  type Bounds, type GroundSamples, type RegionPlan, type RoadLine, type Structure,
} from '@frontier/shared';
import { NEAR_LANDS, WALKED, onNear } from '@frontier/shared/frontline';
import { CELLS, createPasses, type Passes } from './passes.ts';
import { FINELY, PRICE, ROAD, SHUT, TRACK, WILD, WORST, type Ground, type Point } from './search.ts';

/** So many squares are looked at together, each way. */
const BLOCK = 8;
/** What a square costs besides being wild: per metre that it rises, per metre of water, where one has to swim; and in front of the walls of the Host. */
const STEEP = 22, WET = 26, SWIM = 60, HOST = 200, SWIM_M = 1.3, HOST_M = 40, ANKLE_M = 0.2, BURNS_M = 0.15;
/** What is in the way in a square: something round, something large or a hurdle, a town's back yards. */
const ROUND = 24, LARGE = 40, YARD = 30;
/** Nobody walks through a wall, or through what is so wide both ways and so high; written down in squares of FINE metres, and so much larger than it is. */
const HOUSE_M = 1.2, HOUSE_H = 1.6, FINE = 1.5, ELBOW_M = 0.4, FINES = 8192;
/** The plan has every second point of a street: from one to the next it is no farther than this. */
const STREET_M = 16;
/** Directions in which the edge of a place is looked up. */
const RAYS = 64;

interface Sheet extends Ground {
  /** Every square is surveyed anew when somebody next wants it: the land has changed. What has been written down stays. */ forget(): void;
  /** What stands or flows there, as a price on top of the wild ground's. */ readonly over: Uint8Array;
  /** Here and one square round it one keeps to the middle. */ tight(x: number, z: number): void;
  tread(x: number, z: number, what: number): void; line(l: readonly Point[], what: number, street?: boolean): void; block(x: number, z: number, more: number): void; put(s: Structure): void;
}
/** What the ground may be before it is a wall there, infinite where there are none yet; and heights at half the distance, from the same corner, `2 * (BLOCK + 2)` each way. */
interface Walls { at(x: number, z: number): number; look(x: number, z: number, high: Float32Array): void; /** Squares too large for their passes: looked at cell by cell, from this corner on, one square of rim included. */ cells?(x: number, z: number, p: Passes): void }
/** What a wall is to somebody who wants to get up beside it as well: feet need a tenth to spare. */
const SPARE = 0.9;
interface Making { /** What a metre of wild ground costs more than its slope and its water say. */ wilder?: number; cell: number; walls: Walls; bounds: Bounds; climb: number; rides?: ReadonlyMap<number, number>; /** Heights and depths of a block and one square round it, `BLOCK + 2` each way. */ look(x: number, z: number, high: Float32Array, wet: Float32Array): void; /** Not for longer than one sees it there. */ held?(x: number, z: number): boolean; /** Work to be done before anybody walks in there, in pieces of a millisecond or so. */ wanted(x0: number, z0: number, x1: number, z1: number): Iterator<void> | null }

function sheetOf(m: Making): Sheet {
  const { cell, bounds: b } = m, w = Math.ceil((b.maxX - b.minX) / cell), h = Math.ceil((b.maxZ - b.minZ) / cell), n = w * h, side = BLOCK + 2;
  const feet = new Uint8Array(n), aside = new Int8Array(n * 2), level = new Uint8Array(n), price = new Uint8Array(n), high = new Int16Array(n), over = new Uint8Array(n), narrow = new Uint8Array(n), built = new Uint8Array(n), stands = new Set<number>(), streets = new Set<number>(), H = new Float32Array(side * side), W = new Float32Array(side * side);
  const of = (x: number, z: number): number => { const i = Math.floor((x - b.minX) / cell), k = Math.floor((z - b.minZ) / cell); return i < 0 || k < 0 || i >= w || k >= h ? -1 : k * w + i; };
  /** Which of the eight squares round `b` the square `a` is: towards +x, and from there on to +z (search.ts). */
  const dirOf = (a: number, b: number): number => { const dx = (a % w) - (b % w), dz = Math.floor(a / w) - Math.floor(b / w); return dz === 0 ? (dx > 0 ? 0 : 4) : dz > 0 ? 2 - dx : 6 + dx; };
  let doing: Iterator<void> | null = null;
  const sheer = new Uint8Array(n), twice = side * 2, F = new Float32Array(twice * twice), half = cell / 2, passes = m.walls.cells ? createPasses(side) : null;
  /** Looked at every half square, for a scarp of five metres is narrower than one: is the ground between it and the next a wall, up or down? Down one would get, but nobody is sent over an edge. */
  const wallsOf = (r: number, c: number, wall: number): number => {
    const o = 2 * (r + 1) * twice + 2 * (c + 1); let bits = 0;
    for (let d = 0; d < 4; d++) {
      const dx = d === 3 ? -1 : d === 2 ? 0 : 1, by = dx + (d === 0 ? 0 : twice), l = dx !== 0 && d !== 0 ? half * Math.SQRT2 : half, m = o + by, a = F[o]!, b = F[m]!, e = F[m + by]!;
      if (Math.max(Math.abs(b - a), Math.abs(e - b)) > wall * 0.95 * l || (Math.abs(e - a) > 0.24 * l && Math.hypot(F[m + 1]! - F[m - 1]!, F[m + twice]! - F[m - twice]!) > wall * 2 * half)) bits |= 1 << d;
    }
    return bits;
  };
  const s: Sheet = {
    cell, x: b.minX, z: b.minZ, w, h, feet, aside, level, price, high, over, narrow, built, climb: m.climb, sheer, rides: m.rides ?? new Map<number, number>(),
    tread(x, z, what) {
      const at = of(x, z); if (at < 0 || feet[at]! > what) return; const dx = (x - b.minX - ((at % w) + 0.5) * cell) * 16, dz = (z - b.minZ - (Math.floor(at / w) + 0.5) * cell) * 16;
      // Of several steps in one square the one nearest to its middle is kept.
      if (feet[at] === what && Math.abs(aside[at * 2]!) + Math.abs(aside[at * 2 + 1]!) <= Math.abs(dx) + Math.abs(dz)) return;
      feet[at] = what; aside[at * 2] = dx; aside[at * 2 + 1] = dz;
    },
    line(l, what, street) {
      let was = -1; for (let i = 1; i < l.length; i++) {
        const p = l[i - 1]!, q = l[i]!, k = Math.max(1, Math.ceil((Math.hypot(q.x - p.x, q.z - p.z) * 2.7) / cell));
        for (let j = 0; j <= k; j++) { const x = p.x + ((q.x - p.x) * j) / k, z = p.z + ((q.z - p.z) * j) / k; s.tread(x, z, what); if (!street) continue; const at = of(x, z); if (at >= 0 && was >= 0 && at !== was) { streets.add(was * 8 + dirOf(at, was)); streets.add(at * 8 + dirOf(was, at)); } was = at; }
      }
    },
    street: (i, d) => streets.has(i * 8 + d),
    tight(x, z) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const at = of(x + a * cell, z + b * cell); if (at >= 0) narrow[at] = 1; } },
    block(x, z, more) { const at = of(x, z); if (at >= 0 && over[at]! < more) over[at] = more; },
    put(q) {
      const f = FOOTPRINTS[q.kind], c = Math.cos(q.yaw), e = Math.sin(q.yaw); if (f.k === 'none') return;
      const solid = (u: number, v: number): void => { const x = q.x + u * c + v * e, z = q.z - u * e + v * c, at = of(x, z); if (at < 0) return; built[at] = 1; stands.add(Math.floor((z - b.minZ) / FINE) * FINES + Math.floor((x - b.minX) / FINE)); };
      if (f.k === 'gate') {
        s.line([{ x: q.x - e * 7, z: q.z - c * 7 }, { x: q.x + e * 7, z: q.z + c * 7 }], ROAD); s.tight(q.x, q.z); const post = (f.open + f.hx) * 0.5 * q.s;
        for (const u of [-post, post]) s.block(q.x + u * c, q.z - u * e, WORST); return;
      }
      if (f.k === 'circle') { const r = f.r * q.s; if (r > 1.4) s.block(q.x, q.z, ROUND); if (r >= HOUSE_M && f.h * q.s >= HOUSE_H) for (let u = -r; u <= r; u += 1) for (let v = -r; v <= r; v += 1) if (u * u + v * v <= r * r) solid(u, v); return; }
      // What is long, thin and higher than one jumps is a wall.
      const hx = f.hx * q.s, hz = f.hz * q.s, wall = f.h * q.s >= 1.6 && Math.min(hx, hz) <= 1 && Math.max(hx, hz) >= 1.1, along = (r: number): number[] => (wall && r <= 1 ? [0] : Array.from({ length: Math.ceil(r) + 1 }, (_, i, l = Math.ceil(r)) => -r + (2 * r * i) / l)), us = along(hx), vs = along(hz);
      if (hx + hz > 1.3) for (const u of us) for (const v of vs) s.block(q.x + u * c + v * e, q.z - u * e + v * c, wall ? WORST : LARGE);
      if (wall || (Math.min(hx, hz) >= HOUSE_M && f.h * q.s >= HOUSE_H)) for (let u = -hx - ELBOW_M, du = (hx + ELBOW_M) / Math.ceil(hx + ELBOW_M); u <= hx + ELBOW_M + 0.01; u += du) for (let v = -hz - ELBOW_M, dv = (hz + ELBOW_M) / Math.ceil(hz + ELBOW_M); v <= hz + ELBOW_M + 0.01; v += dv) solid(u, v);
    },
    open(ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az)); for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; if (stands.has(Math.floor((az + (bz - az) * t - b.minZ) / FINE) * FINES + Math.floor((ax + (bx - ax) * t - b.minX) / FINE))) return false; } return true; },
    survey(i) {
      const i0 = Math.floor((i % w) / BLOCK) * BLOCK, k0 = Math.floor(i / w / BLOCK) * BLOCK; m.look(b.minX + (i0 - 0.5) * cell, b.minZ + (k0 - 0.5) * cell, H, W);
      const wallAt = (c: number, r: number): number => m.walls.at(b.minX + (i0 + c + 0.5) * cell, b.minZ + (k0 + r + 0.5) * cell), walls = [[0, 0], [BLOCK, 0], [0, BLOCK], [BLOCK, BLOCK], [BLOCK / 2, BLOCK / 2]].some(([c, r]) => wallAt(c!, r!) < Infinity); if (walls && !passes) m.walls.look(b.minX + (i0 - 0.5) * cell, b.minZ + (k0 - 0.5) * cell, F);
      if (walls && passes) {
        m.walls.cells!(b.minX + (i0 - 1) * cell, b.minZ + (k0 - 1) * cell, passes);
        for (let r = 0; r < side; r++) for (let c = 0; c < side; c++) {
          const x = i0 + c - 1, z = k0 + r - 1, at = x < 0 || z < 0 || x >= w || z >= h ? -1 : z * w + x, on = (o: number): number => Math.max(0, Math.min(CELLS - 1, Math.floor((aside[at * 2 + o]! / 16 / cell + 0.5) * CELLS)));
          passes.wall[r * side + c] = Math.min(wallAt(c - 1, r - 1) * SPARE, m.climb); passes.track[r * side + c] = at >= 0 && feet[at] ? on(1) * CELLS + on(0) : -1;
        }
        passes.look(cell / CELLS);
      }
      for (let r = 0; r < BLOCK && k0 + r < h; r++) for (let c = 0; c < BLOCK && i0 + c < w; c++) {
        const at = (k0 + r) * w + i0 + c, q = (r + 1) * side + c + 1, f = feet[at]!, more = over[at]!, wall = walls ? wallAt(c, r) : Infinity, fine = passes !== null && wall < Infinity && passes.mask[q]! > 0; let wet = W[q]!, steep = Math.hypot(H[q + 1]! - H[q - 1]!, H[q + side]! - H[q - side]!) / (2 * cell); high[at] = Math.round((fine ? passes.high[q]! : H[q]!) * 10);
        sheer[at] = wall === Infinity ? 0 : passes ? FINELY | passes.shut(q) : wallsOf(r, c, wall);
        // Where only part of a square can be stood in, that part is what one walks on: beside the lava, along the foot of a wall.
        if (fine) { steep = passes.steep[q]!; if (wet === Infinity) wet = 0; if (!f) { const to = passes.stand(q); aside[at * 2] = to < 0 ? 0 : (((to % CELLS) + 0.5) / CELLS - 0.5) * cell * 16; aside[at * 2 + 1] = to < 0 ? 0 : ((Math.floor(to / CELLS) + 0.5) / CELLS - 0.5) * cell * 16; } }
        price[at] = f ? PRICE[f as 1] : wet === Infinity ? SHUT : more >= WORST ? WORST : Math.min(WORST - 1, WILD + 1 + (m.wilder ?? 0) + steep * STEEP + (wet > SWIM_M ? SWIM : wet * WET) + more + (m.held?.(b.minX + (i0 + c + 0.5) * cell, b.minZ + (k0 + r + 0.5) * cell) ? HOST : 0));
      }
      return price[i]!;
    },
    forget() { price.fill(0); },
    write(x0, z0, x1, z1) { if (!doing && !(doing = m.wanted(x0, z0, x1, z1))) return false; if (doing.next().done) { doing = null; price.fill(0); } return true; },
  };
  return s;
}

/** The Aldermark: its roads and rivers at once, what people have made of a country when somebody first wants to walk there. Nothing is asked for that this client does not have already. */
/** `wilder`: where something lives behind every bush, and nothing on a road. */
export function aldermarkGround(wilder = 0): Ground {
  const rides = new Map<number, number>(), done = new Set<string>(), n = (BLOCK + 2) ** 2, seen: GroundSamples = { height: new Float32Array(n), waterKind: new Uint8Array(n), waterLevel: new Float32Array(n) }, side = (BLOCK + 2) * CELLS + 1, fine: GroundSamples = { height: new Float32Array(0), waterKind: new Uint8Array(side * side), waterLevel: new Float32Array(side * side) }; let begun = false;
  const s = sheetOf({
    cell: 8, wilder, bounds: WALKED, climb: CONTINENT_CLIMB * 0.9, rides,
    walls: {
      at: wallIn, look() { /* cell by cell, below */ },
      // A hand beside the corners of the land: on them it would keep every tile of it in mind, and forget those that feet are walking on.
      cells(x, z, p) {
        fine.height = p.corners; theLand().sampleGrid!(x + 0.5, z + 0.5, 8 / CELLS, side, fine);
        for (let i = 0; i < side * side; i++) { const k = fine.waterKind![i]!, deep = k ? fine.waterLevel![i]! - p.corners[i]! : 0; p.wet[i] = deep > ANKLE_M ? 1 : 0; if (k && WATER_KINDS[k] === 'lava' ? deep > BURNS_M : false) p.corners[i] = NaN; else if (deep > SWIM_M) p.corners[i] = fine.waterLevel![i]! - SWIM_M; }
      },
    }, 
    held: (x, z) => holdOn(x, z, HOST_M) !== null,
    // From afar: point by point the land would work out every blade of ground on the way.
    look(x, z, high, wet) { seen.height = high; theLand().sampleGrid!(x, z, 8, BLOCK + 2, seen); for (let i = 0; i < n; i++) { const k = seen.waterKind![i]!; wet[i] = k ? (WATER_KINDS[k] === 'lava' ? Infinity : seen.waterLevel![i]! - high[i]!) : 0; } },
    wanted(x0, z0, x1, z1) {
      if (!begun) { begun = true; return ways(contRoads()); }
      const next = BOOKS.find((b) => isHere(b.id) && !done.has(b.id) && [...planOf(b.id)!.places.values()].some(({ outline: o }) => o.x > x0 - o.r && o.x < x1 + o.r && o.z > z0 - o.r && o.z < z1 + o.r)); if (!next) return null; done.add(next.id); return country(planOf(next.id)!);
    },
  });
  // It is sixteen megabytes: nobody is kept only because he would like to hear of it.
  if (NEAR_LANDS.length > 0) { const him = new WeakRef(s), stop = onNear(() => { const q = him.deref(); if (q) q.forget(); else stop(); }); }
  function* ways(roads: readonly RoadLine[]): Generator<void> {
    for (const r of roads) { s.line(r.points, ROAD); yield; }
    // Deep water is dear all along its line, so that no river is lost between two squares. The bridges are roads, and written down already.
    for (const v of theLand().rivers) {
      for (let i = 1; i < v.points.length; i++) {
        const a = v.points[i - 1]!, b = v.points[i]!, long = Math.hypot(b.x - a.x, b.z - a.z) || 1, deep = 0.4 + Math.min(28, a.half) * 0.13, wide = a.half * 0.6; if (deep < 0.7) continue;
        for (let t = 0; t <= long; t += 4) for (let o = -wide; o <= wide + 0.1; o += Math.min(5, wide)) s.block(a.x + ((b.x - a.x) * t + (b.z - a.z) * o) / long, a.z + ((b.z - a.z) * t - (b.x - a.x) * o) / long, v.kind === 'lava' ? WORST : deep > SWIM_M ? SWIM : deep * WET);
      }
      yield;
    }
  }
  function* country(p: RegionPlan): Generator<void> {
    for (const l of p.lanes) s.line(l, ROAD); for (const b of p.spans) s.tight(b.x, b.z); yield; for (const q of troddenOf(p)) s.tread(q.x, q.z, TRACK); yield;
    for (let i = 0; i < p.structures.length; i++) { s.put(p.structures[i]!); if (i % 400 === 399) yield; }
    for (const w of wondersOf(p)) for (const q of w.pieces) s.put(q); yield;
    for (const { hub, outline: o, row } of p.places.values()) {
      // The streets as the plan has them: the town itself is worked out when somebody comes near, and that takes a quarter of a second.
      // Between them are people's yards, with hurdles and hens.
      if (hub) { for (let x = -hub.r; x <= hub.r; x += s.cell) for (let z = -hub.r; z <= hub.r; z += s.cell) if (x * x + z * z <= hub.r * hub.r) s.block(hub.square.x + x, hub.square.z + z, YARD); hub.lanes.forEach((q, i) => { const p = hub.lanes[i - 1]; if (p && Math.hypot(q.x - p.x, q.z - p.z) < STREET_M) s.line([p, q], ROAD, true); else s.tread(q.x, q.z, ROAD); }); for (const g of hub.gates) { const u = Math.sin(g.yaw) * 7, v = Math.cos(g.yaw) * 7; s.line([{ x: g.x - u, z: g.z - v }, { x: g.x + u, z: g.z + v }], ROAD, true); } }
      const low = row.levels?.[0]; if (!low) continue; yield;
      const edge = Array.from({ length: RAYS }, (_, i) => edgeAt(o, (i * Math.PI * 2) / RAYS)), far = Math.max(...edge);
      for (let k = Math.max(0, Math.floor((o.z - far - s.z) / s.cell)); k < s.h && s.z + k * s.cell < o.z + far; k++) for (let i = Math.max(0, Math.floor((o.x - far - s.x) / s.cell)); i < s.w && s.x + i * s.cell < o.x + far; i++) {
        const dx = s.x + (i + 0.5) * s.cell - o.x, dz = s.z + (k + 0.5) * s.cell - o.z, at = k * s.w + i; if ((!s.level[at] || s.level[at]! > low) && Math.hypot(dx, dz) <= edge[Math.round((Math.atan2(dx, dz) / (Math.PI * 2) + 1) * RAYS) % RAYS]!) s.level[at] = low;
      }
    }
    const lines = (SPOTS[p.region] ?? []).filter((q) => q[0] === 'rope'), at = (q: { 2: number; 3: number }): number => Math.floor((q[3] - s.z) / s.cell) * s.w + Math.floor((q[2] - s.x) / s.cell);
    for (const a of lines) { const b = lines.find((q) => q[1] === a[6]); if (b) rides.set(at(a), at(b)); }
  }
  return s;
}

/** Briarvale: small enough to be written down in one go, a row of squares at a time. */
export function valeGround(): Ground {
  const cell = 4; let begun = false;
  const s = sheetOf({
    cell, bounds: VALE_BOUNDS, climb: VALE_CLIMB * 0.9,
    walls: { at: () => WALL, look(x, z, high) { for (let k = 0, i = 0; k < 2 * (BLOCK + 2); k++) for (let j = 0; j < 2 * (BLOCK + 2); j++, i++) high[i] = valeHeight(x + (j * cell) / 2, z + (k * cell) / 2); } }, wanted: () => (begun ? null : ((begun = true), write())),
    look(x, z, high, wet) { for (let k = 0, i = 0; k < BLOCK + 2; k++) for (let j = 0; j < BLOCK + 2; j++, i++) { const px = x + j * cell, pz = z + k * cell; high[i] = valeHeight(px, pz); wet[i] = lakeAt(px, pz) < DEEP ? 3 : brookAt(px, pz).d < 3 ? 0.6 : 0; } },
  });
  function* write(): Generator<void> {
    for (const r of VALE_ROADS) s.line(r.points, r.half >= 1.4 ? ROAD : TRACK); for (const l of valeLanes()) s.line(l.points, TRACK); yield;
    const all = valeStanding(); for (let i = 0; i < all.length; i++) { s.put(all[i]!); if (i % 400 === 399) yield; }
    for (let k = 0; k < s.h; k++) { for (let i = 0; i < s.w; i++) { const a = areaAt(s.x + (i + 0.5) * cell, s.z + (k + 0.5) * cell), low = a && AREAS[a].levels?.[0]; if (low) s.level[k * s.w + i] = low; } yield; }
  }
  return s;
}
