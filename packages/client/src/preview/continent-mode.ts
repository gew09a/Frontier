import { NEAR_M } from '@frontier/shared/frontline';
import { neighborsFor } from '../game/nearLand.ts';
import * as THREE from 'three';
import { AT_HOME, NEAR_SHOWN, giants, REGION_IDS, ZONES, caveFloor, contHeight, onSheet, underlandOf, contSites, installLand, liftAt, showStage, doorPlace, isDungeon, siteById, theLand, cellGround, type RegionId } from '@frontier/shared';
import { ensureLand } from '../net/land.ts';
import { runSteps } from '../steps.ts';
import { smokeEye } from '../render/env/frontier/puffs.ts';
import { dayClock } from '../render/env/continent/day.ts';
import { loadGrounds } from '../render/env/continent/groundPictures.ts';
import { loadGiants } from '../render/env/giants/index.ts';
import { continentSteps } from '../render/env/continent/index.ts';
import { setStyle, STYLES, type Look } from '../render/materials/index.ts';
import { updateSeeThrough } from '../render/seeThrough.ts';
import type { EnvModeContext } from './env-mode.ts';
import { placeCity } from './city-mode.ts';
import { placeHold } from './hold-look.ts';
import { placeFront, placeGate, placeYard } from './front-look.ts';
import { placeJob } from './job-look.ts';
import { placeLine } from './line-look.ts';
import { placeSet } from './set-look.ts';
import { placeVeins } from './veins-look.ts';
import { placeGoods } from './near-look.ts';
import { worldArt } from './world-art.ts';
import { PRACTICE_LAND, PRACTICE_SPOTS } from './practice-land.ts';
import type { FinesseLevel } from '../render/env/continent/detail.ts';
import { aroundUniforms } from '../render/materials/contact.ts';
import { holdWeather } from '../render/env/showers.ts';
import { simulate, spawnUnit } from './simulate.ts';

/**
 * The continent, seen as in the game or from the air.
 *   ?mode=continent&x=&z=[&at=<region or site>][&yaw=deg][&d=8][&h=3.3][&pitch=-9][&t=0.5][&fov=58][&hero=warrior|0][&fronts=silkfall,…: the door of a dungeon at its site, built or not][&foes=wolf,…[&off=8,16,25][&alike=1]][&row=ours.spear(ours/1),…: side by side, `gap` metres apart, `far` metres before the hero][&row2=…][&land=practice][&alone=1][&detail=112][&slow=1][&low=1][&level=0..3][&rain=1,1,1]
 * &city=<x>,<z>,<stage>: a settlement, and the view relative to its square; see city-mode.ts
 * &hold=<kind>[,free|host[,strength]]: a hold of the Host's at &at or &x=&z=, and the view relative to it; see hold-look.ts
 * &node=n0,front,1: a node of the second world (with &world=frontline), and the view relative to its banner; see front-look.ts
 * &wargate=<place or number>,<stage 0..2>[,<drums left>]: a war gate of the second world, and the view relative to it (&right=0&ahead=26); its drums and guards stand there unless &men=0
 * &job=<id>[&n=0][&done=<seconds>]: a cage, a tent to burn, somebody on the road, and the view relative to it; see job-look.ts
 * &set=<kind>:<right>:<ahead>[:<turned>][:<look>],…: models put down on the land for a look; see set-look.ts
 * &veins=<metres>: what can be gathered round there; see veins-look.ts
 * &art=theirs|ours|none&view=5|40|150|400|meadow|stone|crown (with &world=frontline&alone=1): trees, rocks and bushes of the art team, or ours at the same places; see world-art.ts
 * &land=eastwood|moors|westcape|southcape (with &world=frontline): one of the zones round the Saltmouth Coast, on its own grid (shared/frontline/near/zones.ts)
 * &sheet=1: down in the cave that lies there.
 * `h` is metres over the ground, `t` the hour (0.5 noon). Asking for another view of the same page does not build anything twice.
 */
