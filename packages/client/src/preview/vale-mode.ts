import * as THREE from 'three';
import { BRIARVALE, FOOTPRINTS, PEOPLE, PERSON_IDS, VALE_GUARDS, VALE_STRUCTURES, createCollisionWorld, housefolk, indoors, roomOf, valeColliders, valeHeight, type CollisionWorld, collisionForZone, createMoveState, stepMovement } from '@frontier/shared';
import { smokeEye } from '../render/env/frontier/puffs.ts';
import { dayClock } from '../render/env/continent/day.ts';
import { createVale, type ValeEnvironment } from '../render/env/vale/index.ts';
import { setBlades } from '../render/env/blades.ts';
import { MODELS } from '../render/env/vale/life.ts';
import { KIT, type KitId } from '../render/env/kit/structures.ts';
import { stamp } from '../render/env/kit/index.ts';
import { createMeshBuilder } from '../render/materials/geo/index.ts';
import { setStyle, STYLES, toonBatchMaterial, type Look } from '../render/materials/index.ts';
import { createLightRig, SUN_DIR } from '../render/env/lights.ts';
import { createOrbitCamera } from '../render/camera.ts';
import { createOrbitBefore } from '../../test/was/asBefore.ts';
import { clearLens, updateSeeThrough } from '../render/seeThrough.ts';
import { outlineMaterial, toonCharacterMaterial } from '../render/materials/index.ts';
import { createVfx } from '../render/vfx/index.ts';
import { createFakeWorld } from '../render/vfx/preview/world.ts';
import type { EnvModeContext } from './env-mode.ts';
import { holdWeather } from '../render/env/showers.ts';
import { litBy, simulate, spawnUnit } from './simulate.ts';

/**
 * Briarvale previews, seen as in the game: somebody stands there, the camera hangs behind.
 *   ?mode=vale&at=town|square|gate|farm|wood|lake|quarry|web|watch|bandits|graves|keep|throne|road|dawn[&yaw=deg][&x=][&z=][&d=8][&h=3][&hero=warrior|0][&folk=1][&tele=1][&foes=spinner,spinner,spinner][&rain=1,1,1]
 *   ?mode=vale&at=hill|over|east     from above; or any place with &h=40&d=60
 *   ?mode=valekit&list=inn:0,store:0,deer[&far=1][&gap=14][&d=40][&h=7][&up=4][&turn=0.4]
 *   &orbit=1                         the camera the game has, with &pitch=0.24 as it is there; &back=9 how far away
 *   &house=0..n[&where=door|in|back] the open houses, one after the other: before the door, behind it, and from the far end; brings its own &orbit
 *   &folk=2                          everybody who can be indoors, at his place and at what he does there
 * Asking for another view of the same mode does not build anything again (see shoot.mjs).
 */
/** x, z, yaw in degrees (0 = south, 90 = east), then camera distance, height and pitch if not the usual ones. */
const VIEWS: Record<string, readonly [number, number, number, number?, number?, number?]> = {
  town: [0, 134, 180], square: [-7, 128, 118], north: [0, 92, 0], gate: [0, 60, 0], street: [-30, 120, 90], tower: [-14, 134, -35], train: [30, 124, 60], south: [6, 146, 200],
  farm: [-128, 176, -80], mill: [-150, 196, 60], wheat: [-176, 214, 150], wood: [120, 200, 40], lodge: [112, 178, 25], deep: [150, 240, 60], lake: [178, 70, 70], shore: [206, -6, 20], dock: [180, 62, 110],
  quarry: [-196, 46, -100], pit: [-222, 40, 250], web: [-184, -84, 180], hollow: [-212, -160, 220], watch: [14, -70, 180], bandits: [72, -146, 125], tower2: [98, -176, 160], graves: [206, -160, 100], crypts: [236, -186, 60],
  keep: [-34, -214, 182], yard: [-36, -246, 182], throne: [-36, -266, 180], road: [4, 30, 180], dawn: [276, 138, 90], wild: [-60, 40, 200],
  hill: [0, 186, 180, 6, 32, -26], over: [0, 120, 180, 90, 75, -38], east: [-240, 100, 90, 10, 60, -18], north2: [0, -40, 180, 10, 70, -20],
};

