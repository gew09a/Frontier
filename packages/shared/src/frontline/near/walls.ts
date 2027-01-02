import { biomeAt, contHeight, contRoadDistance, waterAt } from '../../continent/index.ts';
import { CELL_M } from '../../continent/api.ts';
import type { Structure } from '../../frontier/layout.ts';

/**
 * The walls of loose stone on the sheep hills of the Western Cape: from corner to corner of pastures that were laid out by foot and not by rule, over the backs and down into the dales, with a gap for the flock in each and here and there
 * a piece that has come down. Worked out cell by cell from the ground, the same every time, so nothing of it has to be sent (install.ts puts them up for both sides).
 */
const LONG = 150, WIDE = 100, TURN = 0.42, PIECE = 3.9, C = Math.cos(TURN), S = Math.sin(TURN);
const dice = (i: number, j: number, k: number): number => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const corner = (i: number, j: number): readonly [number, number] => { const u = (i + 0.36 * (dice(i, j, 1) - 0.5) * 2) * LONG, v = (j + 0.34 * (dice(i, j, 2) - 0.5) * 2) * WIDE; return [u * C - v * S, u * S + v * C]; };
/** Where there are pastures at all: some hillsides belong to nobody. */
const farmed = (i: number, j: number): boolean => dice(Math.floor(i / 3), Math.floor(j / 4), 7) < 0.66;

export function nearWalls(cx: number, cz: number): Structure[] {
  const out: Structure[] = [], x0 = cx * CELL_M, z0 = cz * CELL_M, mx = x0 + CELL_M / 2, mz = z0 + CELL_M / 2, iu = Math.round((mx * C + mz * S) / LONG), jv = Math.round((mz * C - mx * S) / WIDE);
  for (let i = iu - 2; i <= iu + 2; i++) for (let j = jv - 2; j <= jv + 2; j++) for (const [di, dj, k, share] of [[1, 0, 3, 0.72], [0, 1, 4, 0.6]] as const) {
    if (!farmed(i, j) || dice(i, j, k) > share) continue;
    const [ax, az] = corner(i, j), [bx, bz] = corner(i + di, j + dj), l = Math.hypot(bx - ax, bz - az), n = Math.round(l / PIECE), nx = -(bz - az) / l, nz = (bx - ax) / l, bow = (dice(i, j, k + 10) - 0.5) * 22, gap = Math.floor((0.2 + 0.6 * dice(i, j, k + 20)) * n);
    const at = (t: number): readonly [number, number] => { const b = bow * 4 * t * (1 - t) + 1.4 * Math.sin(t * l * 0.09 + i); return [ax + (bx - ax) * t + nx * b, az + (bz - az) * t + nz * b]; };
    for (let q = 0; q < n; q++) {
      if (q === gap || dice(i * 131 + q, j, k + 30) < 0.05) continue;
      const [px, pz] = at(q / n), [rx, rz] = at((q + 1) / n), x = (px + rx) / 2, z = (pz + rz) / 2; if (x < x0 || x >= x0 + CELL_M || z < z0 || z >= z0 + CELL_M) continue;
      const y = contHeight(x, z); if (y < 4 || biomeAt(x, z) !== 'sheepdown' || contRoadDistance(x, z) < 4 || Math.abs(contHeight(px, pz) - contHeight(rx, rz)) > 1.9 || Math.hypot(contHeight(x + 3, z) - contHeight(x - 3, z), contHeight(x, z + 3) - contHeight(x, z - 3)) > 3.6 || waterAt(x, z)) continue;
      out.push({ kind: 'low_wall', x, z, yaw: Math.atan2(-(rz - pz), rx - px), s: 1, seed: Math.floor(dice(q, i, j) * 1e6) });
    }
  }
  return out;
}
