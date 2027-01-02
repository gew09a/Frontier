import * as THREE from 'three';
import { newArrays, type ChunkArrays } from './build.ts';
import { PLAIN, SIGHT_MOST } from '../../graphics.ts';
import { LEVELS, NODES, ORIGIN, QUADS, VERTS, chunkGrid, chunkIndex, columnOf, levelOf, rowOf, sizeOf } from './grid.ts';
import { createLandMaterial, landUniforms } from './ground.ts';
import type { Labour } from './labour.ts';
import { probe } from '../probe.ts';
import { createSelection, reachOf, type Selection } from './select.ts';
import { createWaterMaterial } from './water.ts';

/**
 * The land and its water, chunk by chunk. Buffers are made once and handed on from chunk to chunk;
 * new ones are ordered nearest first, and shown when all four parts of a square are there.
 */
/**
 * Chunks that are kept, seen or not: as many as a whole view needs, coarser ones it falls back on included, and some to spare. With fewer the
 * last ones of a view would be ordered for ever and never find a place (test/ranges.test.ts counts them).
 */
export const keepFor = (reach: number): number => (reach <= 96 ? 176 : reach <= 128 ? 216 : 330);
/** Chunks under way at once. */
const ROOM = 3;
/** The eye may move this many metres before the view is chosen anew. */
const STIR_M = 5;

/** What a chunk's vertices know: attribute, where it comes from, how many numbers. */
const OWN = [['aH', 'h', 2], ['aN', 'n', 4], ['aTone', 'tone', 4], ['aRock', 'rock', 4], ['aShareA', 'a', 4], ['aShareB', 'b', 4], ['aCrown', 'crown', 4], ['aMore', 'more', 4], ['aBank', 'bank', 4]] as const;
function newGround(): Ground { const { h, n, tone, rock, a, b, crown, more, bank } = newArrays(); return { h, n, tone, rock, a, b, crown, more, bank }; }

interface Pond { geo: THREE.BufferGeometry; mesh: THREE.Mesh; level: THREE.BufferAttribute; flow: THREE.BufferAttribute; index: THREE.BufferAttribute; free: boolean }
type Ground = Pick<ChunkArrays, (typeof OWN)[number][1]>;
interface Slot { id: number; arrays: Ground; sunk: boolean; land: THREE.Mesh; geo: THREE.BufferGeometry; pond: Pond | null }

export interface Terrain {
  /** Water as it is near the eye. For whoever gets the shaders ready: there may be none in sight yet. */
  readonly water: THREE.Material;
  readonly object: THREE.Group;
  /** Choose what to draw from here. Cheap to call every frame. */
  look(eye: THREE.Vector3): void;
  /** Order what is missing. True while something is. */
  order(): boolean;
  /** The land is another one there: these chunks are built again, and go on being drawn until the new ones are there. */
  renew(there: (x0: number, z0: number, x1: number, z1: number) => boolean): void;
  /** How much of the wanted view is there, 0..1. */
  readonly ready: number;
  /** Whether ground nearer than this is still coarser than it should be. */
  wants(within: number): boolean;
  /** Chunk `id` as numbers, if it is there. */
  arrays(id: number): Pick<ChunkArrays, 'h' | 'n' | 'tone' | 'more' | 'bank'> | null;
  readonly selection: Selection;
  /** Called with a chunk that has just been built, or is about to be given up. */
  onChunk: ((id: number, there: boolean) => void) | null;
  readonly stats: { slots: number; ponds: number; built: number };
  dispose(): void;
}

