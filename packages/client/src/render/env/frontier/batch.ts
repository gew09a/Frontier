import * as THREE from 'three';
import { structureDepthMaterial, toonBatchMaterial } from '../../materials/index.ts';
import { KIT, type KitId, type Plume } from '../kit/structures.ts';
import { propGeometry } from '../kit/prop.ts';
import { dist } from '../noise.ts';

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
  sx: number; sy: number; sz: number;
  /** Beyond this distance the silhouette version is drawn. */
  lod: number;
  /** Beyond this it is not drawn at all. */
  hide: number;
  shown: 0 | 1 | 2;
  plume: Plume | null;
  /** Still rising: no smoke yet. */
  quiet: boolean;
}

interface Model { near: THREE.BufferGeometry; far: THREE.BufferGeometry; plume: Plume | null }
let models: Map<string, Model> | null = null;

/** All kit geometry, built once per page. Runs behind the loading screen. */
function kitModels(): Map<string, Model> {
  if (models) return models;
  models = new Map();
  for (const id of Object.keys(KIT) as KitId[]) {
    const e = KIT[id];
    for (let v = 0; v < e.variants; v++) models.set(`${id}:${v}`, { near: propGeometry(e.build(v, 0)), far: propGeometry(e.build(v, 1)), plume: e.plume?.(v) ?? null });
  }
  return models;
}

export interface WorldBatch {
  readonly mesh: THREE.BatchedMesh;
  readonly items: ReadonlySet<Item>;
  add(id: KitId, variant: number, x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, lod: number, hide: number): Item;
  remove(item: Item): void;
  /** Temporary pose while something rises or falls: vertical stretch, sinking, tilt. */
  pose(item: Item, stretch: number, spread: number, sink: number, tilt: number): void;
  /** Re-pick near/far/hidden around a point. Cheap, but only call it when the player has moved a few metres. */
  refresh(x: number, z: number): void;
  /** Triangles per model, for budgets: [id, near, far]. */
  stats(): [string, number, number][];
  dispose(): void;
}

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');

export function createWorldBatch(capacity: number): WorldBatch {
  const kit = kitModels();
  let verts = 0, idx = 0;
  for (const m of kit.values()) for (const g of [m.near, m.far]) { verts += g.getAttribute('position').count; idx += g.index!.count; }
  const mesh = new THREE.BatchedMesh(capacity, verts, idx, toonBatchMaterial());
  mesh.name = 'world';
  mesh.customDepthMaterial = structureDepthMaterial();
  mesh.castShadow = mesh.receiveShadow = true;
  // Per-instance culling does the work; the whole-mesh test would only ever say yes.
  mesh.frustumCulled = false;
  mesh.sortObjects = false;
  const ids = new Map<string, { near: number; far: number }>();
  for (const [key, m] of kit) ids.set(key, { near: mesh.addGeometry(m.near), far: mesh.addGeometry(m.far) });

  const items = new Set<Item>();
  let fx = 0, fz = 0;

  const pick = (it: Item): void => {
    const d = dist(it.x - fx, it.z - fz), slack = it.shown === 1 ? 5 : 0;
    const want: 0 | 1 | 2 = d > it.hide ? 0 : d < it.lod + slack ? 1 : 2;
    if (want === it.shown) return;
    if ((want === 0) !== (it.shown === 0)) mesh.setVisibleAt(it.id, want !== 0);
    if (want) mesh.setGeometryIdAt(it.id, want === 1 ? it.near : it.far);
    it.shown = want;
  };
  const pose: WorldBatch['pose'] = (it, stretch, spread, sink, tilt) => {
    if (it.id < 0) return;
    M.compose(P.set(it.x, it.y - sink, it.z), Q.setFromEuler(E.set(tilt, it.yaw, tilt * 0.6)), S.set(it.sx * spread, Math.max(0.001, it.sy * stretch), it.sz * spread));
    mesh.setMatrixAt(it.id, M);
  };

  return {
    mesh, items, pose,
    add(id, variant, x, y, z, yaw, sx, sy, sz, lod, hide) {
      const key = `${id}:${variant}`, g = ids.get(key)!;
      const it: Item = { id: mesh.addInstance(g.far), near: g.near, far: g.far, x, y, z, yaw, sx, sy, sz, lod, hide, shown: 2, plume: kit.get(key)!.plume, quiet: false };
      items.add(it);
      pose(it, 1, 1, 0, 0);
      pick(it);
      return it;
    },
    remove(it) {
      if (it.id < 0) return;
      mesh.deleteInstance(it.id);
      items.delete(it);
      it.id = -1;
    },
    refresh(x, z) { fx = x; fz = z; for (const it of items) pick(it); },
    stats: () => [...kit].map(([k, m]) => [k, m.near.index!.count / 3, m.far.index!.count / 3]),
    // Kit geometry stays cached for the next zone; the batch's own copy goes.
    dispose() { mesh.dispose(); items.clear(); },
  };
}
