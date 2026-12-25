import * as THREE from 'three';
import { ABILITIES, AURAS, DIVING, ENEMY_ABILITIES, FLYING, SWIMMING, WORLD_ABILITIES, hashString, isDoing, type AbilityDef, type School } from '@frontier/shared';
import type { CharacterDesc, EventBus } from '../contracts.ts';
import type { FrontierCharacter } from '../render/characters/index.ts';
import { mountUp, type Mounted } from '../render/characters/mounted.ts';
import { BEATS } from '../render/characters/clips/pastimes.ts';
import { angleDelta } from '../input/steering.ts';
import { UNSEEN_MIN_M, poseEvery, unseenDue } from './poseRate.ts';
import type { GameEntity, GameState } from './State.ts';

/** Building a character takes a few ms; spread a crowd over several frames. */
const VIEWS_PER_FRAME = 2;
const FOOTSTEP_RANGE = 24;
/** Wings carry further than boots. */
const WINGBEAT_RANGE = 45;
/** A shove is over in a blink; longer and it reads as the server moving the body. */
const KNOCK_HALF_LIFE_S = 0.055;
/** The longest step the springs of an animation take in one go. */
const MAX_POSE_S = 0.15;

const ABILITY_LOOKS: Readonly<Record<string, AbilityDef>> = { ...ENEMY_ABILITIES, ...WORLD_ABILITIES, ...ABILITIES };

/** What one works with, by the work. */
const TOOL_FOR: Readonly<Record<string, string>> = {
  use_gather_metal: 'mainhand/tool_pick/iron', use_gather_timber: 'mainhand/tool_hatchet/iron', use_gather_fibre: 'mainhand/tool_hook/iron', use_gather_herb: 'mainhand/tool_hook/iron', use_gather_hide: 'mainhand/tool_knife/iron',
  use_craft_smith: 'mainhand/tool_hammer/iron', use_craft_leatherworker: 'mainhand/tool_awl/walnut', use_craft_weaver: 'mainhand/tool_awl/walnut', use_craft_woodwright: 'mainhand/tool_knife/iron', use_craft_apothecary: 'mainhand/tool_knife/iron',
};
const TOOL_STAYS_MS = 700;

export interface Actors {
  /** Pose and animate every body where the core has placed it. */
  update(dt: number): void;
  hitStop(ids: readonly number[], ms: number): void;
  remove(e: GameEntity): void;
  clear(): void;
  /** Bodies inside the picture, in the last one. */
  readonly seen: number;
}

export interface ActorsDeps {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  state: GameState;
  bus: EventBus;
  createCharacter(desc: CharacterDesc): FrontierCharacter;
  /** Hits on this entity have not been shown yet, so it must not react to them either. */
  isHeld(id: number): boolean;
}

