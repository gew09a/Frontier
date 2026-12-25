import * as THREE from 'three';
import { createLookout } from '../render/env/lookout.ts';
import type { EnvModeContext } from './env-mode.ts';
import { simulate, spawnUnit } from './simulate.ts';

/** What stands behind the login, from where the login sees it (game/entryScene.ts). &who=warrior|mage|ranger|everyone, &time=0, &level=0..3 */
export function lookoutScene({ q, scene, camera, renderer }: EnvModeContext): void {
  const env = createLookout(), fog = new THREE.Fog(0, 1, 2), y = env.height(0, 0), a = Math.sin(Number(q.get('time') ?? 0) * 0.12) * 0.07 + 0.32;
  env.setDetail!(Number(q.get('level') ?? 3) as 0 | 1 | 2 | 3); scene.add(env.object); scene.fog = fog;
  camera.fov = 58; camera.near = 0.1; camera.far = 1600; camera.position.set(Math.sin(a) * 5.2, y + 1.75, Math.cos(a) * 5.2); camera.lookAt(0, y + 1.15, 0); camera.rotateY(0.3 * Math.min(1, camera.aspect / 1.78)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const put = (unit: string, x: number, z: number, yaw: number): void => { const v = spawnUnit(unit, Math.round(x * 13 + z * 7)); simulate(v, unit, 'idle', 0.5); v.object.position.set(x, env.height(x, z), z); v.object.rotation.y = yaw; scene.add(v.object); };
  if (q.get('who') === 'everyone') { put('warrior', 0, 0.35, 0.3); put('mage', -1.35, -0.75, 0.55); put('ranger', 1.3, -0.6, 0.05); } else put(q.get('who') ?? 'warrior', 0, 0, 0.35);
  for (let t = 0; t < 3; t += 0.1) env.update(0.1, 10 + t, new THREE.Vector3(), camera);
  fog.color.copy(env.mood.fog); fog.near = env.mood.fogNear; fog.far = env.mood.fogFar; scene.background = env.mood.sky; renderer.toneMappingExposure = env.mood.exposure;
}
