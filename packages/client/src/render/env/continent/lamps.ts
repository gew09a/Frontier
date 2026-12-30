import * as THREE from 'three';
import { worldUniforms } from '../../materials/index.ts';
import { DOWNS_LIT } from '../kit/downs.ts';
import { FENS_LIT } from '../kit/fens.ts';
import { WOODS_LIT } from '../kit/woods.ts';
import { wonderLights } from '../kit/wonders/index.ts';
import type { Lit } from '../kit/wonders/lit.ts';
import { HOST_LIT } from '../kit/host/lit.ts';
import { lights } from '../kit/ways/things.ts';
import { NATIVE_LIT } from '../../frontline/nativeLit.ts';
import { reignLights } from '../../frontline/reignPack.ts';
import { lightUniforms } from './light.ts';
import type { Thing } from './models.ts';
import type { Lamp } from './ways.ts';

/** The bloom around everything that shines, and the light it throws on the ground. A house one can go into shines like the one it was.  By day faint, at night what one walks by. */
const LIT: Readonly<Record<string, Lit>> = lights<Lit>({
  crook_light: { at: [0, 1.96, 0.36], size: 0.75, warm: 1, k: 0.9, reach: 7.5 }, corner_front: { at: [0, 1.9, 0.5], size: 0.6, warm: 1, k: 0.4, reach: 5.5 },
  lamp_post: { at: [0, 2.95, 0], size: 0.95, warm: 1, k: 0.9, reach: 8 }, candle_cluster: { at: [0, 0.75, 0], size: 1.25, warm: 1, k: 1, reach: 7.5 }, campfire: { at: [0, 0.7, 0], size: 1.3, warm: 1, k: 1, reach: 9 }, ember_brazier: { at: [0, 1.7, 0], size: 1.1, warm: 1, k: 0.9, reach: 8 },
  mage_tower: { at: [0.35, 10.4, 3.2], size: 2.1, warm: 0, k: 0.9, reach: 0 }, waystone: { at: [0, 2.4, 0], size: 1.4, warm: 0, k: 0.6, reach: 7 }, mine_entrance: { at: [2.1, 3, 1.2], size: 0.7, warm: 1, k: 1, reach: 6 }, burrow_hut: { at: [0, 0.9, 1.5], size: 0.9, warm: 1, k: 0.8, reach: 5 },
  crypt: { at: [0, 1.4, 3.5], size: 1, warm: 0, k: 0.7, reach: 5 }, throne_ruin: { at: [0, 3.9, 0.4], size: 1.6, warm: 0, k: 0.8, reach: 8 }, lava_forge: { at: [0, 2, 1], size: 1.4, warm: 1, k: 1, reach: 8 }, ...NATIVE_LIT, smithy: { at: [0, 1.4, 1.8], size: 0.9, warm: 1, k: 0.8, reach: 7 },
  // Windows: no lamp of their own, but light falls out of them. In a town it is what one walks by.
  gable_house: { at: [0, 1.8, 4.7], size: 0.9, warm: 1, k: 0.32, reach: 7 }, high_house: { at: [0, 1.9, 4.8], size: 0.95, warm: 1, k: 0.34, reach: 7.5 }, merchant_house: { at: [0, 1.9, 4.9], size: 1.1, warm: 1, k: 0.4, reach: 8.5 }, fine_house: { at: [0, 2, 3], size: 1, warm: 1, k: 0.36, reach: 7.5 }, tolbooth: { at: [0, 2.6, 0], size: 1.1, warm: 1, k: 0.5, reach: 8.5 }, town_hall: { at: [0, 2.6, 0], size: 1.2, warm: 1, k: 0.6, reach: 9.5 }, armory: { at: [0, 2, 3.2], size: 0.9, warm: 1, k: 0.35, reach: 7 }, storehouse: { at: [0, 2, 3.2], size: 0.8, warm: 1, k: 0.3, reach: 6.5 }, watch_house: { at: [0, 2, 3.4], size: 1, warm: 1, k: 0.45, reach: 8 }, market: { at: [0, 1.9, 0.6], size: 0.6, warm: 1, k: 0.5, reach: 5.5 },
  minster: { at: [0, 3, 10.4], size: 1.8, warm: 1, k: 0.4, reach: 12 }, great_tower: { at: [0, 2.6, 4.2], size: 1.2, warm: 1, k: 0.4, reach: 8 }, great_gate: { at: [0, 3.75, 0], size: 1.1, warm: 1, k: 0.9, reach: 9.5 },
  inn: { at: [0, 2.2, 4.4], size: 1.5, warm: 1, k: 0.45, reach: 11 }, cottage: { at: [0, 1.7, 2.6], size: 0.9, warm: 1, k: 0.35, reach: 7 }, longhouse: { at: [0, 1.8, 3.2], size: 1.1, warm: 1, k: 0.35, reach: 8 }, townhouse: { at: [0, 2.2, 3], size: 1.1, warm: 1, k: 0.4, reach: 8 }, guildhall: { at: [0, 2.6, 4], size: 1.5, warm: 1, k: 0.4, reach: 10 }, store: { at: [0, 2, 3.4], size: 1, warm: 1, k: 0.4, reach: 8 }, chapel: { at: [0, 2.6, 4], size: 1.1, warm: 1, k: 0.35, reach: 8 },
  // Between the houses, and in the middle of them; and where one comes in.
  palisade_gate: { at: [0, 3.2, 0], size: 0.95, warm: 1, k: 0.9, reach: 8 }, stone_gate: { at: [0, 4.1, -0.45], size: 1, warm: 1, k: 0.9, reach: 8.5 },
  lane_arch: { at: [0, 2.5, 0], size: 0.7, warm: 1, k: 0.9, reach: 7 }, alley_arch: { at: [0, 2.3, 0], size: 0.6, warm: 1, k: 0.8, reach: 5.5 }, mark_door: { at: [1.2, 3.02, 0.1], size: 0.7, warm: 1, k: 0.9, reach: 7 }, mark_stump: { at: [0, 1.72, 1], size: 0.6, warm: 1, k: 0.7, reach: 5 }, mark_hearth: { at: [0, 0.85, 0.2], size: 1.6, warm: 1, k: 1, reach: 11 }, mark_candle: { at: [0, 4, 0], size: 2, warm: 1, k: 1, reach: 13 }, mark_jug: { at: [0, 3.5, 0], size: 1, warm: 1, k: 0.8, reach: 7 }, mark_anvil: { at: [-0.3, 2.4, 0], size: 1.1, warm: 0, k: 0.7, reach: 0 }, mark_half: { at: [0, 2.8, 0], size: 1.5, warm: 0, k: 0.6, reach: 0 },
  ...HOST_LIT, ...DOWNS_LIT, ...FENS_LIT, ...WOODS_LIT,
}) as Readonly<Record<string, Lit>>;
/** What light such a thing throws on the ground before it, for whoever paints a ground of his own. Nothing from cold lights. */
export const shineOf = (kind: string): { x: number; z: number; r: number } | null => { const l = litAs(kind); return l && l.warm && l.reach ? { x: l.at[0], z: l.at[2], r: l.reach } : null; };
/** `ash.inn_open` shines like an inn. */
const litAs = (kind: string): (typeof LIT)[string] | undefined => { const own = kind.slice(kind.indexOf('.') + 1); return LIT[own] ?? (own.endsWith('_open') ? LIT[own.slice(0, -5)] : undefined); };
/** A light of its own, that one sees at night from very far. */
export const shines = (kind: string, look = 0): boolean => litAs(kind) !== undefined || wonderLights(kind, look).length > 0 || reignLights(kind, look).length > 0;
const ONE: Lit[] = [], NONE: readonly Lit[] = [], litsOf = (kind: string, look: number): readonly Lit[] => { const l = litAs(kind); if (l) { ONE[0] = l; return ONE; } return kind.startsWith('wonders_') ? wonderLights(kind, look) : /^(reign|vhar)_/.test(kind) ? reignLights(kind, look) : NONE; };
const VERT = /* glsl */`
attribute vec4 aLamp; // size, phase, warm 1 .. cold 0, strength
uniform float uTime, uNight;
varying vec4 vGlow;
void main() {
  vec4 mv = viewMatrix * vec4( position, 1.0 );
  gl_Position = projectionMatrix * mv;
  float d = -mv.z, flick = 0.9 + 0.1 * sin( uTime * 7.0 + aLamp.y * 30.0 ) * sin( uTime * 4.3 + aLamp.y * 11.0 ), px = aLamp.x * ( 1.0 + 0.7 * uNight ) * flick * projectionMatrix[1][1] * 420.0 / max( 0.5, d );
  // At night a light is seen from very far, as a point.
  gl_PointSize = clamp( px, 1.6, 240.0 );
  vGlow = vec4( mix( vec3( 0.42, 0.55, 1.0 ), vec3( 1.0, 0.60, 0.20 ), aLamp.z ), aLamp.w * ( 0.55 + 0.75 * uNight ) * smoothstep( 1.5, 6.0, d ) * ( 1.0 - smoothstep( mix( 90.0, 700.0, uNight ), mix( 170.0, 1500.0, uNight ), d ) ) );
}`;
const FRAG = /* glsl */`
varying vec4 vGlow;
void main() {
  float r = length( gl_PointCoord - 0.5 ) * 2.0, a = pow( max( 0.0, 1.0 - r ), 2.0 ) * 0.42 + ( 1.0 - smoothstep( 0.12, 0.36, r ) ) * 0.22;
  if ( a * vGlow.a < 0.006 ) discard;
  gl_FragColor = vec4( vGlow.rgb, a * vGlow.a );
  #include <colorspace_fragment>
}`;
const ROOM = 2000;

