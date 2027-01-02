import * as THREE from 'three';
import { AT_HOME, NEAR_SHOWN, NEAR_ZONES, type NearId } from '@frontier/shared';
import { PLAIN } from '../graphics.ts';

/**
 * What a zone does to whatever is in it: the colours of its land, how worn its ground is, and its light on people and beasts. Models made by hand look the
 * same in every zone; that they belong there is the zone's affair. One row for a zone, gentle numbers, and no zone has to take another's colours.
 *
 * The second world has it. `&palette=0` in the address shows it as it was before, `&palette=2` one step further. The first world stays as it is: there not one line of any shader is
 * another for it.
 */
/** Towards which colour a thing goes, how far, and how light what is pale stays; what is dark already keeps most of its light. Never towards grey: in the shade of a cloud that would be violet. */
type Tone = readonly [to: string, much: number, light: number];
export interface ZoneLook {
  /** Of the land only what lies between yellow and green is asked: earth, straw, timber and dry leaves, and then everything green. Cloth, fire, flowers, snow, water and sky keep their colours. */
  readonly earth: Tone; readonly leaf: Tone;
  /** Stains, trodden places, small stones, ruts and dead grass in the ground, 0..1. */
  readonly wear: number;
  /** Of people and beasts: how far their darkest places are opened, and in which colour; what comes up from the ground, and how much of it; the edge towards the sun, and how much. */
  readonly shade: readonly [colour: string, much: number]; readonly bounce: readonly [colour: string, much: number]; readonly edge: readonly [colour: string, much: number];
  /** And on dark ground, in a wood, whoever can be fought has a little of that edge all round him, sun or not. On light ground he is found because he is dark, and is left so. */
  readonly foe: number;
}
const COAST = { shade: ['#ffe9d2', 0.75], bounce: ['#b89468', 0.09], edge: ['#ffdca8', 0.16], foe: 0.34 } as const;
const ZONES = {
  // The Saltmouth Coast: brown earth, olive meadows, leaves past their best. The second row goes a step further (`&palette=2`).
  coast: { ...COAST, earth: ['#7e6a55', 0.66, 0.54], leaf: ['#626245', 0.48, 0.80], wear: 0.8 },
  coast2: { ...COAST, earth: ['#786350', 0.84, 0.43], leaf: ['#5f5e44', 0.68, 0.69], wear: 1, shade: ['#ffe9d2', 0.9] },
  // The zones round the coast. What is purple, white or red in them keeps its colour: only earth and green are asked.
  eastwood: { earth: ['#8c5c34', 0.38, 0.62], leaf: ['#75683a', 0.6, 0.78], wear: 1, shade: ['#ffd2a8', 0.9], bounce: ['#b0703a', 0.13], edge: ['#ffcb7a', 0.20], foe: 0.30 },
  moors: { earth: ['#80746a', 0.4, 0.92], leaf: ['#77735e', 0.5, 0.94], wear: 0.9, shade: ['#e6e2f0', 0.85], bounce: ['#8a7078', 0.10], edge: ['#f2e2d0', 0.20], foe: 0.34 },
  westcape: { earth: ['#7d7a70', 0.6, 0.86], leaf: ['#68705e', 0.74, 0.9], wear: 0.8, shade: ['#e8eef0', 0.85], bounce: ['#7e8468', 0.10], edge: ['#f4ecd8', 0.20], foe: 0.34 },
  southcape: { earth: ['#a4946a', 0.15, 0.96], leaf: ['#70793e', 0.46, 0.82], wear: 0.55, shade: ['#fff0dc', 0.8], bounce: ['#c8bc98', 0.14], edge: ['#ffeac0', 0.18], foe: 0.36 },
  forest: { earth: ['#7c6646', 0.55, 0.66], leaf: ['#5f6f38', 0.42, 0.82], wear: 0.85, shade: ['#e4f0c8', 0.9], bounce: ['#8aa04c', 0.14], edge: ['#ffe9a8', 0.22], foe: 0.34 },
  // To be looked at only (`&light=`): a wood in autumn, red and gold, and a marsh. Their land keeps its own colours.
  vale: { earth: ['#a0602c', 0.3, 0.7], leaf: ['#6b6a3a', 0, 1], wear: 1, shade: ['#ffc896', 1], bounce: ['#e08a34', 0.16], edge: ['#ffc25a', 0.26], foe: 0.2 },
  marsh: { earth: ['#6e6a44', 0.3, 0.66], leaf: ['#6b6a3a', 0, 1], wear: 1, shade: ['#cfe4c0', 1], bounce: ['#7d9150', 0.14], edge: ['#dff0b8', 0.22], foe: 0.34 },
} as const satisfies Readonly<Record<string, ZoneLook>>;

