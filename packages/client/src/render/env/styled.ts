import * as THREE from 'three';
import { SKY_FADE, style, worldUniforms } from '../materials/index.ts';

const c = new THREE.Color();
/**
 * What the chosen look (materials/look.ts) makes of the light and the air a country has worked out for this moment. By night it
 * holds back: a night is dark in every look. `share`: how far the country lets it in at all; where the light itself is what is wrong
 * with a country, it stays wrong. Colours are changed where they are.
 */
export function styled(air: { fog: THREE.Color; mid: THREE.Color; high: THREE.Color }, sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight, night: number, share = 1): void {
  const day = (1 - 0.75 * night) * share, to = (a: THREE.Color, hex: string, k: number): void => { a.lerp(c.set(hex), k * day); }, [, , pale, much] = style.air, [sunI, sunTo, sunK, skyI, skyTo, skyK] = style.light;
  to(air.fog, pale, much); to(air.mid, pale, much * 0.45); to(air.high, pale, much * 0.22);
  // A sky is mostly grey with some blue in it, not the other way round.
  if (SKY_FADE[0] > 0) for (const a of [air.mid, air.high]) { const g = a.r * 0.3 + a.g * 0.56 + a.b * 0.14, k = SKY_FADE[0] * day, up = 1 + SKY_FADE[1] * day; a.setRGB((a.r + (g * 0.97 - a.r) * k) * up, (a.g + (g * 1.0 - a.g) * k) * up, (a.b + (g * 1.06 - a.b) * k) * up); }
  sun.intensity *= sunI; to(sun.color, sunTo, sunK); hemi.intensity *= skyI; to(hemi.color, skyTo, skyK);
}
/** Wind is part of it. Call after the country has set its own. */
export function styledWind(): void { worldUniforms.uWind.value.z *= style.grass[2]; }
