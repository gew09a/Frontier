import * as THREE from 'three';
import { DUNGEONS, dungeonZone, groundOf, liftUnder, type CollisionWorld, type DungeonId, type WireDungeon } from '@frontier/shared';
import { createDungeonCollision } from '../game/party/dungeonCollision.ts';
import { createOrbitCamera } from '../render/camera.ts';
import { createOrbitBefore } from '../../test/was/asBefore.ts';
import { createDungeon } from '../render/env/dungeon/index.ts';
import { clearLens, updateSeeThrough } from '../render/seeThrough.ts';
import { outlineMaterial, toonCharacterMaterial } from '../render/materials/index.ts';
import type { EnvModeContext } from './env-mode.ts';
import { simulate, spawnUnit } from './simulate.ts';

/**
 * Dungeon previews, seen as in the game: somebody stands there, the camera hangs behind.
 *   ?mode=hall&at=nave|crossing|...[&x=&z=][&yaw=deg][&d=7][&h=3][&pitch=-9][&hero=mage|0][&foes=a,b]
 *   [&lift=cage:3.5][&pool=gas:16.1][&open=gate,gate][&shut=gate]: floors and water at a height (metres over 0), and gates other than one finds them
 * Asking for another view does not build anything again (see shoot.mjs).
 */
/** x, z, yaw in degrees (0 = south, 90 = east, 180 = north), then camera distance, height over the feet and pitch. */
const VIEWS: Record<string, readonly [number, number, number, number?, number?, number?]> = {
  porch: [0, 66, 180], porchback: [0, 58, 10], parlour: [14, 62, 80], cloister: [21.5, 49, 150], walk: [21, 47, 180], garth: [30, 44, 145], garth2: [36, 40, 180], refectory: [61, 34, 60], refectory2: [66, 50, 180], kitchen: [79, 42, 90], cellar: [89, 42, 90], cellar2: [104, 44, -100],
  daystair: [50, 15, 180], landing: [50, 0, 180], scriptorium: [42, -1, -90], scriptorium2: [32.8, 8, 180], nightstair: [18.8, -8, 0], crossing: [15, 3.8, -130], crossing2: [-13, 1, 130], pit: [-10, -10, 90], pit2: [0, -2, 180], choir: [0, -30, 180], reliquary: [0, -49, 180], nave: [0, 11, 0], nave2: [0, 46, 180], nave3: [-9, 40, 150], aisle: [-9.5, 14, 0],
  cryptstair: [-15, 20, -90], ossuary: [-31, 20, -90], ossuary2: [-44, 28, 130], conduit: [-37, 6, 180], tombs: [-37, -8, 180], tombs2: [-30, -26, -40], undercroft: [-25, -10, 90],
  over: [0, 0, 180, 40, 60, -50], top: [30, 0, 180, 4, 130, -88],
};