export function createTerrain(labour: Labour): Terrain {
  const object = new THREE.Group(), mat = createLandMaterial(), wet = createWaterMaterial(), select = createSelection(() => landUniforms.uReach.value, PLAIN ? SIGHT_MOST + 60 : Infinity);
  object.name = 'land';
  const index = new THREE.BufferAttribute(chunkIndex(), 1), grids = Array.from({ length: LEVELS }, (_, l) => new THREE.BufferAttribute(chunkGrid(l), 3));
  const slots: Slot[] = [], ponds: Pond[] = [], slotOf = new Int16Array(NODES).fill(-1), last = new THREE.Vector3(1e9, 0, 0), eye = new THREE.Vector3();
  /** Buffers on their way to a builder and back. What a chunk brings changes places with what its slot had. */
  const spare = Array.from({ length: ROOM }, newArrays), under = new Set<number>(), stats = { slots: 0, ponds: 0, built: 0 };
  /** Built from a land that is another one by now. */
  const old = new Set<number>();
  let fresh = false, over = false, reach = 0;

  const makeSlot = (): Slot => {
    const arrays = newGround(), geo = new THREE.BufferGeometry();
    geo.setIndex(index);
    for (const [name, field, size] of OWN) { const b = new THREE.BufferAttribute(arrays[field], size, field !== 'h'); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, b); }
    geo.boundingSphere = new THREE.Sphere();
    const land = new THREE.Mesh(geo, mat);
    land.name = 'terrain'; land.receiveShadow = true; land.matrixAutoUpdate = false; land.visible = false;
    object.add(land);
    const s: Slot = { id: -1, arrays, sunk: false, land, geo, pond: null };
    slots.push(s); stats.slots = slots.length;
    return s;
  };
  const takePond = (s: Slot): Pond => {
    let p = ponds.find((q) => q.free);
    if (!p) {
      const geo = new THREE.BufferGeometry(), dyn = (a: THREE.BufferAttribute): THREE.BufferAttribute => a.setUsage(THREE.DynamicDrawUsage);
      const level = dyn(new THREE.BufferAttribute(new Float32Array(VERTS * 2), 2)), flow = dyn(new THREE.BufferAttribute(new Int8Array(VERTS * 4), 4, false)), idx = dyn(new THREE.BufferAttribute(new Uint16Array(spare[0]?.pools.length ?? QUADS * QUADS * 6), 1));
      geo.setAttribute('aLevel', level); geo.setAttribute('aFlow', flow); geo.setIndex(idx);
      geo.boundingSphere = new THREE.Sphere();
      const mesh = new THREE.Mesh(geo, wet);
      // Over the ground, under smoke and mist.
      mesh.name = 'water'; mesh.renderOrder = -1; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.visible = false;
      object.add(mesh);
      p = { geo, mesh, level, flow, index: idx, free: true };
      ponds.push(p); stats.ponds = ponds.length;
    }
    p.free = false; s.pond = p;
    return p;
  };

  const release = (s: Slot): void => {
    if (s.id < 0) return;
    self.onChunk?.(s.id, false);
    select.gone(s.id); slotOf[s.id] = -1; s.id = -1; s.land.visible = false;
    if (s.pond) { s.pond.mesh.visible = false; s.pond.free = true; s.pond = null; }
  };
  /** An empty slot, or the one nobody has looked at for longest. Null when everything is in use. */
  const findSlot = (): Slot | null => {
    for (const s of slots) if (s.id < 0) return s;
    if (slots.length < keepFor(landUniforms.uReach.value)) return makeSlot();
    let old: Slot | null = null, when = select.run;
    for (const s of slots) { if (s.id < 0) continue; const t = select.touched[s.id]!; if (t < when && levelOf(s.id) < LEVELS - 1) { when = t; old = s; } }
    if (old) release(old);
    return old;
  };

  const install = (s: Slot, id: number, a: ChunkArrays): void => {
    const level = levelOf(id), size = sizeOf(level), x = ORIGIN + columnOf(id, level) * size, z = ORIGIN + rowOf(id, level) * size;
    s.id = id; slotOf[id] = slots.indexOf(s); s.sunk = a.sunk;
    s.geo.setAttribute('position', grids[level]!);
    for (const [name, field] of OWN) {
      const b = s.geo.getAttribute(name) as THREE.BufferAttribute, had = s.arrays[field], got = a as unknown as Record<string, unknown>;
      (s.arrays as Record<string, unknown>)[field] = b.array = got[field] as typeof b.array; got[field] = had;
      b.needsUpdate = true;
    }
    const drop = size * 0.05, r = Math.hypot(size, size, a.hi - a.lo + drop) / 2;
    s.geo.boundingSphere!.center.set(size / 2, (a.lo + a.hi - drop) / 2, size / 2); s.geo.boundingSphere!.radius = r;
    place(s.land, x, z);
    if (a.wet) {
      const p = takePond(s);
      (p.level.array as Float32Array).set(a.level); (p.flow.array as Int8Array).set(a.flow); (p.index.array as Uint16Array).set(a.pools.subarray(0, a.wet));
      p.level.needsUpdate = p.flow.needsUpdate = p.index.needsUpdate = true;
      p.geo.setAttribute('position', grids[level]!); p.geo.setAttribute('aH', s.geo.getAttribute('aH'));
      p.geo.setDrawRange(0, a.wet);
      p.geo.boundingSphere!.copy(s.geo.boundingSphere!);
      place(p.mesh, x, z);
    }
    // Up to seven tenths of its reach it still lies like the coarser one: that is where one would see the difference (SLIDE in ground.ts).
    if (probe.late && level < LEVELS - 1) { const d = select.distance(id), to = reachOf(level, landUniforms.uReach.value) * 0.7; if (d < to) probe.late('land', d, to, x + size / 2, z + size / 2); }
    select.built(id, a.lo, a.hi);
    stats.built++;
    self.onChunk?.(id, true);
  };

  const show = (): void => {
    for (const s of slots) { s.land.visible = false; if (s.pond) s.pond.mesh.visible = false; }
    for (let i = 0; i < select.count; i++) { const s = slots[slotOf[select.drawn[i]!]!]!; s.land.visible = !s.sunk; if (s.pond) s.pond.mesh.visible = true; }
  };
  const choose = (): void => { select.update(eye.x, eye.y, eye.z); landUniforms.uEye.value.copy(eye); last.copy(eye); reach = landUniforms.uReach.value; show(); fresh = false; };

  const self: Terrain = {
    object, selection: select, onChunk: null, stats,
    wants(within) { for (let i = 0; i < select.wantedCount; i++) if (select.distance(select.wanted[i]!) < within) return true; return false; },
water: wet,
    get ready() { return select.run ? 1 - select.wantedCount / Math.max(1, select.wantedCount + select.count) : 0; },
    arrays(id) { const s = slotOf[id]!; return s < 0 ? null : slots[s]!.arrays; },
    look(e) {
      eye.copy(e);
      // Also when it is to be finer further out than before, though nobody has moved.
      if (fresh || landUniforms.uReach.value !== reach || eye.distanceToSquared(last) > STIR_M * STIR_M) choose();
    },
    renew(there) {
      const touched = (id: number): boolean => { const l = levelOf(id), s = sizeOf(l), x = ORIGIN + columnOf(id, l) * s, z = ORIGIN + rowOf(id, l) * s; return there(x, z, x + s, z + s); };
      for (const s of slots) if (s.id >= 0 && touched(s.id)) old.add(s.id); for (const id of under) if (touched(id)) old.add(id);
    },
    order() {
      if (fresh) choose();
      if (old.size) for (const id of old) {
        if (under.size >= ROOM) break; if (under.has(id)) continue; old.delete(id); if (slotOf[id]! < 0) continue;
        under.add(id);
        labour.ask({ k: 'chunk', id, out: spare.pop()! }, (a) => { under.delete(id); if (over) return; const at = slotOf[id]!; if (at >= 0) { const s = slots[at]!; release(s); install(s, id, a); fresh = true; } spare.push(a); });
      }
      for (let i = 0; i < select.wantedCount && under.size < ROOM; i++) {
        const id = select.wanted[i]!;
        if (slotOf[id]! >= 0 || under.has(id)) continue;
        under.add(id);
        labour.ask({ k: 'chunk', id, out: spare.pop()! }, (a) => {
          under.delete(id);
          if (over) return;
          const s = slotOf[id]! < 0 ? findSlot() : null;
          if (s) { install(s, id, a); fresh = true; }
          spare.push(a);
        });
      }
      return under.size > 0 || old.size > 0 || select.wantedCount > 0 || fresh;
    },
    dispose() {
      over = true;
      object.removeFromParent();
      for (const s of slots) s.geo.dispose();
      for (const p of ponds) p.geo.dispose();
      mat.dispose(); wet.dispose(); slots.length = ponds.length = 0;
    },
  };
  return self;
}

function place(m: THREE.Mesh, x: number, z: number): void { m.position.set(x, 0, z); m.updateMatrix(); m.matrixWorldNeedsUpdate = true; }
