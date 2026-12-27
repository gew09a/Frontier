import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { BOOKS, CONTINENT, HOLDS, PLAYER_SPEED, SHAPED, SPOTS, SWIM_DEPTH, SWIM_PACE, WALL, WALLED, collisionForZone, contRoadDistance, contSites, copyMoveState, createMoveState, getsUp, isWall, mulberry32, planOf, regionAt, resolveCollisions, stepMovement, type CollisionWorld, type MoveState, type RegionId } from '@frontier/shared';
import { CRAFT_NODES } from '../packages/shared/src/crafts/nodes.ts';
import { surveyOf } from '../packages/shared/src/realm/ground.ts';
import { installRealLand } from '../packages/server/src/world/land.ts';

/**
 * Who gets where: walks every country on a grid of two metres by the rule of the feet (movement.ts, getsUp), swims, rides in baskets, and says of
 * everything there is to do whether one gets there on foot and back, how long it takes from the nearest settlement or waystone, how much longer
 * than while everybody still climbed everything, how long one is hemmed in between walls on the way, and how long one climbs without a rest.
 *
 *   npx tsx scripts/reach.ts [country ...] [--out <folder>] [--as-is]
 *
 * It asks as if the rule of the walls held in every country; with `--as-is` only where it does (continent/walls.ts). Into the folder go <country>.json
 * (every thing, for whoever repairs), <country>.png (the map) and table.md. Ends with 1 if a country where the rule holds does not pass.
 */
