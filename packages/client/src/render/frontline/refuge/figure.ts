import * as THREE from 'three';
import type { Doing } from '@frontier/shared';
import { wornIn, type Load } from '@frontier/shared/frontline';
import type { CharacterDesc } from '../../../contracts.ts';
import { poseEvery, UNSEEN_EVERY_S } from '../../../game/poseRate.ts';
import { createCharacter, type FrontierCharacter } from '../../characters/index.ts';
import { fieldRanks } from '../../characters/ranks.ts';
import { rules } from '../../graphics.ts';
import { loadMesh, ON } from './loads.ts';

/**
 * Somebody who is only there to be seen: a body like everybody else's, drawn with all who look like him, but the server knows nothing of him, nobody can talk to him and
 * nothing stops at him. Whoever leads him about says where he is in each picture (index.ts); the rest, how often he is posed and what he carries, is seen to here.
 */
export interface Figure {
  readonly x: number; readonly z: number; readonly y: number; /** 0: gone. */ there: number; readonly height: number;
  /** He is here now, on his way at so many m/s (0: he stands), turning towards `yaw`. */
  to(x: number, z: number, yaw: number, speed: number, dt: number): void;
  busy(doing: Doing | null): void; shout(): void;
  update(dt: number): void; dispose(): void;
}
/** What all of them ask: how the ground lies, from where one looks, and what is in the picture. */
export interface Stage { readonly scene: THREE.Scene; ground(x: number, z: number): number; readonly eye: { x: number; z: number }; readonly frustum: THREE.Frustum; frame: number; frameS: number }
export const descOf = (o: { look: string; who: number; size?: number; soldier?: boolean }): CharacterDesc => ({ kind: 'npc', def: o.look, seed: o.who, scale: o.size ?? 1, level: 1, wait: true, name: `${o.look} ${o.who}`, ...(o.soldier && o.look.startsWith('ours.') ? { gear: wornIn('crude') } : {}) });
const TURN = 7, LOOK_S = 0.3, FULL = { speed: 0, moveAngle: 0, grounded: true, vy: 0 }, ball = new THREE.Sphere(new THREE.Vector3(), 2);
let count = 0;

export function createFigure(s: Stage, o: { look: string; who: number; size?: number; load?: Load; soldier?: boolean }, at: { x: number; z: number; yaw: number }): Figure {
  const n = count++, desc = descOf(o);
  let view: FrontierCharacter = createCharacter(desc, fieldRanks.now), doing: Doing | null = null, owed = 0, looks = 0, x = at.x, z = at.z, y = s.ground(at.x, at.z), yaw = at.yaw, speed = 0, shown = -1;
  const load = o.load && ON[o.load] ? loadMesh(o.load, o.who) : null, seat = o.load ? ON[o.load] : undefined;
  const dress = (): void => {
    view.object.position.set(x, y, z); view.object.rotation.y = yaw; view.setDoing(doing); if (o.load === 'chest') view.setCarrying?.(true); s.scene.add(view.object);
    if (load && seat) { const h = o.load === 'cart' ? 1 : view.height; load.position.set(seat[0], seat[1] * h, seat[2]); load.rotation.set(seat[3], seat[4], 0, 'YXZ'); view.object.add(load); } view.setThere(self.there); shown = self.there;
  };
  const self: Figure = {
    there: 1, get x() { return x; }, get z() { return z; }, get y() { return y; }, get height() { return view.height; },
    to(nx, nz, want, v, dt) { const moved = nx !== x || nz !== z; x = nx; z = nz; speed = v; const d = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)); yaw += d * Math.min(1, dt * TURN); if (moved || Math.abs(d) > 0.002) { if (moved) y = s.ground(x, z); view.object.position.set(x, y, z); view.object.rotation.y = yaw; } },
    busy(next) { if (next !== doing) { doing = next; view.setDoing(next); } }, shout() { view.play('shout', 1100); },
    update(dt) {
      if (self.there !== shown) { shown = self.there; view.setThere(shown); view.object.visible = shown > 0; }
      const far = Math.hypot(x - s.eye.x, z - s.eye.z);
      // His own body has come, made by hand: he changes into it where he stands.
      if (view.awaits && (looks -= dt) <= 0) { looks = LOOK_S; if (view.awaits(far)) { load?.removeFromParent(); view.dispose(); view = createCharacter(desc, fieldRanks.now); dress(); } }
      owed += dt; ball.center.set(x, y + view.height * 0.5, z); ball.radius = view.height;
      const due = s.frustum.intersectsSphere(ball) ? (s.frame + n) % poseEvery(far * far, speed < 0.2 && doing === null, s.frameS, rules().poses) === 0 : owed >= UNSEEN_EVERY_S * 2; if (!due && !view.dressing) return;
      FULL.speed = speed; view.update(Math.min(0.15, owed), FULL); owed = 0;
    },
    dispose() { load?.removeFromParent(); view.object.removeFromParent(); view.dispose(); },
  };
  dress(); return self;
}
