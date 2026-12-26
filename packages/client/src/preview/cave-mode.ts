import * as THREE from 'three';
import { CAVES, CONTINENT, caveFloor, collisionForZone, contHeight, createMoveState, onSheet, sheetOf, stepMovement, theLand, trueX, underlandOf, type CollisionWorld } from '@frontier/shared';
import { ensureLand } from '../net/land.ts';
import { createOrbitCamera } from '../render/camera.ts';
import { createCaves } from '../render/env/caves/index.ts';
import { createAtmosphere } from '../render/env/continent/atmosphere.ts';
import { dayClock } from '../render/env/continent/day.ts';
import { landUniforms } from '../render/env/continent/ground.ts';
import { loadGrounds } from '../render/env/continent/groundPictures.ts';
import { createLabour } from '../render/env/continent/labour.ts';
import { createTerrain } from '../render/env/continent/terrain.ts';
import { createWorkshop } from '../render/env/continent/workshop.ts';
import { outlineMaterial, toonCharacterMaterial, viewFocus, worldUniforms } from '../render/materials/index.ts';
import { clearLens, updateSeeThrough } from '../render/seeThrough.ts';
import type { EnvModeContext } from './env-mode.ts';
import { simulate, spawnUnit } from './simulate.ts';

/**
 * A cave and the bare land over it, without anything that grows or stands there: quick to have.
 *   ?mode=cave&x=&z=&yaw=deg[&sheet=1][&d=6][&h=2.6][&pitch=-6][&t=0.45][&hero=warrior|0][&foes=a,b][&folk=1]
 *   &walk=x,z;x,z;…[&sec=4][&from=1]: the game's own feet along these places and its own camera, and the picture after so many seconds.
 */
