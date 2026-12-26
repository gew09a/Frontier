import * as THREE from 'three';
import type { OrbitCamera } from '../src/render/camera.ts';
import { walk, type Space, type Walker } from './closedWalk.ts';
import type { ClientSettings } from '../src/contracts.ts';

/**
 * He is the middle everything turns round: how far off his place in the picture one stands, and how much the picture turns of itself, in every picture of the measuring walk.
 * Angles in degrees. `aside`: his neck, to the left or the right of the middle. `updown`: his neck, against where it is with all the room in the world. `swerve`: which way one looks, against where the hand points.
 */
export interface Focus { pictures: number; aside: number[]; updown: number[]; swerve: number[]; tilt: number[]; boom: number[] }
export function focus(space: Space, make: (c: THREE.PerspectiveCamera, s: ClientSettings) => OrbitCamera, who: Walker): Focus {
  const f: Focus = { pictures: 0, aside: [], updown: [], swerve: [], tilt: [], boom: [] }, p = new THREE.Vector3(), d = new THREE.Vector3(), deg = 180 / Math.PI;
  walk(space, make as never, who, 60, (_n, cam, x, y, z, orbit) => {
    if (!space.closed(x, z)?.air) return;
    f.pictures++;
    p.set(x, y + 1.65, z).applyMatrix4(cam.matrixWorldInverse);
    f.aside.push(Math.abs(Math.atan2(p.x, -p.z)) * deg);
    // With all the room: nine metres back.
    const P = orbit.pitch, free = Math.atan2(0.65 - Math.sin(P) * 9, Math.cos(P) * 9 + 1.1) + P;
    f.updown.push(Math.abs(Math.atan2(p.y, Math.hypot(p.x, p.z)) + free) * deg);
    cam.getWorldDirection(d);
    let w = Math.atan2(d.x, d.z) - orbit.yaw; w -= Math.round(w / (Math.PI * 2)) * Math.PI * 2; f.swerve.push(Math.abs(w) * deg);
    f.tilt.push(Math.abs(Math.asin(d.y) - (free - P)) * deg); f.boom.push(orbit.distance);
  });
  return f;
}
export const share = (v: readonly number[], q: number): number => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))] ?? 0;
