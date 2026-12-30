import * as THREE from 'three';
import { TRUNK_TURN, GATHER_BEATS, nodesNear, type CraftNode } from '@frontier/shared/crafts';
import type { GameContext, GameModule } from '../../contracts.ts';
import { craftStore } from '../../game/craftStore.ts';
import { propGeometrySliced } from '../env/kit/prop.ts';
import { toonStructureMaterial } from '../materials/index.ts';
import { nodeProp, treeProp, VARIANTS } from './models.ts';

/**
 * Veins, trunks and patches: drawn from the shared table, not from entities, so that one sees them long before the server speaks
 * of them. Each kind is made once, in slices, when somebody first comes near one. Whoever takes something sees it go piece by piece.
 */
const SEEN_M = 150, GONE_M = 165, LOOK_EVERY_M = 8, GROW_S = 0.5, SLICE = 260, CARVE_MS = 2.5;
/** Larger than life, as everything one is meant to find: a vein has to be seen from the road. */
const LARGE: Readonly<Record<string, number>> = { metal: 1.32, timber: 1.12, fibre: 1.22, herb: 1.2 };
interface Shown { n: CraftNode; mesh: THREE.Mesh; taken: boolean; /** 0..1: it comes up out of the ground instead of popping up. */ up: number; shake: number; at: number }

/** Shared by all zones and sessions: a dozen small shapes. */
interface Shape { geo: THREE.BufferGeometry | null; next: (() => THREE.BufferGeometry | null) | null }
const shapes = new Map<string, Shape>();
/** A tree that stands is drawn with the wood: here only the ring that says it can be felled, and its stump. */
const keyOf = (n: CraftNode, taken: boolean): string => n.tree ? `tree:${n.material.id}:${taken}` : `${n.material.id}:${n.seed % VARIANTS}:${taken}`;
function shape(key: string): Shape {
  let s = shapes.get(key);
  if (!s) shapes.set(key, s = { geo: null, next: null });
  return s;
}

export const createCraftNodes = (ctx: GameContext): GameModule => {
  const group = new THREE.Group(), shown = new Map<string, Shown>(), waiting = new Set<string>(), { state, bus } = ctx;
  group.name = 'materials'; ctx.scene.add(group);
  let zone: string | null = null, lookedX = 1e9, lookedZ = 1e9, version = -1;

  const make = (n: CraftNode, taken: boolean): THREE.BufferGeometry | null => {
    const key = keyOf(n, taken), s = shape(key);
    if (s.geo) return s.geo;
    waiting.add(key);
    s.next ??= propGeometrySliced(n.tree ? treeProp(n.material, taken) : nodeProp(n.material, (n.seed % VARIANTS) * 31 + 1, taken), SLICE);
    return null;
  };
  const lie = (s: Shown): void => {
    const { n, mesh } = s, y = ctx.groundHeight(n.x, n.z), e = 0.7, dx = (ctx.groundHeight(n.x + e, n.z) - ctx.groundHeight(n.x - e, n.z)) / (2 * e), dz = (ctx.groundHeight(n.x, n.z + e) - ctx.groundHeight(n.x, n.z - e)) / (2 * e);
    if (n.tree) { mesh.position.set(n.x, y - 0.05, n.z); mesh.quaternion.setFromAxisAngle(Y, n.yaw); return; }
    // A trunk lies the way the hill lies, what grows stands up; rock is in between.
    const k = n.material.family === 'timber' ? 1 : n.material.family === 'metal' ? 0.5 : 0.25;
    up.set(-dx * k, 1, -dz * k).normalize(); tilt.setFromUnitVectors(Y, up); turn.setFromAxisAngle(Y, n.yaw + (n.material.family === 'timber' ? TRUNK_TURN : 0));
    mesh.position.set(n.x, y - (n.material.family === 'metal' ? 0.12 : 0.03), n.z); mesh.quaternion.copy(tilt).multiply(turn);
  };
  const Y = new THREE.Vector3(0, 1, 0), up = new THREE.Vector3(), tilt = new THREE.Quaternion(), turn = new THREE.Quaternion();

  const look = (x: number, z: number): void => {
    lookedX = x; lookedZ = z; version = craftStore.version;
    // Whoever has come from afar has no use for what was near him there. What has been carved of it is kept.
    waiting.clear();
    for (const [id, s] of shown) if ((s.n.x - x) ** 2 + (s.n.z - z) ** 2 > GONE_M ** 2) { group.remove(s.mesh); shown.delete(id); }
    // What lies nearest is made first: on arrival nobody stands before an empty place.
    for (const n of nodesNear(zone ?? '', x, z, SEEN_M).sort((a, b) => (a.x - x) ** 2 + (a.z - z) ** 2 - (b.x - x) ** 2 - (b.z - z) ** 2)) {
      const taken = !craftStore.grown(n.id), old = shown.get(n.id);
      if (old && old.taken === taken) continue;
      const geo = make(n, taken);
      if (!geo) continue;
      if (old) { old.mesh.geometry = geo; old.taken = taken; if (!taken) old.up = 0.4; continue; }
      const mesh = new THREE.Mesh(geo, toonStructureMaterial()), far = (n.x - x) ** 2 + (n.z - z) ** 2 > 60 ** 2;
      mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.userData.node = n.id;
      const s: Shown = { n, mesh, taken, up: far ? 0 : 1, shake: 0, at: 0 };
      lie(s); shown.set(n.id, s); group.add(mesh); pose(s);
    }
  };
  const pose = (s: Shown): void => {
    const g = s.up * s.up * (3 - 2 * s.up), size = s.n.tree ? s.n.tree.r : s.n.size * (LARGE[s.n.material.family] ?? 1) * (0.2 + 0.8 * g), j = s.shake > 0 ? Math.sin(s.at * 70) * s.shake : 0;
    s.mesh.scale.set(size * (1 + j * 0.05), s.n.tree ? 1 : size * (1 - j * 0.07), size * (1 + j * 0.05));
    s.mesh.updateMatrix(); s.mesh.matrixWorldNeedsUpdate = true;
  };

  const off = bus.on('local:beat', (b) => { const s = b.node === undefined ? undefined : shown.get(b.node); if (s) { s.shake = b.n === GATHER_BEATS.length - 1 ? 1.5 : 1; s.at = 0; } });
  return {
    update(dt) {
      const me = state.me;
      if (state.zone !== zone) { zone = state.zone; for (const s of shown.values()) group.remove(s.mesh); shown.clear(); lookedX = 1e9; }
      if (!me || !zone) return;
      // A few slices per picture, as long as they take no time worth speaking of: nobody notices that somebody is still carving.
      for (const from = performance.now(); waiting.size > 0 && performance.now() - from < CARVE_MS;) { const [key] = waiting, s = shapes.get(key!)!; s.geo ??= s.next?.() ?? null; if (s.geo) { s.next = null; waiting.delete(key!); lookedX = 1e9; } }
      if ((me.x - lookedX) ** 2 + (me.z - lookedZ) ** 2 > LOOK_EVERY_M ** 2 || version !== craftStore.version || craftStore.due(performance.now())) look(me.x, me.z);
      for (const s of shown.values()) if (s.up < 1 || s.shake > 0) { s.up = Math.min(1, s.up + dt / GROW_S); s.at += dt; s.shake = Math.max(0, s.shake - dt * 5); pose(s); }
    },
    dispose() { off(); ctx.scene.remove(group); shown.clear(); },
  };
};
