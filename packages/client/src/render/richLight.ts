import * as THREE from 'three';
import { airNow } from './airPass.ts';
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
  tellLight(o.sun, hemi, o.fog.color, aroundUniforms.uAround.value);
  if (!light.on || !hemi) return o.exposure;
  // Asked twice for the same picture it is not bent twice.
  if (!was.equals(o.fog.color)) { filmic(o.fog.color.multiplyScalar(o.exposure)).multiplyScalar(1 / o.exposure); was.copy(o.fog.color); }
  // Mist is for the morning and the evening, a little of it for the night, and at noon it has gone.
  hourAt(dayClock.now(), hour); airNow.early = 0.08 + 0.92 * Math.max(hour.gold, hour.glow, 0.45 * (1 - hour.day));
  airNow.dark = 1 - hour.day; kindle(at.x, at.z, o.open ? 1 - hour.day : -1, o.time);
  airNow.sun = o.sun; airNow.open = o.open; airNow.x = at.x; airNow.y = at.y; airNow.z = at.z; airNow.time = o.time; airNow.hue.copy(o.fog.color).convertLinearToSRGB();
  return o.exposure + RICH_EXPOSURE;
}
