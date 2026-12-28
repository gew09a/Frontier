import * as THREE from 'three';
import { finish, type Steps } from '../../../steps.ts';
import { PLAIN } from '../../graphics.ts';
import { structureDepthMaterial, toonBatchMaterial } from '../../materials/index.ts';
import { joiner } from '../../materials/kitPage.ts';
import { KIT, type KitId, type Plume } from '../kit/structures.ts';
import { drawn } from '../kit/plain.ts';
import { propGeometry, propGeometrySliced } from '../kit/prop.ts';
import { wreckSlices, type Harm } from '../kit/wreck.ts';
import { turned, type Lie } from '../lie.ts';
import type { Foundry } from '../continent/foundry.ts';
import { dist } from '../noise.ts';
import { QuickBatch } from '../quickBatch.ts';

/**
 * Every building, wall, tree and rock of the world in ONE draw call. BatchedMesh culls per instance
 * against both the camera and the sun, and changing what stands somewhere only edits a small
 * matrix table: no geometry is built after loading, so a town can grow mid-fight without a hitch.
 */
export interface Item {
  /** -1 once removed. */
  id: number;
  near: number; far: number;
  x: number; y: number; z: number; yaw: number;
  /** By how much it rises per metre to its right and to its front: whatever stands on a slope follows it (shared/sense/lean.ts). */
  right?: number; front?: number; /** Turned that way as one piece, not skewed. */ stiff?: boolean;
  sx: number; sy: number; sz: number;
  /** How the ground rises under it, per metre towards +x and +z, and how it leans, metres sideways per metre up. */
  gx: number; gz: number; lx: number; lz: number;
  /** Beyond this distance the silhouette version is drawn. */
  lod: number;
  /** Beyond this it is not drawn at all. */
  hide: number;
  plume: Plume | null;
  /** Kit id:variant, and which damaged version of it is showing. */
  key: string; harm: Harm;
  /** Still rising: no smoke yet. */
  quiet: boolean;
}

interface Model { near: THREE.BufferGeometry; far: THREE.BufferGeometry; plume: Plume | null }
/** Kept for the next zone. Each zone only ever builds the kinds it asks for. */
const models = new Map<string, Model>();

/** Damaged versions, built the first time a siege needs them and kept. */
const wrecks = new Map<string, Model>();
/** Builds one in steps of well under a millisecond or two. */
function* wreckSteps(key: string, harm: Harm): Generator<undefined, Model> {
  const [id, v] = key.split(':') as [KitId, string], e = KIT[id], seed = Number(v) + 3;
  const whole = e.build(Number(v), 0, true);
  yield;
  const near = yield* wreckSlices(whole, id, harm, seed, 0), plain = e.build(Number(v), 1);
  yield;
  const far = yield* wreckSlices(plain, id, harm, seed, 1);
  const g: THREE.BufferGeometry[] = [];
  for (const prop of [near.prop, far.prop]) {
    const slice = propGeometrySliced(prop, 160);
    for (let out = slice(); ; out = slice()) { yield; if (out) { g.push(out); break; } }
  }
  return { near: g[0]!, far: g[1]!, plume: near.plume };
}
/** What one frame may spend on it. */
const SLICE_MS = 2;
const building = new Map<string, Generator<undefined, Model>>();
function wreckModel(key: string, harm: Harm, whole: boolean): Model | null {
  const at = `${key}:${harm}`, done = wrecks.get(at);
  if (done) return done;
  let job = building.get(at);
  if (!job) { job = wreckSteps(key, harm); building.set(at, job); }
  for (let q = job.next(), stop = performance.now() + SLICE_MS; ; q = job.next()) {
    if (q.done) { building.delete(at); wrecks.set(at, q.value); return q.value; }
    if (!whole && performance.now() > stop) return null;
  }
}
/** Room to set aside for them in a batch, as a multiple of the intact kit. Every model of every level fits. */
export const WRECK_ROOM = 2.65;

