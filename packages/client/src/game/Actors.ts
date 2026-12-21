import type * as THREE from 'three';
import { ABILITIES, ENEMY_ABILITIES, hashString, type School } from '@frontier/shared';
import type { CharacterView, CreateCharacter, EventBus } from '../contracts.ts';
import type { InterpolatedPose } from '../net/Interpolation.ts';
import { angleDelta } from '../input/steering.ts';
import type { LocalPlayer } from './LocalPlayer.ts';
import type { GameEntity, GameState } from './State.ts';

/** Building a character takes a few ms; spread a crowd over several frames. */
const VIEWS_PER_FRAME = 2;
const FOOTSTEP_RANGE = 24;
const SPEED_SMOOTH_S = 0.045;

export interface Actors {
  /** Move every entity to where it should be drawn at `renderTime` and animate it. */
  update(dt: number, nowMs: number, renderTime: number, latestSnap: number): void;
  hitStop(ids: readonly number[], ms: number): void;
  remove(e: GameEntity): void;
  clear(): void;
}

export interface ActorsDeps {
  scene: THREE.Scene;
  state: GameState;
  bus: EventBus;
  local: LocalPlayer;
  createCharacter: CreateCharacter;
  groundHeight(x: number, z: number): number;
}

export function createActors(d: ActorsDeps): Actors {
  const { scene, state, bus, local } = d;
  const pose: InterpolatedPose = { x: 0, z: 0, h: 0, yaw: 0, vx: 0, vz: 0, vh: 0 };
  const motion = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
  const castPose: { school: School; kind: string } = { school: 'physical', kind: '' };
  const frozen = new Map<number, number>();
  const footstep = { e: 'local:footstep' as const, id: 0, x: 0, y: 0, z: 0 };

  const build = (e: GameEntity): CharacterView | null => {
    try {
      // Players keep their look across sessions; enemies vary per instance.
      const seed = hashString(e.kind === 'player' ? e.name : `${e.def}:${e.id}`);
      const view = d.createCharacter({ kind: e.kind, def: e.def, seed, scale: e.scale, level: e.level });
      view.object.position.set(e.x, e.y, e.z);
      view.object.rotation.y = e.yaw;
      // Already dead when we first see it: lie there, do not fall over again.
      if (e.state === 'dead') { view.setDead(true, true); e.shownState = 'dead'; }
      scene.add(view.object);
      return view;
    } catch (err) {
      e.viewFailed = true;
      console.error(`no character view for ${e.kind}/${e.def}`, err);
      return null;
    }
  };

  const drop = (e: GameEntity) => {
    if (!e.view) return;
    scene.remove(e.view.object);
    e.view.dispose();
    e.view = null;
  };

  const placeSelf = (e: GameEntity) => {
    const p = local.pose;
    e.x = p.x; e.y = p.y; e.z = p.z;
    e.yaw = local.visualYaw;
    e.vx = p.vx; e.vz = p.vz; e.vy = p.vy;
    e.speed = p.speed;
    e.grounded = p.grounded;
  };

  const placeRemote = (e: GameEntity, dt: number, renderTime: number, latestSnap: number) => {
    e.track.sample(renderTime, latestSnap, pose);
    e.x = pose.x; e.z = pose.z; e.yaw = pose.yaw;
    e.y = d.groundHeight(pose.x, pose.z) + pose.h;
    e.grounded = pose.h < 0.03;
    e.vy = pose.vh;
    const k = 1 - 0.5 ** (dt / SPEED_SMOOTH_S);
    e.vx += (pose.vx - e.vx) * k;
    e.vz += (pose.vz - e.vz) * k;
    e.speed = Math.hypot(e.vx, e.vz);
  };

  /** Poses that follow from state. One-shot actions (swings, hits) come from events instead. */
  const applyState = (e: GameEntity, v: CharacterView, serverNow: number) => {
    if (e.shownState !== e.state) {
      e.shownState = e.state;
      v.setCombat(e.state === 'combat');
      v.setDead(e.state === 'dead');
    }
    // My own cast bar is the predicted one; it starts with the key press.
    const cast = e.isSelf ? state.cast : e.cast;
    const def = cast ? ABILITIES[cast.abil] ?? ENEMY_ABILITIES[cast.abil] : undefined;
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

  const footsteps = (e: GameEntity, dt: number) => {
    if (!e.grounded || e.speed < 0.8 || e.state === 'dead') { e.stride = 0; return; }
    e.stride += e.speed * dt;
    // Same stride law as the character's gait, so the sound falls on the foot.
    const length = 0.72 * e.scale + e.speed * 0.155 * Math.sqrt(e.scale);
    if (e.stride < length) return;
    e.stride %= length;
    const me = state.me;
    if (me && (e.x - me.x) ** 2 + (e.z - me.z) ** 2 > FOOTSTEP_RANGE * FOOTSTEP_RANGE) return;
    footstep.id = e.id; footstep.x = e.x; footstep.y = e.y; footstep.z = e.z;
    bus.emit({ ...footstep });
  };

  return {
    update(dt, nowMs, renderTime, latestSnap) {
      let budget = VIEWS_PER_FRAME;
      const serverNow = state.serverNow();
      for (const e of state.entities.values()) {
        if (e.isSelf) placeSelf(e); else placeRemote(e, dt, renderTime, latestSnap);
        if (!e.view && !e.viewFailed && (e.isSelf || budget-- > 0)) e.view = build(e);
        footsteps(e, dt);
        const v = e.view;
        if (!v) continue;
        v.object.position.set(e.x, e.y, e.z);
        v.object.rotation.y = e.yaw;
        applyState(e, v, serverNow);
        const until = frozen.get(e.id);
        let animDt = dt;
        if (until !== undefined) { if (nowMs < until) animDt = 0; else frozen.delete(e.id); }
        motion.speed = e.speed;
        motion.moveAngle = e.speed > 0.2 ? angleDelta(e.yaw, Math.atan2(e.vx, e.vz)) : 0;
        motion.grounded = e.grounded;
        motion.vy = e.vy;
        v.update(animDt, motion);
      }
    },
    hitStop(ids, ms) {
      const until = performance.now() + ms;
      for (const id of ids) frozen.set(id, Math.max(until, frozen.get(id) ?? 0));
    },
    remove: drop,
    clear() {
      for (const e of state.entities.values()) drop(e);
      frozen.clear();
    },
  };
}
