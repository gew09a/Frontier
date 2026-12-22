import { hashString } from '@frontier/shared';
import type * as THREE from 'three';
import type { CharacterDesc } from '../contracts.ts';
import { KNOWN_CHARACTERS, type FrontierCharacter } from '../render/characters/index.ts';
import { angleDelta } from '../input/steering.ts';
import type { GameEntity } from './State.ts';

/** Whoever has a mount sits on it: the mount is where the entity is, and the rider is on its back. */

/** Until a mount has a body of its own, somebody else has to carry. */
const STAND_IN: CharacterDesc = { kind: 'enemy', def: 'bear', seed: 0, scale: 1.7, level: 1 };
/** Share of the height of a mount at which one sits, where the body does not say. */
const SEAT = 0.74;
/** How far it leans into a curve, and how quickly it gets there. */
const BANK_PER_RATE = 0.28, BANK_MAX = 0.6, PITCH_MAX = 0.7, LEAN_S = 0.16;

const motion = { speed: 0, moveAngle: 0, grounded: true, vy: 0, flying: false };

export interface Riding {
  /** Place mount and rider for this frame. After the rider's own object has been placed. */
  update(e: GameEntity, rider: FrontierCharacter, dt: number): void;
  drop(e: GameEntity): void;
}

export function createRiding(d: { scene: THREE.Scene; createCharacter(desc: CharacterDesc): FrontierCharacter }): Riding {
  const drop = (e: GameEntity): void => {
    if (!e.steed) return;
    d.scene.remove(e.steed.view.object);
    e.steed.view.dispose();
    e.steed = null;
  };
  return {
    drop,
    update(e, rider, dt) {
      if (e.steed && e.steed.body !== e.mount) { drop(e); rider.object.rotation.set(0, e.yaw, 0); }
      if (!e.mount) return;
      if (!e.steed) {
        const seed = hashString(`${e.mount} of ${e.name}`), view = d.createCharacter(KNOWN_CHARACTERS.includes(e.mount) ? { kind: 'enemy', def: e.mount, seed, scale: 1, level: 1 } : { ...STAND_IN, seed });
        // Turn first, then nose up, then lean: in that order, or a banked dive looks broken.
        view.object.rotation.order = 'YXZ'; rider.object.rotation.order = 'YXZ';
        d.scene.add(view.object);
        e.steed = { body: e.mount, view, yaw: e.yaw, pitch: 0, bank: 0 };
      }
      const s = e.steed, o = s.view.object, k = dt > 0 ? 1 - 0.5 ** (dt / LEAN_S) : 0, flying = !e.grounded;
      const rate = dt > 0 ? angleDelta(s.yaw, e.yaw) / dt : 0;
      s.yaw = e.yaw;
      const pitch = flying ? Math.max(-PITCH_MAX, Math.min(PITCH_MAX, Math.atan2(e.vy, Math.max(6, e.speed)))) : 0, bank = flying ? Math.max(-BANK_MAX, Math.min(BANK_MAX, rate * BANK_PER_RATE)) : 0;
      s.pitch += (pitch - s.pitch) * k; s.bank += (bank - s.bank) * k;
      o.position.set(e.x, e.y, e.z);
      o.rotation.set(-s.pitch, e.yaw, -s.bank);
      motion.speed = e.speed; motion.grounded = e.grounded; motion.vy = e.vy; motion.flying = flying;
      if (dt > 0) s.view.update(dt, motion);
      const seat = s.view.height * SEAT, sp = Math.sin(s.pitch), cb = Math.cos(s.bank), cp = Math.cos(s.pitch), sb = Math.sin(s.bank), sy = Math.sin(e.yaw), cy = Math.cos(e.yaw);
      // The seat, carried round by the lean and the pitch of the mount.
      const side = sb * seat, up = cb * cp * seat, back = -cb * sp * seat;
      rider.object.position.set(e.x + side * cy + back * sy, e.y + up, e.z - side * sy + back * cy);
      rider.object.rotation.set(-s.pitch * 0.6, e.yaw, -s.bank * 0.8);
    },
  };
}
