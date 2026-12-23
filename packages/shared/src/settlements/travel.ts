import { CONTINENT_BOUNDS, contHeight, contRoadDistance, theLand, waterAt } from '../continent/index.ts';

/**
 * How far it is on foot. Settlements reach as far as people walk: far along a road or a valley, hardly across
 * a river, not at all over a ridge. Nothing here is ever a circle, and distances between places count the same way.
 */
const B = CONTINENT_BOUNDS;
/** No enum: the planter's thread reads these files without a compiler. */
const Kind = { Unknown: 0, Land: 1, Road: 2, Ford: 3, Deep: 4 } as const;
/** Metres of easy going that a metre of this ground is worth. */
const EFFORT: readonly number[] = [1, 1, 0.65, 2.2, 7];
/** Climbing: nothing up to a tenth, then steeply more. Beyond a wall of rock nobody walks at all. */
const climbing = (grade: number): number => (grade < 0.1 ? 1 : grade > 1.1 ? 12 : 1 + 7 * (grade - 0.1));

/** The land on a coarse grid, looked at cell by cell as somebody needs it. */
export interface TravelGrid {
  readonly cell: number; readonly cols: number; readonly rows: number;
  at(x: number, z: number): number;
  centre(i: number): { x: number; z: number };
  /** Metres of easy going from a point to every cell within `reach`; Infinity beyond. The array is used again by the next walk. */
  walk(x: number, z: number, reach: number, visit: (i: number, d: number) => void): void;
  /** For a process that swaps the land (tests, the preview). */
  forget(): void;
}
export function createTravelGrid(cell: number): TravelGrid {
  const cols = Math.round((B.maxX - B.minX) / cell), rows = Math.round((B.maxZ - B.minZ) / cell), size = cols * rows;
  let high: Float32Array | null = null, kind = new Uint8Array(0), best = new Float32Array(0);
  const at = (x: number, z: number): number => Math.max(0, Math.min(rows - 1, Math.floor((z - B.minZ) / cell))) * cols + Math.max(0, Math.min(cols - 1, Math.floor((x - B.minX) / cell)));
  const centre = (i: number) => ({ x: B.minX + ((i % cols) + 0.5) * cell, z: B.minZ + (Math.floor(i / cols) + 0.5) * cell });
  const look = (i: number): void => {
    const { x, z } = centre(i), w = waterAt(x, z);
    high![i] = w ? w.level : contHeight(x, z);
    kind[i] = w && w.depth > 1.1 ? Kind.Deep : w ? Kind.Ford : contRoadDistance(x, z) < Math.min(20, cell * 0.6) ? Kind.Road : Kind.Land;
  };
  /** The real land answers for all of it at once, in a fraction of the time that asking point by point takes. */
  const open = (): void => {
    high = new Float32Array(size); kind = new Uint8Array(size); best = new Float32Array(size);
    const { sampleGrid } = theLand();
    if (!sampleGrid || cols !== rows) return;
    const water = new Float32Array(size), road = new Float32Array(size), near = Math.min(20, cell * 0.6);
    sampleGrid(B.minX + cell / 2, B.minZ + cell / 2, cell, cols, { height: high, waterLevel: water, road });
    for (let i = 0; i < size; i++) {
      const level = water[i]!, wet = level === level;
      kind[i] = wet && level - high[i]! > 1.1 ? Kind.Deep : wet ? Kind.Ford : road[i]! < near ? Kind.Road : Kind.Land;
      if (wet) high[i] = level;
    }
  };
  return {
    cell, cols, rows, at, centre,
    walk(x, z, reach, visit) {
      if (!high) open();
      best.fill(Infinity);
      const start = at(x, z), heap = new Heap();
      best[start] = 0;
      heap.push(start, 0);
      for (let i = heap.pop(); i >= 0; i = heap.pop()) {
        const d = heap.key;
        // A shorter way was found after this one had been written down.
        if (d > best[i]!) continue;
        visit(i, d);
        if (kind[i] === Kind.Unknown) look(i);
        const c = i % cols, r = (i - c) / cols, h = high![i]!, e = EFFORT[kind[i]!]!;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const nc = c + dc, nr = r + dr;
          if ((dc === 0 && dr === 0) || nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
          const n = nr * cols + nc;
          if (best[n]! <= d) continue;
          if (kind[n] === Kind.Unknown) look(n);
          const m = (dc !== 0 && dr !== 0 ? Math.SQRT2 : 1) * cell, to = Math.fround(d + (m * climbing(Math.abs(high![n]! - h) / m) * (EFFORT[kind[n]!]! + e)) / 2);
          if (to > reach || to >= best[n]!) continue;
          best[n] = to;
          heap.push(n, to);
        }
      }
    },
    forget() { high = null; },
  };
}
/** Fine enough for a border on the map. */
export const COUNTRY_GRID = createTravelGrid(32);
/** Good enough for how far apart two places are. */
export const DISTANCE_GRID = createTravelGrid(128);

/** Smallest first. Numbers only, no garbage but the arrays. */
export class Heap {
  private readonly ids: number[] = [];
  private readonly keys: number[] = [];
  /** Key of what `pop` returned last. */
  key = 0;
  get size(): number { return this.ids.length; }
  push(id: number, key: number): void {
    const { ids, keys } = this;
    let i = ids.length;
    ids.push(id); keys.push(key);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (keys[p]! <= key) break;
      ids[i] = ids[p]!; keys[i] = keys[p]!; i = p;
    }
    ids[i] = id; keys[i] = key;
  }
  /** -1 when it is empty. */
  pop(): number {
    const { ids, keys } = this;
    if (ids.length === 0) return -1;
    const top = ids[0]!;
    this.key = keys[0]!;
    const id = ids.pop()!, key = keys.pop()!;
    const n = ids.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= n) break;
        if (c + 1 < n && keys[c + 1]! < keys[c]!) c++;
        if (keys[c]! >= key) break;
        ids[i] = ids[c]!; keys[i] = keys[c]!; i = c;
      }
      ids[i] = id; keys[i] = key;
    }
    return top;
  }
}
