import * as THREE from 'three';
import { CELL_M, LAND_HALF, offerCell, type Land, type ScatterProp } from '@frontier/shared';
import { levelsOf, type DressProp } from '../kit/biomes/index.ts';
import { formOf } from '../kit/grown/table.ts';
import { hotOf } from './banks.ts';
import type { Finesse } from './detail.ts';
import type { Labour } from './labour.ts';
import type { Models, Thing } from './models.ts';
import { footOf, leaning, lieOf } from '../lie.ts';
import { sight } from '../sight.ts';
import { cardFrom, heightFor, MODELS_M } from './planting.ts';

/**
 * Trees, rocks and the small things between them as real models, cell by cell, as far as one could
 * walk in half a minute. Beyond that woods.ts shows them as cards; both take their trees from the
 * same list and the same eye, so a tree is as much of the one as it is not of the other. They are asked for
 * before they are seen: somebody on a horse is ten metres further on by the time they are there.
 */
const DRESS_M = 90, AHEAD_M = 22;
/** Faster than any horse, m/s; so many seconds of the way are fetched beforehand then, and at most so many metres. */
const SWIFT = 14, LEAD_S = 1.3, LEAD_MOST = 200;
/** What has no card: how far it is seen. */
const LOW_M = 120;
/** Cells under way at once. */
const ROOM = 4;

interface Cell { cx: number; cz: number; trees: Thing[] | null; dress: Thing[] | null; /** Under way: nothing, trees, or trees and small things. */ asked: 0 | 1 | 2; /** Something was built or felled there: what stands is to be exchanged for what stands now. */ stale: boolean; /** Not looked at any more. */ gone: boolean; /** Seeds of what is still hot from the lava beside it. */ hot: ReadonlySet<number> | null }
export interface Cells {
  look(eye: THREE.Vector3): void;
  /** Order what is missing. True while something is. */
  order(): boolean;
  /** Plant this cell again: something was built there. */
  stir(cx: number, cz: number): void;
  /** Plant all of them again that lie there: the land has changed. */
  renew(there: (cx: number, cz: number) => boolean): void;
  readonly count: number;
  /** Whether trees within reach are still missing. */
  readonly waiting: boolean;
  dispose(): void;
}
/** Cells from the middle of the map to its edge. */
const EDGE = LAND_HALF / 64;
const keyOf = (cx: number, cz: number): number => (cx + 128) * 256 + cz + 128;

