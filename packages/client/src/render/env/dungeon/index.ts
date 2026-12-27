import * as THREE from 'three';
import { DUNGEONS, groundOf, isDungeon, type DungeonDef, type DungeonId, type WireDungeon, type ZoneDef } from '@frontier/shared';
import type { EnvironmentView } from '../../../contracts.ts';
import { finish, type Steps } from '../../../steps.ts';
import { surfaceUniforms, viewFocus, worldUniforms } from '../../materials/index.ts';
import { createLightRig } from '../lights.ts';
import { createSky } from '../sky.ts';
import { createAir } from './air.ts';
import { layFloor, ownParts } from './floors.ts';
import { createGates } from './gates.ts';
import { lampsOf, lightSteps } from './light.ts';
import { createLifts } from './lifts.ts';
import { createLiveLamps } from './live.ts';
import { shellMaterial } from './material.ts';
import { createLitMesh } from './mesh.ts';
import { drawRoof, roofsOf } from './roofs.ts';
import { hallRoom } from './room.ts';
import { sightSteps } from './sight.ts';
import { styleOf } from './styles.ts';
import { thingSteps } from './things.ts';
import { createTurns } from './turns.ts';
import { createVista } from './vista.ts';
import { raiseWalls } from './walls.ts';
import { createHallWater } from './water.ts';

/** One room's stonework: what one walks on stays, the rest can make way for the camera. */
interface Shell { id: string; parts: THREE.Mesh[]; open: { value: number } }

/** What is drawn is chosen anew after this many metres. */
const REFRESH_M = 3;

function* from<T>(a: number, b: number, steps: Steps<T>): Steps<T> { for (;;) { const s = steps.next(); if (s.done) return s.value; yield a + (b - a) * s.value; } }

/**
 * Any dungeon, drawn from the same data the server plays (shared/src/dungeons). Nothing in here knows
 * the abbey: rooms bring a style, furniture brings its shape, and light comes from whatever shines.
 */