export async function caveScene({ q, scene, camera, renderer }: EnvModeContext): Promise<void> {
  await ensureLand(); await loadGrounds();
  const land = theLand(), labour = createLabour(createWorkshop(land, () => []), null), terrain = createTerrain(labour), t0 = performance.now(), caves = createCaves(contHeight), air = createAtmosphere(() => caves.inside), under = underlandOf('continent', contHeight)!;
  const above = new THREE.Group(), cast = new THREE.Group(), fog = new THREE.Fog(0, 1, 2), focus = new THREE.Vector3(), eye = new THREE.Vector3();
  above.add(terrain.object); scene.add(above, air.object, caves.object, cast); scene.fog = fog; landUniforms.uReach.value = 96;
  clearLens(toonCharacterMaterial()); clearLens(outlineMaterial());
  let clock = 10, world: CollisionWorld | null = null, made = 0;
  const update = (dt: number): void => {
    clock += dt; worldUniforms.uTime.value = clock; viewFocus.on = true; viewFocus.x = focus.x; viewFocus.z = focus.z; eye.copy(camera.position);
    air.update(dt, focus, eye, contHeight(focus.x, focus.z)); caves.update(dt, clock, focus, eye, air.hour.day, air);
    above.visible = air.sky.visible = !caves.shut;
  };
  const settle = (): void => {
    terrain.look(eye); caves.look(focus.x, focus.z); const at = performance.now();
    while (caves.work(performance.now() + 50));
    if (!made) made = performance.now() - at;
    for (let i = 0; i < 20000; i++) { const more = terrain.order(), work = labour.work(performance.now() + 50, true); if (!work && (!more || (i > 50 && !terrain.wants(140)))) break; }
  };
  const look = (s: URLSearchParams): object => {
    const num = (k: string, d: number) => Number(s.get(k) ?? d), x = num('x', -3840), z = num('z', 2298), yaw = (num('yaw', 90) * Math.PI) / 180, d = num('d', 6), h = num('h', 2.6), pitch = (num('pitch', -6) * Math.PI) / 180, sheet = num('sheet', 0), dx = Math.sin(yaw), dz = Math.cos(yaw);
    const cave = (px: number, pz: number) => under.caveAt(onSheet(px, Math.max(1, sheet)), pz), high = (px: number, pz: number, on = sheet): number => { const c = on > 0 ? cave(px, pz) : null; return c ? caveFloor(c.sheet, px, pz) : contHeight(px, pz); };
    dayClock.fixed = num('t', 0.45); camera.fov = num('fov', 58); camera.near = 0.1; camera.far = 9000; camera.updateProjectionMatrix();
    cast.clear(); cast.visible = true;
    const put = (unit: string, px: number, py: number, pz: number, a: number) => { const u = spawnUnit(unit, Math.round(px * 7 + pz)); simulate(u, unit, 'idle', 0.3); u.object.position.set(px, py, pz); u.object.rotation.y = a; cast.add(u.object); };
    const hero = s.get('hero') ?? (h > 8 ? '0' : 'warrior');
    focus.set(x, high(x, z), z); caves.sheet = sheet;
    const cx = x - dx * d, cz = z - dz * d;
    camera.position.set(cx, high(x, z) + h, cz); camera.lookAt(cx + dx * Math.cos(pitch), camera.position.y + Math.sin(pitch), cz + dz * Math.cos(pitch)); camera.updateMatrixWorld();
    eye.copy(camera.position); settle();
    for (let t = 0; t < 7; t += 0.1) update(0.1);
    let walked: object = {};
    if (s.has('walk') || s.has('orbit')) {
      const way = (s.get('walk') ?? `${x},${z}`).split(';').map((p) => p.split(',').map(Number) as [number, number]), w = (world ??= collisionForZone(CONTINENT)), me = createMoveState(onSheet(way[0]![0], num('from', sheet)), way[0]![1], 0, w), orbit = createOrbitCamera(camera, { shake: false, mouseSensitivity: 1 } as Parameters<typeof createOrbitCamera>[1]);
      orbit.setWorld(w); orbit.setClosed((a, b) => caves.closed(a, b));
      let a = s.has('yaw') || !way[1] ? yaw : Math.atan2(way[1][0] - way[0]![0], way[1][1] - way[0]![1]), k = 1, out = 0; orbit.snap(a); orbit.pitch = num('tilt', 0.24);
      const steps = Math.max(s.has('orbit') ? 60 : 1, num('sec', 0) * 60);
      for (let i = 0; i < steps; i++) {
        const tx = trueX(me.x), to = way[k] ?? way.at(-1)!, ax = to[0] - tx, az = to[1] - me.z, far = Math.hypot(ax, az), go = k < way.length ? 1 / (far || 1) : 0; if (far < 0.5 && k < way.length) k++;
        let e = Math.atan2(ax, az) - a; e -= Math.round(e / (Math.PI * 2)) * Math.PI * 2; if (go) a += Math.max(-0.07, Math.min(0.07, e * 0.09));
        stepMovement(me, { seq: i, mx: ax * go, mz: az * go, yaw: a, jump: false }, 6.6, w); if (sheetOf(me.x) === 0) out++;
        caves.sheet = sheetOf(me.x); orbit.yaw = a; focus.set(trueX(me.x), me.y, me.z); orbit.update(1 / 60, focus.x, me.y, me.z);
        if (i % 240 === 0) { eye.copy(camera.position); settle(); }
        update(1 / 60);
      }
      if (hero !== '0') put(hero, focus.x, me.y, focus.z, a); cast.visible = !orbit.closed || orbit.faded < 0.98;
      updateSeeThrough(camera, focus.x, me.y, focus.z, 1, orbit.blockers, orbit.closed, orbit.faded);
      walked = { at: `${focus.x.toFixed(1)},${me.z.toFixed(1)}`, sheet: caves.sheet, back: +orbit.distance.toFixed(1), closed: orbit.closed };
    } else if (hero !== '0') { put(hero, x, high(x, z), z, yaw); updateSeeThrough(camera, x, high(x, z), z, 0); } else updateSeeThrough(camera, x, high(x, z), z, 0);
    if (s.has('foes')) s.get('foes')!.split(',').forEach((u, i) => { const px = focus.x + dx * [6, 11, 17][i % 3]! + dz * (i % 3 - 1) * 1.6, pz = focus.z + dz * [6, 11, 17][i % 3]! - dx * (i % 3 - 1) * 1.6; put(u, px, high(px, pz), pz, yaw + Math.PI); });
    // Who lives there, where he stands.
    if (s.has('folk')) for (const c of CAVES) { for (const p of c.life?.spawns ?? []) put(p.enemy, p.x, high(p.x, p.z, 1), p.z, p.yaw ?? (p.x + p.z) % 6); for (const p of c.life?.people ?? []) put(p.id, p.x, high(p.x, p.z, 1), p.z, p.yaw ?? 0); }
    if (s.has('lens')) { const [lx, ly, lz] = s.get('lens')!.split(',').map(Number); camera.position.set(lx!, ly!, lz!); camera.lookAt(focus.x, focus.y + 1.3, focus.z); camera.updateMatrixWorld(); }
    const t1 = performance.now(); for (let i = 0; i < 60; i++) update(1 / 60);
    fog.color.copy(air.mood.fog); fog.near = air.mood.fogNear; fog.far = air.mood.fogFar; scene.background = air.mood.sky; renderer.toneMappingExposure = air.mood.exposure;
    return { madeMs: Math.round(made), totalMs: Math.round(performance.now() - t0), updateMs: +((performance.now() - t1) / 60).toFixed(3), shut: caves.shut, ...walked };
  };
  const again = (query: string): object => {
    const extra = look(new URLSearchParams(query)), draw = (window as unknown as { __draw?: () => void }).__draw ?? (() => renderer.render(scene, camera)); renderer.info.reset(); draw();
    return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ...extra };
  };
  Object.assign(window, { __extra: look(q), __again: again });
}
