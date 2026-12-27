import * as THREE from 'three';
import { finish } from '../steps.ts';
import { createLightRig } from '../render/env/lights.ts';
import { createAir } from '../render/env/dungeon/air.ts';
import { createLiveLamps } from '../render/env/dungeon/live.ts';
import { placeSteps, type Place, type PlaceView } from '../render/env/dungeon/world/place.ts';
import { landHeight } from '../render/env/dungeon/world/land.ts';
import { PLAIN } from '../render/graphics.ts';
import { outlineMaterial, toonCharacterMaterial, worldUniforms } from '../render/materials/index.ts';
import { clearLens, updateSeeThrough } from '../render/seeThrough.ts';
import type { EnvModeContext } from './env-mode.ts';
import { simulate, spawnUnit } from './simulate.ts';

/**
 * Great places, tried out before a dungeon has them: no zone of the game.
 *   ?mode=deep&scene=hollow[&at=reveal|bridge|door|nave|...][&x=&z=][&yaw=deg][&d=7][&h=3.2][&pitch=-6][&hero=warrior|0][&foes=a,b][&cell=1][&mirror=0.5]
 */
const async0 = (f: (o: { cell: number; mirror: number; key: number }) => { place: Place }) => (o: { cell: number; mirror: number; key: number }): Place => f(o).place;
type View = readonly [x: number, z: number, yaw: number, d?: number, h?: number, pitch?: number, y?: number];
const SCENES: Record<string, () => Promise<{ make: (o: { cell: number; mirror: number; key: number }) => Place; views: Record<string, View> }>> = {
  hollow: async () => ({ make: (await import('./deep/hollow.ts')).hollow, views: {
    reveal: [50.5, 40, 215, 7, 3.6, -7], ledge: [58, 27, 222, 6.5, 3.2, -4], bridge: [44, -18.2, 250, 6.5, 3, 5, 5], court: [-4, -21, 180, 7, 2.6, 12], door: [-4, -37, 180, 7, 2.6, 10], nave: [-4, -52, 180, 7, 2.8, 9], back: [-4, -70, 0, 7, 3, 8], fallen: [-9, -66, 160, 7, 3, 14], gallery: [-62, 6, 120, 6.5, 3.2, -2], rock: [61.5, 6, 100, 5, 2.2, 14], up: [-6, -26, 20, 7, 3.2, 16],
  } }),
  abbey: async () => ({ make: async0((await import('./deep/grounds.ts')).abbey), views: {
    sight: [56, 86, 191, 7, 3.4, -7], down: [50, 87, 215, 6.5, 3.4, -20], vines: [-30, 106, 175, 7, 3.2, -6], hythe: [78, 30, 200, 7, 3, 7], way: [73, -16, 235, 7, 3, 8], back: [30, -46, 20, 7, 3, 10], street: [-20, 38, 95, 7, 3, 6], court: [28, -58, 200, 7, 3, 14], nave: [-40, -88, 90, 7, 3, 8], rows: [-40, -136, 180, 7, 3, 2], crossing: [6, -76, 120, 7, 3, 14], over: [-10, 60, 180, 60, 48, -28, 0],
  } }),
};
export async function deepScene({ q, scene, camera, renderer }: EnvModeContext): Promise<void> {
  const { make, views } = await SCENES[q.get('scene') ?? 'hollow']!(), num0 = (k: string, d: number): number => Number(q.get(k) ?? d), t0 = performance.now(), p = make({ cell: num0('cell', PLAIN ? 2 : 1), mirror: num0('mirror', PLAIN ? 0 : 0.5), key: num0('key', PLAIN ? 1024 : 2048) }), view: PlaceView = finish(placeSteps(p)), created = Math.round(performance.now() - t0);
  scene.add(view.object);
  const rig = createLightRig(18), live = createLiveLamps(p.lamps.filter((l) => l.flame > 0), view.light, rig), rooms: ReadonlySet<string> = new Set(['']), g = { height: (x: number, z: number) => landHeight(p.land, x, z), roomAt: () => null, inside: () => true };
  const air = createAir({ props: [], rooms: [], floors: [] }, g, [], p.lamps); air.refresh(rooms);
  scene.add(rig.group, live.object, air.object);
  clearLens(toonCharacterMaterial()); clearLens(outlineMaterial());
  const fog = new THREE.Fog(0, 1, 2), focus = new THREE.Vector3(), cast = new THREE.Group(); scene.fog = fog; scene.add(cast);
  let clock = 10;
  const look = (s: URLSearchParams): object => {
    const num = (k: string, d: number): number => Number(s.get(k) ?? d), v = views[s.get('at') ?? Object.keys(views)[0]!] ?? Object.values(views)[0]!, x = num('x', v[0]), z = num('z', v[1]), yaw = (num('yaw', v[2]) * Math.PI) / 180, d = num('d', v[3] ?? 6.5), h = num('h', v[4] ?? 3.1), pitch = (num('pitch', v[5] ?? -8) * Math.PI) / 180, y = num('y', v[6] ?? g.height(x, z)), dx = Math.sin(yaw), dz = Math.cos(yaw), cx = x - dx * d, cz = z - dz * d;
    camera.fov = num('fov', 58); camera.near = 0.1; camera.far = 900; camera.position.set(cx, y + h, cz); camera.lookAt(cx + dx * Math.cos(pitch), camera.position.y + Math.sin(pitch), cz + dz * Math.cos(pitch)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    cast.clear();
    const put = (unit: string, px: number, pz: number, a: number, py = g.height(px, pz)): void => { const u = spawnUnit(unit, Math.round(px * 7 + pz)); simulate(u, unit, 'idle', 0.3); u.object.position.set(px, py, pz); u.object.rotation.y = a; cast.add(u.object); };
    const hero = s.get('hero') ?? 'warrior'; if (hero !== '0') put(hero, x, z, yaw, y); updateSeeThrough(camera, x, y, z, hero === '0' ? 0 : 1);
    if (s.has('foes')) s.get('foes')!.split(',').forEach((u, i) => { const e = 9 + i * 5, side = (i % 3 - 1) * 4; put(u, x + dx * e + dz * side, z + dz * e - dx * side, yaw + Math.PI); });
    focus.set(x, y, z); rig.follow(focus);
    for (let t = 0; t < 5; t += 0.1) { clock += 0.1; live.update(0.1, clock, x, y, z, '', rooms); }
    view.update(clock, camera.position); air.update(x, y, z, view.fog, 40, 320, '');
    fog.color.copy(view.fog); fog.near = 24; fog.far = 420; scene.background = view.fog; worldUniforms.uWind.value.z = 0.25;
    return { createMs: created, counts: view.counts };
  };
  const again = (query: string): object => { const extra = look(new URLSearchParams(query)), draw = (window as unknown as { __draw?: () => void }).__draw ?? (() => renderer.render(scene, camera)); renderer.info.reset(); draw(); return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ...extra }; };
  Object.assign(window, { __extra: look(q), __again: again });
}
