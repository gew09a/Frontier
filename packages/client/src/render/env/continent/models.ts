import * as THREE from 'three';
import type { Steps } from '../../../steps.ts';
import { structureDepthMaterial, toonBatchMaterial } from '../../materials/index.ts';
import type { Item } from '../frontier/batch.ts';
import type { Lie } from '../lie.ts';
import { propGeometrySliced } from '../kit/prop.ts';
import { KIT, type KitId } from '../kit/structures.ts';
import { QuickBatch } from '../quickBatch.ts';

/**
 * Everything one can walk up to: trees, rocks, houses, barrels. One batch per kind, made when the
 * first of its kind comes near and given up when nobody has needed it for a while: the whole land
 * has far more kinds than would fit on a card at once, any one place has a dozen.
 */
export interface Thing extends Item { readonly kind: KitId; readonly variant: number; /** Brightness, so that no two trees are twins. */ readonly shade: number; /** Rise per metre along its own x and z. Change them, then `pose`. */ lean: number; tilt: number; mesh: QuickBatch | null; /** Built, not grown: what has no brightness of its own. */ readonly made: boolean }
export interface Models {
  readonly object: THREE.Group;
  /** Whether a kind that stands somewhere has no model yet. */
  readonly waiting: boolean;
  /** Stand something somewhere. It is seen as soon as its model is there. */
  add(kind: KitId, variant: number, x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, lod: number, hide: number, shade?: number, lie?: Pick<Lie, 'gx' | 'gz'> | null, leans?: readonly [number, number]): Thing;
  remove(t: Thing): void;
  /** Temporary pose while something rises or falls: vertical stretch, spread, sinking, tilt. */
  pose(t: Thing, stretch: number, spread: number, sink: number, tilt: number): void;
  /** Choose near, far or hidden for everything, from this eye. */
  refresh(eye: THREE.Vector3): void;
  /** For slower machines: what people have built loses its detail sooner, and its small things are left out sooner. Shares of the distances. */
  finesse(lod: number, small: number): void;
  /** Build missing models until the clock says so. True while something is missing. */
  work(until: number): boolean;
  readonly items: ReadonlySet<Thing>;
  readonly stats: { kinds: number; items: number; vertices: number };
  dispose(): void;
}

interface Batch { kind: KitId; mesh: QuickBatch | null; near: number[]; far: number[]; room: number; items: Set<Thing>; /** When it was last needed, in refreshes. */ used: number; vertices: number }
/** Batches nobody needs are kept until there are more than this many of them, or more vertices than that. */
const IDLE = 10, MOST_VERTICES = 2_600_000;
/** Whatever is gone from view this near is a small thing: a bench, a barrel, a string of flags. */
const SMALL = 270;
/** Triangles made in one go. */
const SLICE = 160;

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), C = new THREE.Color();

function* geometryOf(kind: KitId, v: number, d: 0 | 1): Steps<THREE.BufferGeometry> {
  const prop = KIT[kind].build(v, d);
  yield 0;
  const slice = propGeometrySliced(prop, SLICE);
  for (let g = slice(); ; g = slice()) { if (g) return g; yield 0; }
}

