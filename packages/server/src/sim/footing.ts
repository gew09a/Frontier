import { SWIM_DEPTH, VALE_RESPAWNS, contRoadDistance, contRoads, getsUp, insideHouse, isUnder, isWall, rimAt, resolveCollisions, valeRoadDistance, type CollisionWorld } from '@frontier/shared';
import type { Zone } from './zone.ts';

/**
 * The land gets worked over between two versions, and a character is saved with a place. What was a meadow may be a wall now, the
 * bottom of a deep crack, a river or somebody's house. So whoever is put down at a place that was not worked out just now is put
 * where he can walk away from: as near as possible, but on ground that holds, and with a way on foot to the next road.
 *
 * The rule is that of the feet (movement.ts): up only where it is no wall, down anywhere. Whoever gets to a road is on his way home, for
 * every road is held to be passable and to lead to a town (tests/integration/reach.test.ts). In the wilds a road can be miles off: there it is
 * enough to get a good way off and to stand in the open then. The bottom of a crack is long as well, but nowhere open.
 *
 * A dungeon under the open sky is wide and open and has no way out but its door. Where one lies now somebody may have slept in a meadow:
 * nobody is put within its rim, and no way counts that leads down into it.
 */
interface At { x: number; z: number }

/** How far somebody is put at most. Further than that he wakes up at a stone. */
const REACH_M = 60, RING_M = 2;
/** Metres of the grid, and how much of it is looked at for one person before he is given up for shut in: a good hundred metres each way. */
const CELL = 2, MOST = 4000;
/** So far off he has got away, if no wall goes up within OPEN_M there on any side. */
const AWAY_M = 120, OPEN_M = 14;
/** Trees and walls count this near; further off only the ground does. Nobody is fenced in by a wood, and planting one takes time. */
const THINGS_M = 24;
const BODY = 0.45, SHOVED = 0.9, LAVA_M = 0.2, ON_ROAD = 1;

/** The zones whose ground is made by hand and by bake: elsewhere it is flat enough for everybody. */
export const isRugged = (zone: Zone): boolean => zone.def.cliff !== undefined && zone.dungeon === null && (zone.def.id === 'briarvale' || zone.def.id === 'continent');

function measure(zone: Zone, from: At): (x: number, z: number) => number {
  const vale = zone.def.id === 'briarvale', road = vale ? valeRoadDistance : contRoadDistance;
  let to: At = from, best = Infinity;
  const look = (p: At): void => { const d = (p.x - from.x) ** 2 + (p.z - from.z) ** 2; if (d < best) { best = d; to = p; } };
  if (vale) VALE_RESPAWNS.forEach(look); else for (const r of contRoads()) r.points.forEach(look);
  const far = to;
  // Where the road is too far off for its own measure, the way goes towards it as the crow flies.
  return (x, z) => Math.min(road(x, z), Math.hypot(x - far.x, z - far.z));
}

/** The world as feet take it: deep water carries, and there the walls end. */
function feetOf(world: CollisionWorld): CollisionWorld {
  return { ...world, height: (x, z) => { const g = world.height(x, z), w = world.water?.(x, z) ?? null; return w !== null && w.level - SWIM_DEPTH > g ? w.level - SWIM_DEPTH : g; } };
}

