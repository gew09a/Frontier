import * as THREE from 'three';
import { dayClock, hourAt, newHour } from './env/continent/day.ts';
import { aroundUniforms } from './materials/contact.ts';
import { filmic, kindle, light, RICH_EXPOSURE, tellLight } from './materials/lightSet.ts';

/**
 * Once before every picture, when the land has said what light and air there is: hands both on to the shaders of the set of light that holds
 * (materials/lightSet.ts), and bends the colour of the air like everything that is drawn into it. Gives the exposure to draw with. Without a set
 * everything stays as it came.
 */
const was = new THREE.Color(-1, -1, -1), hour = newHour();
/** How dark a country makes the shadow of its sun by itself. */
const own = new WeakMap<THREE.DirectionalLight, number>();
export function beforePicture(o: { sun: THREE.DirectionalLight; open: boolean; fog: THREE.Fog; exposure: number; time: number }): number {
  const hemi = (o.sun.parent?.children.find((c) => (c as THREE.HemisphereLight).isHemisphereLight) as THREE.HemisphereLight | undefined) ?? null, at = o.sun.target.position;
  if (!own.has(o.sun)) own.set(o.sun, o.sun.shadow.intensity);
  o.sun.shadow.intensity = light.on && o.open ? light.set.shade : own.get(o.sun)!;
  tellLight(o.sun, hemi, o.fog.color, aroundUniforms.uAround.value, o.open);
  if (!light.on || !hemi) return o.exposure;
  // Asked twice for the same picture it is not bent twice.
  if (!was.equals(o.fog.color)) { filmic(o.fog.color.multiplyScalar(o.exposure)).multiplyScalar(1 / o.exposure); was.copy(o.fog.color); }
  hourAt(dayClock.now(), hour); kindle(at.x, at.z, o.open ? 1 - hour.day : -1, o.time);
  return o.exposure + RICH_EXPOSURE;
}