export interface Lamps { readonly object: THREE.Points; /** Look again at what stands. Hands back what lights the ground. */ light(things: ReadonlySet<Thing>, eye: { readonly x: number; readonly z: number }): Lamp[]; dispose(): void }

export function createLamps(): Lamps {
  const pos = new Float32Array(ROOM * 3), lamp = new Float32Array(ROOM * 4), g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(pos, 3), b = new THREE.BufferAttribute(lamp, 4);
  g.setAttribute('position', a); g.setAttribute('aLamp', b); g.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({ name: 'continent-lamps', vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: worldUniforms.uTime, uNight: lightUniforms.uNight } });
  const object = new THREE.Points(g, mat);
  object.name = 'drift'; object.frustumCulled = false; object.renderOrder = 10; object.matrixAutoUpdate = false; object.visible = false;
  return {
    object,
    light(things, eye) {
      const out: Lamp[] = [];
      let n = 0;
      // If there are more than there is room for, the nearest have it.
      const d = (t: Thing): number => (t.x - eye.x) ** 2 + (t.z - eye.z) ** 2;
      for (const t of things.size > ROOM ? [...things].sort((p, q) => d(p) - d(q)) : things) {
        if (t.quiet) continue;
        const c = Math.cos(t.yaw), s = Math.sin(t.yaw);
        for (const l of litsOf(t.kind, t.variant)) {
          if (n >= ROOM) break;
          const u = l.at[0] * t.sx, v = l.at[2] * t.sz, x = t.x + u * c + v * s, z = t.z - u * s + v * c;
          pos.set([x, t.y + l.at[1] * t.sy, z], n * 3); lamp.set([l.size, ((x * 7.3 + z * 3.1) % 100) / 100, l.warm, l.k], n * 4); n++;
          if (l.reach && l.warm) out.push({ x, z, r: l.reach });
        }
      }
      g.setDrawRange(0, n); a.needsUpdate = b.needsUpdate = true; object.visible = n > 0;
      return out;
    },
    dispose() { object.removeFromParent(); g.dispose(); mat.dispose(); },
  };
}
