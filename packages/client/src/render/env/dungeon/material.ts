import * as THREE from 'three';
import { createWorldMaterial } from '../../materials/index.ts';
import { seeThroughUniforms } from '../../seeThrough.ts';

/**
 * Stone and wood indoors. Their light is painted on already (light.ts); the lamps that three.js knows
 * about are there for the people and must not light the walls a second time. On top come the few
 * flames right around the player: they tremble, and wet stone shows them.
 */
export const LAMPS = 6;
export const lampUniforms = {
  /** World position; w: reach. */
  uLampAt: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -100, 0, 1)) },
  /** Colour; w: how much more or less than usual it burns right now, around 0. */
  uLampHue: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) },
  /** What the water does to all light: 0 nothing, 1 the bell is at it. */
  uAlarm: { value: new THREE.Vector4(0, 0, 0, 0) },
};

const VERT = /* glsl */`
{
  vec4 wq = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    wq = batchingMatrix * wq;
  #endif
  vHallAt = ( modelMatrix * wq ).xyz;
}
`;
const PARS = /* glsl */`
varying vec3 vHallAt;
uniform vec4 uLampAt[${LAMPS}];
uniform vec4 uLampHue[${LAMPS}];
uniform vec4 uAlarm;
#ifdef HALL_SHELL
uniform float uSeeIn;
#endif
#ifdef HALL_OPEN
uniform float uOpen;
uniform vec4 uSeeThrough;
float hallDither( vec2 p ) { return fract( 52.9829189 * fract( dot( floor( p ), vec2( 0.06711056, 0.00583715 ) ) ) ); }
#endif
`;
/**
 * Stone has a back, and it is dark: should the lens ever stand behind a wall or over a vault, one sees that and not the rooms.
 * Not right before the lens (a half pillar it touches), and of floors only what lies flat: the backs of steps show between their own treads.
 */
const BACK = /* glsl */`
#ifdef HALL_SHELL
if ( ! gl_FrontFacing && ( uSeeIn < 0.5 || dot( vViewPosition, vViewPosition ) < 0.36 || ( HALL_SHELL == 1 && abs( vTexN.y ) < 64.0 ) ) ) discard;
#endif
`;
/** Walls between the camera and the player: a hole around the player always, the whole wall when the camera stands in another room. */
const OPEN = /* glsl */`
#ifdef HALL_OPEN
{
  float share = vViewPosition.z / max( - uSeeThrough.z, 0.1 ), open = uOpen * smoothstep( 0.97, 0.90, share );
  vec2 off = - vViewPosition.xy - uSeeThrough.xy * share;
  #ifdef HALL_ROOF
    // A vault right before the lens is in the way of everything. It goes, the rest of it stays.
    open = max( open, smoothstep( 4.2, 2.0, length( vViewPosition ) ) );
  #endif
  open = max( open, uSeeThrough.w * smoothstep( 0.95, 0.86, share ) * smoothstep( 1.5, 1.0, length( off ) / max( share, 0.02 ) ) );
  // The camera that stays inside never needs any of it. (Pictures from elsewhere do.)
  if ( uSeeIn < 0.5 && open > hallDither( gl_FragCoord.xy ) ) discard;
}
#endif
`;
/**
 * The light on the paint already knows how much there is; what the surface adds is only where its bumps
 * turn away from it. Shadows are those of people: nothing else casts any in here.
 */
const LIT = /* glsl */`
vec3 outgoingLight;
{
  vec3 key = normalize( ( viewMatrix * vec4( 0.42, 0.78, 0.46, 0.0 ) ).xyz );
  float bump = dot( normal, key ) - dot( nonPerturbedNormal, key );
  float k = max( HALL_FORM + bump * 0.85, 0.12 );
  #if NUM_DIR_LIGHT_SHADOWS > 0
    float shade = receiveShadow ? getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1.0, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0;
    k *= mix( 0.42, 1.0, shade );
  #endif
  outgoingLight = diffuseColor.rgb * k;
  vec3 eye = normalize( vViewPosition ), glint = vec3( 0.0 ), extra = vec3( 0.0 );
  float gloss = sGloss * 0.9 + 0.05;
  for ( int i = 0; i < ${LAMPS}; i ++ ) {
    vec3 to = uLampAt[ i ].xyz - vHallAt;
    float d = length( to ), fall = max( 1.0 - d / uLampAt[ i ].w, 0.0 );
    if ( fall <= 0.0 ) continue;
    vec3 dir = ( viewMatrix * vec4( to / d, 0.0 ) ).xyz;
    float face = max( dot( normal, dir ), 0.0 );
    extra += uLampHue[ i ].rgb * ( uLampHue[ i ].w + HALL_NEAR * face ) * fall * fall;
    glint += uLampHue[ i ].rgb * pow( max( dot( normal, normalize( dir + eye ) ), 0.0 ), 42.0 ) * fall * step( 0.0, face );
  }
  outgoingLight += diffuseColor.rgb * extra + glint * gloss * 0.34;
  outgoingLight += diffuseColor.rgb * uAlarm.rgb * uAlarm.w;
  #ifdef HALL_SHELL
    if ( ! gl_FrontFacing ) outgoingLight = vec3( 0.0 );
  #endif
}
`;

function hall(o: { form: string; near: string; open?: { value: number }; roof?: boolean; /** Drawn from inside only: 1 floors, 2 walls and vaults. */ shell?: 1 | 2 }): (s: THREE.WebGLProgramParametersWithUniforms) => void {
  return (s) => {
    Object.assign(s.uniforms, lampUniforms, o.open ? { uOpen: o.open, uSeeThrough: seeThroughUniforms.uSeeThrough } : {}, o.shell ? { uSeeIn: seeThroughUniforms.uSeeIn } : {});
    const defines = `#define HALL_FORM ${o.form}\n#define HALL_NEAR ${o.near}\n${o.open ? '#define HALL_OPEN\n' : ''}${o.roof ? '#define HALL_ROOF\n' : ''}${o.shell ? `#define HALL_SHELL ${o.shell}\n` : ''}`;
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vHallAt;\nvoid main() {').replace('#include <project_vertex>', `${VERT}\n#include <project_vertex>`);
    const cut = s.fragmentShader.replace(/vec3 outgoingLight = [^;]+;/, LIT);
    if (cut === s.fragmentShader) throw new Error('three.js has changed: the hall material does not find its place');
    s.fragmentShader = cut.replace('void main() {', `${defines}${PARS}\nvoid main() {`).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${o.shell ? BACK : ''}${o.open ? OPEN : ''}`);
  };
}

/** Floors, walls or vaults of one room. `open` 0..1: how far it has made way for the camera. */
export function shellMaterial(open: { value: number } | null, roof = false): THREE.MeshToonMaterial {
  const m = createWorldMaterial({ key: roof ? 'hall-roof' : open ? 'hall-wall' : 'hall-floor', pall: false, patch: hall({ form: '1.0', near: '0.0', roof, shell: open ? 2 : 1, ...(open ? { open } : {}) }) });
  m.side = THREE.DoubleSide;
  return m;
}
let things: THREE.MeshToonMaterial | null = null;
/** Furniture and pillars: opens up between the camera and the player like a house outside. */
export const thingMaterial = (): THREE.MeshToonMaterial => (things ??= createWorldMaterial({
  key: 'hall-things', pall: false, seeThrough: true,
  patch: (s) => { hall({ form: '( 0.80 + 0.26 * dot( nonPerturbedNormal, key ) )', near: '0.35' })(s); s.fragmentShader = `#define GLOW_SHAPED\n${s.fragmentShader}`; },
}));
