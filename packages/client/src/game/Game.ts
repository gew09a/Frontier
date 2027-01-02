import * as THREE from 'three';
import { AT_HOME, onSheet, BAR_SLOTS, DUNGEONS, ENEMIES, dungeonDoors, DIVING, FLYING, SANDBOX, ZONES, abilitiesForClass, isDungeon, isOfCountry, landInstalled, layTownsAt, type Collider, type EnemyId, type ZoneDef, type ZoneId } from '@frontier/shared';
import type { CharacterDesc, ClientSettings, EnvironmentView, FeedbackNote, GameContext } from '../contracts.ts';
import { createFrameMeter } from '../debug/frameLog.ts';
import { isHud, isMate, storedBindings, type ActionId } from '../input/bindings.ts';
import { createInput } from '../input/Input.ts';
import { ensureLand } from '../net/land.ts';
import { neighborsFor } from './nearLand.ts';
import { socketPath } from './worlds.ts';
import { defaultSocketUrl, type ConnectionStatus } from '../net/Connection.ts';
import { createOrbitCamera } from '../render/camera.ts';
import { FRONT_PLAN } from '@frontier/shared/frontline';
import { createFirstLook } from './firstLook.ts';
import { lensWorld } from '../render/lensWorld.ts';
import { createRanks, fieldRanks } from '../render/characters/ranks.ts';
import { castHurry, castPaints, castPump, castReady, castWaits } from '../render/models/cast/index.ts';
import { createCharacter, expectAll, hurryTailors, isExpected } from '../render/characters/index.ts';
import { allowWeather, spareWeather } from '../render/env/showers.ts';
import { createRenderer } from '../render/Renderer.ts';
import { graphicsNow, PLAIN, rules } from '../render/graphics.ts';
import { createRescue, isSpent } from '../render/rescue.ts';
import { offeredBefore } from './graphicsChoice.ts';
import { outlineMaterial, toonCharacterMaterial } from '../render/materials/index.ts';
import { clearLens, closeSeeThrough, updateSeeThrough } from '../render/seeThrough.ts';
import { createTargetRing, ringColor } from '../render/targeting.ts';
import { createActors } from './Actors.ts';
import { createCombatActions } from './combat/CombatActions.ts';
import { builtIn } from '../render/cards.ts';
import { canBuildAhead, createDoorAhead } from './doorAhead.ts';
import { createDeathFlow } from './combat/deathFlow.ts';
import { goingOurselves } from './looks.ts';
import { createCore } from './core.ts';
import { createLarder, type Kind } from './larder.ts';
import type { LaunchParams } from './params.ts';
import { createModuleHost } from './moduleHost.ts';
import { createPicker } from './Picker.ts';
import type { JoinRequest } from './Session.ts';
import type { GameEntity } from './State.ts';
import { createWorldLoader } from './worldLoader.ts';
import { breathe } from '../steps.ts';

const FIRST_PERSON_M = 1.2;
const GIANT_M = 26;
/** Below this level nobody is rained on in Briarvale: the first hour is for the light over the fields. */
const FAIR_UNTIL_LEVEL = 5;
/**
 * Behind the cover: so many pictures at least, the last one of them quick; ms a frame for sending what the card has not got yet; and
 * however slow a machine is, after so long it may look.
 */
const COVERED_PICTURES = 2, QUICK_MS = 120, PRIME_MS = 45, COVER_MOST_MS = 9000, KINDS_MS = 40, KINDS_MOST_MS = 2500, DRESSED_MOST_MS = 3500, CASTING_MOST_MS = 4000, CAST_MOST_MS = 5000, COVER_MOST_PICTURES = 14;
/** What is seen of a town from where one is set down, and how long the picture may stand still for laying it out. */
const ARRIVAL_M = 160, LAY_MS = 40;
/** A picture of the scene behind a form that takes longer than this is followed by a rest of so many times its length. */
const SLOW_SCENE_MS = PLAIN ? 30 : 120, SCENE_RESTS = 4, ASLEEP_MS = 6000;
/** With so many pictures a second at most, is it too early for the next? A screen's own beat is never exact, so a few ms before the time count as on time. */
export const tooSoon = (now: number, last: number, fps: number): boolean => fps > 0 && now - last < 1000 / fps - 4 && now >= last;
/** All at once it takes a third of a second: too long for a picture that has not said yet that one is on the road. */
async function laid(at: { x: number; z: number }): Promise<void> {
  for (;;) { const stop = performance.now() + LAY_MS; if (layTownsAt(at.x, at.z, ARRIVAL_M, () => performance.now() >= stop)) return; await breathe(); }
}

