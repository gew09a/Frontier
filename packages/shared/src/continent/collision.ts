import { hypot, sq } from '../exact.ts';
import type { Bounds, Collider, MutableCollisionWorld } from '../world.ts';
import { createDecks, type Deck } from '../settlements/decks.ts';
import { CELL_M, type WaterAt } from './api.ts';
import { cellGround, cellIsKnown, orderCell } from './ground.ts';

/** Room that somebody has taken: whatever grows there is gone. */
export interface Clearing { x: number; z: number; r: number }
/** One thing that can change while the game runs: a settlement, a barricade. */
export interface Built { colliders: readonly Collider[]; clears?: readonly Clearing[]; /** Bridges, jetties and quays: what one walks on instead of the ground, dry. */ decks?: readonly Deck[]; /** Paving, and how high one stands on it above the land. */ paving?: Paving }
export interface Paving { readonly x: number; readonly z: number; readonly reach: number; lift(x: number, z: number): number }

/**
 * Collision for a land that is far too big to keep. What stands in a cell is worked out when somebody
 * first comes near and forgotten when nobody has been there for a while. The order of the colliders
 * depends only on where they are, never on who came from which side, so that server and client push
 * people out of things in exactly the same way.
 */
export interface LandCollision extends MutableCollisionWorld {
  water(x: number, z: number): WaterAt | null;
  /** Build, rebuild or (null) tear down what is known under this name. Costs only the cells involved. */
  put(key: string, built: Built | null): void;
  /** The land itself is another one in these cells (a neighbor's file has come, joined.ts): forget what stood there. */
  renew(there: (cx: number, cz: number) => boolean): void;
  /** Has a tree at this place had to make way for something that was `put` there? */
  cleared(x: number, z: number, r: number): boolean;
  /**
   * Work out what stands within `r` metres before somebody gets there: at most `budget` cells per call,
   * nearest first, because planting one takes milliseconds. Returns how many were missing, ordered from
   * a planter ones included (see ground.ts; those cost nothing here and are not counted against the budget). 0: all of it is there.
   */
  warm(x: number, z: number, r: number, budget: number): number;
  /** Call it now and then. What has not been touched during the last `keep` calls is forgotten. Returns how much is left. */
  tidy(keep?: number): number;
  /** Cells held at the moment, for tests and the health report. */
  readonly held: number;
}

export interface LandCollisionOptions {
  bounds: Bounds;
  height(x: number, z: number): number;
  water(x: number, z: number): WaterAt | null;
  climb: number;
  cliff?: number; cliffAt?(x: number, z: number): number;
  /** Most cells ever held, `tidy` or not. */
  limit?: number;
}

/** Colliders are looked up in squares of this size. */
const BUCKET = 8, PER_CELL = CELL_M / BUCKET;
/** The largest circle anybody asks with: one look in one square is enough then. */
const PAD = 2.5;
const NOTHING: readonly Collider[] = [];

interface Block { cx: number; cz: number; used: number; buckets: (readonly Collider[])[] }

const reachOf = (c: Collider): number => (c.k === 'circle' ? c.r : hypot(c.hx, c.hz));
const cellOf = (v: number): number => Math.floor(v / CELL_M);

/** Floors of houses that belong to the land itself: what one walks on instead of the ground, everywhere and always. Minus infinity where there is none. */
let floors: ((x: number, z: number) => number) | null = null;
export function setFloors(at: ((x: number, z: number) => number) | null): void { floors = at; }

