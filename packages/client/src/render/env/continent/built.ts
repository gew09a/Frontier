import * as THREE from 'three';
import { CELL_M, FOOTPRINTS, type StructureKind } from '@frontier/shared';
import { TOWN_FOOTPRINTS } from '@frontier/shared/town';
import { smoothstep } from '../noise.ts';
import { KIT, structureScale, type KitId } from '../kit/structures.ts';
import { structureFeed, type Built } from './feed.ts';
import type { HomesView } from './homes.ts';
import { lieOfThing } from '../lie.ts';
import type { Models, Thing } from './models.ts';

/**
 * Houses, walls, tents and everything else people put somewhere, standing where the sources say. When
 * a list changes while one looks, new things rise out of the ground one after the other and old ones
 * topple and sink; when one comes from afar everything simply stands there.
 */
/** Gone from view long before the skyline is, and drawn in full only close by. */
const SMALL: ReadonlySet<string> = new Set(['topiary', 'rosette_post', 'straw_ewe', 'basket_heap', 'osier_rack', 'grave_light', 'harvest_wagon', 'ogre_table', 'old_stone', 'skull_gate', 'hung_flock', 'coal_sacks', 'stone_sled', 'drying_sail', 'campfire', 'tent', 'well', 'field', 'market', 'banner', 'statue', 'rubble', 'ruin_wall', 'ember_brazier', 'war_banner', 'bone_totem', 'cage', 'fountain', 'cart', 'haystack', 'scarecrow', 'fence', 'pelt_rack', 'log_pile', 'dock', 'rowboat', 'fish_rack', 'scaffold', 'ore_cart', 'burrow_hut', 'web_wall', 'bandit_tent', 'barricade', 'loot_pile', 'iron_fence', 'angel_statue', 'thorn_wall', 'hedge', 'lamp_post', 'signpost', 'garden', 'steps', 'low_wall', 'alley_arch', 'yard_gate', 'tree_ring', 'tavern_table', 'boat', 'crane', 'worksite', 'f_wagon', 'f_ribs', 'f_raft', 'f_shrine', 'f_idol', 'f_asking', 'f_mound', 'f_bones', 'f_ribbons', 'f_hive', 'f_carved', 'f_cairn', 'f_bell', 'f_nest', 'f_notice']);
const TINY: ReadonlySet<string> = new Set([...Object.keys(TOWN_FOOTPRINTS), 'training_dummy', 'archery_butt', 'weapon_rack', 'notice_board', 'barrels', 'crates', 'flower_bed', 'candle_cluster', 'cocoon', 'bone_pile', 'gravestone', 'bench', 'f_spill', 'f_cloak', 'f_trapdoor', 'f_strongbox', 'f_dugout', 'f_lookout', 'f_page', 'f_grave', 'f_bottle', 'f_basin', 'f_snare', 'f_herb', 'f_ore', 'f_fruit', 'f_rod', 'f_goat', 'f_dice']);
/** Tall and thin: what it is there for is to be seen from afar. */
const FLAGS: ReadonlySet<string> = new Set(['f_pennant']), FLAG_M = 420;
/** Seen as a town from the back of a griffon. */
const FAR_M = 1700, BIG_M = 1650, PLAIN_M = 1000, SMALL_M = 210, TINY_M = 115;

interface Standing { b: Built; t: Thing }
interface Cell { cx: number; cz: number; things: Map<string, Standing> }
interface Anim { t: Thing; k: number; dur: number; up: boolean; dusted: boolean; w: number; h: number; tilt: number }

export interface BuiltView {
  look(eye: THREE.Vector3): void;
  /** True while something is still to be asked for. */
  work(until: number): boolean;
  /** Whether anybody still has to be asked about ground nearer than this. */
  wants(within: number): boolean;
  /** Rising and falling. Call every frame. */
  update(dt: number): void;
  /** What smokes, and what shines at night. */
  readonly standing: ReadonlySet<Thing>;
  /** Changes whenever something was put up or taken away. */
  readonly version: number;
  onDust: ((x: number, y: number, z: number, size: number) => void) | null;
  /** Trees around here have to be looked at again. */
  onClear: ((cx: number, cz: number) => void) | null;
  /** The ground people have beaten has changed. */
  onYards: (() => void) | null;
  /** May something grow here, for all anybody has built since we came? */
  free(x: number, z: number, r: number): boolean;
  dispose(): void;
}
const keyOf = (cx: number, cz: number): number => (cx + 128) * 256 + cz + 128;
/** Overshoots by about 12% and settles. */
const pop = (x: number): number => { const y = x - 1; return 1 + 2.9 * y * y * y + 1.9 * y * y; };
const nameOf = (b: Built): string => `${b.look ?? b.kind}:${b.seed}:${b.x.toFixed(2)}:${b.z.toFixed(2)}`;