export interface GameOptions {
  canvas: HTMLCanvasElement;
  uiRoot: HTMLElement;
  params: LaunchParams;
  settings: ClientSettings;
  /** The world has been drawn: whatever covered it may go. */
  onEntered(): void;
  /** On the way to a zone whose scenery is not ready yet: cover the view. Ends with `onEntered`. */
  onTravel(zone: ZoneDef, share: number): void;
  onStatus(status: ConnectionStatus, attempt: number, renewing: boolean): void;
  onRefused(message: string, code: string): void;
  /** The player asked to go back to where they chose their character. */
  onLeaveWorld(): void;
  /** See GameContext.tellDeveloper. */
  onFeedback(note: FeedbackNote): Promise<string | null>;
  onToggleDebug(): void;
  /** Everything that can be left out has been, and the picture is still far too slow. Once. */
  onStruggling?(): void;
}

/** Composition root: builds every system, wires them together and runs the frame loop. */
export function createGame(o: GameOptions) {
  const { settings } = o;
  const renderer = createRenderer(o.canvas, { quality: o.params.quality, settings, prime: o.params.prime });
  const { scene, camera } = renderer;
  allowWeather(() => settings.weather && rules().air); spareWeather(() => (state.me?.level ?? 1) < FAIR_UNTIL_LEVEL);
  const orbit = createOrbitCamera(camera, settings), firstLook = AT_HOME ? null : createFirstLook(orbit);
  // A war standard or a raider behind my back must not fill the screen.
  clearLens(toonCharacterMaterial());
  clearLens(outlineMaterial());
  clearLens(toonCharacterMaterial('ranks'));
  clearLens(outlineMaterial('ranks'));

  let zone: ZoneDef = SANDBOX;
  /** For whatever lies on the ground near me: that of the cave, if I am in one. */
  const groundHeight = (x: number, z: number) => zone.height(onSheet(x, state.me?.sheet), z);

  const core = createCore({
    url: defaultSocketUrl(import.meta.env.MODE !== 'production' && o.params.lag ? '/ws-lag' : socketPath()),
    zone, camera: orbit,
    input: {
      get forward() { return input.forward; },
      get right() { return input.right; },
      get turn() { return input.turn; },
      get mouselook() { return input.mouselook; },
      get freeLook() { return input.freeLook; },
      get rise() { return input.rise; },
      get fast() { return input.fast; },
      consumeTaps: () => input.consumeTaps(),
    },
    beforeMove: (dt) => orbit.keyTurn(input.turn, input.pitch, dt),
    onWorld(world, yaw) {
      if (state.zoneDef) showZone(state.zoneDef);
      dressZone();
      orbit.setWorld(lensWorld(world, () => prediction.state));
      orbit.snap(yaw);
      cover(env !== null);
      mountModules();
    },
    onNodes: (nodes) => env?.setNodes?.(nodes),
    onDungeon: () => env?.setDungeon?.(state.dungeon, serverNow),
    ready(next, at) {
      // A dungeon that is a piece of the country: its ground is worked out from that.
      if (isDungeon(next) && isOfCountry(DUNGEONS[next]) && !landInstalled()) { if (state.me) o.onTravel(ZONES[next], 0); return ensureLand().then(() => {}); }
      const near = next === 'continent' ? neighborsFor(at) : null;
      if (next !== 'continent' || (!near && landInstalled() && layTownsAt(at.x, at.z, ARRIVAL_M, () => true))) return null;
      if (state.me) o.onTravel(ZONES[next], 0);
      return ensureLand().then(() => near).then(() => laid(at));
    },
    onRemove: (e, softly) => actors.remove(e, softly),
    onStepBack: (e) => { e.view?.setHighlight(false); if (highlighted === e.id) highlighted = null; },
    onStatus(status, attempt, renewing) {
      if (status !== 'open') input.releaseAll();
      o.onStatus(status, attempt, renewing);
    },
    onRefused: o.onRefused,
    onRetime: (abil, at) => combat.retime(abil, at),
  });
  const serverNow = (): number => state.serverNow();
  const { bus, state, clock, interp, impacts, prediction, intents, caster, director, local, session } = core;

  bus.on('local:sieges', () => env?.setSieges?.(state.sieges));

  const bindings = storedBindings();
  const picker = createPicker(state, camera);

  const runAction: Partial<Record<ActionId, () => void>> = {
    jump: () => local.jump(),
    toggleAuto: () => intents.toggleAuto(),
    interact: () => intents.interactNearest(),
    targetNext: () => intents.targetNearest(),
    targetPrev: () => intents.targetPrevious(),
    zoomIn: () => orbit.zoom(-1), zoomOut: () => orbit.zoom(1),
    targetSelf: () => intents.targetMember(0), party2: () => intents.targetMember(1), party3: () => intents.targetMember(2), party4: () => intents.targetMember(3), party5: () => intents.targetMember(4),
    cancel: () => { intents.cancel(); },
    debugOverlay: () => o.onToggleDebug(),
    ride: () => intents.ride(),
    descend: () => intents.crouch(),
    fly: () => intents.fly(),
  };
  for (let i = 0; i < BAR_SLOTS; i++) {
    runAction[`slot${i + 1}` as ActionId] = () => intents.useSlot(i);
    runAction[`self${i + 1}` as ActionId] = () => intents.useSlot(i, true);
  }

  const input = createInput(o.canvas, bindings, {
    onAction(a) {
      if (isHud(a)) { if (state.connected) bus.emit({ e: 'local:hud', id: a }); return; }
      if (state.connected || a === 'debugOverlay') runAction[a]?.();
    },
    // In a party they are all kept: whoever slips from F4 to F5 in a fight must not load the page anew.
    idle: (a) => isMate(a) && !(state.connected && state.party),
    staying: () => state.connected && state.me !== null && !goingOurselves(),
    onClick(button, at) {
      if (!state.connected) return;
      const id = picker.at(at.x, at.y);
      if (id === null) {
        // Clicking bare ground keeps the target: a missed click must not cost you the fight. Nor must one that lands on
        // my own back, which is in the middle of the picture: while a living enemy is picked, also on the way to him, the frame and the key are there for that.
        const foe = state.target?.hostile && state.target.state !== 'dead';
        if (button === 'left' && !foe && picker.onSelf(at.x, at.y)) intents.setTarget(state.selfId);
        return;
      }
      if (button === 'left') intents.setTarget(id); else intents.useEntity(id);
    },
    onLook: (dx, dy) => { if (state.connected) orbit.look(dx, dy); },
    onZoom: (steps) => { if (state.connected) orbit.zoom(steps); },
  });

  const ranks = createRanks(); scene.add(ranks.object); fieldRanks.now = ranks;
  // Models made by hand, if there are any: the list of them is fetched while somebody types his name.
  void castReady();
  const actors = createActors({ scene, camera, state, bus, createCharacter, ranks, isHeld: (id) => director.isHeld(id), sees: (x, z, sheet) => env?.sees?.(x, z, sheet) ?? true });
  const combat = createCombatActions({ state, bus, clock: impacts, settings, hitStop: (ids, ms) => actors.hitStop(ids, ms) });
  const deathFlow = createDeathFlow({ state, bus, intents, camera: orbit });
  const ring = createTargetRing(groundHeight);
  scene.add(ring.object);

  let env: EnvironmentView | null = null;
  /** Smoke drifts right through the camera. Part of the shader, so before anything is compiled. */
  const clearSmoke = (e: EnvironmentView) => e.object.traverse((o) => { if (o instanceof THREE.Mesh && !Array.isArray(o.material) && (o.material as THREE.Material).name === 'toon-puff') clearLens(o.material as THREE.Material); });
  const loader = createWorldLoader({
    frameMs: () => frameAvg,
    spare: () => ahead.spare,
    async prepare(next) {
      clearSmoke(next);
      const someone = createCharacter({ kind: 'player', def: 'warrior', seed: 1, scale: 1, level: 1 });
      // And many at once are another program than one.
      const some = createRanks();
      if (await castReady(CAST_MOST_MS)) { renderer.send(castPump); ranks.drill(castPaints()); some.drill(castPaints()); }
      try { await renderer.prepare(next, [someone.object, some.object], () => (loader.hurrying ? 60 : 8)); } finally { someone.dispose(); some.dispose(); }
    },
  });
  const ahead = createDoorAhead({ loader, doors: dungeonDoors(), able: canBuildAhead({ plain: PLAIN || graphicsNow() === 'potato', sharesMemory: renderer.software || builtIn(renderer.card), memoryGb: (navigator as { deviceMemory?: number }).deviceMemory }) });
  /** Tell a scenery that has just been put up what the world looks like now. */
  const dressZone = () => { env?.setSieges?.(state.sieges); if (state.world) env?.setNodes?.(state.world.nodes); env?.setDungeon?.(state.dungeon, serverNow); orbit.setClosed(env?.closed ?? null); };
  const showZone = (z: ZoneDef) => {
    zone = z;
    env = loader.environment(z);
    if (env) { clearSmoke(env); renderer.setEnvironment(env); loader.settled(z.id); return; }
    renderer.setEnvironment(null);
    // The server has moved us already, and wherever it puts people is a safe place to wait.
    loader.ready(z.id, (share) => { if (zone === z) o.onTravel(z, share); }).then(() => {
      if (zone !== z || env) return;
      showZone(z);
      dressZone();
      cover(true);
    }, (err: unknown) => { console.error(err); o.onRefused('Parts of the game could not be downloaded. Check your connection and try again.', 'download'); });
  };

  const projected = new THREE.Vector3();
  const context: GameContext = {
    state, intents, bus, scene, camera, uiRoot: o.uiRoot, groundHeight, settings,
    shake: (amount) => orbit.shake(amount),
    hitStop: (ids, ms) => actors.hitStop(ids, ms),
    leaveWorld: () => o.onLeaveWorld(),
    tellDeveloper: (note) => o.onFeedback(note),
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
  const modules = createModuleHost((what, err) => console.error(`${what}:`, err));
  const mountModules = () => {
    if (modules.mounted > 0) return;
    modules.mount(loader.modules, context);
    // Effects sit in the scene unseen until their first use, which is the worst moment to compile them.
    renderer.warm();
  };
  /** Pictures left to draw before the loading screen may go; since when it is there, and how many have been drawn behind it. */
  /** Somebody who has done nothing over there yet and stands before the portal has just come out of it. */
  const lookBack = (me: { x: number; z: number }): void => {
    const { portal } = FRONT_PLAN, dx = portal.x - me.x, dz = portal.z - me.z;
    if ((state.self?.xp ?? 0) === 0 && state.tales.done.size === 0 && state.tales.log.length === 0 && Math.hypot(dx, dz) < 24) firstLook!.begin(Math.atan2(dx, dz));
  };
  let arriving = 0, coveredAt = 0, covered = 0;
  const cover = (on: boolean): void => { if (on && arriving === 0) { coveredAt = performance.now(); covered = 0; } arriving = on ? COVERED_PICTURES : 0; };
  const kindOf = (kind: Kind, kit?: string): CharacterDesc => ({ ...(kind.startsWith('npc:') ? { kind: 'npc', def: kind.slice(4), scale: 1 } : { kind: 'enemy', def: kind, scale: ENEMIES[kind as EnemyId].scale }), seed: 1, level: 1, ...(kit ? { gear: { kit } } : {}) });
  const larder = createLarder(() => (state.me && state.zone ? { zone: state.zone, x: state.me.x, z: state.me.z } : null), (kind, kit) => createCharacter(kindOf(kind, kit), ranks).dispose(), { ahead: (all) => expectAll(all.map(([kind, kit]) => kindOf(kind, kit))), waits: (kind, kit) => isExpected(kindOf(kind, kit)) });
  /** Bodies of whoever lives here are made beforehand, except where there is no room to keep any that may never be met. */
  const stocked = (ms: number): boolean => PLAIN || larder.work(ms);
  /** Not worth a picture yet: people are being dressed, or the card has not got everything. */
  const unready = (): boolean => {
    const since = performance.now() - coveredAt;
    if (!renderer.ahead || since > COVER_MOST_MS) return false;
    return renderer.building || (!stocked(KINDS_MS) && since < KINDS_MOST_MS) || (!actors.complete && since < DRESSED_MOST_MS) || (castWaits() && since < CASTING_MOST_MS) || !renderer.prime(PRIME_MS);
  };
  /** The last picture was drawn behind the cover, so its length is nobody's business. */
  let hidden = true;
  /** Counts requests to enter, so that one given up while loading does not go through later. */
  let entry = 0;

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

  /** Up to there a body is drawn as it was made, metres: it goes by how many points of the picture a man there is high, and so by how much the machine bears. */
  const nearBodies = (): number => Math.max(12, Math.min(44, (renderer.height * renderer.pixelRatio) / 34));

  let raf = 0;
  let frameAvg = 16.7;
  let frameMs = 0;

  /** Where the frame goes, for the overlay: exponential averages in ms. */
  const cpu = { sim: 0, actors: 0, env: 0, modules: 0, render: 0 };
  let lap = 0;
  const meter = createFrameMeter(), rescue = createRescue(offeredBefore()); let struggling = false;
  const spent = (on: keyof typeof cpu) => { const t = performance.now(); meter.lap(on, t - lap); cpu[on] += (Math.min(100, t - lap) - cpu[on]) * 0.05; lap = t; };

  /** Debugging: hold the picture, so a single frame of a fight can be looked at. The world goes on. */
  let frozen = false;
  let freezeNext = false;

  /**
   * The scene behind a form is there to be looked at. A browser that paints without a graphics card needs a second for it, and in that second nobody
   * can type: there it is painted now and then, and at once when something has been clicked.
   */
  let painted = 0, cost = 0, rests = 0;
  const poke = (): void => { rests = 0; };
  window.addEventListener('click', poke, true);

  /** When the last picture was begun, by the browser's own clock. */
  let drawnAt = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    // A steady thirty is better to play with than anything between twenty and fifty. Keys do not wait for it: they are heard when they are pressed (input/).
    if (tooSoon(now, drawnAt, rules().fps)) return;
    drawnAt = now;
    if (frozen) { renderer.render(0); return; }
    if (painted > 0) {
      const at = performance.now(), took = at - painted; painted = 0;
      // Longer than that and the tab was not looked at.
      if (took < ASLEEP_MS) cost = cost === 0 ? took : cost + (took - cost) * 0.4;
      rests = cost > SLOW_SCENE_MS ? at + cost * SCENE_RESTS : 0;
    }
    // Whoever types gets short slices of the world's building meanwhile, too.
    if (!state.me && backdrop && performance.now() < rests) { frameMs = SLOW_SCENE_MS; return; }
    // On a slow machine the login scene would take most of the time the world needs to get built.
    if (loader.hurrying && (!state.me || !env)) return;
    const began = lap = performance.now();
    const { dt, elapsed } = core.frame(now);
    // Only what one sees of the world counts, not the forms before it.
    if (state.me && !hidden) { meter.frame(elapsed); if (rescue.frame(elapsed, isSpent(graphicsNow(), o.params.quality, renderer.bears.shadows))) struggling = true; } else meter.forget();
    renderer.fighting(state.self?.combat === true);
    // Not in the middle of a fight.
    if (struggling && state.me && !state.self?.combat && state.me.state !== 'dead') { struggling = false; o.onStruggling?.(); }
    hidden = arriving > 0;
    spent('sim');
    frameMs = elapsed;
    if (elapsed > 0) frameAvg += (elapsed - frameAvg) * 0.08;
    const me = state.me;
    ahead.update(now, { at: me && arriving === 0 && zone.id === 'continent' ? me : null, flying: me?.mode === FLYING, fighting: state.self?.combat === true, frameMs: frameAvg, lastMs: elapsed });
    if (me) {
      combat.update(state.serverNow());
      deathFlow.update(now);
      hurryTailors(arriving > 0); castHurry(arriving > 0);
      actors.update(dt, arriving > 0);
      if (arriving === 0 && !PLAIN) larder.idle();
      spent('actors');
      // Whom the one who runs the game looks after; the server sends what lies around him.
      const watched = state.desk?.self.watching, at = (watched && state.entities.get(watched.id)) || me;
      focus.set(at.x, at.y, at.z);
      orbit.setGiant(giantNear(me));
      orbit.setFlight(me.mode === FLYING, Math.hypot(me.vx, me.vy, me.vz));
      if (me.mode === DIVING) orbit.setDiving(zone.under?.water(me.x, me.z)?.level ?? null); else orbit.setDiving(null);
      watchProps();
      env?.setSheet?.(at.sheet ?? 0);
      firstLook?.update(now, input.forward !== 0 || input.right !== 0 || input.turn !== 0 || input.mouselook || input.freeLook);
      orbit.update(dt, at.x, at.y, at.z);
      const heard = env?.said?.(); if (heard) bus.emit({ e: 'local:notice', text: heard, kind: 'heard' });
      updateSeeThrough(camera, at.x, at.y, at.z, 1, orbit.blockers, orbit.closed, orbit.faded);
      // Looking up from the ground pulls the camera into the body; first person beats seeing teeth.
      if (me.view) me.view.object.visible = !watched && (orbit.closed ? orbit.faded < 0.98 : orbit.distance > FIRST_PERSON_M);
      hover();
      const t = state.target;
      ring.update(dt, t, t ? Math.max(0.75, (t.view?.radius ?? t.radius) * 1.25) : 1, t ? ringColor(t) : 0);
    } else { closeSeeThrough(); backdrop?.(dt, now / 1000); }
    env?.update(dt, now / 1000, focus, camera);
    spent('env');
    modules.update(dt, now);
    spent('modules');
    if (me && arriving > 0 && (env?.arrived ?? 1) >= 1 && unready()) return;
    const drawing = performance.now();
    renderer.send(castPump);
    ranks.muster(camera, nearBodies());
    renderer.render(elapsed);
    if (!me && backdrop) painted = began;
    spent('render');
    // Set down at the other end of a big land: the same cover as for a new one, until there is ground to stand on.
    if (me && (env?.arrived ?? 1) < 1) { o.onTravel(zone, env!.arrived!); cover(true); coveredAt = performance.now(); }
    // One picture that takes its time says that there was still something to send: then there will be another.
    if (arriving === 1 && ++covered < COVER_MOST_PICTURES && renderer.ahead && performance.now() - drawing > QUICK_MS) return;
    if (arriving > 0 && state.me && --arriving === 0) { o.onEntered(); bus.emit({ e: 'local:arrived' }); if (firstLook && !settings.reduceFlashing) lookBack(state.me); }
    if (freezeNext) { frozen = true; freezeNext = false; session.hold(true); }
  };

  return {
    state, bus, intents, caster, prediction, clock, interp, session, renderer, orbit, local, actors, director, impacts, input, bindings, context,
    get fps() { return 1000 / frameAvg; },
    standsWithin: (x: number, z: number, r: number): number => env?.standsWithin?.(x, z, r) ?? 0,
    get frameMs() { return frameMs; },
    cpu, meter,
    /** Bodies inside the picture. */
    get seen() { return actors.seen; },
    /** What stands between pressing Play and the first picture, in words. Null while reconnecting, which is announced elsewhere. */
    get stage(): string | null {
      const { status } = session.connection;
      if (loader.hurrying) return 'building the world';
      if (status === 'reconnecting') return null;
      if (status !== 'open') return 'connecting to the server';
      return state.me ? 'drawing the first picture' : 'waiting for the server to let you in';
    },
    setBackdrop(fn: ((dt: number, timeSec: number) => void) | null) { backdrop = fn; },
    showZone,
    /** A place that is no zone: what stands behind the form. Whoever shows it takes it away again. */
    showScene(e: EnvironmentView) { env = e; clearSmoke(e); renderer.setEnvironment(e); },
    get frozen() { return frozen; },
    /** Stop after the current frame has been drawn, or carry on. */
    freeze(on: boolean) { if (on) freezeNext = true; else { frozen = freezeNext = false; session.hold(false); } },
    /** Ability ids of the current class. */
    abilities: () => (state.classId ? abilitiesForClass(state.classId).map((a) => a.id) : []),
    start() { if (!raf) raf = requestAnimationFrame(frame); },
    /** Get the world ready in the background; see WorldLoader. */
    prepare(zone: ZoneId) { loader.begin(zone); },
    /** Enter the world as soon as it is ready. Rejects when parts of the game could not be downloaded. */
    async join(req: JoinRequest, zone: ZoneId, onProgress: (share: number) => void = () => {}): Promise<void> {
      const mine = ++entry;
      await loader.ready(zone, (share) => { if (mine === entry) onProgress(share); });
      if (mine === entry) session.join(req);
    },
    /** Disconnect and clear the stage. The server learns of it from the closing socket. */
    leave() {
      entry++;
      arriving = 0;
      session.leave();
      input.releaseAll();
      modules.unmount();
      highlighted = null;
      o.canvas.style.cursor = '';
      ring.update(0, null, 1, 0);
    },
    dispose() {
      cancelAnimationFrame(raf); window.removeEventListener('click', poke, true);
      session.leave();
      input.dispose();
      modules.unmount();
      actors.clear();
      ranks.dispose(); fieldRanks.now = null;
      ring.dispose();
      renderer.setEnvironment(null);
      loader.dispose();
      renderer.dispose();
    },
  };
}

export type Game = ReturnType<typeof createGame>;
