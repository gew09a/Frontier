import * as THREE from 'three';
import { SANDBOX, abilitiesForClass, type ZoneDef } from '@frontier/shared';
import type { ClientSettings, EnvironmentView, GameContext, GameModule } from '../contracts.ts';
import { createBindings, type ActionId } from '../input/bindings.ts';
import { createInput } from '../input/Input.ts';
import { createClockSync } from '../net/ClockSync.ts';
import { defaultSocketUrl, type ConnectionStatus } from '../net/Connection.ts';
import { InterpolationClock } from '../net/Interpolation.ts';
import { Prediction } from '../net/Prediction.ts';
import { createOrbitCamera } from '../render/camera.ts';
import { createCharacter } from '../render/characters/index.ts';
import { createEnvironment } from '../render/env/index.ts';
import { createRenderer } from '../render/Renderer.ts';
import { createTargetRing, ringColor } from '../render/targeting.ts';
import { createActors } from './Actors.ts';
import { createEventBus } from './EventBus.ts';
import { createEventTimeline } from './EventTimeline.ts';
import { createIntents } from './Intents.ts';
import { createLocalPlayer } from './LocalPlayer.ts';
import { MODULES } from './modules.ts';
import type { LaunchParams } from './params.ts';
import { createPicker } from './Picker.ts';
import { createSession, type JoinRequest } from './Session.ts';
import { GameState } from './State.ts';

/** A frame longer than this is a stall, not motion; simulating it would only add to the stall. */
const MAX_FRAME_S = 0.25;
/**
 * After about a second of silence the server considers us idle and stops banking movement time, so
 * commands for that second would be thrown away and we would be pulled back. Past this point a
 * stall is a pause: carry on from where we stand. Kept below the server's limit by a round trip.
 */
const PAUSE_MS = 650;

const FIRST_PERSON_M = 1.2;

export interface GameOptions {
  canvas: HTMLCanvasElement;
  uiRoot: HTMLElement;
  params: LaunchParams;
  settings: ClientSettings;
  onEntered(): void;
  onStatus(status: ConnectionStatus, attempt: number): void;
  onRefused(message: string): void;
  onToggleDebug(): void;
}

