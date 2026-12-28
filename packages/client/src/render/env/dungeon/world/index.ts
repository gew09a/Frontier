import * as THREE from 'three';
import { phaseStart, roundMs, type ClockDef, type DungeonDef, type DungeonGround, type DungeonId, type WireDungeon } from '@frontier/shared';
import type { EnvironmentView } from '../../../../contracts.ts';
import type { Steps } from '../../../../steps.ts';
import { PLAIN } from '../../../graphics.ts';
import { surfaceUniforms, viewFocus, worldUniforms } from '../../../materials/index.ts';
import { expected } from '../../continent/detail.ts';
import { createLightRig } from '../../lights.ts';
import { lookFrom } from '../../sight.ts';
import { createAir } from '../air.ts';
import { createFolk } from '../folk.ts';
import { createGates } from '../gates.ts';
import { lampsOf } from '../light.ts';
import { createLiveLamps } from '../live.ts';
import type { DistrictLook, Look } from '../looks/types.ts';
import { thingSteps } from '../things.ts';
import { createTurns } from '../turns.ts';
import { createHallWater } from '../water.ts';
import { hasCrag } from './crag.ts';
import { createBreath } from './breath.ts';
import { createEvening, hourOf, shutSky } from './evening.ts';
import { keyUniforms } from './key.ts';
import { closedIn } from './lens.ts';
import { IN_WATER } from './mere.ts';
import { createPages } from './pages.ts';
import { riverUniforms } from './river.ts';
import { isGreat, planOf } from './ofGround.ts';
import { placeSteps, type Haze } from './place.ts';
import { stoneUniforms } from './stone.ts';

function* from<T>(a: number, b: number, steps: Steps<T>): Steps<T> { for (;;) { const s = steps.next(); if (s.done) return s.value; yield a + (b - a) * s.value; } }

/** Seconds since this phase of a clock last began. */
const sinceIn = (c: ClockDef, phase: string, t: number): number => { const whole = roundMs(c); return ((((t - phaseStart(c, phase)) % whole) + whole) % whole) / 1000; };
/**
 * A dungeon that is a world (docs/DUNGEON_WORLDS.md): rock, sky, water and light come from its look, what one stands on and what happens from the
 * shared data, doors, small things, water that rises and flames from the same hands as in every other dungeon.
 */