export function createActors(d: ActorsDeps): Actors {
  const { scene, state, bus } = d;
  const motion = { speed: 0, moveAngle: 0, grounded: true, vy: 0, flying: false, swim: 0 };
  const castPose: { school: School; kind: string } = { school: 'physical', kind: '' };
  const frozen = new Map<number, number>();
  const frustum = new THREE.Frustum();
  const toClip = new THREE.Matrix4();
  const bounds = new THREE.Sphere(new THREE.Vector3(), 2);
  let frameNo = 0, seen = 0, counting = 0;
  /** Seconds a picture lasts, smoothed. */
  let frameS = 1 / 60;

  /** Seconds of animation to run now, or 0 to leave the pose as it is for this frame. */
  const poseStep = (e: GameEntity, v: FrontierCharacter, dt: number, meX: number, meZ: number): number => {
    e.poseDebt += dt;
    const far2 = (e.x - meX) ** 2 + (e.z - meZ) ** 2;
    let due = true;
    counting++;
    if (!e.isSelf && e.id !== state.targetId) {
      bounds.center.set(e.x, e.y + v.height * 0.5, e.z);
      bounds.radius = v.height;
      if (far2 > UNSEEN_MIN_M ** 2 && !frustum.intersectsSphere(bounds)) { counting--; due = unseenDue(e.poseDebt, frameNo, e.id); }
      else due = (frameNo + e.id) % poseEvery(far2, e.state === 'idle' && e.speed < 0.2 && !e.cast && !(e.shownDoing && BEATS[e.shownDoing]), frameS) === 0;
    }
    if (!due) return 0;
    const step = Math.min(MAX_POSE_S, e.poseDebt);
    e.poseDebt = 0;
    return step;
  };

  const build = (e: GameEntity): FrontierCharacter | null => {
    try {
      // Players keep their look across sessions; enemies vary per instance.
      const seed = hashString(e.kind === 'player' ? e.name : `${e.def}:${e.id}`);
      // My own clothes are made at once: the first thing I see must not be an empty meadow. Everybody else's in slices.
      const view = d.createCharacter({ kind: e.kind, def: e.def, seed, scale: e.scale, level: e.level, ...(e.kind === 'player' ? { gear: e.net.gear ?? null, later: !e.isSelf } : {}) });
      e.shownGear = e.net.gear;
      view.object.position.set(e.x, e.y, e.z);
      view.object.rotation.y = e.yaw;
      // Already dead when we first see it: lie there, do not fall over again.
      if (e.state === 'dead') { view.setDead(true, true); e.shownState = 'dead'; }
      if (e.meta.fixture !== undefined) { e.spent = e.meta.use === null; if (e.spent) view.setDead(true, true); }
      // In the frontier the waystone is a building already; this one is only there to be clicked.
      if ((e.def === 'waystone' && state.zone === 'frontier') || e.meta.ghost === true) view.object.visible = false;
      scene.add(view.object);
      return view;
    } catch (err) {
      e.viewFailed = true;
      console.error(`no character view for ${e.kind}/${e.def}`, err);
      return null;
    }
  };

  /** Up on its mount, or down from it: from then on both are one view. */
  const seat = (e: GameEntity, v: FrontierCharacter): FrontierCharacter => {
    if (e.seatedOn !== null) v = (v as Mounted).dismount();
    e.seatedOn = e.mount;
    if (e.mount !== null) v = mountUp(v, e.def, d.createCharacter({ kind: 'enemy', def: e.mount, seed: hashString(`${e.mount} of ${e.name}`), scale: 1, level: 1 }));
    return (e.view = v);
  };

  const drop = (e: GameEntity) => {
    if (!e.view) return;
    scene.remove(e.view.object);
    e.view.dispose();
    e.view = null;
    e.seatedOn = null;
  };

  /** Poses that follow from state. One-shot actions (swings, hits) come from events instead. */
  const applyState = (e: GameEntity, v: FrontierCharacter, serverNow: number) => {
    if (e.shownState !== e.state && !(e.state === 'dead' && d.isHeld(e.id))) {
      e.shownState = e.state;
      v.setCombat(e.state === 'combat');
      v.setDead(e.state === 'dead');
    }
    // A lever that has been thrown lies over, a chest that is empty stands open.
    if (e.meta.fixture !== undefined && (e.meta.use === null) !== e.spent) { e.spent = e.meta.use === null; v.setDead(e.spent); }
    let stunned = false;
    for (const a of e.auras) if (AURAS[a.id]?.stun) stunned = true;
    if (stunned !== e.shownStun) { e.shownStun = stunned; v.setStunned(stunned); }
    const doing = e.state === 'idle' && isDoing(e.meta.doing) ? e.meta.doing : null;
    if (doing !== e.shownDoing) { e.shownDoing = doing; v.setDoing(doing); }
    const carrying = e.isSelf ? state.quests.carrying !== null : e.meta.carrying === true;
    if (carrying !== e.shownCarry) { e.shownCarry = carrying; v.setCarrying?.(carrying); }
    // The server sends the whole outfit anew when any of it changes, so comparing the object is enough.
    if (e.net.gear !== e.shownGear) { e.shownGear = e.net.gear; v.setGear?.(e.net.gear ?? null); }
    // My own cast bar is the predicted one; it starts with the key press.
    const cast = e.isSelf ? state.cast : e.cast, tool = cast && e.kind === 'player' ? TOOL_FOR[cast.abil] : undefined;
    // It stays in the hand for a moment: the next vein is often the next step.
    if (tool) { e.toolUntil = serverNow + TOOL_STAYS_MS; if (e.shownTool !== tool) { e.shownTool = tool; v.setTool?.(tool); } } else if (e.shownTool && (serverNow > e.toolUntil! || e.state === 'combat' || cast)) { e.shownTool = null; v.setTool?.(null); }
    const def = cast ? ABILITY_LOOKS[cast.abil] : undefined;
    if (cast && def) {
      castPose.school = def.school;
      castPose.kind = def.fx.cast;
      v.setCasting(castPose, Math.max(0, Math.min(1, (serverNow - cast.start) / Math.max(1, cast.end - cast.start))));
      e.shownCast = true;
    } else if (e.shownCast) {
      v.setCasting(null);
      e.shownCast = false;
    }
  };

  /** Wing beats already heard, per view: a view that is built again starts over. */
  const beats = new WeakMap<FrontierCharacter, number>(), blows = new WeakMap<FrontierCharacter, number>(), strokes = new WeakMap<FrontierCharacter, number>();
  /** The animation knows when a foot lands; sound and dust follow it. */
  const footsteps = (e: GameEntity, v: FrontierCharacter) => {
    if (v.wingbeats !== (beats.get(v) ?? 0)) {
      beats.set(v, v.wingbeats);
      const p = state.me;
      if (e.state !== 'dead' && (!p || (e.x - p.x) ** 2 + (e.z - p.z) ** 2 < WINGBEAT_RANGE ** 2)) bus.emit({ e: 'local:wingbeat', id: e.id, def: v.wings, size: v.height, x: e.x, y: e.y + v.height * 0.6, z: e.z });
    }
    if (v.blows !== (blows.get(v) ?? 0)) { blows.set(v, v.blows); bus.emit({ e: 'local:work', id: e.id }); }
    if (v.strokes !== (strokes.get(v) ?? 0)) { strokes.set(v, v.strokes); const p = state.me; if (e.state !== 'dead' && (!p || (e.x - p.x) ** 2 + (e.z - p.z) ** 2 < FOOTSTEP_RANGE * FOOTSTEP_RANGE)) bus.emit({ e: 'local:stroke', id: e.id, x: e.x, y: e.y, z: e.z, under: e.mode === DIVING }); }
    if (v.footfalls === e.footfalls) return;
    e.footfalls = v.footfalls;
    const me = state.me;
    if (!e.grounded || e.mode || e.speed < 0.8 || e.state === 'dead') return;
    if (me && (e.x - me.x) ** 2 + (e.z - me.z) ** 2 > FOOTSTEP_RANGE * FOOTSTEP_RANGE) return;
    bus.emit({ e: 'local:footstep', id: e.id, x: e.x, y: e.y, z: e.z });
  };

  return {
    get seen() { return seen; },
    update(dt) {
      let budget = VIEWS_PER_FRAME;
      const serverNow = state.serverNow();
      const meX = state.me?.x ?? 0, meZ = state.me?.z ?? 0;
      frameNo++;
      frameS += (dt - frameS) * 0.05;
      frustum.setFromProjectionMatrix(toClip.multiplyMatrices(d.camera.projectionMatrix, d.camera.matrixWorldInverse));
      for (const e of state.entities.values()) {
        if (!e.view && !e.viewFailed && (e.isSelf || budget-- > 0)) e.view = build(e);
        let v = e.view;
        if (!v) continue;
        if (e.mount !== e.seatedOn) v = seat(e, v);
        const until = frozen.get(e.id);
        let animDt = dt;
        if (until !== undefined) { if (performance.now() < until) animDt = 0; else frozen.delete(e.id); }
        // The shove holds during the freeze and slides back after it.
        const k = animDt === 0 ? 1 : 0.5 ** (animDt / KNOCK_HALF_LIFE_S);
        e.knockX *= k; e.knockZ *= k;
        v.object.position.set(e.x + e.knockX, e.y, e.z + e.knockZ);
        v.object.rotation.y = e.yaw;
        applyState(e, v, serverNow);
        const pose = animDt === 0 ? 0 : poseStep(e, v, animDt, meX, meZ);
        if (pose === 0 && animDt > 0) continue;
        motion.speed = e.speed;
        motion.moveAngle = e.speed > 0.2 ? angleDelta(e.yaw, Math.atan2(e.vx, e.vz)) : 0;
        motion.grounded = e.grounded;
        motion.vy = e.vy;
        motion.flying = e.mode === FLYING && !e.grounded;
        motion.swim = e.mode === SWIMMING ? 1 : e.mode === DIVING ? 2 : 0;
        v.update(pose, motion);
        footsteps(e, v);
      }
      seen = counting; counting = 0;
    },
    hitStop(ids, ms) {
      const until = performance.now() + ms;
      for (const id of ids) if (id >= 0) frozen.set(id, Math.max(until, frozen.get(id) ?? 0));
    },
    remove: drop,
    clear() {
      for (const e of state.entities.values()) drop(e);
      frozen.clear();
    },
  };
}
