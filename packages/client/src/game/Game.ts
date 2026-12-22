import * as THREE from 'three';
import { SANDBOX, abilitiesForClass, heightGrid, worldScatter, type Collider, type ZoneDef, type ZoneId } from '@frontier/shared';
import type { ClientSettings, EnvironmentView, GameContext, GameModule } from '../contracts.ts';
import { createBindings, type ActionId } from '../input/bindings.ts';
import { createInput } from '../input/Input.ts';
import { defaultSocketUrl, type ConnectionStatus } from '../net/Connection.ts';
import { createOrbitCamera } from '../render/camera.ts';
import { createCharacter } from '../render/characters/index.ts';
import { createEnvironment } from '../render/env/index.ts';
import { createRenderer } from '../render/Renderer.ts';
import { outlineMaterial, toonCharacterMaterial } from '../render/materials/index.ts';
import { clearLens, closeSeeThrough, updateSeeThrough } from '../render/seeThrough.ts';
import { createTargetRing, ringColor } from '../render/targeting.ts';
import { createActors } from './Actors.ts';
import { createCombatActions } from './combat/CombatActions.ts';
import { createDeathFlow } from './combat/deathFlow.ts';
import { createCore } from './core.ts';
import { MODULES } from './modules.ts';
import type { LaunchParams } from './params.ts';
import { createPicker } from './Picker.ts';
import type { JoinRequest } from './Session.ts';
import type { GameEntity } from './State.ts';

const FIRST_PERSON_M = 1.2;
const GIANT_M = 26;

export interface GameOptions {
  canvas: HTMLCanvasElement;
  uiRoot: HTMLElement;
  params: LaunchParams;
  settings: ClientSettings;
  onEntered(): void;
  onStatus(status: ConnectionStatus, attempt: number): void;
  onRefused(message: string, code: string): void;
  /** The player asked to go back to where they chose their character. */
  onLeaveWorld(): void;
  onToggleDebug(): void;
}