export function hallScene({ q, scene, camera, renderer }: EnvModeContext): void {
  const id = (q.get('hall') ?? 'drowned_abbey') as DungeonId, def = DUNGEONS[id], g = groundOf(id), t0 = performance.now(), env = createDungeon(dungeonZone(def)), created = Math.round(performance.now() - t0);
  scene.add(env.object);
  // As the game does it: a body right before the lens goes.
  clearLens(toonCharacterMaterial()); clearLens(outlineMaterial());
  const fog = new THREE.Fog(0, 1, 2), focus = new THREE.Vector3(), cast = new THREE.Group();
  scene.fog = fog; scene.add(cast);
  let clock = 10, world: CollisionWorld | null = null;
  const pairs = (v: string | null): [string, number][] => (v ? v.split(',').map((p) => { const [a, b] = p.split(':'); return [a!, Number(b)]; }) : []);
  const wire = (s: URLSearchParams): WireDungeon => {
    const at = (y: number): { from: number; to: number; start: number; end: number } => ({ from: y, to: y, start: 0, end: 0 }), open = new Set(def.gates.filter((d) => d.open).map((d) => d.id));
    for (const g2 of s.get('open')?.split(',') ?? []) open.add(g2);
    for (const g2 of s.get('shut')?.split(',') ?? []) open.delete(g2);
    return { id, size: 1, startedAt: 0, endedAt: null, open: [...open], pools: Object.fromEntries([...def.pools.map((p) => [p.id, at(p.levels[p.start]!)] as const), ...pairs(s.get('pool')).map(([k, y]) => [k, at(y)] as const)]), lifts: Object.fromEntries([...(def.lifts ?? []).map((l) => [l.id, at(l.levels[l.start]!)] as const), ...pairs(s.get('lift')).map(([k, y]) => [k, at(y)] as const)]), used: [], bosses: {}, checkpoint: def.checkpoints[0]!.id };
  };

  const look = (s: URLSearchParams): object => {
    const num = (k: string, d: number) => Number(s.get(k) ?? d), v = VIEWS[s.get('at') ?? 'nave'] ?? VIEWS.nave!;
    const x = num('x', v[0]), z = num('z', v[1]), yaw = (num('yaw', v[2]) * Math.PI) / 180, d = num('d', v[3] ?? 6.4), h = num('h', v[4] ?? 3.1), pitch = (num('pitch', v[5] ?? -10) * Math.PI) / 180, now = wire(s), up = liftUnder(def, x, z), y = up ? now.lifts![up.id]!.to : g.inside(x, z) ? g.height(x, z) : 0, dx = Math.sin(yaw), dz = Math.cos(yaw);
    camera.fov = num('fov', 58); camera.near = 0.1; camera.far = 900;
    const cx = x - dx * d, cz = z - dz * d;
    camera.position.set(cx, y + h, cz);
    camera.lookAt(cx + dx * Math.cos(pitch), camera.position.y + Math.sin(pitch), cz + dz * Math.cos(pitch));
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    cast.clear(); cast.visible = true;
    env.setDungeon?.(null, () => 0); env.setDungeon?.(now, () => 0);
    const ground = (px: number, pz: number): number => { const l = liftUnder(def, px, pz); return l ? now.lifts![l.id]!.to : g.height(px, pz); };
    const put = (unit: string, px: number, pz: number, a: number) => { const u = spawnUnit(unit, Math.round(px * 7 + pz)); simulate(u, unit, 'idle', 0.3); u.object.position.set(px, ground(px, pz), pz); u.object.rotation.y = a; cast.add(u.object); };
    const hero = s.get('hero') ?? (h > 8 ? '0' : 'warrior');
    if (hero !== '0') { put(hero, x, z, yaw); updateSeeThrough(camera, x, y, z, 1); } else updateSeeThrough(camera, x, y, z, 0);
    if (s.has('foes')) s.get('foes')!.split(',').forEach((u, i) => { const px = x + dx * [6, 11, 17][i % 3]! + dz * (i % 3 - 1) * 3, pz = z + dz * [6, 11, 17][i % 3]! - dx * (i % 3 - 1) * 3; if (g.inside(px, pz)) put(u, px, pz, yaw + Math.PI); });
    focus.set(x, y, z);
    for (let t = 0; t < 7; t += 0.1) env.update(0.1, (clock += 0.1), focus, camera);
    fog.color.copy(env.mood.fog); fog.near = env.mood.fogNear; fog.far = env.mood.fogFar; scene.background = env.mood.fog; renderer.toneMappingExposure = env.mood.exposure;
    // &orbit: through the game's own camera, after a few steps on the spot. &was: through the one of before. `pitch` in radians then.
    if (s.has('orbit')) {
      // The game's own walls, its shut doors among them.
      { const walls = createDungeonCollision(dungeonZone(def)); walls.apply(now); world = walls.world; }
      const orbit = (s.has('was') ? createOrbitBefore : createOrbitCamera)(camera, { shake: false, mouseSensitivity: 1 } as Parameters<typeof createOrbitCamera>[1]);
      orbit.setWorld(world); orbit.setClosed(env.closed ?? null); orbit.yaw = yaw; orbit.pitch = num('pitch', 0.24);
      for (let i = 0; i < 40; i++) { if (s.has('back')) orbit.zoom(Math.sign(num('back', 9) - 9)); orbit.update(0.05, x, y, z); }
      env.update(0.1, (clock += 0.1), focus, camera);
      updateSeeThrough(camera, x, y, z, 1, orbit.blockers, orbit.closed, orbit.faded);
      if (orbit.closed && orbit.faded > 0.98) cast.visible = false;
    }
    // &crowd: somebody in every room, drawn or not as the game does it. &lens=x,y,z: what one sees should the lens ever get there, behind a wall or over a vault.
    if (s.has('crowd')) for (const r of def.rooms) { const f = def.floors.filter((q) => q.room === r.id), m = f[f.length >> 1]!.shape, px = m.reduce((n, p) => n + p[0], 0) / m.length, pz = m.reduce((n, p) => n + p[1], 0) / m.length; put('drowned_cantor', px, pz, 0); cast.children.at(-1)!.visible = env.sees?.(px, pz) ?? true; }
    if (s.has('lens')) { const [lx, ly, lz] = s.get('lens')!.split(',').map(Number); camera.position.set(lx!, ly!, lz!); camera.lookAt(x, y + 1.3, z); camera.updateMatrixWorld(); env.update(0.1, (clock += 0.1), focus, camera); updateSeeThrough(camera, x, y, z, 1, [], !s.has('was'), 0); cast.visible = true; }
    const t1 = performance.now();
    for (let i = 0; i < 60; i++) env.update(1 / 60, clock += 1 / 60, focus, camera);
    return { createMs: created, updateMs: +((performance.now() - t1) / 60).toFixed(3) };
  };
  const again = (query: string): object => {
    const extra = look(new URLSearchParams(query));
    // With the finish, as the first picture has it.
    const draw = (window as unknown as { __draw?: () => void }).__draw ?? (() => renderer.render(scene, camera)); renderer.info.reset(); draw();
    return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ...extra };
  };
  Object.assign(window, { __extra: look(q), __again: again });
}