export async function continentScene({ q, scene, camera, renderer }: EnvModeContext): Promise<void> {
  const practice = q.get('land') === 'practice', tf = performance.now();
  if (practice) installLand(PRACTICE_LAND); else await ensureLand();
  const fetched = Math.round(performance.now() - tf);
  await Promise.all([loadGrounds(), loadGiants()]);
  if (NEAR_SHOWN === 'westcape') (await import('./near-look.ts')).showWalls();
  if (!AT_HOME && !NEAR_SHOWN) { (await import('../render/frontline/standing.ts')).showStanding(); const { hauntGround } = await import('../game/hauntGround.ts'); hauntGround.begin(); (await import('../render/frontline/line.ts')).showLine(hauntGround, 'places of theirs'); }
  // &stage=<n>[,most]: Wethercross as it would be at another stage (with &alone=1, or the worker shows the other one).
  if (q.has('stage')) { const [a, b = 7] = q.get('stage')!.split(',').map(Number) as [number, number?]; showStage(q.get('hub') ?? 'hollowdown:wethercross', a as 5, b as 7); }
  let city = placeCity(q), shown = q.get('city'), hold = placeJob(q) ?? placeLine(q) ?? placeGate(q) ?? placeYard(q) ?? placeFront(q) ?? placeHold(q);
  const art = q.has('art') ? await worldArt(q) : null, wild = (cx: number, cz: number) => cellGround(cx, cz).scatter;
  const hurry = (): number => 60, t0 = performance.now(), zone = { ...ZONES.continent, spawn: spot(q) };
  placeSet(q, zone.spawn);
  // &near=1: with the coast's neighbors. &late=1: one comes when everything stands already, as in the game.
  if (!q.has('late')) await neighborsFor(zone.spawn, NEAR_M.page);
  const env = await runSteps(practice || q.has('alone') ? continentSteps(zone, { land: theLand(), trees: art ? art.trees(wild) : wild }) : continentSteps(zone), hurry, () => {}), created = Math.round(performance.now() - t0);
  scene.add(env.object); art?.stand(scene, env.models);
  if (q.has('late')) await neighborsFor(zone.spawn, NEAR_M.page);
  const fog = new THREE.Fog(0, 1, 2), focus = new THREE.Vector3(), cast = new THREE.Group();
  scene.fog = fog; scene.add(cast);
  let clock = 10;

  function spot(s: URLSearchParams): { x: number; z: number; yaw: number } {
    if (art) return art.view(s);
    const at = s.get('at'), site = at ? siteById(at) : undefined, r = at && (REGION_IDS as readonly string[]).includes(at) ? spotIn(at as RegionId) : null;
    const st = city && s.has('stand') ? city.stand(s.get('stand')!) : null;
    if (st) return { x: st.x, z: st.z, yaw: st.yaw + (Number(s.get('yaw') ?? 0) * Math.PI) / 180 };
    // With a spot of its own one sees the places of the second world from there; without, one stands before the one that is named.
    if (hold && !(s.has('node') && s.has('x'))) return hold.view(s);
    if (city) return { x: city.x + Number(s.get('x') ?? 0), z: city.z + Number(s.get('z') ?? 0), yaw: (Number(s.get('yaw') ?? 0) * Math.PI) / 180 };
    return { x: Number(s.get('x') ?? site?.x ?? r?.[0] ?? -2200), z: Number(s.get('z') ?? site?.z ?? r?.[1] ?? 1300), yaw: (Number(s.get('yaw') ?? 0) * Math.PI) / 180 };
  }
  const look = async (s: URLSearchParams): Promise<object> => {
    if ((s.get('look') ?? '') in STYLES) setStyle(s.get('look') as Look);
    hold = placeJob(s) ?? placeLine(s) ?? placeGate(s) ?? placeYard(s) ?? placeFront(s) ?? placeHold(s);
    if (s.get('city') !== shown) { city = placeCity(s); shown = s.get('city'); }
    placeSet(s, spot(s));
    placeVeins(s, scene, spot(s)); placeGoods(s, scene, spot(s));
    const num = (k: string, d: number) => Number(s.get(k) ?? d), { x, z, yaw } = spot(s), d = num('d', 7.5), h = num('h', 3.3), pitch = (num('pitch', -9) * Math.PI) / 180, sheet = num('sheet', 0), cave = sheet > 0 ? underlandOf('continent', contHeight)?.caveAt(onSheet(x, sheet), z) : null, high = (px: number, pz: number): number => (cave ? caveFloor(cave.sheet, px, pz) : Math.max(contHeight(px, pz), giants.giantFloor(px, pz))), y = high(x, z), dx = Math.sin(yaw), dz = Math.cos(yaw);
    dayClock.fixed = num('t', 0.42);
    // The sky stays open in pictures unless one asks: how far it has closed, how hard it falls, how wet the ground is.
    holdWeather((s.get('rain') ?? '0,0,0').split(',').map(Number) as [number, number, number]);
    camera.fov = num('fov', 58); camera.near = env.mood.viewNear ?? 0.1; camera.far = env.mood.viewFar ?? 900;
    const cx = x - dx * d, cz = z - dz * d;
    camera.position.set(cx, Math.max(Math.max(0, y) + h, high(cx, cz) + 0.6), cz);
    camera.lookAt(cx + dx * Math.cos(pitch), camera.position.y + Math.sin(pitch), cz + dz * Math.cos(pitch));
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); smokeEye.copy(camera.position);
    cast.clear();
    const put = (unit: string, px: number, pz: number, a: number, up = 0, /** What it is busy with; or used up, so many seconds ago. */ o: { doing?: string; dead?: number } = {}) => { const u = spawnUnit(unit, Math.round(px * 7 + pz)); /* What smokes wants to know where. */ u.object.position.set(px, high(px, pz), pz); simulate(u, unit, o.dead !== undefined ? 'death' : o.doing ? `do:${o.doing}` : 'idle', o.dead ?? 0.3); u.object.position.set(px, high(px, pz) + up + (cave ? 0 : liftAt(px, pz)), pz); u.object.rotation.y = a; cast.add(u.object); };
    const hero = s.get('hero') ?? (h > 8 ? '0' : 'warrior');
    if (hero !== '0') { put(hero, x, z, yaw); updateSeeThrough(camera, x, y, z, 1); } else updateSeeThrough(camera, x, y, z, 0);
    if (hold && s.get('men') !== '0') for (const m of hold.men()) put(m.unit, m.x, m.z, m.yaw, (m as { up?: number }).up, m as { doing?: string; dead?: number });
    for (const id of (s.get('fronts') ?? '').split(',').filter(Boolean)) { const f = siteById(id) ?? (isDungeon(id) ? doorPlace(id) : undefined); if (f) put(`door_${id}`, f.x, f.z, f.yaw); }
    for (const [q, far, up] of [['row', 'far', 0], ['row2', 'far2', 0]] as const) if (s.has(q)) { const l = s.get(q)!.split(','), gap = Number(s.get('gap') ?? 1.7) * (q === 'row2' ? Number(s.get('wide') ?? 1) : 1), d0 = Number(s.get(far) ?? 8) + up; l.forEach((u, i) => { const a = (i - (l.length - 1) / 2) * gap; put(u, x + dx * d0 + dz * a, z + dz * d0 - dx * a, yaw + Math.PI + 0.35); }); }
    const off = (s.get('off') ?? '8,16,25').split(',').map(Number);
    if (s.has('foes')) s.get('foes')!.split(',').forEach((u, i) => put(u, x + dx * off[i % off.length]! + dz * (i % 3 - 1) * off[i % off.length]! * 0.22, z + dz * off[i % off.length]! - dx * (i % 3 - 1) * off[i % off.length]! * 0.22, yaw + Math.PI * (i % 2 ? 0.55 : 1.2)));
    focus.set(x, h > 20 ? camera.position.y - 2 : y, z);
    env.setSheet?.(sheet);
    env.setDetail?.(s.has('low') ? 0 : (num('level', 2) as FinesseLevel));
    const t1 = performance.now(), before = env.terrain.stats.built;
    await runSteps(env.settle(focus, camera.position), hurry, () => {});
    if (!AT_HOME) (await import('../render/frontline/capes/stage.ts')).settleStages(camera.position);
    const settled = Math.round(performance.now() - t1), built = env.terrain.stats.built - before;
    // Portraits are painted while a picture is drawn, a few at a time.
    while (env.portraits.waiting) env.portraits.paint(renderer);
    // &quick=1: only counted, not looked at.
    const quick = s.has('quick');
    for (let t = 0; t < (quick ? 0.4 : 7); t += 0.1) env.update(0.1, (clock += 0.1), focus, camera);
    fog.color.copy(env.mood.fog); fog.near = env.mood.fogNear; fog.far = env.mood.fogFar; scene.background = env.mood.sky; renderer.toneMappingExposure = env.mood.exposure;
    const t2 = performance.now();
    for (let i = 0; i < (quick ? 2 : 60); i++) env.update(1 / 60, clock += 1 / 60, focus, camera);
    const stands = { ...art?.look(s, camera.position), ...(s.has('measure') ? art?.measure(renderer) : {}) };
    if (art) for (const o of env.object.getObjectsByProperty('name', 'foliage')) o.visible = s.get('grass') !== '0';
    // Rabbits come and go: whoever counts wants them out of it.
    for (const o of env.object.getObjectsByProperty('name', 'small things')) o.visible = !s.has('count');
    // As if nobody were told from the ground he stands on: to compare.
    if (s.has('alike')) aroundUniforms.uAround.value.w = 0;
    return { ...stands, x: Math.round(x), y: Math.round(y), z: Math.round(z), fetchMs: fetched, createMs: created, helped: env.labour.helped, settleMs: settled, built, updateMs: +((performance.now() - t2) / 60).toFixed(3), slots: env.terrain.stats.slots, ...env.models.stats, ...env.woods.stats, portraits: env.portraits.made, home: env.air.mix.home };
  };
  function spotIn(id: RegionId): readonly [number, number] {
    if (practice) return PRACTICE_SPOTS[id];
    const s = contSites().find((p) => p.region === id && p.kind === 'town') ?? contSites().find((p) => p.region === id);
    return s ? [s.x, s.z] : PRACTICE_SPOTS[id];
  }
  /** Thousands of triangles, by what they are spent on. Counts what is switched on, also behind the camera. */
  const spent = (): Record<string, number> => {
    const by: Record<string, number> = {};
    for (const group of env.object.children.flatMap((o) => (o.name === 'above' ? (o.visible ? o.children : []) : [o]))) group.traverseVisible((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry, n = (g.index ? g.index.count : g.getAttribute('position')?.count ?? 0) / 3;
      const many = o instanceof THREE.BatchedMesh ? ((o as unknown as { _multiDrawCounts: Int32Array; _multiDrawCount: number })._multiDrawCounts.subarray(0, (o as unknown as { _multiDrawCount: number })._multiDrawCount).reduce((a, b) => a + b, 0) / 3) : n * (o instanceof THREE.InstancedMesh ? o.count : g instanceof THREE.InstancedBufferGeometry && Number.isFinite(g.instanceCount) ? g.instanceCount : 1);
      by[group.name || 'rest'] = (by[group.name || 'rest'] ?? 0) + many / 1000;
    });
    return Object.fromEntries(Object.entries(by).filter(([, v]) => v >= 1).map(([k, v]) => [k, Math.round(v)]));
  };
  /** Calls of the last picture, shadows left out, by the part of the land they belong to. */
  const drawn = (): Record<string, number> => {
    const by: Record<string, number> = {}; let top: THREE.Object3D = env.object; while (top.parent) top = top.parent;
    const l = (renderer as unknown as { renderLists: { get(s: THREE.Object3D, depth: number): Record<'opaque' | 'transmissive' | 'transparent', { object: THREE.Object3D }[]> } }).renderLists.get(top, 0);
    for (const { object } of [...l.opaque, ...l.transmissive, ...l.transparent]) { let o: THREE.Object3D | null = object; while (o && o.parent !== env.object && o.parent?.name !== 'above') o = o.parent; const n = o?.name || 'rest'; by[n] = (by[n] ?? 0) + 1; }
    return by;
  };
  const again = async (query: string): Promise<object> => {
    const extra = await look(new URLSearchParams(query));
    // Two pictures, and the second one counts: only after the first does a batch know which of its lists is the shadow's.
    const draw = (window as unknown as { __draw?: () => void }).__draw; draw?.(); renderer.info.reset(); draw?.();
    return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, spent: spent(), drawn: drawn(), ...extra };
  };
  Object.assign(window, { __extra: await look(q), __again: again, __env: env, __height: contHeight });
}