/** Asked for by itself, and not by the test that holds the world to it (tests/integration/reach.test.ts). */
const alone = /[\\/]reach\.ts$/.test(process.argv[1] ?? '') && !process.env.VITEST;
const args = alone ? process.argv.slice(2) : [], flag = (n: string): string | undefined => { const i = args.indexOf(n); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const dir = flag('--out') ?? '/tmp/reach', asIs = args.includes('--as-is'), wanted = args.filter((a) => !a.startsWith('--'));
const CELL = 2, MARGIN = 160, LAVA_M = 0.2, MOVES = 0.9;
/** What is too much: seconds from the nearest settlement, hemmed in, climbing; and so many times as long as before, unless it is short all the same. */
const FAR_S = 360, LATE_S = 180, NARROW_S = 45, CLIMB_S = 60, LONGER = 1.6, SHORT_S = 120;
/** A way wants ground that holds with a tenth to spare: through a gap a hand wide nobody finds it. */
const EASE = 0.9;
/** Ground is open where walls and water are this far off on all sides; between walls that are nearer one has no choice but on or back. */
const OPEN_M = 14;
const RIDE_S = 12, DX = [1, 1, 0, -1, -1, -1, 0, 1], DZ = [0, 1, 1, 1, 0, -1, -1, -1];

type State = 'ok' | 'leap' | 'cut' | 'held';
export interface Item { kind: string; id: string; x: number; z: number; /** `leap`: only by a leap down, though one gets back. `held`: there is a way on the grid, and real feet that walk it come to a stop. */ state: State; /** Nobody got there before either. */ always: boolean; /** Seconds; -1: not on foot. */ secs: number; before: number; narrow: number; climb: number; /** It stands on a wall itself. */ steep: boolean; /** Where they stopped. */ at?: { x: number; z: number } }
export interface Report { region: RegionId; items: Item[]; walls: number; walked: number; holes: { x: number; z: number; m2: number }[] }
/** What is in the way of a country before the rule can hold there: nothing that one no longer gets to, or not back from, and no way much longer than it was. What nobody got to before either is no matter of walls. */
export const faults = (r: Report): Item[] => r.items.filter((i) => (i.state === 'cut' && !i.always) || i.state === 'held' || (SHAPED.includes(r.region) ? late(i) : longer(i)));
const longer = (i: Item): boolean => i.secs >= 0 && i.before >= 0 && i.secs > SHORT_S && i.secs > LONGER * i.before;
/** On land made anew nobody has ever gone over the tops: what counts is how long one walks from the nearest settlement or stone. What the walls have not made longer lies far out because it was meant to. */
const late = (i: Item): boolean => i.secs > LATE_S && i.secs > 1.1 * i.before && !/* the wild ones between the places are nobody's errand */ (i.kind === 'camp' && i.id.startsWith('open'));

installRealLand();
const land = collisionForZone(CONTINENT);
/** What carries one: the ground, or the water one swims in; there the walls end. */
const carries = (x: number, z: number): number => { const g = land.height(x, z), w = land.water!(x, z); return w && w.level - SWIM_DEPTH > g ? w.level - SWIM_DEPTH : g; };
const feet: CollisionWorld = { ...land, height: carries, ...(asIs ? {} : { cliffAt: () => WALL }) }, feetOnly: CollisionWorld = { ...land, ...(asIs ? {} : { cliffAt: () => WALL }) }, feetOnce: CollisionWorld = { ...land, cliffAt: () => Infinity }, once: CollisionWorld = { ...land, height: carries, cliffAt: () => Infinity };

export function audit(region: RegionId): Report {
  const plan = planOf(region)!, s = surveyOf(region)!, x0 = Math.floor((s.minX - MARGIN) / CELL) * CELL, z0 = Math.floor((s.minZ - MARGIN) / CELL) * CELL, w = Math.ceil((s.maxX + MARGIN - x0) / CELL), h = Math.ceil((s.maxZ + MARGIN - z0) / CELL), n = w * h;
  const X = (i: number): number => x0 + ((i % w) + 0.5) * CELL, Z = (i: number): number => z0 + (Math.floor(i / w) + 0.5) * CELL, at = (x: number, z: number): number => { const c = Math.floor((x - x0) / CELL), r = Math.floor((z - z0) / CELL); return c < 0 || r < 0 || c >= w || r >= h ? -1 : r * w + c; };
  const high = new Float32Array(n), shut = new Uint8Array(n), wall = new Uint8Array(n), swims = new Uint8Array(n), mine = new Uint8Array(n), steep = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = X(i), z = Z(i), wet = land.water!(x, z); high[i] = carries(x, z); mine[i] = regionAt(x, z) === region ? 1 : 0; swims[i] = high[i]! > land.height(x, z) + 1e-3 ? 1 : 0;
    steep[i] = Math.hypot(carries(x + 0.5, z) - carries(x - 0.5, z), carries(x, z + 0.5) - carries(x, z - 0.5));
    if (wet?.kind === 'lava' && wet.depth > LAVA_M) shut[i] = 1; else { if (steep[i]! > WALL && isWall(feet, x, z)) wall[i] = 1; const p = resolveCollisions(land, x, z, 0.45); if (Math.hypot(p.x - x, p.z - z) > MOVES) shut[i] = 2; }
  }
  const step = (i: number, d: number): number => { const c = (i % w) + DX[d]!, r = Math.floor(i / w) + DZ[d]!; return c < 0 || r < 0 || c >= w || r >= h ? -1 : r * w + c; };
  /** Down a wall one slides, and not along it. */
  const falls = (i: number, k: number): boolean => { let most = 0; for (let d = 0; d < 8; d++) { const o = step(i, d); if (o >= 0) most = Math.max(most, high[i]! - high[o]!); } return high[i]! - high[k]! >= 0.6 * most; };
  /** Bit by direction: from here one gets there. Everything else is worked out from that. */
  const passes = (world: CollisionWorld, walled: boolean): Uint8Array => {
    const go = new Uint8Array(n);
    for (let i = 0; i < n; i++) { if (shut[i]) continue; for (let d = 0; d < 8; d++) {
      const k = step(i, d); if (k < 0 || shut[k]) continue; const up = high[k]! - high[i]!, l = d & 1 ? CELL * Math.SQRT2 : CELL;
      if (up <= 0 ? !walled || !wall[i] || falls(i, k) : !(walled && wall[k]) && ((steep[i]! < 0.7 && steep[k]! < 0.7 && up < 0.75 * l) || getsUp(world, X(i), Z(i), X(k), Z(k), EASE))) go[i]! |= 1 << d;
    } }
    return go;
  };
  const go = passes(feet, true);
  const nearest = (x: number, z: number, within: number, good: (i: number) => boolean): number => { let best = -1, bd = Infinity; const r = Math.ceil(within / CELL); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const i = at(x + a * CELL, z + b * CELL); if (i < 0) continue; const d = Math.hypot(X(i) - x, Z(i) - z); if (d <= within + CELL * 0.5 && d < bd && good(i)) { bd = d; best = i; } } return best; };

  // ── Where one gets to from the country's town, and gets back from ──
  const hubs = [...plan.places.values()].filter((p) => p.hub), town = hubs[0]?.hub?.square ?? plan.wakes[0]!, ropes = (SPOTS[region] ?? []).filter((r) => r[0] === 'rope');
  const lines = ropes.flatMap((a) => { const b = ropes.find((o) => o[1] === a[6]); if (!b) return []; const i = nearest(a[2], a[3], 5, (k) => !shut[k] && !wall[k]), k = nearest(b[2], b[3], 5, (q) => !shut[q] && !wall[q]); return i >= 0 && k >= 0 ? [[i, k] as const] : []; });
  const flood = (back: boolean): Uint8Array => {
    const seen = new Uint8Array(n), queue: number[] = [nearest(town.x, town.z, 12, (i) => !shut[i] && !wall[i])]; seen[queue[0]!] = 1;
    for (let i = queue.pop(); i !== undefined; i = queue.pop()) {
      for (let d = 0; d < 8; d++) { const k = step(i, d); if (k >= 0 && !seen[k] && (back ? !shut[k] && (go[k]! >> ((d + 4) & 7)) & 1 : (go[i]! >> d) & 1)) { seen[k] = 1; queue.push(k); } }
      for (const [a, b] of lines) { const k = i === a ? b : i === b ? a : -1; if (k >= 0 && !seen[k]) { seen[k] = 1; queue.push(k); } }
    }
    return seen;
  };
  const out = flood(false), home = flood(true);

  // ── Seconds on foot from the nearest settlement or waystone, on ways one goes in both directions ──
  const doors = [...hubs.map((p) => p.hub!.square), ...plan.wakes, ...contSites().filter((q) => q.region === region && (q.kind === 'waystone' || q.kind === 'village' || q.kind === 'town' || q.kind === 'capital')).map((q) => plan.stones[q.id] ?? q)];
  const times = (by: Uint8Array): { secs: Float32Array; from: Int32Array } => {
    const secs = new Float32Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), buckets: number[][] = [], put = (i: number, much: number, was: number): void => { const t = Math.fround(much); if (t >= secs[i]!) return; secs[i] = t; from[i] = was; (buckets[Math.floor(t * 4)] ??= []).push(i); };
    for (const q of doors) { const i = nearest(q.x, q.z, 12, (k) => by !== go ? !shut[k] : out[k] === 1 && home[k] === 1 && !wall[k]); if (i >= 0) put(i, 0, -1); }
    for (let b = 0; b < buckets.length; b++) for (let list = buckets[b], q = 0; list && q < list.length; q++) {
      const i = list[q]!, t = secs[i]!; if (Math.floor(t * 4) !== b) continue;
      for (let d = 0; d < 8; d++) { const k = step(i, d); if (k < 0 || !((by[i]! >> d) & 1) || !((by[k]! >> ((d + 4) & 7)) & 1)) continue; put(k, t + ((d & 1 ? Math.SQRT2 : 1) * CELL) / (PLAYER_SPEED * (swims[k] ? SWIM_PACE : 1)), i); }
      for (const [a, c] of lines) if (i === a) put(c, t + RIDE_S, i); else if (i === c) put(a, t + RIDE_S, i);
    }
    return { secs, from };
  };
  const { secs, from } = times(go), { secs: before } = times(passes(once, false));

  // ── Open ground: far from every wall and water, and everything that belongs to such a place ──
  const spread = (is: (i: number) => boolean): Float32Array => {
    const d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = is(i) ? 0 : 1e6;
    const pull = (i: number, k: number, c: number): void => { if (k >= 0 && d[k]! + c < d[i]!) d[i] = d[k]! + c; };
    for (let i = 0; i < n; i++) { pull(i, step(i, 4), CELL); pull(i, step(i, 5), CELL * 1.41); pull(i, step(i, 6), CELL); pull(i, step(i, 7), CELL * 1.41); }
    for (let i = n - 1; i >= 0; i--) { pull(i, step(i, 0), CELL); pull(i, step(i, 1), CELL * 1.41); pull(i, step(i, 2), CELL); pull(i, step(i, 3), CELL * 1.41); }
    return d;
  };
  const clear = spread((i) => wall[i] === 1 || shut[i] === 1 || swims[i] === 1), open = spread((i) => clear[i]! >= OPEN_M);

  // ── The grid says so; do real feet get there? ──
  // Point by point along the way, from where somebody has walked already: a spot is passed when they were a step from it, and each stretch is walked only once. They hop now and then, as people do.
  const trod = new Uint8Array(n), me = createMoveState(0, 0, 0, feetOnly), was = createMoveState(0, 0, 0, feetOnly);
  const AHEAD = 7, TRIES = 30, TRY_S = 25, roams = (start: MoveState, gx: number, gz: number, seed: number): boolean => {
    for (let k = 0; k < TRIES; k++) {
      const r = mulberry32(seed * 100 + k); let a = 0, hold = 0; copyMoveState(start, me);
      for (let t = 0; t < 60 * TRY_S; t++) { const dx = gx - me.x, dz = gz - me.z; if (dx * dx + dz * dz < 1.7) return true; if (hold-- <= 0) { a = Math.atan2(dx, dz) + (r() - 0.5) * 2.8; hold = 15 + r() * 45; } stepMovement(me, { seq: t, mx: Math.sin(a), mz: Math.cos(a), yaw: a, jump: r() < 0.01 }, PLAYER_SPEED, feetOnly); }
    }
    return false;
  };
  const walksThere = (to: number): { x: number; z: number } | null => {
    const way: number[] = []; for (let i = to; i >= 0; i = from[i]!) { way.push(i); if (trod[i]) break; } way.reverse(); if (way.length < 2) return null;
    copyMoveState(createMoveState(X(way[0]!), Z(way[0]!), 0, feetOnly), me); let seq = 0;
    for (let q = 1; q < way.length; q++) {
      const i = way[q]!, gx = X(i), gz = Z(i); if (Math.hypot(gx - X(way[q - 1]!), gz - Z(way[q - 1]!)) > 4) { copyMoveState(createMoveState(gx, gz, 0, feetOnly), me); trod[i] = 1; continue; }
      copyMoveState(me, was);
      const goesTo = (world: CollisionWorld): boolean => { for (let t = 0; t < 150; t++) { const dx = gx - me.x, dz = gz - me.z, l = Math.hypot(dx, dz); if (l < 1.3) return true; stepMovement(me, { seq: seq++, mx: dx / l, mz: dz / l, yaw: 0, jump: t % 60 === 45 }, PLAYER_SPEED, world); } return false; };
      if (!goesTo(feetOnly)) {
        const at = { x: Math.round(me.x), z: Math.round(me.z) }; copyMoveState(was, me);
        // Held by a tree as well as ever: that is this walker's fault, and he is set down behind it. Held by the ground: that is what is asked for.
        // Nobody walks on a string: whoever comes to a stop looks for a way beside it, to a spot some steps further on.
        if (goesTo(feetOnce)) { const to = Math.min(way.length - 1, q + AHEAD); if (!roams(was, X(way[to]!), Z(way[to]!), q)) return at; for (; q < to; q++) trod[way[q]!] = 1; trod[way[to]!] = 1; continue; }
        copyMoveState(createMoveState(gx, gz, 0, feetOnly), me);
      }
      trod[i] = 1;
    }
    return null;
  };

  // ── Everything there is to do ──
  const items: Item[] = [], ask = (kind: string, id: string, x: number, z: number, within: number): void => {
    const on = nearest(x, z, within, (i) => secs[i]! < Infinity), any = on >= 0 ? on : nearest(x, z, within, (i) => out[i] === 1 && home[i] === 1), was = nearest(x, z, within, (i) => before[i]! < Infinity);
    const it: Item = { kind, id, x: Math.round(x), z: Math.round(z), state: on >= 0 ? 'ok' : any >= 0 ? 'leap' : 'cut', always: was < 0, secs: -1, before: was < 0 ? -1 : Math.round(before[was]!), narrow: 0, climb: 0, steep: isWall(feet, x, z) };
    if (on >= 0) {
      it.secs = Math.round(secs[on]!); let tight = 0, last = secs[on]!, top = high[on]!, topT = last, low = top, lowT = last;
      // Back along the way: hemmed in without a break, and up without one. A dip of three metres is a rest, and so are ten seconds on the level.
      for (let i = on; i >= 0; i = from[i]!) {
        const t = secs[i]!; tight = open[i]! > OPEN_M && !swims[i] ? tight + last - t : 0; it.narrow = Math.max(it.narrow, tight); last = t;
        if (high[i]! < low - 0.5) { low = high[i]!; lowT = t; if (top - low >= 10) it.climb = Math.max(it.climb, topT - t); } else if (high[i]! > low + 3 || lowT - t > 10) { top = low = high[i]!; topT = lowT = t; }
      }
      it.narrow = Math.round(it.narrow); it.climb = Math.round(it.climb);
      const at = walksThere(on); if (at) { it.state = 'held'; it.at = at; }
    }
    items.push(it);
  };
  const short = (id: string): string => id.replace(`${region}:`, '');
  for (const p of plan.places.values()) ask(p.hub ? 'settlement' : 'place', short(p.row.id), p.hub?.square.x ?? p.outline.x, p.hub?.square.z ?? p.outline.z, p.hub ? 6 : Math.min(40, p.outline.r * 0.4));
  for (const [id, p] of plan.people) ask('person', short(id), p.x, p.z, 4);
  for (const t of plan.things) ask('quest thing', short(t.id), t.x, t.z, 4);
  plan.chests.forEach((c, i) => ask('chest', `chest ${i}`, c.x, c.z, 4)); plan.wakes.forEach((c, i) => ask('waystone', `wakes ${i}`, c.x, c.z, 6));
  const camps = new Map<string, { x: number; z: number }[]>(); for (const q of plan.spawns) if (q.named) ask('named foe', q.enemy, q.x, q.z, 5); else { const k = `${q.area ? short(q.area) : 'open'} ${q.camp}`; (camps.get(k) ?? camps.set(k, []).get(k)!).push(q); }
  // A camp counts by the worst of those who stand in it.
  for (const [id, all] of camps) { const at0 = items.length; for (const q of all) ask('camp', id, q.x, q.z, 5); const own = items.splice(at0), rank = { cut: 3, leap: 2, held: 1, ok: 0 }; items.push(own.sort((a, b) => rank[b.state] - rank[a.state] || b.secs - a.secs)[0]!); }
  for (const r of SPOTS[region] ?? []) ask('find', `${r[0]} ${r[1]}`, r[2], r[3], 5);
  for (const q of HOLDS) if (q.region === region) ask('hold', q.id, q.x, q.z, 25);
  for (const q of CRAFT_NODES) if (q.country === region) ask('vein', q.id, q.x, q.z, 3);
  for (const q of contSites()) if (q.region === region && (q.kind === 'founding' || q.kind === 'dungeon')) ask(q.kind, q.id, q.x, q.z, q.kind === 'dungeon' ? 10 : 12);

  let own = 0, walls = 0, walked = 0; for (let i = 0; i < n; i++) if (mine[i] && !swims[i] && shut[i] !== 1 && high[i]! > 0.3) { own++; if (wall[i]) walls++; if (out[i] && home[i]) walked++; }
  // Holes: one gets in and not out again, and it is ground one stands on.
  const holes: Report['holes'] = [], done = new Uint8Array(n); for (let i = 0; i < n; i++) { if (!out[i] || home[i] || wall[i] || done[i]) continue; const c = [i]; done[i] = 1; for (let q = 0; q < c.length; q++) for (let d = 0; d < 8; d += 2) { const k = step(c[q]!, d); if (k >= 0 && out[k] && !home[k] && !wall[k] && !done[k]) { done[k] = 1; c.push(k); } } if (c.length * CELL * CELL >= 60) holes.push({ x: Math.round(X(c[c.length >> 1]!)), z: Math.round(Z(c[c.length >> 1]!)), m2: c.length * CELL * CELL }); }

  if (alone) draw();
  return { region, items, walls: walls / own, walked: walked / own, holes };

  // ── The map ──
  function draw(): void {
  const rgb = new Uint8Array(n * 3), dot = (x: number, z: number, r: number, c: readonly [number, number, number]): void => { const q = Math.floor((x - x0) / CELL), e = Math.floor((z - z0) / CELL); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r && q + a >= 0 && e + b >= 0 && q + a < w && e + b < h) rgb.set(c, ((e + b) * w + q + a) * 3); };
  for (let i = 0; i < n; i++) {
    const light = 0.82 + 0.5 * Math.max(-0.5, Math.min(0.5, ((high[i]! - high[Math.max(0, i - 1)]!) + (high[i]! - high[Math.max(0, i - w)]!)) / 5)), road = !swims[i] && contRoadDistance(X(i), Z(i)) < 1;
    const c: readonly number[] = shut[i] === 1 ? [255, 120, 30] : shut[i] === 2 ? [112, 92, 74] : swims[i] || high[i]! < 0 ? [70, 110, 150] : wall[i] ? [66, 62, 66] : road ? [226, 206, 150] : out[i] && home[i] ? [134, 158, 104] : out[i] ? [170, 110, 190] : [196, 92, 82], k = (mine[i] ? 1 : 0.45) * (swims[i] || shut[i] === 1 ? 1 : light);
    for (let q = 0; q < 3; q++) rgb[i * 3 + q] = Math.max(0, Math.min(255, c[q]! * k));
  }
  for (const it of items) if (it.state === 'ok') dot(it.x, it.z, 2, it.secs > FAR_S || longer(it) ? [255, 214, 40] : [250, 250, 250]);
  for (const it of items) if (it.state !== 'ok') { dot(it.x, it.z, 7, [20, 0, 0]); dot(it.x, it.z, 5, it.state === 'cut' ? [255, 0, 0] : it.state === 'leap' ? [255, 140, 0] : [255, 90, 200]); }
  dot(town.x, town.z, 8, [0, 0, 0]); dot(town.x, town.z, 6, [90, 200, 255]);
  writeFileSync(`${dir}/${region}.png`, png(rgb, w, h));
  writeFileSync(`${dir}/${region}.json`, JSON.stringify({ region, x0, z0, cell: CELL, w, h, walls: walls / own, walked: walked / own, town: { x: town.x, z: town.z }, places: [...plan.places.values()].map((p) => ({ id: short(p.row.id), name: p.row.name, x: p.outline.x, z: p.outline.z, hub: p.hub !== null })), items, holes }));
  }
}