export function valeScene({ q, scene, camera, renderer }: EnvModeContext): void {
  const t0 = performance.now(), env: ValeEnvironment = createVale(BRIARVALE), created = Math.round(performance.now() - t0);
  scene.add(env.object);
  const fog = new THREE.Fog(0, 1, 2), focus = new THREE.Vector3(), cast = new THREE.Group();
  scene.fog = fog; scene.add(cast);
  if (q.has('kit')) console.warn(env.kitStats().sort((a, b) => b[1] - a[1]).map(([k, a, b]) => `${k} ${a}/${b}`).join('  '));
  let clock = 10;

  // Can one see where not to stand? A brute winding up, drawn by the game's own effects.
  const fight = createFakeWorld(scene, camera);
  Object.assign(fight.ctx, { groundHeight: valeHeight }); Object.assign(fight.ctx.state, { zone: 'briarvale', zoneDef: BRIARVALE });
  const vfx = createVfx(fight.ctx);
  let fought = 0;
  const warn = (px: number, pz: number, a: number): void => {
    // Let the last one end first.
    fight.step(vfx, fought += 2.5);
    const foe = fight.spawn('brute', px, pz, a + Math.PI), now = fight.ctx.state.serverNow();
    fight.emit({ e: 'tele', id: Math.round(now), src: foe.id, abil: 'e_ground_slam', shape: { k: 'circle', r: 5 }, x: px, z: pz, yaw: a, start: now, end: now + 1500 });
    fight.step(vfx, fought += 0.9);
    cast.add(foe.view.object);
    foe.view.object.position.y = valeHeight(px, pz);
  };

  let world: CollisionWorld | null = null;
  clearLens(toonCharacterMaterial()); clearLens(outlineMaterial());
  /** Where one stands for a look at an open house. */
  const visit = (n: number, where: string): { x: number; z: number; yaw: number; name: string } | null => {
    const open = VALE_STRUCTURES.filter((h) => roomOf(h) !== null), h = open[n], r = h && roomOf(h); if (!h || !r) return null;
    const k = FOOTPRINTS[h.kind].k === 'box' ? 1 : h.s, [u] = r.door, floor = r.floor.filter(([x0, x1]) => u > x0 && u < x1), front = Math.max(...floor.map((f) => f[3])), end = Math.min(...floor.map((f) => f[2])), v = where === 'door' ? front + 2.6 / k : where === 'in' ? front - 0.7 / k : end + 0.8 / k, c = Math.cos(h.yaw), q = Math.sin(h.yaw);
    return { x: h.x + (u * c + v * q) * k, z: h.z + (-u * q + v * c) * k, yaw: where === 'back' ? h.yaw : h.yaw + Math.PI, name: `${n} ${h.kind} ${h.seed % 3} at ${h.x.toFixed(0)},${h.z.toFixed(0)}` };
  };

  const look = (s: URLSearchParams): object => {
    // Another mood of the same page, without building anything again; &poor=1: without rich light.
    (window as { __poor?: boolean }).__poor = s.has('poor'); litBy(s);
    if ((s.get('look') ?? '') in STYLES) setStyle(s.get('look') as Look);
    // &blades=0.35: as much of the grass as a slow machine draws.
    setBlades(Number(s.get('blades') ?? 1));
    holdWeather((s.get('rain') ?? '0,0,0').split(',').map(Number) as [number, number, number]);
    const num = (k: string, d: number) => Number(s.get(k) ?? d), v = VIEWS[s.get('at') ?? 'town'] ?? VIEWS.town!;
    const seen = s.has('house') ? visit(num('house', 0), s.get('where') ?? 'in') : null, orbiting = seen !== null || s.has('orbit');
    const x = seen?.x ?? num('x', v[0]), z = seen?.z ?? num('z', v[1]), yaw = (seen?.yaw ?? 0) + (num('yaw', seen ? 0 : v[2]) * Math.PI) / 180, d = num('d', v[3] ?? 7.5), h = num('h', v[4] ?? 3.3), pitch = (num('pitch', v[5] ?? -9) * Math.PI) / 180, y = Math.max(-0.8, valeHeight(x, z)), dx = Math.sin(yaw), dz = Math.cos(yaw);
    camera.fov = num('fov', 58); camera.near = 0.1; camera.far = 900;
    const cx = x - dx * d, cz = z - dz * d;
    camera.position.set(cx, Math.max(y + h, valeHeight(cx, cz) + 0.6), cz);
    camera.lookAt(cx + dx * Math.cos(pitch), camera.position.y + Math.sin(pitch), cz + dz * Math.cos(pitch));
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); smokeEye.copy(camera.position);
    cast.clear();
    const put = (unit: string, px: number, pz: number, a: number, doing?: string) => { const u = spawnUnit(unit, Math.round(px * 7 + pz)); simulate(u, unit, doing ? `do:${doing}` : 'idle', 0.3); u.object.position.set(px, valeHeight(px, pz), pz); u.object.rotation.y = a; cast.add(u.object); };
    const hero = s.get('hero') ?? (h > 8 ? '0' : 'warrior');
    if (hero !== '0') { put(hero, x, z, yaw); updateSeeThrough(camera, x, y, z, 1); } else updateSeeThrough(camera, x, y, z, 0);
    if (s.has('folk')) {
      for (const id of PERSON_IDS) { const p = PEOPLE[id]; if (Math.hypot(p.x - x, p.z - z) < 45) put(s.get('folk') === '2' ? p.look : 'villager', p.x, p.z, p.yaw); }
      for (const g of VALE_GUARDS) if (Math.hypot(g.x - x, g.z - z) < 45) put('guard', g.x, g.z, g.yaw);
    }
    if (s.get('folk') === '2') { const at = indoors(); for (const [body, list] of [['folk_farmer', at.inn], ['folk_carter', at.work], ['folk_farmwife', at.homes], ...housefolk().map((q) => [q.body, q.places] as const)] as const) for (const q of list) if (Math.hypot(q.x - x, q.z - z) < 12) put(body, q.x, q.z, q.yaw, q.doing); }
    // Dark enemies at 8, 16 and 25 metres: do they stand out?
    if (s.has('foes')) s.get('foes')!.split(',').forEach((u, i) => put(u, x + dx * [8, 16, 25][i % 3]! + dz * (i % 3 - 1) * 3, z + dz * [8, 16, 25][i % 3]! - dx * (i % 3 - 1) * 3, yaw + Math.PI));
    if (s.has('tele')) warn(x + dx * 5, z + dz * 5, yaw);
    // &t=0.95: the hour, as a share of the day; noon if nobody says.
    dayClock.fixed = num('t', 0.45);
    focus.set(x, y, z);
    // &low=1: as somebody without a proper card sees it; the picture is still drawn at full size.
    env.setDetail?.(s.has('low') ? 0 : 3); env.sun.castShadow = !s.has('low');
    for (let t = 0; t < 7; t += 0.1) env.update(0.1, (clock += 0.1), focus, camera);
    if (orbiting) {
      world ??= createCollisionWorld(BRIARVALE.bounds, valeColliders(), valeHeight);
      const orbit = (s.has('was') ? createOrbitBefore : createOrbitCamera)(camera, { shake: false, mouseSensitivity: 1 } as Parameters<typeof createOrbitCamera>[1]); camera.fov = num('fov', 58); camera.updateProjectionMatrix();
      orbit.setWorld(world); orbit.setClosed(env.closed ?? null); orbit.yaw = yaw; orbit.pitch = num('pitch', 0.24); if (s.has('back')) for (let i = 0; i < 40; i++) orbit.zoom(orbit.distance > num('back', 9) ? -0.4 : 0.4), orbit.update(0.2, x, y, z);
      for (let i = 0; i < 30; i++) { orbit.update(0.1, x, y, z); env.update(0.1, (clock += 0.1), focus, camera); }
      updateSeeThrough(camera, x, y, z, 1, orbit.blockers, orbit.closed, orbit.faded); smokeEye.copy(camera.position);
    }
    // &walk=x,z;x,z;...&sec=2.4: the game's own feet along these places with a hand on the mouse, and the picture after so many seconds: a film, one picture at a time.
    if (s.has('walk')) {
      const way = s.get('walk')!.split(';').map((p) => p.split(',').map(Number) as [number, number]), w = (world ??= collisionForZone(BRIARVALE)), me = createMoveState(way[0]![0], way[0]![1], 0, w);
      const orbit = (s.has('was') ? createOrbitBefore : createOrbitCamera)(camera, { shake: false, mouseSensitivity: 1 } as Parameters<typeof createOrbitCamera>[1]);
      orbit.setWorld(w); orbit.setClosed(env.closed ?? null);
      let a = Math.atan2(way[1]![0] - me.x, way[1]![1] - me.z), k = 1; orbit.snap(a);
      for (let i = 0; i < num('sec', 0) * 60; i++) {
        const to = way[k] ?? way.at(-1)!, dx = to[0] - me.x, dz = to[1] - me.z, far = Math.hypot(dx, dz), go = k < way.length ? 1 / (far || 1) : 0; if (far < 0.4 && k < way.length) k++;
        let e = Math.atan2(dx, dz) - a; e -= Math.round(e / (Math.PI * 2)) * Math.PI * 2; if (go) a += Math.max(-0.07, Math.min(0.07, e * 0.09));
        stepMovement(me, { seq: i, mx: dx * go, mz: dz * go, yaw: a, jump: false }, 6.6, w);
        orbit.yaw = a; focus.set(me.x, me.y, me.z); orbit.update(1 / 60, me.x, me.y, me.z); env.update(1 / 60, (clock += 1 / 60), focus, camera);
      }
      cast.clear(); put(hero, me.x, me.z, a); cast.children.at(-1)!.position.y = me.y; cast.visible = !orbit.closed || orbit.faded < 0.98;
      updateSeeThrough(camera, me.x, me.y, me.z, 1, orbit.blockers, orbit.closed, orbit.faded); smokeEye.copy(camera.position);
      Object.assign(window, { __walked: `${me.x.toFixed(1)},${me.z.toFixed(1)} back ${orbit.distance.toFixed(1)}` });
    }
    // What the scenery costs per frame, without the drawing.
    const t1 = performance.now();
    for (let i = 0; i < 60; i++) env.update(1 / 60, clock += 1 / 60, focus, camera);
    fog.color.copy(env.mood.fog); fog.near = env.mood.fogNear; fog.far = env.mood.fogFar; scene.background = env.mood.sky; renderer.toneMappingExposure = env.mood.exposure;
    // &sun=old: from where it always comes in Briarvale, whatever the hour; so two kinds of light can be compared on one and the same body.
    if (s.get('sun') === 'old') env.sun.position.copy(env.sun.target.position).addScaledVector(SUN_DIR, 130);
    return { ...(seen ? { house: seen.name } : {}), createMs: created, updateMs: +((performance.now() - t1) / 60).toFixed(3) };
  };
  const again = (query: string): object => {
    const extra = look(new URLSearchParams(query));
    renderer.info.reset(); renderer.render(scene, camera);
    const { calls, triangles } = renderer.info.render;
    // The picture itself with everything that comes after the scene.
    (window as unknown as { __draw?: () => void }).__draw?.();
    // &mask=1: only the body, on black, to know which points of the other picture are his.
    if (new URLSearchParams(query).has('mask')) { const { background } = scene, lamp = new THREE.AmbientLight('#ffffff', 4); env.object.visible = false; scene.add(lamp); scene.background = new THREE.Color(0); fog.near = 1e4; fog.far = 1e5; renderer.setRenderTarget(null); renderer.render(scene, camera); env.object.visible = true; scene.remove(lamp); scene.background = background; }
    return { calls, triangles, pieces: JSON.stringify((window as { __cost?: { pieces: [number, number][] } }).__cost?.pieces ?? []), ...extra };
  };
  Object.assign(window, { __extra: look(q), __again: again });
}