const ask = (k: string): string | null => (typeof location === 'undefined' ? null : new URLSearchParams(location.search).get(k));
const chosen = ((): ZoneLook | null => {
  const light = ask('light'); if (light === 'vale' || light === 'marsh') return ZONES[light];
  if (AT_HOME) return null; if (NEAR_SHOWN) return ZONES[NEAR_SHOWN]; const p = ask('palette'); return p === '0' ? null : p === '2' ? ZONES.coast2 : ZONES.coast;
})();
export const ZONED = chosen !== null;
/** The wear in the ground costs a few looks into pictures: not for very weak machines. */
export const USED = ZONED && !PLAIN;

export const zoneUniforms = {
  uEarth: { value: new THREE.Vector4(1, 1, 1, 0) }, uLeafy: { value: new THREE.Vector4(1, 1, 1, 0) }, /** In the place of `uEarth` for what grows on the ground: dry grass is straw and not soil. */ uStraw: { value: new THREE.Vector4(1, 1, 1, 0) }, /** How light pale earth stays, and pale leaves. */ uLight: { value: new THREE.Vector2(1, 1) }, uUsed: { value: 0 },
  uZoneShade: { value: new THREE.Vector4() }, uZoneBounce: { value: new THREE.Vector4() }, uZoneEdge: { value: new THREE.Vector4() }, uZoneFoe: { value: 0 },
};
const c = new THREE.Color(), grey = (r: number, g: number, b: number): number => 0.30 * r + 0.56 * g + 0.14 * b;
export function setZone(z: ZoneLook): void {
  for (const [u, [hex, much]] of [[zoneUniforms.uEarth, z.earth], [zoneUniforms.uLeafy, z.leaf]] as const) { c.set(hex); const g = grey(c.r, c.g, c.b); u.value.set(c.r / g, c.g / g, c.b / g, much); }
  c.set('#86713f'); { const g = grey(c.r, c.g, c.b); zoneUniforms.uStraw.value.set(c.r / g, c.g / g, c.b / g, z.earth[1] * 0.85); }
  zoneUniforms.uLight.value.set(z.earth[2], z.leaf[2]); zoneUniforms.uUsed.value = z.wear; zoneUniforms.uZoneFoe.value = z.foe;
  for (const [u, [hex, much], even] of [[zoneUniforms.uZoneShade, z.shade, true], [zoneUniforms.uZoneBounce, z.bounce, false], [zoneUniforms.uZoneEdge, z.edge, false]] as const) { c.set(hex); const l = even ? grey(c.r, c.g, c.b) : 1; u.value.set(c.r / l, c.g / l, c.b / l, much); }
}
if (chosen) setZone(chosen);
/** Which zone a country belongs to; every country without a line here is the coast's. */
const OF_COUNTRY: Readonly<Record<string, ZoneLook>> = Object.fromEntries((Object.keys(NEAR_ZONES) as NearId[]).flatMap((id) => NEAR_ZONES[id].countries.map((c) => [c.id, ZONES[id]])));
const GO_S = 6, A = new THREE.Color(), B = new THREE.Color();
const mixed = (a: ZoneLook, b: ZoneLook, t: number): ZoneLook => {
  const n = (p: number, q: number): number => p + (q - p) * t, hex = (p: string, q: string): string => `#${A.set(p).lerp(B.set(q), t).getHexString()}`, two = (p: readonly [string, number], q: readonly [string, number]) => [hex(p[0], q[0]), n(p[1], q[1])] as const, three = (p: Tone, q: Tone): Tone => [hex(p[0], q[0]), n(p[1], q[1]), n(p[2], q[2])];
  return { earth: three(a.earth, b.earth), leaf: three(a.leaf, b.leaf), wear: n(a.wear, b.wear), shade: two(a.shade, b.shade), bounce: two(a.bounce, b.bounce), edge: two(a.edge, b.edge), foe: n(a.foe, b.foe) };
};
let now = chosen, from = chosen, to = chosen, gone = 1;
/** Over a border the look goes from one zone's to the other's in some seconds, for all that is drawn at once: where he stands says which. */
export function zoneFollows(country: string | null, dt: number): void {
  if (!chosen || !now || !from || !to) return; const want = (country !== null && OF_COUNTRY[country]) || chosen;
  if (want !== to) { from = now; to = want; gone = 0; } if (gone >= 1) return;
  gone = Math.min(1, gone + dt / GO_S); now = gone === 1 ? to : mixed(from, to, gone); setZone(now);
}
/** In the golden quarter of an hour earth keeps more of its own: brown under a rosy sky would be violet. `gold`: 0..1 (env/continent/day.ts). */
export function zoneHour(gold: number): void {
  if (!now) return; const [, much, light] = now.earth, g = Math.max(0, Math.min(1, gold));
  zoneUniforms.uEarth.value.w = much * (1 - 0.55 * g); zoneUniforms.uLight.value.x = light + (1 - light) * 0.22 * g;
}

