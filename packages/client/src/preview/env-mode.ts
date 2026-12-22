import * as THREE from 'three';
import { SANDBOX } from '@frontier/shared';
import { createEnvironment, propKit } from '../render/env/index.ts';
import { createMeshBuilder } from '../render/materials/geo/index.ts';
import { PAL, toonWorldMaterial } from '../render/materials/index.ts';
import { simulate, spawnUnit } from './simulate.ts';

export interface EnvModeContext { q: URLSearchParams; scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer }

/** [position, look-at, fov]. `game` matches the in-game chase camera: 3 m up, 8 m back. */
const CAMS: Record<string, [[number, number, number], [number, number, number], number]> = {
  game: [[0, 3.4, 13], [0, 1.3, 3], 58], spawn: [[0, 3.6, 21.4], [0, 1.4, 11], 58], arena: [[1.5, 3.3, -1], [0, 1.6, -12], 58],
  entry: [[1.64, 1.95, 18.1], [0.9, 1.25, 13.2], 58],
  south: [[0, 3.4, -4], [0, 1.4, 6], 58], west: [[8, 3.4, 0], [-3, 1.2, -1], 58], east: [[-8, 3.4, 3], [4, 1.2, 1], 58], high: [[0, 34, 30], [0, 0, -2], 50], top: [[0, 60, 0.1], [0, 0, 0], 36],
};

/** Every kit piece on a plinthless line, for checking scale and colour outside a layout. */
export function kitScene({ q, scene, camera }: EnvModeContext): void {
  const rows: [string, propKit.Prop, number][] = q.get('set') === 'ashen'
    ? [['shards', propKit.shards(3, 1), 3], ['brazier', propKit.brazier(1.25, 2), 2], ['warBanner', propKit.warBanner(4, 3), 2], ['stakes', propKit.stakes(3, 1.5, 4), 4], ['tent', propKit.tent(2, 3, 5), 5], ['bones', propKit.bonePile(6), 2], ['fissure', propKit.fissure(4, 7), 5], ['deadtree', propKit.deadTree(4, 8), 4], ['spire', propKit.spire(12, 9), 6]]
    : [['house', propKit.house(4, 5, 1), 6.5], ['house 2', propKit.house(4.6, 5, 2, 2, PAL.teal), 7], ['tower', propKit.tower(1.7, 8, 3), 5], ['wall', propKit.wall(3, 1.2, 4, 0.4), 4], ['palisade', propKit.palisade(3, 2.2, 5), 4], ['banner', propKit.banner(3.6, 6), 2.4], ['column', propKit.ruinColumn(0.8, 3.4, 7), 2.6], ['fence', propKit.fence(1.6, 1.1, 8), 4], ['lantern', propKit.lanternPost(2.7), 2], ['boulder', propKit.boulder(1.1, 2.4, 9), 3.4], ['tree', propKit.tree(5, 10), 4.4], ['pine', propKit.pine(6, 11), 3.4], ['bush', propKit.bush(0.8, 12), 2]];
  const mb = createMeshBuilder(false), total = rows.reduce((a, r) => a + r[2], 0);
  let x = -total / 2;
  for (const [, prop, w] of rows) { propKit.stamp(mb, prop, { p: [x + w / 2, 0, 0], yaw: 0.3 }); x += w; }
  const mesh = new THREE.Mesh(mb.build(false), toonWorldMaterial());
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  camera.position.set(0, 7, total * 0.62); camera.fov = 45; camera.lookAt(0, 2.6, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}

/** The whole sandbox, optionally populated the way the server populates it. */
export function envScene({ q, scene, camera, renderer }: EnvModeContext): void {
  const env = createEnvironment(SANDBOX), [p, t, fov] = CAMS[q.get('cam') ?? 'game'] ?? CAMS.game!;
  scene.add(env.object);
  const tris: Record<string, number> = {};
  env.object.traverse((o) => { if (o instanceof THREE.Mesh) { const g = o.geometry as THREE.BufferGeometry; tris[o.name || 'scatter'] = (tris[o.name || 'scatter'] ?? 0) + ((g.index?.count ?? g.getAttribute('position').count) / 3) * (o instanceof THREE.InstancedMesh ? o.count : 1); } });
  if (q.has('stats')) console.warn(JSON.stringify(tris));
  scene.fog = new THREE.Fog(env.mood.fog, env.mood.fogNear, env.mood.fogFar);
  scene.background = env.mood.fog;
  camera.fov = fov; camera.near = 0.1; camera.far = 900;
  camera.position.set(...p); camera.lookAt(...t);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  renderer.toneMappingExposure = env.mood.exposure;

  if (q.has('units')) {
    const put = (unit: string, x: number, z: number, yaw: number, anim = 'ready', at = 0) => {
      const v = spawnUnit(unit, Math.round(x * 13 + z * 7));
      simulate(v, unit, anim, at);
      v.object.position.x = x; v.object.position.y += SANDBOX.height(x, z); v.object.position.z = z; v.object.rotation.y = yaw;
      scene.add(v.object);
    };
    if (q.get('units') === 'entry') put(q.get('unit') ?? 'warrior', 0, 13.2, 0.35, 'idle', 0.5);
    else if (q.get('units') === 'fight') {
      put('warrior', 0, 5.2, Math.PI, 'attack', 0.15); put('mage', -3.2, 8.6, Math.PI - 0.3, 'cast:channel', 1.3); put('ranger', 3.6, 8.2, Math.PI + 0.2, 'cast:shoot', 1.2);
      put('skirmisher', -0.9, 3.0, 0.3, 'attack', 0.24); put('skirmisher', 2.4, 2.6, -0.5, 'dash', 0.2); put('brute', -4.4, -0.6, 0.6, 'cast:slam', 1.4); put('cultist', 6.2, -3.6, -0.4, 'cast:channel', 1.5); put('champion', 0, -11, 0, 'ready');
      put('cinderling', 3.4, -1.2, -0.3, 'run'); put('cinderling', 1.6, -2.4, 0.1, 'run', 0.2);
    } else {
      put('warrior', 0, 5, Math.PI, 'idle');
      for (const s of SANDBOX.spawns) put(s.enemy, s.x, s.z, Math.atan2(-s.x, 13 - s.z), 'idle');
    }
  }
  env.update(0, Number(q.get('t') ?? 3), new THREE.Vector3(0, 0, camera.position.z - 7));
}
