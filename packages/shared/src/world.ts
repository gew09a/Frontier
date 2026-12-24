import type { WaterAt } from './continent/api.ts';

/** Static geometry both sides collide against, plus the terrain height function. */

/** A piece of something larger: where that has its middle. What stands in the way of an eye opens as a whole. */
export type Whole = readonly [x: number, z: number];
export type Collider =
  | { k: 'circle'; x: number; z: number; r: number; /** Height; low props do not block line of sight. */ h: number; tag?: string; whole?: Whole }
  | { k: 'box'; x: number; z: number; hx: number; hz: number; yaw: number; h: number; tag?: string; whole?: Whole };

export interface Bounds { minX: number; maxX: number; minZ: number; maxZ: number }

export interface CollisionWorld {
  bounds: Bounds;
  /** Colliders that could touch a circle at (x, z) with radius r. */
  query(x: number, z: number, r: number): readonly Collider[];
  height(x: number, z: number): number;
  /** Steepest rise over run a person can walk up. Where it is set, cliffs stop feet and hills stop sight. */
  readonly climb?: number;
  /** See ZoneDef.storey. */
  readonly storey?: number;
  /** Rivers, lakes, the sea, lava. Left out: a world without any. */
  water?(x: number, z: number): WaterAt | null;
}

/** A collision world whose geometry can change while it is in use. */
export interface MutableCollisionWorld extends CollisionWorld {
  /**
   * Replace part of the geometry: `remove` must be the very objects added earlier. Costs only the
   * cells involved. New colliders go to the end of their cells, so replacing one node's buildings
   * gives the same order, and therefore bit-identical collisions, as building everything anew.
   */
  swap(remove: readonly Collider[], add: readonly Collider[]): void;
}

const CELL = 8;

/** Uniform-grid collider index. */
export function createCollisionWorld(bounds: Bounds, colliders: readonly Collider[], height: (x: number, z: number) => number, climb?: number, storey?: number): MutableCollisionWorld {
  const cells = new Map<number, Collider[]>();
  const key = (cx: number, cz: number) => (cx + 4096) * 8192 + (cz + 4096);
  const eachCell = (c: Collider, visit: (k: number) => void) => {
    const ext = c.k === 'circle' ? c.r : Math.hypot(c.hx, c.hz);
    // Pad by the largest query radius we use so a single-cell lookup is enough.
    const pad = ext + 2.5;
    for (let cx = Math.floor((c.x - pad) / CELL); cx <= Math.floor((c.x + pad) / CELL); cx++) {
      for (let cz = Math.floor((c.z - pad) / CELL); cz <= Math.floor((c.z + pad) / CELL); cz++) visit(key(cx, cz));
    }
  };
  const add = (list: readonly Collider[]) => {
    for (const c of list) eachCell(c, (k) => { const cell = cells.get(k); if (cell) cell.push(c); else cells.set(k, [c]); });
  };
  add(colliders);
  const none: Collider[] = [];
  return {
    bounds,
    height,
    ...(climb === undefined ? {} : { climb }),
    ...(storey === undefined ? {} : { storey }),
    query: (x, z) => cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? none,
    swap(remove, fresh) {
      const gone = new Set(remove);
      const touched = new Set<number>();
      for (const c of remove) eachCell(c, (k) => touched.add(k));
      for (const k of touched) cells.set(k, cells.get(k)?.filter((c) => !gone.has(c)) ?? []);
      add(fresh);
    },
  };
}

const out = { x: 0, z: 0 };

/** Push a circle out of everything it overlaps. `feet`: things that end below this height are passed over. Returns a shared object; copy the values out. */
export function resolveCollisions(world: CollisionWorld, x: number, z: number, r: number, feet = -Infinity): { x: number; z: number } {
  const b = world.bounds;
  for (let pass = 0; pass < 2; pass++) {
    for (const c of world.query(x, z, r)) {
      if (c.k === 'circle') {
        const dx = x - c.x, dz = z - c.z;
        const min = r + c.r;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min || (feet !== -Infinity && world.height(c.x, c.z) + c.h <= feet)) continue;
        const d = Math.sqrt(d2);
        if (d < 1e-6) { x = c.x + min; continue; }
        x = c.x + (dx / d) * min;
        z = c.z + (dz / d) * min;
      } else {
        const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
        const dx = x - c.x, dz = z - c.z;
        const lx = dx * co - dz * s;
        const lz = dx * s + dz * co;
        const qx = Math.max(-c.hx, Math.min(c.hx, lx));
        const qz = Math.max(-c.hz, Math.min(c.hz, lz));
        let nx = lx - qx, nz = lz - qz;
        const d2 = nx * nx + nz * nz;
        if (d2 >= r * r || (feet !== -Infinity && world.height(c.x, c.z) + c.h <= feet)) continue;
        let px: number, pz: number;
        if (d2 > 1e-9) {
          const d = Math.sqrt(d2);
          nx /= d; nz /= d;
          px = qx + nx * r; pz = qz + nz * r;
        } else {
          // Centre is inside the box: leave by the nearest face.
          const ox = c.hx - Math.abs(lx), oz = c.hz - Math.abs(lz);
          if (ox < oz) { px = Math.sign(lx || 1) * (c.hx + r); pz = lz; }
          else { px = lx; pz = Math.sign(lz || 1) * (c.hz + r); }
        }
        x = c.x + px * co + pz * s;
        z = c.z - px * s + pz * co;
      }
    }
  }
  out.x = Math.max(b.minX + r, Math.min(b.maxX - r, x));
  out.z = Math.max(b.minZ + r, Math.min(b.maxZ - r, z));
  return out;
}

/** Eyes of whoever looks, and the chest they look at. A crest has to rise this far over the line between them to hide anything. */
const EYES = 1.75, CHEST = 1.3, CREST = 0.3;
/** Does the land itself stand between two people? */
function hillBetween(world: CollisionWorld, ax: number, az: number, bx: number, bz: number, len: number): boolean {
  const ya = world.height(ax, az) + EYES, yb = world.height(bx, bz) + CHEST, n = Math.ceil(len / 1.2);
  for (let i = 1; i < n; i++) { const t = i / n; if (world.height(ax + (bx - ax) * t, az + (bz - az) * t) > ya + (yb - ya) * t + CREST) return true; }
  return false;
}

/** True when a tall collider, or a hill in country that has them, sits between two points. Low props never block. */
export function lineOfSightBlocked(world: CollisionWorld, ax: number, az: number, bx: number, bz: number): boolean {
  const dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz);
  if (len < 0.01) return false;
  if (world.storey !== undefined && Math.abs(world.height(ax, az) - world.height(bx, bz)) > world.storey) return true;
  if (world.climb !== undefined && hillBetween(world, ax, az, bx, bz, len)) return true;
  const steps = Math.ceil(len / 0.4);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = ax + dx * t, z = az + dz * t;
    for (const c of world.query(x, z, 0)) {
      if (c.h < 1.6) continue;
      if (c.k === 'circle') {
        if ((x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) return true;
      } else {
        const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
        const lx = (x - c.x) * co - (z - c.z) * s;
        const lz = (x - c.x) * s + (z - c.z) * co;
        if (Math.abs(lx) < c.hx && Math.abs(lz) < c.hz) return true;
      }
    }
  }
  return false;
}
