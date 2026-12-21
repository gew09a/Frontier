import type * as THREE from 'three';
import { ABILITIES, AURAS, ENEMY_ABILITIES, hashString, type School } from '@frontier/shared';
import type { CharacterDesc, EventBus } from '../contracts.ts';
import type { FrontierCharacter } from '../render/characters/index.ts';
import { angleDelta } from '../input/steering.ts';
import type { GameEntity, GameState } from './State.ts';

/** Building a character takes a few ms; spread a crowd over several frames. */
const VIEWS_PER_FRAME = 2;
const FOOTSTEP_RANGE = 24;
/** A shove is over in a blink; longer and it reads as the server moving the body. */
const KNOCK_HALF_LIFE_S = 0.055;

export interface Actors {
  /** Pose and animate every body where the core has placed it. */
  update(dt: number): void;
  hitStop(ids: readonly number[], ms: number): void;
  remove(e: GameEntity): void;
  clear(): void;
}

export interface ActorsDeps {
  scene: THREE.Scene;
  state: GameState;
  bus: EventBus;
  createCharacter(desc: CharacterDesc): FrontierCharacter;
  /** Hits on this entity have not been shown yet, so it must not react to them either. */
  isHeld(id: number): boolean;
}

export function createActors(d: ActorsDeps): Actors {
  const { scene, state, bus } = d;
  const motion = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
  const castPose: { school: School; kind: string } = { school: 'physical', kind: '' };
  const frozen = new Map<number, number>();

  const build = (e: GameEntity): FrontierCharacter | null => {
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

  /** Poses that follow from state. One-shot actions (swings, hits) come from events instead. */
  const applyState = (e: GameEntity, v: FrontierCharacter, serverNow: number) => {
    if (e.shownState !== e.state && !(e.state === 'dead' && d.isHeld(e.id))) {
      e.shownState = e.state;
      v.setCombat(e.state === 'combat');
      v.setDead(e.state === 'dead');
    }
    let stunned = false;
    for (const a of e.auras) if (AURAS[a.id]?.stun) stunned = true;
    if (stunned !== e.shownStun) { e.shownStun = stunned; v.setStunned(stunned); }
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

  /** The animation knows when a foot lands; sound and dust follow it. */
  const footsteps = (e: GameEntity, v: FrontierCharacter) => {
    if (v.footfalls === e.footfalls) return;
    e.footfalls = v.footfalls;
    const me = state.me;
    if (!e.grounded || e.speed < 0.8 || e.state === 'dead') return;
    if (me && (e.x - me.x) ** 2 + (e.z - me.z) ** 2 > FOOTSTEP_RANGE * FOOTSTEP_RANGE) return;
    bus.emit({ e: 'local:footstep', id: e.id, x: e.x, y: e.y, z: e.z });
  };

  return {
    update(dt) {
      let budget = VIEWS_PER_FRAME;
      const serverNow = state.serverNow();
      for (const e of state.entities.values()) {
        if (!e.view && !e.viewFailed && (e.isSelf || budget-- > 0)) e.view = build(e);
        const v = e.view;
        if (!v) continue;
        const until = frozen.get(e.id);
        let animDt = dt;
        if (until !== undefined) { if (performance.now() < until) animDt = 0; else frozen.delete(e.id); }
        // The shove holds during the freeze and slides back after it.
        const k = animDt === 0 ? 1 : 0.5 ** (animDt / KNOCK_HALF_LIFE_S);
        e.knockX *= k; e.knockZ *= k;
        v.object.position.set(e.x + e.knockX, e.y, e.z + e.knockZ);
        v.object.rotation.y = e.yaw;
        applyState(e, v, serverNow);
        motion.speed = e.speed;
        motion.moveAngle = e.speed > 0.2 ? angleDelta(e.yaw, Math.atan2(e.vx, e.vz)) : 0;
        motion.grounded = e.grounded;
        motion.vy = e.vy;
        v.update(animDt, motion);
        footsteps(e, v);
      }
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