export function* worldSteps(def: DungeonDef, id: DungeonId, g: DungeonGround, look: Look): Steps<EnvironmentView> {
  yield 0.01;
  const plan = planOf(def, g, look, { cell: PLAIN ? 2.5 : look.rock.cell, mirror: PLAIN ? 0 : 1, key: PLAIN ? 1024 : 4096 }, lampsOf(def, id));
  yield 0.05;
  const place = yield* from(0.05, 0.88, placeSteps(plan.place)), light = place.light, lamps = plan.lamps, rooms: ReadonlySet<string> = new Set(['', ...def.rooms.map((r) => r.id)]);
  const small: DungeonDef = { ...def, props: def.props.filter((q) => !isGreat(q.kind)) }, things = yield* from(0.88, 0.97, thingSteps(small, g, [], light));
  const gates = createGates(def, g, light), water = createHallWater(def, g, light), turns = createTurns(def, g, light);
  yield 0.99;
  const object = new THREE.Group(), rig = createLightRig(18), live = createLiveLamps(lamps, light, rig), air = createAir({ props: [], rooms: def.rooms, floors: [] }, g, [], lamps);
  object.name = `env:${id}`; object.userData.parts = place.parts; object.userData.counts = place.counts; object.userData.whole = () => { for (const r of plan.place.inside ?? []) place.tend(r.at[0], r.at[2], 0); }; object.userData.close = () => place.whole(); Object.defineProperty(object.userData, 'closeBy', { get: () => place.close }); object.add(place.object, things.mesh, gates.object, water.object, turns.object, air.object, rig.group, live.object);
  const pages = look.pages && !PLAIN ? createPages(look.pages) : null; if (pages) object.add(pages.mesh);
  const folk = createFolk(def, g); if (folk) object.add(folk.object);
  const opens = look.sky?.opens, evening = opens ? createEvening(opens, look.sky!.y, (x, z) => { const y = g.height(x, z); return Number.isFinite(y) ? y : look.mere?.y ?? 0; }) : null; if (evening) object.add(evening.object);
  const life = look.life?.(g) ?? null; if (life) object.add(life.object);
  const breath = look.breath ? createBreath(look.breath, (x, z) => { const y = g.height(x, z); return Number.isFinite(y) ? y : 0; }) : null; if (breath) object.add(breath.mesh);
  object.traverse((o) => { if ((o as THREE.Light).isLight) o.layers.enable(IN_WATER); });
  water.refresh(rooms); gates.refresh(rooms); turns.refresh(rooms); air.refresh(rooms);

  const haze = (d: DistrictLook): Haze => ({ hue: new THREE.Color(d.haze), thick: d.thick, low: d.mist?.thick ?? 0, thins: d.mist?.thins ?? 0.1, top: d.mist?.top ?? 0 }), known = new Map<DistrictLook, Haze>(), want = (x: number, y: number, z: number): Haze => { const d = plan.districtAt(x, z, y); let h = known.get(d); if (!h) known.set(d, (h = haze(d))); return h; };
  const now: Haze = haze(Object.values(look.districts)[0]!), shown: Haze = { ...now, hue: now.hue.clone() }, dusk = new THREE.Color(opens?.air ?? '#000000'), mood: EnvironmentView['mood'] = { sky: now.hue.clone(), fog: now.hue.clone(), fogNear: 24, fogFar: 400, exposure: 1 }, eye = new THREE.Vector3(), feet: { y: number; housed?: boolean; room?: string; sheet?: number } = { y: 0 }, wet = surfaceUniforms.uWet, bell = def.bosses.find((b) => b.last);
  const lens = closedIn(place.bare, g, (r) => def.rooms.find((q) => q.id === r)!, look.rock.seed, feet, (x, z) => (plan.place.water?.inside(x, z) && feet.y > plan.place.water.y - 1 && !feet.housed ? plan.place.water.y : -999), new Set(look.bare ?? []));
  const HOUSED = new Set(['vault', 'barrel', 'timber']), housedAt = (x: number, y: number, z: number): boolean => { for (const t of g.tiers) { const s = t.at(x, z); if (s && Math.abs(s.y - y) < 1.2) { feet.room = s.room.id; feet.sheet = t.sheet; return HOUSED.has(s.room.roof); } } return false; };
  /** Had he fallen already when one came in? Then it is all over; else one watches it. */
  let seenDown: boolean | null = null;
  let weak = false, nearer = 1; const bear = (level: number): void => { weak = level < 2; nearer = PLAIN ? 1 : (hasCrag() ? [0.45, 0.6, 1, 1.5] : [0.5, 0.75, 1, 1.5])[level]!; place.spare(level < 1); }; bear(expected.level);
  // What all sceneries share is touched only while somebody stands in this one: it may be built, and thrown away again, behind the back of somebody who is outside.
  const leave = (): void => { if (!begun) return; begun = false; viewFocus.on = false; stoneUniforms.uOut.value.w = 0; wet.value = 0.6; riverUniforms.uToll.value = 1e6; riverUniforms.uDuck.value = riverUniforms.uStill.value = 0; shutSky(); place.leave(); };
  object.addEventListener('removed', leave);
  let begun = false, state: WireDungeon | null = null, clock: () => number = () => 0, lastX = Infinity, lastZ = Infinity;
  return {
    object, mood, sun: rig.sun,
    closed: () => lens,
    setDetail: bear,
    said: () => folk?.said() ?? null,
    sees: () => true,
    setDungeon(next, time) { gates.set(next ? next.open : def.gates.filter((d) => d.open).map((d) => d.id), !state || !next); water.set(next?.pools ?? {}); turns.set(next?.turning); state = next; clock = time; },
    update(dt, timeSec, focus, camera) {
      const { x, y, z } = focus, k = begun ? 1 - Math.exp(-dt * 0.9) : 1, h = want(x, y, z); begun = true; feet.y = y; feet.housed = housedAt(x, y, z);
      if (camera) { eye.copy(camera.position); lookFrom(eye, dt); things.eye(eye); }
      if (Math.hypot(x - lastX, z - lastZ) > 3) { lastX = x; lastZ = z; const near = plan.seenFrom(x, z); things.refresh(x, z, near); water.refresh(near); gates.refresh(near); turns.refresh(near); air.refresh(near); }
      worldUniforms.uWind.value.z = 0.25; worldUniforms.uFogLift.value = 0; worldUniforms.uFogNorth.value.w = 0; wet.value = 1; viewFocus.on = true; viewFocus.x = x; viewFocus.z = z;
      now.hue.lerp(h.hue, k); now.thick += (h.thick - now.thick) * k; now.low += (h.low - now.low) * k; now.thins += (h.thins - now.thins) * k; now.top += (h.top - now.top) * k;
      // Once the river has gone its light goes with it, and the air is an evening's: out of doors all of it, in a cellar next to nothing.
      const hour = opens ? hourOf(opens, def.clocks?.find((q) => q.id === opens.clock), state?.clocks?.[opens.clock], clock()) : null, day = (hour?.day ?? 0) * (plan.outdoors(eye.x, eye.y, eye.z) ? 1 : 0.35); evening?.update(hour!, timeSec);
      shown.hue.copy(now.hue).lerp(dusk, 0.8 * day); shown.thick = now.thick * (1 - 0.4 * day); shown.low = now.low * (1 - 0.6 * day); shown.thins = now.thins; shown.top = now.top; mood.exposure = 1 + 0.16 * day;
      if (hour?.on && look.key) keyUniforms.uKeyHue.value.set(...look.key.hue.map((v, i) => v * (1 + (opens!.key[i]! - 1) * hour.day)) as [number, number, number]);
      mood.fog.copy(shown.hue); mood.sky.copy(shown.hue); mood.fogNear = 16; mood.fogFar = 1.5 / Math.max(0.002, shown.thick);
      place.tend(x, z, 3); place.see(plan.sees(x, y, z), nearer); place.blind(weak || !plan.outdoors(eye.x, eye.y, eye.z)); place.update(timeSec, eye, shown); if (hour?.on && look.sky) stoneUniforms.uNets.value.x = look.sky.nets * (1 - hour.day);
      // What the whole place does at once follows from the server's clock and from who has fallen: nobody has to be told.
      const down = (boss: string | undefined): boolean => boss !== undefined && state?.bosses[boss as never] === 'down', ease1 = (v: number, to: number, s: number): number => v + (to - v) * (1 - Math.exp(-dt / s)), toll = look.sky?.toll;
      if (toll) { const c = toll.clock && def.clocks?.find((q) => q.id === toll.clock!.id), w = c && state?.clocks?.[c.id], every = (down(toll.then?.boss) ? toll.then!.every : toll.every) * 1000, still = down(look.sky?.still), since = still || w?.stands !== undefined ? 1e6 : c && w ? sinceIn(c, toll.clock!.phase, clock() - w.from) : (((clock() - (state?.startedAt ?? 0)) % every) + every) % every / 1000; riverUniforms.uToll.value = since; riverUniforms.uTollAt.value.set(toll.at[0], toll.at[1], 0, 60); riverUniforms.uDuck.value = still ? 0 : Math.min(1, since / 0.12) * Math.exp(-Math.max(0, since - 0.5) * 1.6); riverUniforms.uStill.value = ease1(riverUniforms.uStill.value, still ? 1 : 0, 5); riverUniforms.uLie.value = still ? Math.min(1, riverUniforms.uLie.value + dt / 24) : 0; }
      const out = look.goesOut; if (out) { const gone = down(out.boss), v = stoneUniforms.uOut.value; v.set(out.at[0], out.at[1], out.r, gone ? (seenDown === false ? Math.min(1, v.w + dt / out.within) : 1) : 0); stoneUniforms.uOutOver.value = out.over; if (state) seenDown = gone && (seenDown !== false || v.w >= 1); }
      breath?.update(place.fog);
      if (pages) { pages.much = ease1(pages.much, down(look.pages!.boss) ? 1 : 0, 12); pages.update(place.fog); }
      for (const [i, f] of place.falls.entries()) { const p = look.falls?.[i]?.pool, level = p ? water.level(p.id) : null; if (hour && hour.part > 0) { f.full += (0 - f.full) * Math.min(1, dt * 0.5); f.object.visible = hour.part < 0.6; } else if (p && level !== null) f.full += (Math.max(0, Math.min(1, (level - p.choked) / (p.full - p.choked))) - f.full) * Math.min(1, dt * 0.8); }
      folk?.update(dt, clock(), state, eye, focus); life?.update(dt, clock(), state, eye);
      gates.update(dt); turns.update(dt, clock()); water.update(dt, clock(), mood.fog, mood.fogNear, mood.fogFar); live.update(dt, timeSec, x, y, z, def.rooms[0]!.id, rooms); air.update(x, y, z, mood.fog, mood.fogNear, mood.fogFar, bell?.id ?? ''); rig.follow(focus);
    },
    dispose() { if (begun) leave(); object.removeFromParent(); pages?.dispose(); breath?.dispose(); folk?.dispose(); life?.dispose(); evening?.dispose(); place.dispose(); things.dispose(); gates.dispose(); water.dispose(); turns.dispose(); air.dispose(); live.dispose(); rig.dispose(); },
  };
}