export function createLandCollision(o: LandCollisionOptions): LandCollision {
  const { bounds, climb, cliff, cliffAt, limit = 6000 } = o, decks = createDecks();
  /** What towns that grow have laid on their streets. */
  let paved: readonly (readonly [string, Paving])[] = [];
  const land = (x: number, z: number): number => { let up = 0; for (let i = 0; i < paved.length; i++) { const p = paved[i]![1]; if (Math.abs(x - p.x) < p.reach && Math.abs(z - p.z) < p.reach) up = Math.max(up, p.lift(x, z)); } return o.height(x, z) + up; };
  const height = (x: number, z: number): number => Math.max(land(x, z), decks.at(x, z), floors ? floors(x, z) : -Infinity);
  const water = (x: number, z: number): WaterAt | null => { const w = o.water(x, z); return w && (decks.at(x, z) >= w.level || (floors !== null && floors(x, z) >= w.level)) ? null : w; };
  const x0 = cellOf(bounds.minX) - 1, z0 = cellOf(bounds.minZ) - 1, wide = cellOf(bounds.maxX) + 2 - x0, deep = cellOf(bounds.maxZ) + 2 - z0;
  /** By place, so that asking costs an index and nothing else. */
  const blocks: (Block | undefined)[] = new Array<Block | undefined>(wide * deep).fill(undefined);
  const live = new Set<Block>();
  /** What stands in one cell, before it is sorted into squares; shared by the nine blocks around it. */
  const lists = new Map<number, { used: number; colliders: readonly Collider[] }>();
  let epoch = 1;
  let lastX = NaN, lastZ = NaN, last: Block | null = null;

  // ── What was built while the game runs ──
  const built = new Map<string, Built>();
  /** Cell → names of what stands in it or clears it, in order. */
  const builtAt = new Map<number, string[]>();
  /** Loose pieces, for whoever only knows MutableCollisionWorld. They come last, in the order they came. */
  let loose: Collider[] = [];

  const indexOf = (cx: number, cz: number): number => (cx < x0 || cz < z0 || cx >= x0 + wide || cz >= z0 + deep ? -1 : (cz - z0) * wide + (cx - x0));

  function* cellsOf(b: Built): Generator<number> {
    for (const c of b.colliders) { const i = indexOf(cellOf(c.x), cellOf(c.z)); if (i >= 0) yield i; }
    for (const c of b.clears ?? []) {
      for (let cx = cellOf(c.x - c.r - 4); cx <= cellOf(c.x + c.r + 4); cx++) for (let cz = cellOf(c.z - c.r - 4); cz <= cellOf(c.z + c.r + 4); cz++) { const i = indexOf(cx, cz); if (i >= 0) yield i; }
    }
  }
  /** These cells are different now: forget them and everything they reach into. */
  const forget = (cells: Iterable<number>): void => {
    for (const i of cells) {
      lists.delete(i);
      const cx = i % wide + x0, cz = Math.floor(i / wide) + z0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) drop(indexOf(cx + dx, cz + dz));
    }
  };
  const drop = (i: number): void => {
    const b = i < 0 ? undefined : blocks[i];
    if (!b) return;
    blocks[i] = undefined;
    live.delete(b);
    if (b === last) { last = null; lastX = lastZ = NaN; }
  };

  const clearedBy = (names: readonly string[] | undefined, x: number, z: number, r: number): boolean => {
    if (names) for (const n of names) for (const c of built.get(n)!.clears ?? []) if (sq(x - c.x) + sq(z - c.z) < sq(c.r + r)) return true;
    return false;
  };

  const listOf = (cx: number, cz: number): readonly Collider[] => {
    const i = indexOf(cx, cz);
    if (i < 0) return NOTHING;
    const known = lists.get(i);
    if (known) { known.used = epoch; return known.colliders; }
    const names = builtAt.get(i), colliders: Collider[] = [];
    const ground = cellGround(cx, cz);
    for (const p of ground.scatter) if (p.r > 0 && !clearedBy(names, p.x, p.z, p.r)) colliders.push({ k: 'circle', x: p.x, z: p.z, r: p.r, h: p.h, tag: p.kind });
    colliders.push(...ground.colliders);
    if (names) for (const n of names) for (const c of built.get(n)!.colliders) if (cellOf(c.x) === cx && cellOf(c.z) === cz) colliders.push(c);
    lists.set(i, { used: epoch, colliders });
    return colliders;
  };

  const build = (cx: number, cz: number, at: number): Block => {
    const lo = { x: cx * CELL_M, z: cz * CELL_M };
    const open: Collider[][] = [];
    const file = (c: Collider): void => {
      const pad = reachOf(c) + PAD;
      const bx1 = Math.min(PER_CELL - 1, Math.floor((c.x + pad - lo.x) / BUCKET)), bz1 = Math.min(PER_CELL - 1, Math.floor((c.z + pad - lo.z) / BUCKET));
      for (let bz = Math.max(0, Math.floor((c.z - pad - lo.z) / BUCKET)); bz <= bz1; bz++) {
        for (let bx = Math.max(0, Math.floor((c.x - pad - lo.x) / BUCKET)); bx <= bx1; bx++) (open[bz * PER_CELL + bx] ??= []).push(c);
      }
    };
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (const c of listOf(cx + dx, cz + dz)) file(c);
    for (const c of loose) file(c);
    const buckets: (readonly Collider[])[] = [];
    for (let k = 0; k < PER_CELL * PER_CELL; k++) buckets.push(open[k] ?? NOTHING);
    const b: Block = { cx, cz, used: epoch, buckets };
    if (live.size >= limit) makeRoom();
    blocks[at] = b;
    live.add(b);
    return b;
  };

  /** Too many at once, whatever `tidy` says: the quarter that was built first goes. Coming back only costs building it again. */
  const makeRoom = (): void => {
    let n = Math.ceil(limit / 4);
    for (const b of live) { drop(indexOf(b.cx, b.cz)); if (--n <= 0) break; }
    lists.clear();
  };

  /** Cells to look at for `warm`, by distance from the one in the middle. Made once per radius. */
  const rings = new Map<number, readonly (readonly [number, number])[]>();
  const ringsOf = (n: number): readonly (readonly [number, number])[] => {
    let list = rings.get(n);
    if (!list) {
      const all: [number, number][] = [];
      for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) all.push([dx, dz]);
      rings.set(n, list = all.sort((a, b) => hypot(...a) - hypot(...b)));
    }
    return list;
  };

  return {
    bounds, height, water, climb, ...(cliff === undefined ? {} : { cliff }), ...(cliffAt === undefined ? {} : { cliffAt }), under: { height: land, water: (x, z) => o.water(x, z) },
    warm(x, z, r, budget) {
      const cx = cellOf(x), cz = cellOf(z);
      let took = 0, ordered = 0;
      // One further than asked for: a cell cannot be sorted into squares without those around it.
      for (const [dx, dz] of ringsOf(Math.ceil(r / CELL_M) + 1)) {
        const i = indexOf(cx + dx, cz + dz);
        if (i < 0 || lists.has(i) || cellIsKnown(cx + dx, cz + dz)) continue;
        if (orderCell(cx + dx, cz + dz)) { ordered++; continue; }
        if (took >= budget) break;
        cellGround(cx + dx, cz + dz);
        took++;
      }
      return took + ordered;
    },
    query(x, z) {
      const bx = Math.floor(x / BUCKET), bz = Math.floor(z / BUCKET), cx = Math.floor(bx / PER_CELL), cz = Math.floor(bz / PER_CELL);
      let b = last;
      if (cx !== lastX || cz !== lastZ || b === null) {
        const at = indexOf(cx, cz);
        if (at < 0) return NOTHING as Collider[];
        b = blocks[at] ?? build(cx, cz, at);
        last = b; lastX = cx; lastZ = cz;
        b.used = epoch;
      }
      return b.buckets[(bz - cz * PER_CELL) * PER_CELL + (bx - cx * PER_CELL)]!;
    },
    put(key, next) {
      const old = built.get(key), touched = new Set<number>();
      decks.set(key, next?.decks); paved = [...paved.filter(([k]) => k !== key), ...(next?.paving ? [[key, next.paving] as const] : [])];
      if (old) for (const i of cellsOf(old)) touched.add(i);
      if (next) { built.set(key, next); for (const i of cellsOf(next)) touched.add(i); } else built.delete(key);
      const now = next ? new Set(cellsOf(next)) : null;
      for (const i of touched) {
        const names = (builtAt.get(i) ?? []).filter((n) => n !== key);
        if (now?.has(i)) names.push(key);
        // By name: whoever joins later is told of the same things in another order.
        if (names.length > 0) builtAt.set(i, names.sort()); else builtAt.delete(i);
      }
      forget(touched);
    },
    renew(there) { const touched: number[] = []; for (const i of [...lists.keys()]) if (there(i % wide + x0, Math.floor(i / wide) + z0)) touched.push(i); for (const b of live) if (there(b.cx, b.cz)) touched.push(indexOf(b.cx, b.cz)); forget(touched); },
    cleared: (x, z, r) => clearedBy(builtAt.get(indexOf(cellOf(x), cellOf(z))), x, z, r),
    swap(remove, add) {
      const gone = new Set(remove);
      loose = [...loose.filter((c) => !gone.has(c)), ...add];
      forget(cellsOf({ colliders: [...remove, ...add] }));
    },
    tidy(keep = 4) {
      const old = epoch++ - keep;
      last = null; lastX = lastZ = NaN;
      for (const b of live) if (b.used < old) drop(indexOf(b.cx, b.cz));
      for (const [i, l] of lists) if (l.used < old) lists.delete(i);
      return live.size;
    },
    get held() { return live.size; },
  };
}