export function createModels(): Models {
  const object = new THREE.Group(), batches = new Map<KitId, Batch>(), queue: Batch[] = [], items = new Set<Thing>(), stats = { kinds: 0, items: 0, vertices: 0 };
  object.name = 'things';
  let job: Steps<void> | null = null, clock = 0, finer = 1, nearer = 1;
  const eye = new THREE.Vector3(1e9, 0, 0);

  const pick = (t: Thing): void => {
    if (!t.mesh) return;
    const dx = t.x - eye.x, dy = t.y - eye.y, dz = t.z - eye.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), slack = t.shown === 1 ? 4 : 0, hide = t.made && t.hide < SMALL ? t.hide * nearer : t.hide, want: 0 | 1 | 2 = d > hide ? 0 : d < (t.made ? t.lod * finer : t.lod) + slack ? 1 : 2;
    if (want === t.shown) return;
    if ((want === 0) !== (t.shown === 0)) t.mesh.setVisibleAt(t.id, want !== 0);
    if (want) t.mesh.setGeometryIdAt(t.id, want === 1 ? t.near : t.far);
    t.shown = want;
  };
  const pose: Models['pose'] = (t, stretch, spread, sink, tilt) => {
    if (!t.mesh) return;
    M.compose(P.set(t.x, t.y - sink, t.z), Q.setFromEuler(E.set(tilt, t.yaw, tilt * 0.6)), S.set(t.sx * spread, Math.max(0.001, t.sy * stretch), t.sz * spread));
    if (t.lean || t.tilt) { M.elements[1] += t.lean * t.sx * spread; M.elements[9] += t.tilt * t.sz * spread; }
    if (t.lx || t.lz) { M.elements[4]! += t.lx * t.sy; M.elements[6]! += t.lz * t.sy; }
    t.mesh.setMatrixAt(t.id, M, t);
  };
  const stand = (b: Batch, t: Thing): void => {
    const mesh = b.mesh!;
    if (mesh.instanceCount >= b.room) { b.room = Math.ceil(b.room * 1.7) + 16; mesh.setInstanceCount(b.room); }
    t.near = b.near[t.variant]!; t.far = b.far[t.variant]!; t.mesh = mesh; t.shown = 2;
    t.id = mesh.addInstance(t.far);
    mesh.setColorAt(t.id, C.setScalar(t.shade)); mesh.visible = true;
    pose(t, 1, 1, 0, 0); pick(t);
  };
  function* make(b: Batch): Steps<void> {
    const n = KIT[b.kind].variants, near: THREE.BufferGeometry[] = [], far: THREE.BufferGeometry[] = [];
    for (let v = 0; v < n; v++) { near.push(yield* geometryOf(b.kind, v, 0)); far.push(yield* geometryOf(b.kind, v, 1)); }
    let verts = 0, idx = 0;
    for (const g of [...near, ...far]) { verts += g.getAttribute('position').count; idx += g.index!.count; }
    b.room = Math.max(24, b.items.size + 16); b.vertices = verts;
    const mesh = new QuickBatch(b.room, verts, idx, toonBatchMaterial());
    mesh.name = `things-${b.kind}`; mesh.customDepthMaterial = structureDepthMaterial(); mesh.castShadow = mesh.receiveShadow = true;
    yield 0;
    for (const g of near) { b.near.push(mesh.addGeometry(g)); g.dispose(); yield 0; }
    for (const g of far) { b.far.push(mesh.addGeometry(g)); g.dispose(); yield 0; }
    for (let v = 0; v < n; v++) mesh.rougher.set(b.near[v]!, b.far[v]!);
    b.mesh = mesh; stats.vertices += verts; stats.kinds++;
    // Drawn empty it would ask for a shader without the brightness of single things, and nobody ever needs that one again.
    mesh.visible = false;
    object.add(mesh);
    for (const t of b.items) stand(b, t);
  }
  const drop = (b: Batch): void => { if (b.mesh) { b.mesh.removeFromParent(); b.mesh.dispose(); stats.vertices -= b.vertices; stats.kinds--; } batches.delete(b.kind); const i = queue.indexOf(b); if (i >= 0) queue.splice(i, 1); };
  /** Give up what has not been needed for longest. */
  const sweep = (): void => {
    const idle: Batch[] = [];
    for (const b of batches.values()) { if (b.items.size) b.used = clock; else if (b.mesh) idle.push(b); }
    idle.sort((a, b) => a.used - b.used);
    while (idle.length > IDLE || (idle.length && stats.vertices > MOST_VERTICES)) drop(idle.shift()!);
  };

  return {
    object, items, pose, stats, get waiting() { return job !== null || queue.length > 0; },
    add(kind, variant, x, y, z, yaw, sx, sy, sz, lod, hide, shade = 1, lie, leans) {
      let b = batches.get(kind);
      if (!b) { b = { kind, mesh: null, near: [], far: [], room: 0, items: new Set(), used: clock, vertices: 0 }; batches.set(kind, b); queue.push(b); }
      const v = variant % KIT[kind].variants, t: Thing = { kind, variant: v, shade, lean: 0, tilt: 0, mesh: null, id: 0, near: 0, far: 0, x, y, z, yaw, sx, sy, sz, gx: lie?.gx ?? 0, gz: lie?.gz ?? 0, lx: leans?.[0] ?? 0, lz: leans?.[1] ?? 0, lod, hide, shown: 0, plume: KIT[kind].plume?.(v) ?? null, key: `${kind}:${v}`, harm: 0, quiet: false, made: shade === 1 && kind !== 'home_rooms' };
      b.items.add(t); items.add(t); stats.items = items.size;
      if (b.mesh) stand(b, t);
      return t;
    },
    remove(t) {
      if (t.id < 0) return;
      const b = batches.get(t.kind);
      if (t.mesh) t.mesh.deleteInstance(t.id);
      b?.items.delete(t); items.delete(t); stats.items = items.size;
      t.id = -1; t.mesh = null;
    },
    finesse(lod, small) { finer = lod; nearer = small; },
    refresh(at) {
      eye.copy(at); clock++;
      for (const t of items) pick(t);
      if (clock % 16 === 0) sweep();
    },
    work(until) {
      for (;;) {
        if (!job) { let b = queue.shift(); while (b && !b.items.size) { batches.delete(b.kind); b = queue.shift(); } if (!b) return false; job = make(b); }
        if (job.next().done) job = null;
        if (performance.now() > until) return true;
      }
    },
    dispose() { object.removeFromParent(); for (const b of [...batches.values()]) drop(b); items.clear(); queue.length = 0; job = null; },
  };
}
