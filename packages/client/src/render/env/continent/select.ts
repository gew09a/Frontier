import { LEVELS, NODES, ORIGIN, across, cellOf, nodeId, sizeOf } from './grid.ts';

/**
 * Which chunks to draw from where the eye is: small ones near, large ones far. A chunk is only
 * split when all four of its parts are there, so there is never a hole, only for a moment a coarser
 * piece of ground. Pure arithmetic over plain arrays; nothing is allocated after the start.
 */
export interface Selection {
  /** Chunks to draw, `drawn[0 .. count)`. */
  readonly drawn: Int32Array;
  readonly count: number;
  /** What is missing for the wanted view, most urgent first. */
  readonly wanted: Int32Array;
  readonly wantedCount: number;
  /** Which run touched a chunk last: whatever is old may go. */
  readonly touched: Uint32Array;
  readonly run: number;
  /** Somebody has built this one: heights between lo and hi. */
  built(id: number, lo: number, hi: number): void;
  gone(id: number): void;
  isBuilt(id: number): boolean;
  /** Metres from the eye of the last run to a chunk. */
  distance(id: number): number;
  update(x: number, y: number, z: number): void;
}

/** How many squares away one level ends and the next begins. Larger is finer. The shader's morph ends at the same distance. */
export const reachOf = (level: number, detail: number): number => cellOf(level) * detail;
/** Below this a chunk would too often lie beside one two levels coarser, and the skirts would have to hide more than they can. */
export const LEAST_DETAIL = 64;

const MOST = 1024;

/** `most`: nobody sees further than this, metres; what lies beyond is neither split nor asked for. */
export function createSelection(detail: () => number, most = Infinity): Selection {
  const lo = new Float32Array(NODES), hi = new Float32Array(NODES), there = new Uint8Array(NODES), touched = new Uint32Array(NODES), far = new Float32Array(NODES);
  const drawn = new Int32Array(MOST), wanted = new Int32Array(MOST), urgency = new Float32Array(MOST);
  let count = 0, missing = 0, run = 0, ex = 0, ey = 0, ez = 0, reach = 0;

  const want = (id: number, level: number, d: number): void => {
    // Coarse before fine: they are what one sees until the rest is there. Then near before far.
    const u = (LEVELS - level) * 1e5 + d;
    if (missing === MOST) return;
    let i = missing++;
    while (i > 0 && urgency[i - 1]! > u) { urgency[i] = urgency[i - 1]!; wanted[i] = wanted[i - 1]!; i--; }
    urgency[i] = u; wanted[i] = id;
  };

  const measure = (level: number, i: number, j: number, y0: number, y1: number): number => {
    const s = sizeOf(level), x0 = ORIGIN + i * s, z0 = ORIGIN + j * s;
    const dx = Math.max(x0 - ex, 0, ex - x0 - s), dy = Math.max(y0 - ey, 0, ey - y1), dz = Math.max(z0 - ez, 0, ez - z0 - s);
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  };

  const visit = (level: number, i: number, j: number, id: number): void => {
    if (far[id]! > most) return;
    if (level > 0 && far[id]! < reachOf(level - 1, reach)) {
      let whole = true;
      const y0 = lo[id]!, y1 = hi[id]!;
      for (let k = 0; k < 4; k++) {
        const ci = i * 2 + (k & 1), cj = j * 2 + (k >> 1), c = nodeId(level - 1, ci, cj);
        touched[c] = run;
        // Not built yet: it cannot be much higher or lower than what it is a part of.
        far[c] = there[c] ? measure(level - 1, ci, cj, lo[c]!, hi[c]!) : measure(level - 1, ci, cj, y0, y1);
        if (!there[c] && far[c]! <= most) { whole = false; want(c, level - 1, far[c]!); }
      }
      if (whole) { for (let k = 0; k < 4; k++) { const ci = i * 2 + (k & 1), cj = j * 2 + (k >> 1); visit(level - 1, ci, cj, nodeId(level - 1, ci, cj)); } return; }
    }
    if (count < MOST) drawn[count++] = id;
  };

  return {
    drawn, wanted, touched,
    get count() { return count; }, get wantedCount() { return missing; }, get run() { return run; },
    built(id, y0, y1) { there[id] = 1; lo[id] = y0; hi[id] = y1; },
    gone(id) { there[id] = 0; },
    isBuilt: (id) => there[id] === 1,
    distance: (id) => far[id]!,
    update(x, y, z) {
      ex = x; ey = y; ez = z; count = missing = 0; run++; reach = Math.max(LEAST_DETAIL, detail());
      const top = LEVELS - 1, n = across(top);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const id = nodeId(top, i, j);
        touched[id] = run; far[id] = measure(top, i, j, lo[id]!, hi[id]!);
        if (there[id]) visit(top, i, j, id); else if (far[id]! <= most) want(id, top, 0);
      }
    },
  };
}