/**
 * `usedLand( colour, share )`: colours of light. Pale earth and lime leaves are what a used land does not have, and they go all the way; what is muted already, dark soil and dark
 * grass, is nearly left alone and as light as it was: pulled as far it would be grey, and violet in the shade of a cloud.
 */
export const USED_GLSL = /* glsl */`
uniform vec4 uEarth, uLeafy;
uniform vec2 uLight;
vec3 usedLand( vec3 c, float share ) {
  vec3 q = sqrt( max( c, vec3( 0.0 ) ) ); float hi = max( q.r, max( q.g, q.b ) ), d = hi - min( q.r, min( q.g, q.b ) ), light = dot( c, vec3( 0.30, 0.56, 0.14 ) );
  // Round the wheel in sixths: 0 red, 1 yellow, 2 green, 3 where green meets blue.
  float h = q.b >= max( q.r, q.g ) ? 4.0 : q.r >= q.g ? ( q.g - q.b ) / max( d, 0.001 ) : 2.0 + ( q.b - q.r ) / max( d, 0.001 );
  float land = smoothstep( 0.34, 0.56, h ) * ( 1.0 - smoothstep( 2.35, 2.8, h ) ) * smoothstep( 0.10, 0.30, d / max( hi, 0.02 ) ) * share, leaf = smoothstep( 0.84, 1.16, h );
  float pale = smoothstep( mix( 0.11, 0.05, leaf ), mix( 0.22, 0.13, leaf ), light ); vec4 to = mix( uEarth, uLeafy, leaf );
  vec3 muted = c * mix( vec3( 1.06, 0.97, 0.84 ), vec3( 1.0 ), leaf );
  return mix( c, mix( mix( muted, light * to.rgb, to.w * mix( 0.2, 0.42, leaf ) ), mix( c, light * to.rgb, to.w ) * mix( uLight.x, uLight.y, leaf ), pale ), land );
}
`;
/**
 * The light of the zone on a model. Its darkest places are opened by a share of what is there, the darker the more, so that the drawing in black armour comes out and no grey
 * lies over it; what looks down gets a little of the ground's colour; and the edge towards the sun has the sun's. All of it follows the light there is: at night nobody shines.
 */
