import { AT_HOME } from '@frontier/shared';
import type { Entity } from './entities.ts';

/**
 * Uniform hash grid over live entities. Entities re-file only when they cross a cell edge, so a
 * crowd standing still costs nothing and radius queries touch a handful of cells.
 *
 * In a land the cells are wide, because entities are thin on the ground there. A battle is not: three hundred stand in one of them, and each asks
 * who is at his elbow. So everybody is filed a second time in small cells, and whoever asks for a few metres where it is crowded is answered from those.
 */
export interface EntityGrid {
  insert(e: Entity): void;
  remove(e: Entity): void;
  update(e: Entity): void;
  /** Fills `out` with entities whose CENTRE is within r. Callers own and reuse `out`. */
  query(x: number, z: number, r: number, out: Entity[]): Entity[];
}

/** Metres of a small cell; up to how far a question is one of elbows; so many in the wide cells it would have to go through make a crowd. */
const FINE_M = 4, SHORT_M = 8;
/** In the Aldermark a full market is no crowd yet: there everything is found in the order in which it always was. */
const CROWDED = AT_HOME ? 160 : 48;
/** Filed where they were after the last step; within one nobody gets further than this. */
const STRAY_M = 1;
const key = (cx: number, cz: number): number => (cx + 4096) * 8192 + (cz + 4096), fineKey = (cx: number, cz: number): number => (cx + 32_768) * 65_536 + (cz + 32_768);

export function createEntityGrid(cellSize = 12): EntityGrid {
  const cells = new Map<number, Entity[]>(), fine = cellSize > FINE_M * 4 ? new Map<number, Entity[]>() : null;
  const keyAt = (x: number, z: number): number => key(Math.floor(x / cellSize), Math.floor(z / cellSize)), fineAt = (x: number, z: number): number => fineKey(Math.floor(x / FINE_M), Math.floor(z / FINE_M));

  const file = (all: Map<number, Entity[]>, k: number, e: Entity): void => { const list = all.get(k); if (list) list.push(e); else all.set(k, [e]); };
  /** Order inside a cell is meaningless, so swap-remove. Empty lists are kept for reuse. */
  const strike = (list: Entity[] | undefined, e: Entity): void => { const i = list ? list.indexOf(e) : -1; if (list && i >= 0) { list[i] = list[list.length - 1]!; list.pop(); } };
  const insert = (e: Entity): void => {
    e.cell = keyAt(e.move.x, e.move.z);
    file(cells, e.cell, e);
    if (fine) { e.nook = fineAt(e.move.x, e.move.z); file(fine, e.nook, e); }
  };
  /** Whoever wanders over a whole land leaves small cells behind by the thousand: empty ones go. */
  const leaveNook = (e: Entity): void => { const list = fine!.get(e.nook); strike(list, e); if (list?.length === 0) fine!.delete(e.nook); };
  const remove = (e: Entity): void => {
    strike(cells.get(e.cell), e);
    e.cell = -1;
    if (fine) { leaveNook(e); e.nook = -1; }
  };

  const near = (x: number, z: number, r: number, out: Entity[]): Entity[] => {
    const r2 = r * r, w = r + STRAY_M, x1 = Math.floor((x + w) / FINE_M), z0 = Math.floor((z - w) / FINE_M), z1 = Math.floor((z + w) / FINE_M);
    for (let cx = Math.floor((x - w) / FINE_M); cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const list = fine!.get(fineKey(cx, cz));
      if (list) for (const e of list) { const dx = e.move.x - x, dz = e.move.z - z; if (dx * dx + dz * dz <= r2) out.push(e); }
    }
    return out;
  };

  return {
    insert,
    remove,
    update(e) {
      if (fine) { const k = fineAt(e.move.x, e.move.z); if (e.nook !== k) { leaveNook(e); e.nook = k; file(fine, k, e); } }
      const c = keyAt(e.move.x, e.move.z);
      if (e.cell === c) return;
      strike(cells.get(e.cell), e);
      e.cell = c;
      file(cells, c, e);
    },
    query(x, z, r, out) {
      out.length = 0;
      const r2 = r * r;
      const x0 = Math.floor((x - r) / cellSize), z0 = Math.floor((z - r) / cellSize), x1 = Math.floor((x + r) / cellSize), z1 = Math.floor((z + r) / cellSize);
      if (fine && r <= SHORT_M) {
        let many = 0;
        for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) many += cells.get(key(cx, cz))?.length ?? 0;
        if (many > CROWDED) return near(x, z, r, out);
      }
      for (let cx = x0; cx <= x1; cx++) {
        for (let cz = z0; cz <= z1; cz++) {
          const list = cells.get(key(cx, cz));
          if (!list) continue;
          for (const e of list) {
            const dx = e.move.x - x, dz = e.move.z - z;
            if (dx * dx + dz * dz <= r2) out.push(e);
          }
        }
      }
      return out;
    },
  };
}
