import type { Plume } from '../kit/structures.ts';
import type { Item } from './batch.ts';

/** Smoke over something that is no building: a tent somebody has set on fire, a beacon that is lit. Whoever has some puts a column up and takes it down again; the scenery gives it to whoever draws smoke (puffs.ts). */
const list: Item[] = [];
let told = 0;
export const columns = {
  list: list as readonly Item[],
  /** Goes up whenever there is one more or one fewer. */ get version(): number { return told; },
  add(x: number, y: number, z: number, plume: Plume): Item { const it: Item = { id: -1, near: 0, far: 0, x, y, z, yaw: 0, sx: 1, sy: 1, sz: 1, gx: 0, gz: 0, lx: 0, lz: 0, lod: 0, hide: 0, plume, key: 'column', harm: 0, quiet: false }; list.push(it); told++; return it; },
  remove(it: Item): void { const i = list.indexOf(it); if (i >= 0) { list.splice(i, 1); told++; } },
};