/** Models from the kit on plain ground, with a person for scale. */
export function valeKitScene({ q, scene, camera }: EnvModeContext): void {
  const rig = createLightRig(), num = (s: URLSearchParams, k: string, d: number) => Number(s.get(k) ?? d);
  scene.add(rig.group);
  scene.background = new THREE.Color('#9aa4a4'); scene.fog = new THREE.Fog('#9aa4a4', 90, 430);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: '#5c6248' }));
  floor.receiveShadow = true; scene.add(floor);
  const show = new THREE.Group(); scene.add(show);
  const look = (s: URLSearchParams): object => {
    show.clear();
    const list = (s.get('list') ?? 'inn:0').split(','), gap = num(s, 'gap', 14), tris: Record<string, number> = {};
    list.forEach((k, i) => {
      const [kind, v] = k.split(':'), mb = createMeshBuilder(false);
      stamp(mb, kind! in MODELS ? MODELS[kind as keyof typeof MODELS]() : KIT[kind as KitId].build(Number(v ?? 0), s.has('far') ? 1 : 0), { p: [(i - (list.length - 1) / 2) * gap, 0, 0], yaw: num(s, 'turn', 0.4) });
      const m = new THREE.Mesh(mb.build(false), toonBatchMaterial()); m.castShadow = m.receiveShadow = true; show.add(m); tris[k] = mb.triangles;
    });
    const man = spawnUnit('warrior'); simulate(man, 'warrior', 'idle', 0); man.object.position.set(num(s, 'hx', 0), 0, num(s, 'hz', 6)); show.add(man.object);
    camera.fov = num(s, 'fov', 40); camera.near = 0.1; camera.far = 900;
    camera.position.set(0, num(s, 'h', 7), num(s, 'd', 40)); camera.lookAt(0, num(s, 'up', 4), 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    rig.follow(new THREE.Vector3());
    return { tris };
  };
  Object.assign(window, { __extra: look(q), __again: null });
}
