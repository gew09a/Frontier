import * as THREE from 'three';
import { contHeight, siteById } from '@frontier/shared';
import { dayClock } from './day.ts';

/**
 * A light one sees from the whole country after dark, and walks by. In the Sallowfen somebody lifts a lamp over the reeds, holds it for as
 * long as it takes to say one thing, and lets it down (shared/realm/regions/sallowfen/tales/light.ts). It keeps the time of the day, so everybody
 * sees it go up at the same moment. Once it has been answered it stays up, and one after the other the villages have one as well.
 */
interface FarLight { /** Where it is held up: a site of the land. */ at: string; /** Metres above the ground, down and up. */ from: number; to: number; /** Seconds from one time to the next, up, held, down. */ every: number; up: number; hold: number; /** This quest answers it. */ answer: string; /** And then there is one here, too. */ then: readonly string[] }
const LIGHTS: readonly FarLight[] = [
  { at: 'hagmother_mound', from: 9, to: 34, every: 90, up: 6, hold: 11, answer: 'tale:sallowfen:answer', then: ['sallowfen_ruin_3', 'sallowfen_town', 'mudhaven', 'stilts', 'sallowfen_camp_2', 'sallowfen_ruin_4', 'sallowfen_ruin_1', 'sallowfen_camp_1'] },
];
/** What the player has done: whoever has answered it sees it answered. Told by the game with every log. */
export const farLights: { done: ReadonlySet<string> } = { done: new Set() };
/** Seen from so far, and not from right under it: there it is only somebody with a lamp. And the further off, the higher over the wood it stands. */
const FAR_M = 2700, NEAR_M = 110, DAY_S = 2880, RISES = 0.045, ROOM = LIGHTS.reduce((n, l) => n + 1 + l.then.length, 0);

const VERT = /* glsl */`
#define HIDES_M 40.0
attribute vec2 aGlow; // strength, size
uniform float uPx;    // screen height in units of 720
varying float vA;
void main() {
  vec4 mv = viewMatrix * vec4( position, 1.0 );
  gl_Position = projectionMatrix * mv;
  float d = -mv.z;
  // Only what stands close to the eye hides it, a house or the trunk one leans on. By the letter there is a wood a kilometre deep between it
  // and nearly everybody in the fen: it was to be seen from one spot in a hundred.
  vec4 q = projectionMatrix * vec4( mv.xyz * min( 1.0, HIDES_M / max( 1.0, d ) ), 1.0 );
  gl_Position.z = q.z / q.w * gl_Position.w;
  // As large as a coin in the hand, glow and all, on whatever screen: at a kilometre the lamp itself would be less than a star.
  gl_PointSize = aGlow.y * 12.0 * uPx * clamp( 800.0 / max( 1.0, d ), 0.75, 1.5 );
  vA = aGlow.x;
}`;
const FRAG = /* glsl */`
varying float vA;
void main() {
  // A flame, the ring of light round it in the wet air, and the last of it a long way out.
  float r = length( gl_PointCoord - 0.5 ) * 2.0, o = max( 0.0, 1.0 - r ), core = 1.0 - smoothstep( 0.05, 0.13, r ), a = core * 0.95 + pow( o, 5.0 ) * 0.85 + o * o * 0.16;
  if ( a * vA < 0.004 ) discard;
  gl_FragColor = vec4( mix( vec3( 1.0, 0.34, 0.07 ), vec3( 1.0, 0.72, 0.36 ), core ) * 1.25, a * vA );
  #include <colorspace_fragment>
}`;
const smooth = (a: number, b: number, x: number): number => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** How far up it is, `t` seconds after it began to rise: 0 is down and out. */
export const heldUp = (l: Pick<FarLight, 'up' | 'hold'>, t: number): number => smooth(0, l.up, t) * (1 - smooth(l.up + l.hold, l.up * 2 + l.hold, t));

export function createFarLight(): { readonly object: THREE.Points; update(eye: { readonly x: number; readonly z: number }, day: number): void; dispose(): void } {
  const pos = new Float32Array(ROOM * 3), glow = new Float32Array(ROOM * 2), g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(pos, 3), b = new THREE.BufferAttribute(glow, 2);
  g.setAttribute('position', a); g.setAttribute('aGlow', b); g.setDrawRange(0, 0);
  const m = new THREE.ShaderMaterial({ uniforms: { uPx: { value: 1 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), object = new THREE.Points(g, m);
  object.frustumCulled = false; object.renderOrder = 6; object.visible = false; object.name = 'far-light';
  const screen = new THREE.Vector2(); object.onBeforeRender = (r) => { m.uniforms.uPx!.value = r.getDrawingBufferSize(screen).y / 720; };
  const spots = new Map<string, { x: number; y: number; z: number }>(), spot = (id: string) => { let s = spots.get(id); if (!s) { const o = siteById(id); spots.set(id, s = o ? { x: o.x, y: Math.max(0, contHeight(o.x, o.z)), z: o.z } : { x: 0, y: -1e4, z: 0 }); } return s; };
  return {
    object,
    update(eye, day) {
      const dark = smooth(0.45, 0.85, 1 - day), t = dayClock.now() * DAY_S; let n = 0;
      /** Whoever has just had his answer sees it at whatever hour of the day that was. */
      const seen = (answered: boolean): number => (answered ? Math.max(0.42, dark) : dark);
      const put = (id: string, height: number, strength: number, size: number, dark: number): void => {
        const s = spot(id), d = Math.hypot(s.x - eye.x, s.z - eye.z), k = strength * dark * smooth(NEAR_M, NEAR_M * 2, d) * (1 - smooth(FAR_M * 0.85, FAR_M, d)); if (k < 0.01) return;
        pos[n * 3] = s.x; pos[n * 3 + 1] = s.y + height + d * RISES * (height / 34); pos[n * 3 + 2] = s.z; glow[n * 2] = k; glow[n * 2 + 1] = size; n++;
      };
      for (const l of LIGHTS) {
        const answered = farLights.done.has(l.answer), k = seen(answered); if (k < 0.01) continue;
        const up = answered ? 1 : heldUp(l, t % l.every);
        if (up > 0.01) put(l.at, l.from + (l.to - l.from) * up, 0.25 + 0.75 * up, 7, k);
        // One after the other, as if each had waited for the one before.
        if (answered) l.then.forEach((id, i) => put(id, 17, 0.72 + 0.08 * Math.sin(t * 1.7 + i * 2.1), 4.4, k));
      }
      object.visible = n > 0; g.setDrawRange(0, n);
      if (n > 0) { a.needsUpdate = true; b.needsUpdate = true; }
    },
    dispose() { g.dispose(); m.dispose(); },
  };
}
