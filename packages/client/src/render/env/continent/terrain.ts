import * as THREE from 'three';
import type { Land } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { createBuilder, newArrays, type ChunkArrays } from './build.ts';
import { LEVELS, NODES, ORIGIN, VERTS, chunkGrid, chunkIndex, columnOf, levelOf, rowOf, sizeOf } from './grid.ts';
import { createLandMaterial, landUniforms } from './ground.ts';
import { createSelection, type Selection } from './select.ts';
import { createWaterMaterial } from './water.ts';

/**
 * The land and its water, chunk by chunk. Buffers are made once and handed on from chunk to chunk;
 * new ones are worked out in slices, nearest first, and shown when all four parts of a square are there.
 */
/** Chunks that are kept, seen or not. A whole view needs about 130, coarser ones it falls back on included. */
const KEEP = 176;
/** The eye may move this many metres before the view is chosen anew. */
const STIR_M = 5;

interface Pond { geo: THREE.BufferGeometry; mesh: THREE.Mesh; level: THREE.BufferAttribute; flow: THREE.BufferAttribute; index: THREE.BufferAttribute; free: boolean }
interface Slot { id: number; arrays: ChunkArrays; land: THREE.Mesh; geo: THREE.BufferGeometry; pond: Pond | null }

export interface Terrain {
  readonly object: THREE.Group;
  /** Choose what to draw from here. Cheap to call every frame. */
  look(eye: THREE.Vector3): void;
  /** Build until the clock says so. True while something is still missing. */
  work(until: number): boolean;
  /** How much of the wanted view is there, 0..1. */
  readonly ready: number;
  /** Chunk `id` as numbers, if it is there. */
  arrays(id: number): ChunkArrays | null;
  readonly selection: Selection;
  /** Called with a chunk that has just been built, or is about to be given up. */
  onChunk: ((id: number, there: boolean) => void) | null;
  readonly stats: { slots: number; ponds: number; built: number };
  dispose(): void;
}

