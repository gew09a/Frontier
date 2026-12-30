import * as THREE from 'three';
import { AT_HOME } from '@frontier/shared';
import { PLAIN } from '../graphics.ts';

/**
 * What a zone does to whatever is in it: the colours of its land, how worn its ground is, and its light on people and beasts. Models made by hand look the
 * same in every zone; that they belong there is the zone's affair. One row for a zone, gentle numbers, and no zone has to take another's colours.
 *
 * On trial: only the second world, and only when the address asks for it, `&palette=1` one step, `&palette=2` two. Without it not one line of any shader is
 * another than before, and the first world stays as it is in any case.
 */
type Rgb = readonly [number, number, number];
/** How much of its own colour a thing keeps, and what it is multiplied with; what is dark already keeps most of its light. */
type Tone = readonly [keep: number, by: Rgb];
export interface ZoneLook {
  /** Of the land only what lies between yellow and green is asked: earth, straw, timber and dry leaves, and then everything green. Cloth, fire, flowers, snow, water and sky keep their colours. */
  readonly earth: Tone; readonly leaf: Tone;
  /** Stains, trodden places, small stones, ruts and dead grass in the ground, 0..1. */
  readonly wear: number;
  /** Of people and beasts: how far their darkest places are opened, and in which colour; what comes up from the ground, and how much of it; the edge towards the sun, and how much. */
  readonly shade: readonly [colour: string, much: number]; readonly bounce: readonly [colour: string, much: number]; readonly edge: readonly [colour: string, much: number];
}
const COAST = { shade: ['#ffe9d2', 0.75], bounce: ['#b89468', 0.09], edge: ['#ffdca8', 0.16] } as const;
const ZONES = {
  // The Saltmouth Coast: brown earth, olive meadows, leaves past their best. A step, and one further.
  coast: { ...COAST, earth: [0.54, [0.60, 0.53, 0.45]], leaf: [0.68, [0.88, 0.77, 0.64]], wear: 0.8 },
  coast2: { ...COAST, earth: [0.47, [0.49, 0.42, 0.345]], leaf: [0.58, [0.78, 0.66, 0.51]], wear: 1, shade: ['#ffe9d2', 0.9] },
  // To be looked at only (`&light=`): a wood in autumn, red and gold, and a marsh. Their land keeps its own colours.
  vale: { earth: [1, [0.86, 0.78, 0.70]], leaf: [1, [1, 1, 1]], wear: 1, shade: ['#ffc896', 1], bounce: ['#e08a34', 0.16], edge: ['#ffc25a', 0.26] },
  marsh: { earth: [0.9, [0.72, 0.72, 0.62]], leaf: [1, [1, 1, 1]], wear: 1, shade: ['#cfe4c0', 1], bounce: ['#7d9150', 0.14], edge: ['#dff0b8', 0.22] },
} as const satisfies Readonly<Record<string, ZoneLook>>;

const ask = (k: string): string | null => (typeof location === 'undefined' ? null : new URLSearchParams(location.search).get(k));
const chosen = ((): ZoneLook | null => {
  const light = ask('light'); if (light === 'vale' || light === 'marsh') return ZONES[light];
  if (AT_HOME) return null; const p = ask('palette'); return p === '1' ? ZONES.coast : p === '2' ? ZONES.coast2 : null;
})();
export const ZONED = chosen !== null;
/** The wear in the ground costs a few looks into pictures: not for very weak machines. */
export const USED = ZONED && !PLAIN;

export const zoneUniforms = {
  uEarth: { value: new THREE.Vector4(1, 1, 1, 1) }, uLeafy: { value: new THREE.Vector4(1, 1, 1, 1) }, uUsed: { value: 0 },
  uZoneShade: { value: new THREE.Vector4() }, uZoneBounce: { value: new THREE.Vector4() }, uZoneEdge: { value: new THREE.Vector4() },
};
const c = new THREE.Color(), grey = (r: number, g: number, b: number): number => 0.30 * r + 0.56 * g + 0.14 * b;
export function setZone(z: ZoneLook): void {
  for (const [u, [keep, by]] of [[zoneUniforms.uEarth, z.earth], [zoneUniforms.uLeafy, z.leaf]] as const) u.value.set(...by, keep);
  zoneUniforms.uUsed.value = z.wear;
  for (const [u, [hex, much], even] of [[zoneUniforms.uZoneShade, z.shade, true], [zoneUniforms.uZoneBounce, z.bounce, false], [zoneUniforms.uZoneEdge, z.edge, false]] as const) { c.set(hex); const l = even ? grey(c.r, c.g, c.b) : 1; u.value.set(c.r / l, c.g / l, c.b / l, much); }
}
if (chosen) setZone(chosen);

/** `usedLand( colour, share )`: colours of light. */
export const USED_GLSL = /* glsl */`
uniform vec4 uEarth, uLeafy;
vec3 usedLand( vec3 c, float share ) {
  vec3 q = sqrt( max( c, vec3( 0.0 ) ) ); float hi = max( q.r, max( q.g, q.b ) ), d = hi - min( q.r, min( q.g, q.b ) ), light = dot( c, vec3( 0.30, 0.56, 0.14 ) );
  // Round the wheel in sixths: 0 red, 1 yellow, 2 green, 3 where green meets blue.
  float h = q.b >= max( q.r, q.g ) ? 4.0 : q.r >= q.g ? ( q.g - q.b ) / max( d, 0.001 ) : 2.0 + ( q.b - q.r ) / max( d, 0.001 );
  float land = smoothstep( 0.34, 0.56, h ) * ( 1.0 - smoothstep( 2.35, 2.8, h ) ) * smoothstep( 0.10, 0.30, d / max( hi, 0.02 ) ) * share;
  vec4 to = mix( uEarth, uLeafy, smoothstep( 0.84, 1.16, h ) ); float down = dot( to.rgb, vec3( 0.30, 0.56, 0.14 ) );
  return mix( c, mix( vec3( light ), c, to.w ) * to.rgb / down * mix( mix( 1.0, down, 0.45 ), down, smoothstep( 0.03, 0.17, light ) ), land );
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
  outgoingLight *= mix( vec3( 1.0 ), uZoneShade.rgb * ( 1.0 + uZoneShade.w * day_ ), ( 1.0 - smoothstep( 0.0, 0.075, own_ ) ) * min( 1.0, 0.25 + day_ ) );
  outgoingLight += uZoneBounce.rgb * ( uZoneBounce.w * day_ * ( 0.5 - 0.5 * up_ ) ) * ( diffuseColor.rgb + 0.03 );
  #if NUM_DIR_LIGHTS > 0
  float rim_ = 1.0 - max( dot( normal, normalize( vViewPosition ) ), 0.0 );
  outgoingLight += uZoneEdge.rgb * uZoneEdge.w * day_ * shone * smoothstep( 0.55, 1.0, rim_ ) * smoothstep( 0.0, 0.7, dot( normal, directionalLights[ 0 ].direction ) ) * ( diffuseColor.rgb + 0.06 );
  #endif
}
#endif
`;
/** Where grass has died, 0..1, from the ground's own slow pictures: `n`, `wide` as in env/continent/ground.ts, `tuft` five metres large, `near` how trodden it is close by. The ground and the blades on it (cover.ts) ask the same. */
export const DEAD_GLSL = /* glsl */`
uniform float uUsed;
float deadGrass( float n, float wide, float tuft, float near ) { return uUsed * smoothstep( 0.47, 0.64, n * 0.42 + wide * 0.20 + tuft * 0.38 + 0.10 * near ); }
const vec3 STRAW = vec3( 1.50, 1.02, 0.52 );
`;