/** A helper thread for the next `kitSteps`, lent by whoever loads a world (game/worldLoader.ts): it takes some of the models while this side makes others. */
export const lent: { foundry: Foundry | null } = { foundry: null };
function* together(f: Foundry, ids: readonly KitId[]): Steps<void> {
  const two = new Map<string, Partial<Model>>(); let all = 0, done = 0;
  for (const id of ids) for (let v = 0; v < KIT[id].variants; v++) { const key = `${id}:${v}`; if (models.has(key)) continue; const m: Partial<Model> = { plume: KIT[id].plume?.(v) ?? null }; two.set(key, m); for (const d of [0, 1] as const) { all++; f.cast(id, v, d, (g) => { done++; if (d) m.far = g; else m.near = g; if (m.near && m.far) models.set(key, m as Model); }); } }
  try { while (f.under > 0) { f.work(performance.now() + 12, true); yield done / Math.max(1, all); } } finally { f.dispose(); }
}
/** The models of these kinds, one at a time, behind the loading screen. */
export function* kitSteps(ids: readonly KitId[]): Steps<ReadonlyMap<string, Model>> {
  const wanted = new Map<string, Model>(), f = lent.foundry; lent.foundry = null; if (f) yield* together(f, ids);
  for (const [i, id] of ids.entries()) {
    const e = KIT[id];
    for (let v = 0; v < e.variants; v++) {
      const key = `${id}:${v}`;
      let m = models.get(key);
      if (!m) {
        const near = joiner.carved?.(id, v, 0) ?? propGeometry(drawn(id, v, 0));
        // A big model takes a few milliseconds each way: stop for breath in between.
        yield (i + (v + 0.5) / e.variants) / ids.length;
        const far = joiner.carved?.(id, v, 1) ?? propGeometry(e.build(v, 1));
        // Potato takes many a far shape for near as well (kit/plain.ts): once in the batch is enough.
        m = { near: PLAIN && near.index!.count === far.index!.count ? far : near, far, plume: e.plume?.(v) ?? null };
        models.set(key, m);
        yield (i + (v + 1) / e.variants) / ids.length;
      }
      wanted.set(key, m);
    }
  }
  return wanted;
}

export interface WorldBatch {
  readonly mesh: THREE.BatchedMesh;
  readonly items: ReadonlySet<Item>;
  add(id: KitId, variant: number, x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, lod: number, hide: number, lie?: Pick<Lie, 'gx' | 'gz'> | null, lean?: readonly [number, number]): Item;
  remove(item: Item): void;
  /** Let it follow the ground; `stiff`: as one piece. */
  lean(item: Item, right: number, front: number, stiff?: boolean): void;
  /** Is this damaged model already in the batch? */
  has(key: string, harm: Harm): boolean;
  /** Work on it for a couple of milliseconds; once a frame until `has` says it is there. */
  prepare(key: string, harm: Harm): void;
  /** Show another state of the same building. */
  wound(item: Item, harm: Harm): void;
  /** Temporary pose while something rises or falls: vertical stretch, sinking, tilt. */
  pose(item: Item, stretch: number, spread: number, sink: number, tilt: number): void;
  /** Somebody has changed `lod` or `hide` of an item: that counts from now on. */
  refresh(): void;
  /** Triangles per model, for budgets: [id, near, far]. */
  stats(): [string, number, number][];
  dispose(): void;
}

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');

/** The distances of an item are meant from whoever walks there, and are measured from the eye behind him. */
const BEHIND_M = 8;

