import { NODES, NODE_EDGES, NODE_IDS, type NodeId } from '../data/nodes.ts';
import { mulberry32 } from '../rng.ts';
import type { Bounds } from '../world.ts';

/** Ground shape of the 9-node world. Server collision, client prediction and the terrain mesh all sample this. */
export const FRONTIER_BOUNDS: Bounds = { minX: -205, maxX: 205, minZ: -325, maxZ: 275 };
/** Grid spacing of the baked heightfield. The terrain mesh must use the same grid and diagonal. */
export const HEIGHT_CELL = 2.5;

export interface Road { a: NodeId; b: NodeId; points: { x: number; z: number }[] }

/** Roads bend a little so they read as travelled ground, not graph edges. Same bend on every machine. */
export const ROADS: readonly Road[] = NODE_EDGES.map(([a, b], i) => {
  const A = NODES[a], B = NODES[b];
  const rng = mulberry32(9001 + i * 77);
  const dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz);
  const nx = -dz / len, nz = dx / len;
  const bend = (rng() - 0.5) * 0.22 * len, twist = (rng() - 0.5) * 0.1 * len;
  const points = [];
  const steps = Math.max(6, Math.round(len / 9));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const off = Math.sin(t * Math.PI) * bend + Math.sin(t * Math.PI * 2) * twist;
    points.push({ x: A.x + dx * t + nx * off, z: A.z + dz * t + nz * off });
  }
  return { a, b, points };
});

const segments = ROADS.flatMap((r) => r.points.slice(1).map((p, i) => ({ ax: r.points[i]!.x, az: r.points[i]!.z, bx: p.x, bz: p.z })));

/** Metres to the nearest road centre line. O(segments): use for baking and placement, not per frame. */
export function roadDistance(x: number, z: number): number {
  let best = Infinity;
  for (const s of segments) {
    const dx = s.bx - s.ax, dz = s.bz - s.az;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz)));
    const d = (x - s.ax - dx * t) ** 2 + (z - s.az - dz * t) ** 2;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function hills(x: number, z: number): number {
  return Math.sin(x * 0.021 + 1.7) * Math.cos(z * 0.024 - 0.6) * 2.6
    + Math.sin(x * 0.047 - z * 0.031 + 0.4) * 1.3
    + Math.sin(x * 0.11 + 2.1) * Math.sin(z * 0.097 + 0.8) * 0.45;
}

const nodeBase = new Map(NODE_IDS.map((id) => [id, hills(NODES[id].x, NODES[id].z) * 0.6 + (id === 'cinder_throne' ? 3 : 0.6)]));

/** Exact terrain function. Prefer frontierHeight (baked) at runtime. */
function rawHeight(x: number, z: number): number {
  let h = hills(x, z);
  const road = roadDistance(x, z);
  h = h * (0.55 + 0.45 * smooth(2, 14, road)) - 0.25 * (1 - smooth(1.5, 5, road));
  for (const id of NODE_IDS) {
    const n = NODES[id];
    const d = Math.hypot(x - n.x, z - n.z);
    if (d > n.radius + 18) continue;
    const k = 1 - smooth(n.radius + 2, n.radius + 18, d);
    h += (nodeBase.get(id)! - h) * k;
  }
  return h;
}

const cols = Math.round((FRONTIER_BOUNDS.maxX - FRONTIER_BOUNDS.minX) / HEIGHT_CELL) + 1;
const rows = Math.round((FRONTIER_BOUNDS.maxZ - FRONTIER_BOUNDS.minZ) / HEIGHT_CELL) + 1;
let baked: Float32Array | null = null;

/** The baked grid, row-major from (minX, minZ). Built on first use: the sandbox never pays for it. */
export function heightGrid(): { data: Float32Array; cols: number; rows: number } {
  if (!baked) {
    baked = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) baked[r * cols + c] = rawHeight(FRONTIER_BOUNDS.minX + c * HEIGHT_CELL, FRONTIER_BOUNDS.minZ + r * HEIGHT_CELL);
  }
  return { data: baked, cols, rows };
}

/** Height on the rendered triangle under (x, z): cells split along the (0,0)-(1,1) diagonal. */
export function frontierHeight(x: number, z: number): number {
  const { data } = heightGrid();
  const gx = Math.max(0, Math.min(cols - 1.0001, (x - FRONTIER_BOUNDS.minX) / HEIGHT_CELL));
  const gz = Math.max(0, Math.min(rows - 1.0001, (z - FRONTIER_BOUNDS.minZ) / HEIGHT_CELL));
  const c = Math.floor(gx), r = Math.floor(gz), fx = gx - c, fz = gz - r;
  const i = r * cols + c;
  const h00 = data[i]!, h10 = data[i + 1]!, h01 = data[i + cols]!, h11 = data[i + cols + 1]!;
  return fx >= fz ? h00 + (h10 - h00) * fx + (h11 - h10) * fz : h00 + (h11 - h01) * fx + (h01 - h00) * fz;
}

/** 0 = living green south, 1 = scorched ash. Shared so footsteps, scatter and ground colour agree. */
export function ashAt(x: number, z: number): number {
  const wobble = Math.sin(x * 0.045 + 0.9) * 14 + Math.sin(x * 0.013 - z * 0.02) * 12;
  return 1 - smooth(-95, 5, z + wobble);
}