export function* dungeonSteps(zone: ZoneDef): Steps<EnvironmentView> {
  if (!isDungeon(zone.id)) throw new Error(`${zone.id} is not a dungeon`);
  const id: DungeonId = zone.id, def: DungeonDef = DUNGEONS[id], g = groundOf(id);
  const object = new THREE.Group();
  object.name = `env:${id}`;
  yield 0.02;
  const lamps = lampsOf(def, id), light = yield* from(0.02, 0.12, lightSteps(def, id, lamps)), sight = yield* from(0.12, 0.18, sightSteps(def, g));
  const roofs = roofsOf(def), parts = ownParts(def.floors), shells: Shell[] = [];
  const mesh = (geo: THREE.BufferGeometry | null, name: string, open: { value: number } | null, into: THREE.Mesh[]): void => {
    if (!geo) return;
    const m = new THREE.Mesh(geo, shellMaterial(open, name.startsWith('roof')));
    m.name = name; m.receiveShadow = true; m.matrixAutoUpdate = false;
    object.add(m); into.push(m);
  };
  for (const [n, room] of def.rooms.entries()) {
    const open = { value: 0 }, floor = createLitMesh(light), walls = createLitMesh(light), roof = createLitMesh(light), list: THREE.Mesh[] = [], at = (k: number): number => 0.18 + ((n + k) / def.rooms.length) * 0.4;
    for (const [i, f] of def.floors.entries()) if (f.room === room.id) { layFloor(def, g, i, parts[i]!, floor); yield at(0.2); }
    raiseWalls(def, id, room.id, roofs, walls);
    yield at(0.5);
    for (const r of roofs) if (r.room === room) { drawRoof(r, roof); yield at(0.8); }
    mesh(floor.build(), `floor:${room.id}`, null, list); mesh(walls.build(), `walls:${room.id}`, open, list); mesh(roof.build(), `roof:${room.id}`, open, list);
    shells.push({ id: room.id, open, parts: list });
    yield at(1);
  }
  const things = yield* from(0.58, 0.94, thingSteps(def, g, roofs, light));
  const gates = createGates(def, g, light);
  yield 0.96;
  const water = createHallWater(def, g, light), turns = createTurns(def, g, light), lifts = createLifts(def, g, light);
  yield 0.98;
  const air = createAir(def, g, roofs, lamps), rig = createLightRig(18), live = createLiveLamps(lamps, light, rig);
  const vista = createVista(def, g), sky = createSky(vista ? { zenith: '#5d86ab', mid: '#9fbdd2', horizon: '#dfe9ef', smoke: '#8fa1b0', furnace: '#dfe9ef', cover: 0.55 } : { zenith: '#3c4850', mid: '#56636a', horizon: '#66727a', smoke: '#333c43', furnace: '#66727a', cover: 1 });
  if (vista) { (sky.material as THREE.ShaderMaterial).uniforms.uFoe!.value = 0; object.add(vista.object); }
  sky.scale.setScalar(2);
  // Whatever one glimpses past the walls is rock, not weather: the sky is only there where one looks up.
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(230, 230, 80, 24, 1, true).translate(0, -12, 0), new THREE.MeshBasicMaterial({ color: '#0b1012', side: THREE.DoubleSide, fog: false })), below = new THREE.Mesh(new THREE.CircleGeometry(232, 24).rotateX(-Math.PI / 2), rock.material);
  below.position.y = -34; rock.add(below);
  object.add(rock, things.mesh, gates.object, turns.object, lifts.object, water.object, air.object, sky, rig.group, live.object);

  const inside = hallRoom(def, id, roofs);
  const first = styleOf(def.rooms[0]!.style), mood: EnvironmentView['mood'] = { sky: new THREE.Color(first.haze), fog: new THREE.Color(first.haze), fogNear: first.near, fogFar: first.far, exposure: 1 };
  const all: ReadonlySet<string> = new Set(def.rooms.map((r) => r.id)), haze = new THREE.Color(), eye = new THREE.Vector3(), bell = def.bosses.find((b) => b.last);
  let room = def.rooms[0]!.id, seen = all, lastX = Infinity, lastZ = Infinity, begun = false, dim = 0, wantDim = 0, state: WireDungeon | null = null, clock: () => number = () => 0, hasEye = false;
  const wet = surfaceUniforms.uWet;

  const survey = (x: number, z: number): void => {
    lastX = x; lastZ = z;
    for (const s of shells) for (const m of s.parts) m.visible = seen.has(s.id);
    if (vista) rock.visible = !vista.refresh(room, seen);
    sky.visible = def.rooms.some((r) => seen.has(r.id) && (r.roof === 'broken' || r.roof === 'open'));
    things.refresh(x, z, seen); gates.refresh(seen); water.refresh(seen); turns.refresh(seen); lifts.refresh(seen); air.refresh(seen);
  };
  return {
    object, mood, sun: rig.sun,
    closed: () => inside,
    // Rooms no ray reaches from here are not drawn, and neither is whoever is in one: a wall may be thin, but nobody shines through it.
    sees(x, z) { const r = g.roomAt(x, z); return r === null || seen.has(r.id); },
    setDungeon(next, now) {
      // On coming in everything already is as it is; later one watches it change.
      gates.set(next ? next.open : def.gates.filter((d) => d.open).map((d) => d.id), !state || !next);
      water.set(next?.pools ?? {}); turns.set(next?.turning); lifts.set(next?.lifts);
      state = next; clock = now;
    },
    lampOut(out) { wantDim = out ? 1 : 0; },
    update(dt, timeSec, focus, camera) {
      if (camera) { eye.copy(camera.position); hasEye = true; things.eye(eye); }
      const { x, y, z } = focus;
      worldUniforms.uTime.value = timeSec;
      worldUniforms.uWind.value.z = 0.25;
      worldUniforms.uFogLift.value = 0;
      worldUniforms.uFogNorth.value.w = 0;
      wet.value = 1;
      viewFocus.on = true; viewFocus.x = x; viewFocus.z = z;
      const here = g.roomAt(x, z)?.id ?? room, st = styleOf(def.rooms.find((r) => r.id === here)!.style), k = begun ? 1 - Math.exp(-dt * 1.6) : 1;
      if (here !== room || !begun) { room = here; seen = sight.get(room) ?? all; if (vista) seen = new Set([...seen].filter((r) => !vista.hides(room, r))); survey(x, z); } else if (Math.hypot(x - lastX, z - lastZ) > REFRESH_M) survey(x, z);
      begun = true;
      mood.fog.lerp(haze.set(st.haze), k); mood.sky.copy(mood.fog);
      mood.fogNear += (st.near - mood.fogNear) * k; mood.fogFar += (st.far - mood.fogFar) * k;
      // Comes down fast and lifts slowly. The camera hangs behind him, so it has to be a little more than he would see.
      if (dim > 0.004 || wantDim) { dim += (wantDim - dim) * (1 - Math.exp(-dt * (wantDim ? 7 : 1.8))); mood.fogNear += (6 - mood.fogNear) * dim; mood.fogFar += (15 - mood.fogFar) * dim; mood.fog.multiplyScalar(1 - 0.7 * dim); }
      // The camera stands in another room, behind a wall: that room makes way.
      const other = hasEye ? g.roomAt(eye.x, eye.z)?.id : undefined;
      for (const s of shells) s.open.value += ((other !== undefined && other === s.id && other !== room && !through(g, eye, x, z) ? 1 : 0) - s.open.value) * (1 - Math.exp(-dt * 12));
      gates.update(dt);
      turns.update(dt, clock());
      lifts.update(clock(), mood.fog, mood.fogNear, mood.fogFar);
      water.update(dt, clock(), mood.fog, mood.fogNear, mood.fogFar);
      live.update(dt, timeSec, x, y, z, room, seen);
      air.update(x, y, z, mood.fog, mood.fogNear, mood.fogFar, bell?.id ?? '');
      sky.position.set(x, 0, z); rock.position.set(x, 0, z);
      rig.follow(focus);
    },
    dispose() {
      viewFocus.on = false; wet.value = 0.6;
      object.removeFromParent();
      for (const s of shells) for (const m of s.parts) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
      vista?.dispose();
      things.dispose(); gates.dispose(); turns.dispose(); lifts.dispose(); water.dispose(); air.dispose(); live.dispose(); rig.dispose();
      sky.geometry.dispose(); (sky.material as THREE.Material).dispose();
      rock.geometry.dispose(); below.geometry.dispose(); rock.material.dispose();
    },
  };
}
/** Is there floor all the way, so nothing but doorways in between? */
function through(g: ReturnType<typeof groundOf>, eye: THREE.Vector3, x: number, z: number): boolean {
  const n = Math.ceil(Math.hypot(eye.x - x, eye.z - z) / 0.5);
  for (let i = 1; i < n; i++) if (!g.inside(x + ((eye.x - x) * i) / n, z + ((eye.z - z) * i) / n)) return false;
  return true;
}
export const createDungeon = (zone: ZoneDef): EnvironmentView => finish(dungeonSteps(zone));
