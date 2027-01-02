import type { CollisionWorld, NodeId, WireNode, ZoneDef, ZoneId } from '@frontier/shared';
import { WORLD_ABILITIES, isSteed, lineOfSightBlocked, onSheet } from '@frontier/shared';
import type { Input } from '../input/Input.ts';
import { createClockSync } from '../net/ClockSync.ts';
import type { ConnectionStatus } from '../net/Connection.ts';
import { InterpolationClock } from '../net/Interpolation.ts';
import { Prediction } from '../net/Prediction.ts';
import { createEventDirector } from './combat/EventDirector.ts';
import { createImpactClock } from './combat/ImpactClock.ts';
import { createEventBus } from './EventBus.ts';
import { createIntents } from './Intents.ts';
import { findInteractable } from './interaction.ts';
import { keepLandReady } from './landCollision.ts';
import { lookForNeighbors } from './nearLand.ts';
import { holdGround } from './holdGround.ts';
import { frontGround } from './frontGround.ts';
import { troubleGround } from './troubleGround.ts';
import { hallGround } from './hallGround.ts';
import { felled } from './felled.ts';
import { warYards } from './warYards.ts';
import { lineGround } from './lineGround.ts';
import { outposts } from './outpostGround.ts';
import { townGround } from './townGround.ts';
import { createLocalPlayer } from './LocalPlayer.ts';
import { placeEntities } from './placement.ts';
import { createSession } from './Session.ts';
import { GameState, type GameEntity } from './State.ts';

/** A frame longer than this is a stall, not motion; simulating it would only add to the stall. */
const MAX_FRAME_S = 0.25;
/**
 * After about a second of silence the server considers us idle and stops banking movement time, so
 * commands for that second would be thrown away and we would be pulled back. Past this point a
 * stall is a pause: carry on from where we stand. Kept below the server's limit by a round trip.
 */
const PAUSE_MS = 650;
/**
 * The browser stamps a frame with the moment it was due, which after a stall can lie most of the
 * stall in the past. Believed as it is, that splits one long pause into two short ones, and the time
 * lost comes back as movement the server no longer pays for. So a stamp may be this old, no older.
 */
const STALE_STAMP_MS = 40;

export interface CoreOptions {
  url: string;
  zone: ZoneDef;
  input: Pick<Input, 'forward' | 'right' | 'turn' | 'mouselook' | 'freeLook' | 'consumeTaps'> & Partial<Pick<Input, 'rise' | 'fast'>>;
  camera: { yaw: number; readonly pitch?: number };
  onWorld(world: CollisionWorld, yaw: number): void;
  /** See SessionDeps.onNodes. */
  onNodes?(nodes: ReadonlyMap<NodeId, WireNode>): void;
  /** See SessionDeps.onDungeon. */
  onDungeon?(): void;
  /** See SessionDeps.ready. */
  ready?(zone: ZoneId, at: { x: number; z: number }): Promise<unknown> | null;
  onRemove(e: GameEntity, softly: boolean): void;
  onStepBack?(e: GameEntity): void;
  onStatus(status: ConnectionStatus, attempt: number, renewing: boolean): void;
  onRefused(message: string, code: string): void;
  /** An impact of mine moved; see EventDirector. */
  onRetime(abil: string, at: number): void;
  /** Turn the camera and the like, before movement is read. */
  beforeMove?(dt: number): void;
}

/**
 * The playable game without a screen: network, prediction, casting, targeting and event timing.
 * The browser puts pictures on top of it; tests run it headless against the real server.
 */