/** Composition root: builds every system, wires them together and runs the frame loop. */
export function createGame(o: GameOptions) {
  const { settings } = o;
  const bus = createEventBus();
  const clock = createClockSync();
  const interp = new InterpolationClock();
  const timeline = createEventTimeline(bus.emit);
  const renderer = createRenderer(o.canvas, { quality: o.params.quality, settings });
  const { scene, camera } = renderer;
  const orbit = createOrbitCamera(camera, settings);

  let zone: ZoneDef = SANDBOX;
  const groundHeight = (x: number, z: number) => zone.height(x, z);

  const state: GameState = new GameState({
    serverNow: () => clock.serverNow(performance.now()),
    ping: () => clock.ping,
    gcdStart: () => caster.gcdStart,
    gcdEnd: () => caster.gcdEnd,
    cooldownEnd: (abil) => caster.cooldownEnd(abil),
    cast: () => caster.cast,
    queued: () => caster.queued,
  });
  const prediction = new Prediction({ bounds: zone.bounds, height: zone.height, query: () => [] });

  const { intents, caster } = createIntents({
    state, bus, prediction,
    send: (m) => session.send(m),
    flush: () => session.flushInput(),
    local: () => local,
    world: () => session.world,
    cameraYaw: () => orbit.yaw,
  });

  const bindings = createBindings(window.localStorage);
  const picker = createPicker(state, camera);

  const runAction: Partial<Record<ActionId, () => void>> = {
    jump: () => local.jump(performance.now()),
    toggleAuto: () => intents.toggleAuto(),
    interact: () => intents.interactNearest(),
    targetNext: () => intents.targetNearest(),
    targetPrev: () => intents.targetPrevious(),
    targetSelf: () => intents.setTarget(state.selfId),
    cancel: () => { intents.cancel(); },
    debugOverlay: () => o.onToggleDebug(),
  };
  for (let slot = 1; slot <= 6; slot++) runAction[`slot${slot}` as ActionId] = () => intents.castSlot(slot);

  const input = createInput(o.canvas, bindings, {
    onAction: (a) => { if (state.connected || a === 'debugOverlay') runAction[a]?.(); },
    onClick(button, at) {
      if (!state.connected) return;
      const id = picker.at(at.x, at.y);
      // Clicking bare ground keeps the target: a missed click must not cost you the fight.
      if (id === null) return;
      if (button === 'left') intents.setTarget(id); else intents.useEntity(id);
    },
    onLook: (dx, dy) => { if (state.connected) orbit.look(dx, dy); },
    onZoom: (steps) => { if (state.connected) orbit.zoom(steps); },
  });

  const local = createLocalPlayer({ prediction, input, camera: orbit, state, bus, flush: () => session.flushInput() });
  const actors = createActors({ scene, state, bus, local, groundHeight, createCharacter });
  const ring = createTargetRing(groundHeight);
  scene.add(ring.object);

  let env: EnvironmentView | null = null;
  let envZone: ZoneDef | null = null;
  const showZone = (z: ZoneDef) => {
    zone = z;
    if (envZone === z) return;
    envZone = z;
    env = createEnvironment(z);
    renderer.setEnvironment(env);
  };

  const session = createSession({
    url: defaultSocketUrl(import.meta.env.DEV && o.params.lag ? '/ws-lag' : '/ws'),
    state, bus, clock, interp, prediction, timeline, caster,
    onWorld(world, yaw) {
      if (state.zoneDef) showZone(state.zoneDef);
      orbit.setWorld(world);
      orbit.snap(yaw);
      local.place(yaw);
      mountModules();
      o.onEntered();
    },
    onRemove: (e) => actors.remove(e),
    onStatus(status, attempt) {
      if (status !== 'open') { input.releaseAll(); local.halt(); }
      o.onStatus(status, attempt);
    },
    onRefused: o.onRefused,
  });

  // Attack what you are looking at: the body turns with the first frame of the ability.
  bus.on('local:cast', (ev) => {
    if (ev.target !== null && ev.target !== state.selfId) local.engage(ev.target, performance.now(), ev.instant ? undefined : 0);
  });
  bus.on('local:castEnd', () => local.release(performance.now()));

  const projected = new THREE.Vector3();
  const context: GameContext = {
    state, intents, bus, scene, camera, uiRoot: o.uiRoot, groundHeight, settings,
    shake: (amount) => orbit.shake(amount),
    hitStop: (ids, ms) => actors.hitStop(ids, ms),
    project(x, y, z, out) {
      projected.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
      const depth = -projected.z;
      if (depth <= camera.near) return false;
      projected.applyMatrix4(camera.projectionMatrix);
      out.x = (projected.x * 0.5 + 0.5) * renderer.width;
      out.y = (0.5 - projected.y * 0.5) * renderer.height;
      out.depth = depth;
      return true;
    },
  };
  let modules: GameModule[] = [];
  const mountModules = () => { if (modules.length === 0) modules = MODULES.map((create) => create(context)); };

  const focus = new THREE.Vector3(zone.spawn.x, 0, zone.spawn.z);
  let highlighted: number | null = null;
  const hover = () => {
    const p = input.pointer;
    const id = p && state.connected ? picker.at(p.x, p.y) : null;
    state.hoverId = id;
    if (id === highlighted) return;
    if (highlighted !== null) state.entities.get(highlighted)?.view?.setHighlight(false);
    if (id !== null) state.entities.get(id)?.view?.setHighlight(true);
    o.canvas.style.cursor = id === null ? '' : 'pointer';
    highlighted = id;
  };

  /** Draws the scene behind the entry screen; returns the point the sun should follow. */
  let backdrop: ((dt: number, timeSec: number) => void) | null = null;

  let raf = 0;
  let last = 0;
  let frameAvg = 16.7;
  let frameMs = 0;

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const elapsed = last ? now - last : 16.7;
    last = now;
    frameMs = elapsed;
    if (elapsed > 0) frameAvg += (elapsed - frameAvg) * 0.08;
    const dt = Math.min(MAX_FRAME_S, elapsed / 1000);
    if (elapsed > PAUSE_MS) local.resume();

    clock.update(now);
    session.update(now);
    const me = state.me;
    if (me) {
      if (state.connected) {
        orbit.keyTurn(input.turn, input.pitch, dt);
        local.update(dt, now);
        caster.update();
      }
      interp.update(dt * 1000);
      const renderTime = clock.at(now) - interp.delay;
      timeline.release(renderTime);
      actors.update(dt, now, renderTime, interp.latestSnap);
      focus.set(me.x, me.y, me.z);
      orbit.update(dt, me.x, me.y, me.z);
      // Looking up from the ground pulls the camera into the body; first person beats seeing teeth.
      if (me.view) me.view.object.visible = orbit.distance > FIRST_PERSON_M;
      hover();
      const t = state.target;
      ring.update(dt, t, t ? Math.max(0.75, (t.view?.radius ?? t.radius) * 1.25) : 1, t ? ringColor(t) : 0);
    } else backdrop?.(dt, now / 1000);
    env?.update(dt, now / 1000, focus);
    for (const m of modules) m.update(dt, now);
    renderer.render(elapsed);
  };

  return {
    state, bus, intents, caster, prediction, clock, interp, session, renderer, orbit, local, actors, input, bindings, context,
    get fps() { return 1000 / frameAvg; },
    get frameMs() { return frameMs; },
    setBackdrop(fn: ((dt: number, timeSec: number) => void) | null) { backdrop = fn; },
    showZone,
    /** Ability ids of the current class. */
    abilities: () => (state.classId ? abilitiesForClass(state.classId).map((a) => a.id) : []),
    start() { if (!raf) raf = requestAnimationFrame(frame); },
    join(req: JoinRequest) { session.join(req); },
    dispose() {
      cancelAnimationFrame(raf);
      session.leave();
      input.dispose();
      for (const m of modules) m.dispose();
      modules = [];
      actors.clear();
      ring.dispose();
      renderer.setEnvironment(null);
      renderer.dispose();
    },
  };
}

export type Game = ReturnType<typeof createGame>;
