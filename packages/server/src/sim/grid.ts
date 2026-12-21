import type { Entity } from './entities.ts';

/**
 * Uniform hash grid over live entities. Entities re-file only when they cross a cell edge, so a
 * crowd standing still costs nothing and radius queries touch a handful of cells.
 */
export interface EntityGrid {
  insert(e: Entity): void;
  remove(e: Entity): void;
  update(e: Entity): void;
  /** Fills `out` with entities whose CENTRE is within r. Callers own and reuse `out`. */
  query(x: number, z: number, r: number, out: Entity[]): Entity[];
}

const key = (cx: number, cz: number): number => (cx + 4096) * 8192 + (cz + 4096);

export function createEntityGrid(cellSize = 12): EntityGrid {
  const cells = new Map<number, Entity[]>();
  const keyAt = (x: number, z: number): number => key(Math.floor(x / cellSize), Math.floor(z / cellSize));

  const insert = (e: Entity): void => {
    e.cell = keyAt(e.move.x, e.move.z);
    const list = cells.get(e.cell);
    if (list) list.push(e); else cells.set(e.cell, [e]);
  };
  const remove = (e: Entity): void => {
    const list = cells.get(e.cell);
    const i = list ? list.indexOf(e) : -1;
    if (list && i >= 0) {
      // Order inside a cell is meaningless, so swap-remove. Empty lists are kept for reuse.
      list[i] = list[list.length - 1]!;
      list.pop();
    }
    e.cell = -1;
  };

  return {
    insert,
    remove,
    update(e) {
      if (e.cell === keyAt(e.move.x, e.move.z)) return;
      remove(e);
      insert(e);
    },
    query(x, z, r, out) {
      out.length = 0;
      const r2 = r * r;
      const x1 = Math.floor((x + r) / cellSize), z1 = Math.floor((z + r) / cellSize);
      for (let cx = Math.floor((x - r) / cellSize); cx <= x1; cx++) {
        for (let cz = Math.floor((z - r) / cellSize); cz <= z1; cz++) {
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