/** The nearest place around (x, z) from which one gets away on foot; the very place, wherever that is one. Null: there is none near. */
export function sureGround(zone: Zone, x: number, z: number): At | null {
  if (!isRugged(zone) || isUnder(x)) return { x, z };
  const world = zone.collision, feet = feetOf(world), toRoad = measure(zone, { x, z }), { bounds } = world;
  const deep = (px: number, pz: number): boolean => { const w = world.water?.(px, pz); return w != null && (w.level - SWIM_DEPTH > world.height(px, pz) || (w.kind === 'lava' && w.depth > LAVA_M)); };
  const rim = zone.def.id === 'continent' ? (px: number, pz: number): boolean => rimAt(px, pz) !== null : (): boolean => false;
  const lava = (px: number, pz: number): boolean => { const w = world.water?.(px, pz); return w != null && w.kind === 'lava' && w.depth > LAVA_M; };

  // One grid for all that is tried, so that a hole is walked through once and not again from each of its corners.
  const key = (i: number, j: number): number => (i + 2048) * 4096 + (j + 2048), X = (i: number): number => x + i * CELL, Z = (j: number): number => z + j * CELL;
  const high = new Map<number, number>(), wall = new Map<number, boolean>(), shut = new Map<number, boolean>(), tried = new Set<number>();
  const H = (i: number, j: number): number => { const k = key(i, j); let v = high.get(k); if (v === undefined) high.set(k, v = feet.height(X(i), Z(j))); return v; };
  const W = (i: number, j: number): boolean => { const k = key(i, j); let v = wall.get(k); if (v === undefined) wall.set(k, v = isWall(feet, X(i), Z(j))); return v; };
  const closed = (i: number, j: number): boolean => {
    const k = key(i, j); let v = shut.get(k);
    if (v === undefined) {
      const px = X(i), pz = Z(j);
      v = px < bounds.minX || px > bounds.maxX || pz < bounds.minZ || pz > bounds.maxZ || lava(px, pz) || rim(px, pz);
      if (!v && Math.hypot(px - x, pz - z) < THINGS_M) { const p = resolveCollisions(world, px, pz, BODY); v = Math.hypot(p.x - px, p.z - pz) > SHOVED; }
      shut.set(k, v);
    }
    return v;
  };
  /** Down a wall one slides, and not along it. */
  const falls = (i: number, j: number, n: number): boolean => { const h = H(i, j); let most = 0; for (const [a, b] of SIDES) most = Math.max(most, h - H(i + a, j + b)); return h - n >= 0.6 * most; };
  const goes = (i: number, j: number, a: number, b: number): boolean => { const h = H(i, j), n = H(a, b); return n <= h ? !W(i, j) || falls(i, j, n) : !W(a, b) && getsUp(feet, X(i), Z(j), X(a), Z(b)); };

  /** Whichever way one turns from here, no wall goes up within OPEN_M. Asked step by step: a wall can be thinner than the grid is wide. */
  const open = (i: number, j: number): boolean => {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const l = Math.hypot(a, b) * CELL;
      if (l > 0) for (let n = 1; n * l <= OPEN_M; n++) if (H(i + a * n, j + b * n) > H(i + a * (n - 1), j + b * (n - 1)) && !getsUp(feet, X(i + a * (n - 1)), Z(j + b * (n - 1)), X(i + a * n), Z(j + b * n))) return false;
    }
    return true;
  };
  let looked = 0;
  /** Is there a way to a road from this corner of the grid? The nearest to one first. */
  const leads = (i0: number, j0: number): boolean => {
    const heap = createHeap();
    if (tried.has(key(i0, j0)) || closed(i0, j0)) return false;
    tried.add(key(i0, j0));
    heap.push(toRoad(X(i0), Z(j0)), i0, j0);
    for (let c = heap.pop(); c; c = heap.pop()) {
      const [d, i, j] = c;
      if (d < ON_ROAD && !W(i, j) && !deep(X(i), Z(j))) return true;
      if (Math.hypot(i - i0, j - j0) * CELL > AWAY_M && open(i, j)) return true;
      if (++looked > MOST) return false;
      for (const [a, b] of SIDES) {
        const n = key(i + a, j + b);
        if (tried.has(n) || closed(i + a, j + b) || !goes(i, j, i + a, j + b)) continue;
        tried.add(n);
        heap.push(toRoad(X(i + a), Z(j + b)), i + a, j + b);
      }
    }
    return false;
  };

  for (let r = 0; r <= REACH_M && looked <= MOST; r += RING_M) {
    const n = r === 0 ? 1 : Math.ceil((2 * Math.PI * r) / (RING_M * 1.5));
    for (let q = 0; q < n && looked <= MOST; q++) {
      const a = (q / n) * 2 * Math.PI, wx = x + Math.sin(a) * r, wz = z + Math.cos(a) * r, free = { ...resolveCollisions(world, wx, wz, 0.5) };
      // Pushed further than a step: inside something.
      if (Math.hypot(free.x - wx, free.z - wz) > 1.5 || isWall(world, free.x, free.z) || deep(free.x, free.z) || rim(free.x, free.z)) continue;
      if (free.x < bounds.minX || free.x > bounds.maxX || free.z < bounds.minZ || free.z > bounds.maxZ) continue;
      // Whoever was indoors stays there: every house one gets into has a door. Nobody else is put into one.
      const house = zone.def.id === 'continent' && insideHouse(free.x, free.z) !== null;
      if (house && r > 0) continue;
      if (house) return free;
      // The corner of the grid this place is at, or a neighbour of it to which one gets.
      const i = Math.round((free.x - x) / CELL), j = Math.round((free.z - z) / CELL);
      if (closed(i, j) || W(i, j) || !getsUp(feet, free.x, free.z, X(i), Z(j))) { if (!SIDES.some(([a, b]) => !closed(i + a, j + b) && !W(i + a, j + b) && getsUp(feet, free.x, free.z, X(i + a), Z(j + b)) && leads(i + a, j + b))) continue; return free; }
      if (leads(i, j)) return free;
    }
  }
  // Far out on a lake: whoever swims is not stuck, if there is a shore he gets out at.
  if (deep(x, z) && !lava(x, z)) { looked = 0; tried.clear(); if (leads(0, 0)) return { x, z }; }
  return null;
}

const SIDES: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** The smallest first. */
function createHeap(): { push(d: number, i: number, j: number): void; pop(): [number, number, number] | undefined } {
  const list: [number, number, number][] = [];
  return {
    push(d, i, j) {
      let at = list.push([d, i, j]) - 1;
      for (let up = (at - 1) >> 1; at > 0 && list[up]![0] > list[at]![0]; at = up, up = (at - 1) >> 1) [list[up], list[at]] = [list[at]!, list[up]!];
    },
    pop() {
      const top = list[0], last = list.pop();
      if (list.length === 0 || !last) return top;
      list[0] = last;
      for (let at = 0; ;) {
        const l = 2 * at + 1, r = l + 1;
        let least = at;
        if (l < list.length && list[l]![0] < list[least]![0]) least = l;
        if (r < list.length && list[r]![0] < list[least]![0]) least = r;
        if (least === at) return top;
        [list[at], list[least]] = [list[least]!, list[at]!];
        at = least;
      }
    },
  };
}