/** Composition root: builds every system, wires them together and runs the frame loop. */
export function createGame(o: GameOptions) {
  const { settings } = o;
  const renderer = createRenderer(o.canvas, { quality: o.params.quality, settings });
  const { scene, camera } = renderer;
  const orbit = createOrbitCamera(camera, settings);
  // A war standard or a raider behind my back must not fill the screen.
  clearLens(toonCharacterMaterial());
  clearLens(outlineMaterial());

  let zone: ZoneDef = SANDBOX;
  const groundHeight = (x: number, z: number) => zone.height(x, z);

  const core = createCore({
    url: defaultSocketUrl(import.meta.env.DEV && o.params.lag ? '/ws-lag' : '/ws'),
    zone, camera: orbit,
    input: {
      get forward() { return input.forward; },
      get right() { return input.right; },
      get mouselook() { return input.mouselook; },
      consumeTaps: () => input.consumeTaps(),
    },
    beforeMove: (dt) => orbit.keyTurn(input.turn, input.pitch, dt),
    onWorld(world, yaw) {
      if (state.zoneDef) showZone(state.zoneDef);
      env?.setSieges?.(state.sieges);
      orbit.setWorld(world);
      orbit.snap(yaw);
      mountModules();
      o.onEntered();
    },
    onNodes: (nodes) => env?.setNodes?.(nodes),
    onRemove: (e) => actors.remove(e),
    onStatus(status, attempt) {
      if (status !== 'open') input.releaseAll();
      o.onStatus(status, attempt);
    },
    onRefused: o.onRefused,
    onRetime: (abil, at) => combat.retime(abil, at),
  });
  const { bus, state, clock, interp, impacts, prediction, intents, caster, director, local, session } = core;

  bus.on('local:sieges', () => env?.setSieges?.(state.sieges));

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
  for (let slot = 1; slot <= 6; slot++) {
    runAction[`slot${slot}` as ActionId] = () => intents.castSlot(slot);
    runAction[`self${slot}` as ActionId] = () => intents.castSlotOnSelf(slot);
  }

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

  const actors = createActors({ scene, camera, state, bus, createCharacter, isHeld: (id) => director.isHeld(id) });
  const combat = createCombatActions({ state, bus, clock: impacts, settings, hitStop: (ids, ms) => actors.hitStop(ids, ms) });
  const deathFlow = createDeathFlow({ state, bus, intents, camera: orbit });
  const ring = createTargetRing(groundHeight);
  scene.add(ring.object);

  let env: EnvironmentView | null = null;
  /** Kept once built: a trip through the waystone and back must not cost two loading pauses. */
  const environments = new Map<ZoneId, EnvironmentView>();
  const showZone = (z: ZoneDef) => {
    zone = z;
    env = environments.get(z.id) ?? null;
    if (!env) environments.set(z.id, (env = createEnvironment(z)));
    renderer.setEnvironment(env);
    // Smoke drifts right through the camera.
    env.object.traverse((o) => { if (o instanceof THREE.Mesh && !Array.isArray(o.material) && (o.material as THREE.Material).name === 'toon-puff') clearLens(o.material as THREE.Material); });
  };

  const projected = new THREE.Vector3();
  const context: GameContext = {
    state, intents, bus, scene, camera, uiRoot: o.uiRoot, groundHeight, settings,
    shake: (amount) => orbit.shake(amount),
    hitStop: (ids, ms) => actors.hitStop(ids, ms),
    leaveWorld: () => o.onLeaveWorld(),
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

  /** Height of a world boss close enough to matter, whoever I have targeted: swapping to an add must not move the camera. */
  const giantNear = (me: GameEntity): number => {
    let height = 0;
    for (const e of state.entities.values()) {
      if (e.rank === 'boss' && e.view && e.state !== 'dead' && (e.x - me.x) ** 2 + (e.z - me.z) ** 2 < GIANT_M * GIANT_M) height = Math.max(height, e.view.height);
    }
    return height;
  };

  /** Camp tents, engines and standards by entity id. The same object as long as the thing stands: the camera tells them apart by it. */
  const props = new Map<number, Extract<Collider, { k: 'circle' }>>();
  const watchProps = () => {
    let changed = false;
    for (const [id] of props) if (!state.entities.has(id)) { props.delete(id); changed = true; }
    for (const e of state.entities.values()) {
      if (e.kind !== 'object' || !e.view || e.view.height < 1.9 || props.has(e.id)) continue;
      props.set(e.id, { k: 'circle', x: e.x, z: e.z, r: e.view.radius, h: e.view.height, tag: e.def });
      changed = true;
    }
    if (changed) orbit.setObstacles([...props.values()]);
  };

  let raf = 0;
  let frameAvg = 16.7;
  let frameMs = 0;

  /** Where the frame goes, for the overlay: exponential averages in ms. */
  const cpu = { sim: 0, actors: 0, env: 0, modules: 0, render: 0 };
  let lap = 0;
  const spent = (on: keyof typeof cpu) => { const t = performance.now(); cpu[on] += (Math.min(100, t - lap) - cpu[on]) * 0.05; lap = t; };

  /** Debugging: hold the picture, so a single frame of a fight can be looked at. The world goes on. */
  let frozen = false;
  let freezeNext = false;

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (frozen) { renderer.render(0); return; }
    lap = performance.now();
    const { dt, elapsed } = core.frame(now);
    spent('sim');
    frameMs = elapsed;
    if (elapsed > 0) frameAvg += (elapsed - frameAvg) * 0.08;
    const me = state.me;
    if (me) {
      combat.update(state.serverNow());
      deathFlow.update(now);
      actors.update(dt);
      spent('actors');
      focus.set(me.x, me.y, me.z);
      orbit.setGiant(giantNear(me));
      watchProps();
      orbit.update(dt, me.x, me.y, me.z);
      updateSeeThrough(camera, me.x, me.y, me.z, 1, orbit.blockers);
      // Looking up from the ground pulls the camera into the body; first person beats seeing teeth.
      if (me.view) me.view.object.visible = orbit.distance > FIRST_PERSON_M;
      hover();
      const t = state.target;
      ring.update(dt, t, t ? Math.max(0.75, (t.view?.radius ?? t.radius) * 1.25) : 1, t ? ringColor(t) : 0);
    } else { closeSeeThrough(); backdrop?.(dt, now / 1000); }
    env?.update(dt, now / 1000, focus);
    spent('env');
    for (const m of modules) m.update(dt, now);
    spent('modules');
    renderer.render(elapsed);
    spent('render');
    if (freezeNext) { frozen = true; freezeNext = false; session.hold(true); }
  };

  return {
    state, bus, intents, caster, prediction, clock, interp, session, renderer, orbit, local, actors, director, impacts, input, bindings, context,
    get fps() { return 1000 / frameAvg; },
    get frameMs() { return frameMs; },
    cpu,
    setBackdrop(fn: ((dt: number, timeSec: number) => void) | null) { backdrop = fn; },
    showZone,
    get frozen() { return frozen; },
    /** Stop after the current frame has been drawn, or carry on. */
    freeze(on: boolean) { if (on) freezeNext = true; else { frozen = freezeNext = false; session.hold(false); } },
    /** Ability ids of the current class. */
    abilities: () => (state.classId ? abilitiesForClass(state.classId).map((a) => a.id) : []),
    start() {
      if (raf) return;
      raf = requestAnimationFrame(frame);
      // The frontier's ground and woods take a tenth of a second to work out. Do it while someone
      // is still choosing a character, not in the first frame of the world.
      setTimeout(() => { heightGrid(); worldScatter(); }, 1200);
    },
    join(req: JoinRequest) { session.join(req); },
    /** Disconnect and clear the stage. The server learns of it from the closing socket. */
    leave() {
      session.leave();
      input.releaseAll();
      for (const m of modules) m.dispose();
      modules = [];
      highlighted = null;
      o.canvas.style.cursor = '';
      ring.update(0, null, 1, 0);
    },
    dispose() {
      cancelAnimationFrame(raf);
      session.leave();
      input.dispose();
      for (const m of modules) m.dispose();
      modules = [];
      actors.clear();
      ring.dispose();
      renderer.setEnvironment(null);
      for (const e of environments.values()) e.dispose();
      renderer.dispose();
    },
  };
}

export type Game = ReturnType<typeof createGame>;