export function createCore(o: CoreOptions) {
  const bus = createEventBus();
  const clock = createClockSync();
  const interp = new InterpolationClock();
  const impacts = createImpactClock({ uplink: () => clock.ping / 2, downlink: () => interp.lateness });

  const state: GameState = new GameState({
    serverNow: () => clock.serverNow(performance.now()),
    ping: () => clock.ping,
    gcdStart: () => caster.gcdStart,
    gcdEnd: () => caster.gcdEnd,
    cooldownEnd: (abil) => caster.cooldownEnd(abil),
    cast: () => caster.cast ?? channel.cast,
    queued: () => caster.queued,
  });
  const prediction = new Prediction({ bounds: o.zone.bounds, height: o.zone.height, query: () => [] });

  const { intents, caster, channel } = createIntents({
    state, bus, prediction, clock: impacts,
    send: (m) => session.send(m),
    flush: () => session.flushInput(),
    local: () => local,
    world: () => session.world,
    cameraYaw: () => o.camera.yaw,
    director: () => director,
  });
  const director = createEventDirector({
    emit: bus.emit, selfId: () => state.selfId, serverNow: () => state.serverNow(), clock: impacts, onRetime: o.onRetime,
  });
  // First in line, so whoever hears about a hit already sees its effect on the health bar.
  bus.on('dmg', (ev) => state.showHealthChange(ev.dst, -ev.amt));
  bus.on('heal', (ev) => state.showHealthChange(ev.dst, ev.amt));
  bus.on('local:rollback', (ev) => { director.rollback(ev.abil); state.unspend(); });

  /** A wall, a house, a palisade between me and that place: nothing there is for my hands. */
  const walled = (x: number, z: number): boolean => { const me = state.me, w = session.world; return !!me && !!w && lineOfSightBlocked(w, onSheet(me.x, me.sheet), me.z, onSheet(x, me.sheet), z); };
  const local = createLocalPlayer({ prediction, input: o.input, camera: o.camera, state, bus, flush: () => session.flushInput() });
  // Attack what you are looking at: the body turns with the first frame of the ability.
  bus.on('local:cast', (ev) => {
    if (ev.target !== null && ev.target !== state.selfId) local.engage(ev.target, performance.now(), ev.instant ? undefined : 0);
  });
  bus.on('local:castEnd', () => local.release(performance.now()));

  const session = createSession({
    url: o.url, state, bus, clock, interp, prediction, director, impacts, caster, channel,
    onWorld(world, yaw) {
      local.place(yaw);
      o.onWorld(world, yaw);
    },
    onNodes: (nodes) => o.onNodes?.(nodes),
    onDungeon: () => o.onDungeon?.(),
    ready: (zone, at) => o.ready?.(zone, at) ?? null,
    onRemove: o.onRemove, onStepBack: (e) => o.onStepBack?.(e),
    onStatus(status, attempt, renewing) {
      if (status !== 'open') local.halt();
      o.onStatus(status, attempt, renewing);
    },
    onRefused: o.onRefused,
  });

  let last = 0;

  return {
    bus, state, clock, interp, impacts, prediction, intents, caster, director, local, session,
    /** Advance everything to `now`. Returns the frame time (s), real time since the last frame (ms) and the time others are drawn at. */
    frame(stamp: number): { dt: number; elapsed: number; renderTime: number } {
      const now = Math.max(stamp, performance.now() - STALE_STAMP_MS);
      const elapsed = last ? now - last : 16.7;
      last = now;
      const dt = Math.min(MAX_FRAME_S, elapsed / 1000);
      if (elapsed > PAUSE_MS) local.resume();
      clock.update(now);
      session.update(now);
      interp.update(dt * 1000);
      const renderTime = clock.at(now) - interp.delay;
      if (state.me) {
        if (state.connected && !session.waiting) {
          if (state.zone === 'continent') { lookForNeighbors(state.me.x, state.me.z); keepLandReady(state.me.x, state.me.z, state.me.vx, state.me.vz); townGround.work(state.me.x, state.me.z, Math.min(400, elapsed)); holdGround.work(state.me.x, state.me.z); if (state.front) { frontGround.work(state.me.x, state.me.z); lineGround.work(state.me.x, state.me.z); outposts.work(state.me.x, state.me.z); hallGround.work(); troubleGround.work(); warYards.work(); felled.work(); } }
          o.beforeMove?.(dt);
          local.update(dt, now);
          // In the saddle: then he has got on, whatever the clock on a slow line says.
          if (isSteed(state.me.mount)) channel.onCastStop(WORLD_ABILITIES.mount_up.id);
          channel.update();
          caster.update();
          state.spend(caster.pendingCost);
        }
        placeEntities(state, local, dt, renderTime, interp.latestSnap, interp.latestTick);
        state.locate();
        // With both hands on a crate F does nothing, so nothing may offer it. Nor has one hands where one only looks over somebody's shoulder, or is being carried.
        state.interactId = state.connected && !channel.cast && !state.desk?.self.watching && state.dungeon?.riders?.[state.selfId] === undefined ? findInteractable(state, o.camera.yaw, walled) : null;
        director.update(renderTime);
        state.syncHealth(director.isHeld);
      }
      return { dt, elapsed, renderTime };
    },
  };
}

export type GameCore = ReturnType<typeof createCore>;
