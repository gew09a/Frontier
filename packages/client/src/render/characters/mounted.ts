import * as THREE from 'three';
import { definitionFor } from './registry.ts';
import { ridingPose, SEAT } from './clips/ride.ts';
import type { FrontierCharacter } from './view.ts';

/**
 * A person on a beast, shown as one character. The object that moves through the world is the
 * mount's; the rider sits on its `seat` bone and goes wherever that goes. What the game does to the
 * view (casts, blows, flashes) happens to the rider; walking and flying happen to the mount.
 */
export interface Mounted extends FrontierCharacter {
  readonly rider: FrontierCharacter; readonly mount: FrontierCharacter;
  /** Takes the rider off again and hands it back standing; the mount is disposed of. */
  dismount(): FrontierCharacter;
}
const HOLD = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };

export function mountUp(rider: FrontierCharacter, riderDef: string, mount: FrontierCharacter): Mounted {
  const seat = new THREE.Vector3(), turn = new THREE.Quaternion(), up = new THREE.Vector3(), ride = { ...HOLD }, person = rider.object;
  const home = person.parent;
  mount.object.position.copy(person.position); mount.object.rotation.copy(person.rotation);
  person.position.set(0, 0, 0); person.rotation.set(0, 0, 0);
  mount.object.add(person); home?.add(mount.object);
  // People in clothes know how to sit from what is in their hands; anybody else sits as if his were empty.
  const { anim, rig } = definitionFor(riderDef, 'player');
  rider.ride(anim.saddle ?? ridingPose('fists', rig), mount.flight ?? undefined);
  const sit = (): void => {
    if (!mount.bonePlace('seat', seat, turn)) return;
    person.position.copy(seat).add(up.set(0, SEAT.cushion - rider.hipHeight, 0).applyQuaternion(turn));
    person.quaternion.copy(turn);
  };
  sit();
  return {
    ...rider,
    rider, mount, object: mount.object, height: Math.max(mount.height, seat.y + rider.height - rider.hipHeight + SEAT.cushion), radius: mount.radius,
    // Getters do not survive a spread.
    get triangles() { return rider.triangles + mount.triangles; }, get dressing() { return rider.dressing; }, get winding() { return rider.winding; }, get footfalls() { return mount.footfalls; }, get blows() { return rider.blows; }, get strokes() { return 0; }, get flight() { return mount.flight; }, get wingbeats() { return mount.wingbeats; }, wings: mount.wings,
    setHighlight(on) { rider.setHighlight(on); mount.setHighlight(on); },
    setStealthTint(c) { rider.setStealthTint(c); mount.setStealthTint(c); },
    setThere(share) { rider.setThere(share); mount.setThere(share); },
    setDead(on, instant) { rider.setDead(on, instant); mount.setDead(on, instant); },
    setCombat() { /* A mount does not square up to people. */ },
    update(dt, m) { mount.update(dt, m); sit(); ride.speed = m.speed; ride.vy = m.vy; rider.update(dt, ride); },
    getAnchor(name, out) { return name === 'feet' ? mount.getAnchor(name, out) : rider.getAnchor(name, out); },
    dismount() {
      const o = mount.object, to = o.parent;
      person.position.copy(o.position); person.rotation.copy(o.rotation);
      to?.add(person); rider.ride(null); mount.dispose();
      return rider;
    },
    dispose() { rider.dispose(); mount.dispose(); },
  };
}