export const ZONE_LIGHT_GLSL = /* glsl */`
#if NUM_HEMI_LIGHTS > 0
{
  vec3 sky_ = hemisphereLights[ 0 ].skyColor; float day_ = clamp( dot( sky_, vec3( 0.30, 0.56, 0.14 ) ) * 0.5, 0.0, 1.0 ), up_ = ( vec4( normal, 0.0 ) * viewMatrix ).y, own_ = dot( outgoingLight, vec3( 0.30, 0.56, 0.14 ) );
  // Drawing is for whoever stands close. Further off a wolf in a meadow is a dark spot on light grass, and has to stay one.
  float foe_ = step( 5.0, vRim.a ) * smoothstep( 7.0, 18.0, length( vViewPosition ) ), dark_ = 1.0 - smoothstep( 0.05, 0.09, dot( uAround.rgb, vec3( 0.30, 0.56, 0.14 ) ) );
  outgoingLight *= mix( vec3( 1.0 ), uZoneShade.rgb * ( 1.0 + uZoneShade.w * day_ ), ( 1.0 - smoothstep( 0.0, 0.075, own_ ) ) * min( 1.0, 0.25 + day_ ) * ( 1.0 - foe_ * ( 1.0 - dark_ ) ) );
  // The zone has taken that much light from its ground: he gives as much, and stands off it as he did.
  outgoingLight *= 1.0 - 0.24 * foe_ * ( 1.0 - dark_ ) * ( 1.0 - smoothstep( 0.10, 0.35, own_ ) );
  outgoingLight += uZoneBounce.rgb * ( uZoneBounce.w * day_ * ( 0.5 - 0.5 * up_ ) ) * ( diffuseColor.rgb + 0.03 );
  #if NUM_DIR_LIGHTS > 0
  float rim_ = 1.0 - max( dot( normal, normalize( vViewPosition ) ), 0.0 );
  outgoingLight += uZoneEdge.rgb * uZoneEdge.w * day_ * shone * smoothstep( 0.55, 1.0, rim_ ) * smoothstep( 0.0, 0.7, dot( normal, directionalLights[ 0 ].direction ) ) * ( diffuseColor.rgb + 0.06 );
  #endif
  outgoingLight += uZoneEdge.rgb * uZoneFoe * foe_ * dark_ * ( 0.25 + 0.75 * day_ ) * shone * smoothstep( 0.45, 0.95, 1.0 - max( dot( normal, normalize( vViewPosition ) ), 0.0 ) ) * ( diffuseColor.rgb + 0.05 );
}
#endif
`;
/**
 * What one is looking for: ore, flax, cotton, the ring on a tree that can be felled. A zone does not touch its colours, and from ten paces on whatever has a colour in it, or is
 * white, is a little fuller and lighter than the light makes it. Stone round the ore stays as dark as it is.
 */
export const SOUGHT_GLSL = /* glsl */`
{
  float top_ = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), full_ = 1.0 - min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ) / max( top_, 0.004 );
  float seen_ = max( smoothstep( 0.45, 0.75, full_ ), smoothstep( 0.35, 0.60, top_ ) ) * mix( 0.3, 1.0, smoothstep( 8.0, 26.0, length( vViewPosition ) ) ), own_ = dot( outgoingLight, vec3( 0.30, 0.56, 0.14 ) );
  outgoingLight = max( vec3( 0.0 ), mix( vec3( own_ ), outgoingLight, 1.0 + 0.22 * seen_ ) ) * ( 1.0 + 0.45 * seen_ * ( 1.0 - smoothstep( 0.25, 0.75, own_ ) ) );
}
`;
/** Where grass has died, 0..1, from the ground's own slow pictures: `n`, `wide` as in env/continent/ground.ts, `tuft` five metres large, `near` how trodden it is close by. The ground and the blades on it (cover.ts) ask the same. */
export const DEAD_GLSL = /* glsl */`
uniform float uUsed;
float deadGrass( float n, float wide, float tuft, float near ) { return uUsed * smoothstep( 0.45, 0.70, n * 0.42 + wide * 0.20 + tuft * 0.38 + 0.10 * near ); }
const vec3 STRAW = vec3( 1.17, 1.12, 0.38 );
`;