/** `trees`: what stands in a cell that is known already. `fine`: how much of it all to draw now. */
export function createCells(models: Models, land: Pick<Land, 'height' | 'sampleGrid'>, labour: Labour, trees: (cx: number, cz: number) => readonly ScatterProp[], fine: () => Pick<Finesse, 'dress' | 'trees' | 'strewn'>, /** Has nobody built there since? No fern comes up between the stones of a market place. */ free: (x: number, z: number, r: number) => boolean = () => true, /** Since when a tree has its card further out (woods.ts); Infinity while it has not. */ since: (p: ScatterProp) => number = () => -Infinity): Cells {
  const cells = new Map<number, Cell>(), queue: { c: Cell; dress: boolean; d: number }[] = [], eye = new THREE.Vector3(1e9, 0, 0);
  let under = 0, treesTo = MODELS_M + AHEAD_M, dressTo = DRESS_M + AHEAD_M / 2;
  const ground = (x: number, z: number): number => heightFor(land, x, z);

  /** On a wyvern in a hurry the usual margin is gone in the fifth part of a second: whoever flies has the trees put up as if he were a little further on already, too. */
  let lead = 0, leadX = 0, leadZ = 0;
  const reach = (cx: number, cz: number): number => (lead ? Math.min(from(cx, cz, eye.x, eye.z), from(cx, cz, leadX, leadZ)) : from(cx, cz, eye.x, eye.z));
  const from = (cx: number, cz: number, x: number, z: number): number => {
    const dx = Math.max(cx * CELL_M - x, 0, x - (cx + 1) * CELL_M), dz = Math.max(cz * CELL_M - z, 0, z - (cz + 1) * CELL_M), flat = Math.sqrt(dx * dx + dz * dz);
    if (flat > treesTo) return flat;
    const dy = Math.max(0, eye.y - 45 - heightFor(land, (cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M));
    return Math.sqrt(flat * flat + dy * dy);
  };
  /** Trees whose card is not there yet: they stay models until it is. */
  const alone = new Map<Thing, ScatterProp>();
  const clear = (list: Thing[] | null): null => { if (list) for (const t of list) { alone.delete(t); models.remove(t); } return null; };
  const plant = (c: Cell): void => {
    const out: Thing[] = [];
    for (const p of trees(c.cx, c.cz)) {
      const from = cardFrom(p), lie = lieOf(ground, p.x, p.z, footOf(p.kind, p.s));
      const card = from ? since(p) : -Infinity, hot = c.hot?.has(p.seed) ? hotOf(p.kind) : undefined, t = models.add(hot || p.kind, hot ? p.seed : formOf(p.kind, p.s, p.seed), p.x, lie.y - 0.05, p.z, p.yaw, p.s, p.s, p.s, levelsOf(p.kind, p.s)[0], from || LOW_M, 0.88 + ((p.seed >> 8) % 48) / 200, lie, leaning(lie, p.h > 5), 'tree', card);
      out.push(t); if (card === Infinity) alone.set(t, p);
    }
    c.trees = out;
  };
  const strew = (c: Cell, list: readonly DressProp[]): void => {
    const out: Thing[] = [], part = fine().dress;
    for (const [i, p] of list.entries()) if ((i * 0.618) % 1 < part) { const lie = lieOf(ground, p.x, p.z, Math.max(0.4, 0.7 * p.s)); out.push(models.add(p.kind, formOf(p.kind, p.s, p.seed), p.x, lie.y - 0.03, p.z, p.yaw, p.s, p.s, p.s, 24, 60 + 30 * Math.min(1, p.s), 0.88 + (p.seed % 48) / 200, lie, undefined, 'strewn')); }
    c.dress = out;
  };

  return {
    get count() { return cells.size; }, get waiting() { return queue.length > 0 || under > 0; },
    look(e) {
      for (const [t, p] of alone) { t.card = since(p); if (t.card !== Infinity) alone.delete(t); }
      eye.copy(e); treesTo = MODELS_M * fine().trees[1] + AHEAD_M; dressTo = DRESS_M * fine().strewn + AHEAD_M / 2;
      const speed = Math.sqrt(sight.vx ** 2 + sight.vz ** 2); lead = speed > SWIFT ? Math.min(LEAD_MOST, speed * LEAD_S) : 0; leadX = e.x + (sight.vx / (speed || 1)) * lead; leadZ = e.z + (sight.vz / (speed || 1)) * lead;
      const r = Math.ceil((treesTo + lead) / CELL_M), cx = Math.floor(e.x / CELL_M), cz = Math.floor(e.z / CELL_M);
      for (const [k, c] of cells) {
        const d = reach(c.cx, c.cz);
        if (c.dress && d > dressTo + 24) c.dress = clear(c.dress);
        if (d > treesTo + 24) { c.trees = clear(c.trees); c.gone = true; cells.delete(k); }
      }
      queue.length = 0;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        const x = cx + i, z = cz + j, d = reach(x, z);
        if (d > treesTo || x < -EDGE || z < -EDGE || x >= EDGE || z >= EDGE) continue;
        let c = cells.get(keyOf(x, z));
        if (!c) cells.set(keyOf(x, z), (c = { cx: x, cz: z, trees: null, dress: null, asked: 0, stale: false, gone: false, hot: null }));
        const dress = d < dressTo && (!c.dress || c.stale);
        if (((!c.trees || c.stale) && !c.asked) || (dress && c.asked < 2)) queue.push({ c, dress, d });
      }
      queue.sort((a, b) => b.d - a.d);
    },
    order() {
      while (queue.length && under < ROOM) {
        const { c, dress } = queue.pop()!;
        if (c.gone) continue;
        c.asked = dress ? 2 : 1; under++;
        labour.ask({ k: 'cell', cx: c.cx, cz: c.cz, dress }, (a) => {
          under--;
          if (dress || c.asked === 1) c.asked = 0;
          if (a.ground) offerCell(c.cx, c.cz, a.ground);
          if (a.hot?.length) c.hot = new Set(a.hot);
          if (c.gone) return;
          // The old ones stood until now and the new ones are there at once: nobody sees the wood blink because somebody puts up a tent in it.
          const quiet = c.stale ? models.hush(true) : null;
          if (c.stale) { c.trees = clear(c.trees); if (a.dress || !dress) c.dress = clear(c.dress); c.stale = false; }
          if (!c.trees) plant(c);
          if (a.dress && !c.dress) strew(c, a.dress.filter((p) => free(p.x, p.z, 0.3)));
          if (quiet !== null) models.hush(quiet);
        });
      }
      return queue.length > 0 || under > 0;
    },
    stir(cx, cz) { const c = cells.get(keyOf(cx, cz)); if (!c) return; c.stale = true; queue.push({ c, dress: c.dress !== null, d: 0 }); },
    renew(there) { for (const k of cells.keys()) { const cx = Math.floor(k / 256) - 128, cz = (k % 256) - 128; if (there(cx, cz)) this.stir(cx, cz); } },
    dispose() { for (const c of cells.values()) { clear(c.trees); clear(c.dress); } cells.clear(); queue.length = 0; },
  };
}
