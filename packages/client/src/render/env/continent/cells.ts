import * as THREE from 'three';
import { CELL_M, type GrowthLand, type ScatterProp } from '@frontier/shared';
import { dressCell } from '../kit/biomes/index.ts';
import type { Models, Thing } from './models.ts';
import { cardFrom } from './woods.ts';

/**
 * Trees, rocks and the small things between them as real models, cell by cell, as far as one could
 * walk in half a minute. Beyond that woods.ts shows them as cards; both take their trees from the
 * same list, so a tree is always either one or the other.
 */
const TREES_M = 158, DRESS_M = 92;
/** What has no card: how far it is seen. */
const LOW_M = 120;

interface Cell { cx: number; cz: number; trees: Thing[] | null; dress: Thing[] | null }
export interface Cells {
  look(eye: THREE.Vector3): void;
  work(until: number): boolean;
  /** Plant this cell again: something was built there. */
  stir(cx: number, cz: number): void;
  readonly count: number;
  dispose(): void;
}
const keyOf = (cx: number, cz: number): number => (cx + 128) * 256 + cz + 128;

export function createCells(models: Models, land: GrowthLand, trees: (cx: number, cz: number) => readonly ScatterProp[], share: () => number): Cells {
  const cells = new Map<number, Cell>(), queue: { c: Cell; dress: boolean; d: number }[] = [], eye = new THREE.Vector3(1e9, 0, 0);

  const reach = (cx: number, cz: number): number => {
    const dx = Math.max(cx * CELL_M - eye.x, 0, eye.x - (cx + 1) * CELL_M), dz = Math.max(cz * CELL_M - eye.z, 0, eye.z - (cz + 1) * CELL_M), flat = Math.sqrt(dx * dx + dz * dz);
    if (flat > TREES_M) return flat;
    const dy = Math.max(0, eye.y - 45 - land.height((cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M));
    return Math.sqrt(flat * flat + dy * dy);
  };
  const clear = (list: Thing[] | null): null => { if (list) for (const t of list) models.remove(t); return null; };
  const plant = (c: Cell): void => {
    const out: Thing[] = [];
    for (const p of trees(c.cx, c.cz)) {
      const from = cardFrom(p), big = p.h > 17;
      // In a wood trees may turn into silhouettes sooner than one that stands alone; low things are few triangles anyway.
      out.push(models.add(p.kind, p.seed, p.x, land.height(p.x, p.z) - 0.05, p.z, p.yaw, p.s, p.s, p.s, big ? 40 : 30, from || LOW_M, 0.88 + ((p.seed >> 8) % 48) / 200));
    }
    c.trees = out;
  };
  const strew = (c: Cell): void => {
    const out: Thing[] = [];
    for (const p of dressCell(land, c.cx, c.cz, trees(c.cx, c.cz), share())) out.push(models.add(p.kind, p.seed, p.x, land.height(p.x, p.z) - 0.03, p.z, p.yaw, p.s, p.s, p.s, 24, 60 + 30 * Math.min(1, p.s), 0.88 + (p.seed % 48) / 200));
    c.dress = out;
  };

  return {
    get count() { return cells.size; },
    look(e) {
      eye.copy(e);
      const r = Math.ceil(TREES_M / CELL_M), cx = Math.floor(e.x / CELL_M), cz = Math.floor(e.z / CELL_M);
      for (const [k, c] of cells) {
        const d = reach(c.cx, c.cz);
        if (c.dress && d > DRESS_M + 24) c.dress = clear(c.dress);
        if (d > TREES_M + 24) { c.trees = clear(c.trees); cells.delete(k); }
      }
      queue.length = 0;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        const x = cx + i, z = cz + j, d = reach(x, z);
        if (d > TREES_M || x < -80 || z < -80 || x >= 80 || z >= 80) continue;
        let c = cells.get(keyOf(x, z));
        if (!c) cells.set(keyOf(x, z), (c = { cx: x, cz: z, trees: null, dress: null }));
        if (!c.trees) queue.push({ c, dress: false, d }); if (!c.dress && d < DRESS_M) queue.push({ c, dress: true, d: d + 40 });
      }
      queue.sort((a, b) => b.d - a.d);
    },
    work(until) {
      while (queue.length) {
        const { c, dress } = queue.pop()!;
        if (dress) strew(c); else plant(c);
        if (performance.now() > until) return queue.length > 0;
      }
      return false;
    },
    stir(cx, cz) { const c = cells.get(keyOf(cx, cz)); if (!c) return; c.trees = clear(c.trees); c.dress = clear(c.dress); queue.push({ c, dress: true, d: 0 }, { c, dress: false, d: 0 }); },
    dispose() { for (const c of cells.values()) { clear(c.trees); clear(c.dress); } cells.clear(); queue.length = 0; },
  };
}