function png(rgb: Uint8Array, w: number, h: number): Buffer {
  const crcs = Array.from({ length: 256 }, (_, k) => { let c = k; for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), raw = Buffer.alloc(h * (w * 3 + 1));
  for (let r = 0; r < h; r++) raw.set(rgb.subarray(r * w * 3, (r + 1) * w * 3), r * (w * 3 + 1) + 1);
  const part = (name: string, d: Buffer): Buffer => { const b = Buffer.concat([Buffer.from(name), d]), len = Buffer.alloc(4), sum = Buffer.alloc(4); let c = 0xffffffff; for (const v of b) c = crcs[(c ^ v) & 255]! ^ (c >>> 8); len.writeUInt32BE(d.length); sum.writeUInt32BE((c ^ 0xffffffff) >>> 0); return Buffer.concat([len, b, sum]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw)), part('IEND', Buffer.alloc(0))]);
}

if (alone) {
  mkdirSync(dir, { recursive: true });
  const rows = ['| country | rule | wall | one gets to | things to do | cut off | only by a leap | feet stop on the way | 1.6 times as long | over 6 min | hemmed in over 45 s | climb over 60 s | holes |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|']; let bad = 0;
  for (const { id } of BOOKS) {
    if (wanted.length > 0 && !wanted.includes(id)) continue;
    // What nobody got to before either is a fault of another kind, and counted in brackets.
    const t = performance.now(), r = audit(id), of = (is: (i: Item) => boolean): number => r.items.filter(is).length, cut = of((i) => i.state === 'cut' && !i.always), old = of((i) => i.state === 'cut' && i.always), slow = of(longer); if ((cut > 0 || slow > 0) && WALLED[id] !== undefined) bad++;
    rows.push(`| ${id} | ${WALLED[id] === undefined ? 'off' : 'on'} | ${(r.walls * 100).toFixed(0)} % | ${(r.walked * 100).toFixed(0)} % | ${r.items.length} | ${cut}${old ? ` (+${old})` : ''} | ${of((i) => i.state === 'leap')} | ${of((i) => i.state === 'held')} | ${slow} | ${of((i) => i.secs > FAR_S)} | ${of((i) => i.narrow > NARROW_S)} | ${of((i) => i.climb > CLIMB_S)} | ${r.holes.length} |`);
    console.log(rows.at(-1), `${((performance.now() - t) / 1000).toFixed(0)} s`);
    // By name where there are few: that is the list for whoever repairs.
    for (const what of ['cut', 'leap', 'held'] as const) { const l = r.items.filter((i) => i.state === what && !i.always); if (l.length > 0 && l.length <= 25) console.log(`   ${what}:`, l.map((i) => `${i.kind} ${i.id} ${i.x}/${i.z}${i.steep ? ' on a wall' : ''}${i.at ? ` (stop at ${i.at.x}/${i.at.z})` : ''}`).join('; ')); else if (l.length) { const k = new Map<string, number>(); for (const i of l) k.set(i.kind, (k.get(i.kind) ?? 0) + 1); console.log(`   ${what}:`, [...k].map(([a, c]) => `${c} ${a}`).join(', ')); } }
  }
  writeFileSync(`${dir}/table.md`, rows.join('\n') + '\n');
  process.exit(bad ? 1 : 0);
}