export const createWorldBatch = (capacity: number, kinds: readonly KitId[], spare = 0): WorldBatch => finish(worldBatchSteps(capacity, kinds, spare));
/** `spare`: room for models that come later, as a multiple of the kit. Only a world that can be destroyed needs it. */
export function* worldBatchSteps(capacity: number, kinds: readonly KitId[], spare = 0): Steps<WorldBatch> {
  const kit = yield* kitSteps(kinds);
  let verts = 0, idx = 0;
  for (const m of kit.values()) for (const g of new Set([m.near, m.far])) { verts += g.getAttribute('position').count; idx += g.index!.count; }
  const sizes = [...kit].map(([k, m]): [string, number, number] => [k, m.near.index!.count / 3, m.far.index!.count / 3]);
  const mesh = new QuickBatch(capacity, Math.ceil(verts * (1 + spare)), Math.ceil(idx * (1 + spare)), toonBatchMaterial());
  mesh.name = 'world';
  mesh.customDepthMaterial = structureDepthMaterial();
  mesh.castShadow = mesh.receiveShadow = true;
  const ids = new Map<string, { near: number; far: number; plume: Plume | null }>();
  for (const [key, m] of kit) { const far = m.near === m.far ? mesh.addGeometry(m.far) : -1; ids.set(key, far < 0 ? { near: mesh.addGeometry(m.near), far: mesh.addGeometry(m.far), plume: m.plume } : { near: far, far, plume: m.plume }); if (ids.size % 12 === 0) yield ids.size / kit.size; }

  // A world that is never rebuilt needs its models once: they lie in the batch now.
  if (PLAIN && spare === 0) { models.clear(); mesh.complete(); }
  for (const m of ids.values()) mesh.rougher.set(m.near, m.far);
  const name = (key: string, harm: Harm) => (harm ? `${key}:${harm}` : key);
  const install = (key: string, harm: Harm, whole: boolean): void => {
    if (ids.has(name(key, harm))) return;
    const m = wreckModel(key, harm, whole);
    if (!m) return;
    const v = m.near.getAttribute('position').count + m.far.getAttribute('position').count, n = m.near.index!.count + m.far.index!.count;
    // Out of room must never take the game down: the building just keeps its milder look.
    const fits = mesh.unusedVertexCount >= v && mesh.unusedIndexCount >= n;
    ids.set(name(key, harm), fits ? { near: mesh.addGeometry(m.near), far: mesh.addGeometry(m.far), plume: m.plume } : ids.get(name(key, (harm - 1) as Harm)) ?? ids.get(key)!);
  };
  const items = new Set<Item>();

  /** The batch itself sees to what is shown from where (quickBatch.ts); it only has to hear about it. */
  const pick = (it: Item): void => mesh.setRange(it.id, it.near, it.far, it.lod + BEHIND_M, it.hide < 0 ? -1 : it.hide + BEHIND_M);
  const pose: WorldBatch['pose'] = (it, stretch, spread, sink, tilt) => {
    if (it.id < 0) return;
    M.compose(P.set(it.x, it.y - sink, it.z), it.stiff ? turned(Q, it.yaw, it.right ?? 0, it.front ?? 0) : Q.setFromEuler(E.set(tilt, it.yaw, tilt * 0.6)), S.set(it.sx * spread, Math.max(0.001, it.sy * stretch), it.sz * spread));
    if (it.lx || it.lz) { M.elements[4]! += it.lx * it.sy; M.elements[6]! += it.lz * it.sy; }
    mesh.setMatrixAt(it.id, M, it);
  };

  return {
    mesh, items, pose,
    prepare: (key, harm) => install(key, harm, false),
    has: (key, harm) => ids.has(name(key, harm)),
    wound(it, harm) {
      if (it.id < 0) return;
      install(it.key, harm, true);
      const g = ids.get(name(it.key, harm))!;
      it.near = g.near; it.far = g.far; it.plume = g.plume; it.harm = harm;
      pick(it);
    },
    add(id, variant, x, y, z, yaw, sx, sy, sz, lod, hide, lie, lean) {
      const key = `${id}:${variant}`, g = ids.get(key)!;
      const it: Item = { id: mesh.addInstance(g.far), near: g.near, far: g.far, x, y, z, yaw, sx, sy, sz, gx: lie?.gx ?? 0, gz: lie?.gz ?? 0, lx: lean?.[0] ?? 0, lz: lean?.[1] ?? 0, lod, hide, plume: g.plume, key, harm: 0, quiet: false };
      items.add(it);
      pose(it, 1, 1, 0, 0);
      pick(it);
      return it;
    },
    lean(it, right, front, stiff = false) { it.right = right; it.front = front; it.stiff = stiff; if (stiff) { it.gx = it.gz = 0; pose(it, 1, 1, 0, 0); return; } const c = Math.cos(it.yaw), n = Math.sin(it.yaw); it.gx = right * c + front * n; it.gz = front * c - right * n; pose(it, 1, 1, 0, 0); },
    remove(it) {
      if (it.id < 0) return;
      mesh.deleteInstance(it.id);
      items.delete(it);
      it.id = -1;
    },
    refresh() { for (const it of items) pick(it); },
    stats: () => sizes,
    // Kit geometry stays cached for the next zone; the batch's own copy goes.
    dispose() { mesh.dispose(); items.clear(); },
  };
}
