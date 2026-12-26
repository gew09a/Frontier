import * as THREE from 'three';
import { ownStyle, style, worldUniforms } from '../materials/index.ts';
import { light, ownLight } from '../materials/lightSet.ts';

const c = new THREE.Color(), now = new THREE.Color(), then = new THREE.Color();
/** What one lamp would have been in the look alone, as a share of what it is, by colour. */
function owned(out: THREE.Vector3, raw: THREE.Color, k: number, own: readonly [much: number, to: string, share: number], set: readonly [much: number, to: string, share: number]): void {
  then.copy(raw).lerp(c.set(own[1]), own[2] * k).multiplyScalar(own[0]); now.copy(raw).lerp(c.set(set[1]), set[2] * k).multiplyScalar(set[0]);
  out.set(then.r / Math.max(0.01, now.r), then.g / Math.max(0.01, now.g), then.b / Math.max(0.01, now.b));
}
/**
 * What the chosen look (materials/look.ts) makes of the light and the air a country has worked out for this moment. By night it
 * holds back: a night is dark in every look. `share`: how far the country lets it in at all; where the light itself is what is wrong
 * with a country, it stays wrong. Colours are changed where they are.
 */
export function styled(air: { fog: THREE.Color; mid: THREE.Color; high: THREE.Color }, sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight, night: number, share = 1): void {
  const day = (1 - 0.75 * night) * share, to = (a: THREE.Color, hex: string, k: number): void => { a.lerp(c.set(hex), k * day); }, [, , pale, much] = style.air, [sunI, sunTo, sunK, skyI, skyTo, skyK] = style.light;
  to(air.fog, pale, much); to(air.mid, pale, much * 0.45); to(air.high, pale, much * 0.22);
  if (light.on) {
    const [a, b, d, e, f, g] = ownStyle.light;
    owned(ownLight.sun, sun.color, day, [a, b, d], [sunI, sunTo, sunK]); owned(ownLight.sky, hemi.color, day, [e, f, g], [skyI, skyTo, skyK]); ownLight.soil = e / skyI;
  }
  sun.intensity *= sunI; to(sun.color, sunTo, sunK); hemi.intensity *= skyI; to(hemi.color, skyTo, skyK);
}
/** Wind is part of it. Call after the country has set its own. */
export function styledWind(): void { worldUniforms.uWind.value.z *= style.grass[2]; }