export function createBuiltView(models: Models, height: (x: number, z: number) => number, homes: HomesView | null = null): BuiltView {
  const cells = new Map<number, Cell>(), queue: number[] = [], anims: Anim[] = [], standing = new Set<Thing>(), scale = { x: 1, y: 1, z: 1 }, at = new THREE.Vector3(1e9, 0, 0);
  let version = 0, trodden = structureFeed.trodden;

  /** The lowest ground under it: on a slope nothing may hang in the air. */
  const footing = (b: Built, w: number): number => { let y = height(b.x, b.z); if (w > 1.5) for (let i = 0; i < 4; i++) y = Math.min(y, height(b.x + Math.sin(i * 1.571 + b.yaw) * w * 0.7, b.z + Math.cos(i * 1.571 + b.yaw) * w * 0.7) + 0.35); return y + (b.lift ?? 0); };
  const size = (b: Built): { w: number; h: number } => { const f = FOOTPRINTS[b.kind as StructureKind]; return !f || f.k === 'none' ? { w: 2.5, h: 1 } : { w: (f.k === 'circle' ? f.r : Math.max(f.hx, f.hz)) * b.s, h: f.h }; };
  const put = (b: Built): Thing => {
    const kind = (b.look ?? b.kind) as KitId, { w, h } = size(b);
    structureScale(b, scale);
    const [lod, hide] = FLAGS.has(b.kind) ? [70, FLAG_M] : TINY.has(b.kind) ? [28, TINY_M] : SMALL.has(b.kind) ? [40, SMALL_M] : [70, h > 8 ? BIG_M : PLAIN_M];
    const own = homes?.put(b, lod, hide);
    if (own) { standing.add(own); version++; return own; }
    const lie = b.y === undefined && !b.lean && !b.tilt ? lieOfThing(height, b.kind as StructureKind, b.x, b.z, b.s) : null;
    const t = models.add(kind, b.seed % KIT[kind].variants, b.x, b.y ?? lie?.y ?? footing(b, w), b.z, b.yaw, scale.x, scale.y, scale.z, lod, hide, 1, lie);
    if (b.lean || b.tilt) { t.lean = b.lean ?? 0; t.tilt = b.tilt ?? 0; models.pose(t, 1, 1, 0, 0); }
    standing.add(t); version++;
    return t;
  };
  const list = (cx: number, cz: number): Map<string, Built> => { const out = new Map<string, Built>(); for (const s of structureFeed.all()) for (const b of s.structures(cx, cz)) out.set(nameOf(b), b); return out; };

  const refill = (c: Cell, seen: boolean): void => {
    const want = list(c.cx, c.cz);
    for (const [k, s] of c.things) {
      if (want.has(k)) continue;
      c.things.delete(k); standing.delete(s.t); version++;
      const i = anims.findIndex((a) => a.t === s.t);
      if (i >= 0) anims.splice(i, 1);
      homes?.drop(s.t);
      if (!seen) { models.remove(s.t); continue; }
      const { w, h } = size(s.b);
      s.t.quiet = true;
      anims.push({ t: s.t, k: -((s.b.seed % 100) / 160), dur: 0.8 + Math.min(1.5, h * 0.05), up: false, dusted: false, w, h, tilt: ((s.b.seed % 7) - 3) * 0.06 });
    }
    for (const [k, b] of want) {
      if (c.things.has(k)) continue;
      const t = put(b), { w, h } = size(b);
      c.things.set(k, { b, t });
      if (!seen) continue;
      // Shrunk to a point, not just flattened: a footprint-sized decal would lie there until its turn.
      models.pose(t, 0.001, 0.0001, 0, 0); t.quiet = true;
      anims.push({ t, k: -(0.2 + (b.seed % 100) / 90), dur: 0.6 + Math.min(1.4, h * 0.05), up: true, dusted: false, w, h, tilt: 0 });
    }
  };
  const drop = (c: Cell): void => { for (const s of c.things.values()) { standing.delete(s.t); homes?.drop(s.t); models.remove(s.t); const i = anims.findIndex((a) => a.t === s.t); if (i >= 0) anims.splice(i, 1); } c.things.clear(); cells.delete(keyOf(c.cx, c.cz)); version++; };

  const stop = structureFeed.watch((change) => {
    if (!change) { for (const c of cells.values()) refill(c, false); self.onYards?.(); return; }
    const c = cells.get(keyOf(change.cx, change.cz));
    if (!c) return;
    const near = Math.hypot((c.cx + 0.5) * CELL_M - at.x, (c.cz + 0.5) * CELL_M - at.z) < 700;
    refill(c, near);
    self.onClear?.(c.cx, c.cz); self.onYards?.();
  });

  const self: BuiltView = {
    standing, onDust: null, onClear: null, onYards: null,
    get version() { return version; },
    free(x, z, r) {
      const cx = Math.floor(x / CELL_M), cz = Math.floor(z / CELL_M);
      for (const s of structureFeed.all()) if (s.clears) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const c of s.clears(cx + i, cz + j)) if ((c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + r) ** 2) return false;
      return true;
    },
    look(eye) {
      if ((eye.x - at.x) ** 2 + (eye.z - at.z) ** 2 < (CELL_M / 2) ** 2) return;
      at.copy(eye);
      const r = Math.ceil(FAR_M / CELL_M), cx = Math.floor(eye.x / CELL_M), cz = Math.floor(eye.z / CELL_M);
      for (const c of [...cells.values()]) if ((c.cx - cx) ** 2 + (c.cz - cz) ** 2 > (r + 2) ** 2) drop(c);
      queue.length = 0;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r && !cells.has(keyOf(cx + i, cz + j))) queue.push(keyOf(cx + i, cz + j));
      queue.sort((a, b) => far(b, cx, cz) - far(a, cx, cz));
    },
    // The nearest is asked for first, and stands last in the queue.
    wants(within) { const k = queue[queue.length - 1]; return k !== undefined && Math.sqrt(far(k, Math.floor(at.x / CELL_M), Math.floor(at.z / CELL_M))) * CELL_M < within; },
    work(until) {
      while (queue.length) {
        const k = queue.pop()!, c: Cell = { cx: Math.floor(k / 256) - 128, cz: (k % 256) - 128, things: new Map() };
        cells.set(k, c); refill(c, false);
        if (performance.now() > until) return queue.length > 0;
      }
      if (trodden !== structureFeed.trodden) { trodden = structureFeed.trodden; self.onYards?.(); }
      return false;
    },
    update(dt) {
      let live = 0;
      for (const a of anims) {
        a.k += dt / (a.k < 0 ? 1 : a.dur);
        if (a.k >= 0 && !a.dusted) { a.dusted = true; for (let k = 0, n = Math.min(6, 2 + Math.floor(a.w * 1.2)); k < n; k++) { const q = (k / n) * 6.283 + a.t.yaw; self.onDust?.(a.t.x + Math.sin(q) * a.w * 0.8, a.t.y + 0.3, a.t.z + Math.cos(q) * a.w * 0.8, 0.42 + a.w * 0.13); } }
        if (a.k >= 1) { if (a.up) { models.pose(a.t, 1, 1, 0, 0); a.t.quiet = false; } else models.remove(a.t); version++; continue; }
        if (a.k > 0) { if (a.up) models.pose(a.t, pop(a.k), 0.9 + 0.1 * smoothstep(0, 0.6, a.k), 0, 0); else { const k = a.k * a.k; models.pose(a.t, 1 - 0.25 * k, 1 + 0.06 * k, k * (a.h * a.t.sy * 0.95 + 1.5), a.tilt * k * 2); } }
        anims[live++] = a;
      }
      anims.length = live;
    },
    dispose() { stop(); for (const c of [...cells.values()]) drop(c); queue.length = anims.length = 0; },
  };
  return self;
}
const far = (k: number, cx: number, cz: number): number => (Math.floor(k / 256) - 128 - cx) ** 2 + ((k % 256) - 128 - cz) ** 2;
