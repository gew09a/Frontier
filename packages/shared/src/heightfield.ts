import type { Bounds } from './world.ts';

/**
 * Ground baked onto a grid. Server collision, client prediction and the terrain mesh all read the
 * same triangles: cells are split along the (0,0)-(1,1) diagonal, and a mesh must do the same.
 */
export interface Heightfield {
  readonly bounds: Bounds;
  readonly cell: number;
  /** Row-major from (minX, minZ). Baked on first use, so a zone nobody visits costs nothing. */
  grid(): { data: Float32Array; cols: number; rows: number };
  height(x: number, z: number): number;
}

export function createHeightfield(bounds: Bounds, cell: number, raw: (x: number, z: number) => number): Heightfield {
  const cols = Math.round((bounds.maxX - bounds.minX) / cell) + 1, rows = Math.round((bounds.maxZ - bounds.minZ) / cell) + 1;
  let data: Float32Array | null = null;
  const grid = () => {
    if (!data) {
      data = new Float32Array(cols * rows);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) data[r * cols + c] = raw(bounds.minX + c * cell, bounds.minZ + r * cell);
    }
    return { data, cols, rows };
  };
  return {
    bounds, cell, grid,
    height(x, z) {
      const d = data ?? grid().data;
      const gx = Math.max(0, Math.min(cols - 1.0001, (x - bounds.minX) / cell)), gz = Math.max(0, Math.min(rows - 1.0001, (z - bounds.minZ) / cell));
      const c = Math.floor(gx), r = Math.floor(gz), fx = gx - c, fz = gz - r, i = r * cols + c;
      const h00 = d[i]!, h10 = d[i + 1]!, h01 = d[i + cols]!, h11 = d[i + cols + 1]!;
      return fx >= fz ? h00 + (h10 - h00) * fx + (h11 - h10) * fz : h00 + (h11 - h01) * fx + (h01 - h00) * fz;
    },
  };
}
