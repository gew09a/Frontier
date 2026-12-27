import * as THREE from 'three';
import { loosened } from '../render/materials/geo/loose.ts';
import { propGeometry } from '../render/env/kit/prop.ts';
import { thingMaterial } from '../render/env/dungeon/material.ts';
import { ABBEY_PIECES } from '../render/env/dungeon/pieces/abbey.ts';
import { styleOf } from '../render/env/dungeon/styles.ts';
import { paintLight } from '../render/env/dungeon/things.ts';
import type { EnvModeContext } from './env-mode.ts';

/**
 * What stands in the abbey's valley, piece by piece, in the light of the river:
 *   ?mode=abbey&pieces=abbey_press[:v],abbey_crane[&plain=1][&yaw=30][&pitch=-12][&gap=14][&d=24][&y=4]
 */
export function abbeyScene({ q, scene, camera, renderer }: EnvModeContext): void {
  scene.background = new THREE.Color('#46545a'); scene.fog = new THREE.Fog('#46545a', 60, 420);
  const mat = thingMaterial(), light = (_x: number, y: number, _z: number, nx: number, ny: number, nz: number, _r: string, out: Float32Array): void => { const up = 0.5 + 0.5 * ny, side = Math.max(0, nx * -0.4 + ny * 0.5 + nz * 0.55), low = 0.75 + 0.25 * Math.min(1, y / 8); out[0] = (0.24 + 0.34 * up + 0.52 * side) * low; out[1] = (0.28 + 0.4 * up + 0.56 * side) * low; out[2] = (0.29 + 0.4 * up + 0.52 * side) * low; };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4d5350' })); scene.add(floor);
  const all = new THREE.Group(); scene.add(all);
  const look = (s: URLSearchParams): object => {
    all.clear(); const list = (s.get('pieces') ?? 'abbey_press').split(','), gap = Number(s.get('gap') ?? 14), plain = s.get('plain') === '1', where = { style: styleOf('open'), tall: 20, s: 1 }, tris: Record<string, number> = {};
    list.forEach((k, i) => { const [kind, v] = k.split(':'), p = ABBEY_PIECES[kind!]!, prop = plain && p.plain ? p.plain(Number(v ?? 0), where) : p.build(Number(v ?? 0), where), g = loosened(propGeometry(prop)), m = new THREE.Matrix4(); tris[k] = g.index!.count / 3; const o = new THREE.Mesh(paintLight(g, light, m, ''), mat); o.position.x = (i - (list.length - 1) / 2) * gap; o.rotation.y = (Number(s.get('turn') ?? 0) * Math.PI) / 180; all.add(o); });
    const yaw = (Number(s.get('yaw') ?? 25) * Math.PI) / 180, d = Number(s.get('d') ?? 24), pitch = (Number(s.get('pitch') ?? -12) * Math.PI) / 180, y = Number(s.get('y') ?? 4);
    camera.fov = Number(s.get('fov') ?? 40); camera.near = 0.1; camera.far = 900; camera.position.set(Math.sin(yaw) * d * Math.cos(pitch), y - Math.sin(pitch) * d, Math.cos(yaw) * d * Math.cos(pitch)); camera.lookAt(0, y, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    return { tris };
  };
  const again = (query: string): object => { const extra = look(new URLSearchParams(query)), draw = (window as unknown as { __draw?: () => void }).__draw ?? (() => renderer.render(scene, camera)); renderer.info.reset(); draw(); return { ...extra }; };
  Object.assign(window, { __extra: look(q), __again: again });
}