export function createTerrain(source: Pick<Land, 'height' | 'water' | 'biomes'>): Terrain {
  const object = new THREE.Group(), mat = createLandMaterial(), wet = createWaterMaterial(), builder = createBuilder(source), select = createSelection(() => landUniforms.uReach.value);
  object.name = 'land';
  const index = new THREE.BufferAttribute(chunkIndex(), 1), grids = Array.from({ length: LEVELS }, (_, l) => new THREE.BufferAttribute(chunkGrid(l), 3));
  const slots: Slot[] = [], ponds: Pond[] = [], slotOf = new Int16Array(NODES).fill(-1), last = new THREE.Vector3(1e9, 0, 0), eye = new THREE.Vector3();
  // Water is worked out in one place and copied to whoever turns out to have some.
  const shared = newArrays(), stats = { slots: 0, ponds: 0, built: 0 };
  let job: Steps<ChunkArrays> | null = null, target: Slot | null = null, building = -1, fresh = false;

  const makeSlot = (): Slot => {
    const arrays: ChunkArrays = { ...newArrays(), level: shared.level, flow: shared.flow, pools: shared.pools }, geo = new THREE.BufferGeometry();
    geo.setIndex(index);
    const put = (name: string, a: Float32Array | Int16Array | Uint8Array, size: number, norm: boolean): void => { const b = new THREE.BufferAttribute(a, size, norm); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, b); };
    put('aH', arrays.h, 2, false); put('aN', arrays.n, 4, true); put('aTone', arrays.tone, 4, true); put('aRock', arrays.rock, 4, true); put('aShareA', arrays.a, 4, true); put('aShareB', arrays.b, 4, true); put('aCrown', arrays.crown, 4, true); put('aMore', arrays.more, 4, true);
    geo.boundingSphere = new THREE.Sphere();
    const land = new THREE.Mesh(geo, mat);
    land.name = 'terrain'; land.receiveShadow = true; land.matrixAutoUpdate = false; land.visible = false;
    object.add(land);
    const s: Slot = { id: -1, arrays, land, geo, pond: null };
    slots.push(s); stats.slots = slots.length;
    return s;
  };
  const takePond = (s: Slot): Pond => {
    let p = ponds.find((q) => q.free);
    if (!p) {
      const geo = new THREE.BufferGeometry(), dyn = (a: THREE.BufferAttribute): THREE.BufferAttribute => a.setUsage(THREE.DynamicDrawUsage);
      const level = dyn(new THREE.BufferAttribute(new Float32Array(VERTS * 2), 2)), flow = dyn(new THREE.BufferAttribute(new Int8Array(VERTS * 4), 4, false)), idx = dyn(new THREE.BufferAttribute(new Uint16Array(shared.pools.length), 1));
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
    for (const s of slots) if (s.id < 0 && s !== target) return s;
    if (slots.length < KEEP) return makeSlot();
    let old: Slot | null = null, when = select.run;
    for (const s of slots) { if (s.id < 0) continue; const t = select.touched[s.id]!; if (t < when && levelOf(s.id) < LEVELS - 1) { when = t; old = s; } }
    if (old) release(old);
    return old;
  };

  const install = (s: Slot, id: number, a: ChunkArrays): void => {
    const level = levelOf(id), size = sizeOf(level), x = ORIGIN + columnOf(id, level) * size, z = ORIGIN + rowOf(id, level) * size;
    s.id = id; slotOf[id] = slots.indexOf(s);
    s.geo.setAttribute('position', grids[level]!);
    for (const name of OWN) s.geo.getAttribute(name).needsUpdate = true;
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
    select.built(id, a.lo, a.hi);
    stats.built++;
    self.onChunk?.(id, true);
  };

  const show = (): void => {
    for (const s of slots) { s.land.visible = false; if (s.pond) s.pond.mesh.visible = false; }
    for (let i = 0; i < select.count; i++) { const s = slots[slotOf[select.drawn[i]!]!]!; s.land.visible = !s.arrays.sunk; if (s.pond) s.pond.mesh.visible = true; }
  };
  const choose = (): void => { select.update(eye.x, eye.y, eye.z); landUniforms.uEye.value.copy(eye); last.copy(eye); show(); fresh = false; };

  const self: Terrain = {
    object, selection: select, onChunk: null, stats,
    get ready() { return select.run ? 1 - select.wantedCount / Math.max(1, select.wantedCount + select.count) : 0; },
    arrays(id) { const s = slotOf[id]!; return s < 0 ? null : slots[s]!.arrays; },
    look(e) {
      eye.copy(e);
      if (fresh || eye.distanceToSquared(last) > STIR_M * STIR_M) choose();
    },
    work(until) {
      for (;;) {
        if (!job) {
          if (fresh) choose();
          building = -1;
          for (let i = 0; i < select.wantedCount; i++) if (slotOf[select.wanted[i]!]! < 0) { building = select.wanted[i]!; break; }
          if (building < 0) return false;
          target = findSlot();
          if (!target) return false;
          job = builder.build(building, target.arrays);
        }
        const s = job.next();
        if (s.done) { const t = target!; job = null; target = null; install(t, building, s.value); fresh = true; }
        if (performance.now() > until) return true;
      }
    },
    dispose() {
      object.removeFromParent();
      for (const s of slots) s.geo.dispose();
      for (const p of ponds) p.geo.dispose();
      mat.dispose(); wet.dispose(); slots.length = ponds.length = 0;
    },
  };
  return self;
}
const OWN = ['aH', 'aN', 'aTone', 'aRock', 'aShareA', 'aShareB', 'aCrown', 'aMore'] as const;
function place(m: THREE.Mesh, x: number, z: number): void { m.position.set(x, 0, z); m.updateMatrix(); m.matrixWorldNeedsUpdate = true; }
