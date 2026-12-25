import * as THREE from 'three';
import { within } from '@frontier/shared';
import type { Closed } from '../contracts.ts';
import { CARD_LAYER, surfaceId } from './materials/surfaces.ts';

/**
 * Buildings between the camera and the player open up instead of pushing the camera into the
 * player's back. Everything is dithered: no sorting, no transparency, no pops.
 *  - A small opening around the character, always there: a tree or a roof corner never hides you.
 *  - Leaves open three times as wide as walls: a crown at eye level must not hide a fight.
 *  - Seen from above, the roof of a wood comes off between the camera and the ground.
 *  - Whatever hangs right in front of the lens dissolves.
 *  - The very building in the way, the very tree, and a cart right before the lens go down to a low stub, as a whole: the fight behind it stays
 *    visible and you can still tell where its walls run. Cutting only a hole into it leaves shutters
 *    hanging in the air. This needs to know which building a fragment belongs to, so it works for a
 *    BatchedMesh with one instance per building.
 *
 * Use it on anything tall enough to hide a person (buildings, walls, trees). Never on the ground.
 */
/** This many buildings can open at once. A stretch of town wall counts three or four. */
export const BLOCKERS = 10;

/** `w` 0..1 how far open. Whatever is built within `r` metres of (x, z) is meant. */
export interface Blocker { x: number; z: number; r: number; w: number }

export const seeThroughUniforms = {
  /** The character's chest in view space; w = strength of every opening, 0..1. */
  uSeeThrough: { value: new THREE.Vector4(0, 0, -10, 0) },
  /** World up in view space; w = view-space offset of the character's feet along it. */
  uSeeUp: { value: new THREE.Vector4(0, 1, 0, 0) },
  /** Buildings in the way: x, z, radius around that, how far open. */
  uSeeCut: { value: Array.from({ length: BLOCKERS }, () => new THREE.Vector4()) },
  /** One building that comes or goes as a whole, foundations and all: x, z, radius, how much of it is gone. Whoever fades a house writes it. */
  uSeeFade: { value: new THREE.Vector4(0, 0, -1, 0) },
  /** Where one is: 0 outside, 1 in somebody's house, 2 in a hall or a cave. In there the camera stays with one, and walls stay as they are. */
  uSeeIn: { value: 0 },
  /** From view space to the room one is in: x and z as its floor is written down, y over the boards. */
  uSeeRoom: { value: new THREE.Matrix4() },
  /** Its floor, one rectangle or two: middle, half sizes. And how high whatever stands on it may be: over that hangs the ceiling. */
  uSeeBox: { value: [new THREE.Vector4(), new THREE.Vector4()] },
  uSeeTop: { value: 0 },
  /** Oneself: x, z, how far round that, and how much of one's body is gone because the lens has come so near. */
  uSeeSelf: { value: new THREE.Vector4(0, 0, -1, 0) },
};
/** Nearer to a wall than this it belongs to the wall, metres. */
const HUNG = 0.1;
/** What moves within this of one's own feet is oneself: body, weapon, cloak. */
const SELF_M = 0.3;

/** Radius of the small opening at the character, in metres, and its fully open part. */
const NARROW = 1.35;
const NARROW_CORE = 0.9;
/** The same for leaves, as a multiple. */
const LEAVES = 3.1;
/** Boughs begin here, metres over the character's feet. Below it bark is a trunk, and trunks stay. */
const BOUGHS = 3.2;
/** From a camera this high over the character's feet on, the roof of a wood between the two comes off altogether. */
const ROOF_FROM = 6.5, ROOF_FULL = 9;
/** Height above the character's feet at which a cut wall ends. */
const STUB = 0.75;
/**
 * Whatever hangs in the first part of the way from the eye to the character dissolves entirely: a
 * branch or a beam that close fills half the screen and tells nobody anything.
 */
const NEAR_START = 0.42;
const NEAR_END = 0.26;
/** What is built and what grows hides nobody one has to see, and goes a little sooner than bodies do. */
const BUILT_START = 0.56, BUILT_END = 0.36;

const f = (v: number) => v.toFixed(3);

const VERT_PARS = /* glsl */`
uniform vec4 uSeeCut[${BLOCKERS}];
uniform vec4 uSeeFade;
varying float vSeeCut;
varying float vSeeFade;
`;
const VERT_BODY = /* glsl */`
vSeeCut = 0.0; vSeeFade = 0.0;
#ifdef USE_BATCHING
  if ( distance( batchingMatrix[3].xz, uSeeFade.xy ) < uSeeFade.z ) vSeeFade = uSeeFade.w;
  for ( int i = 0; i < ${BLOCKERS}; i ++ ) if ( distance( batchingMatrix[3].xz, uSeeCut[i].xy ) < uSeeCut[i].z ) vSeeCut = max( vSeeCut, uSeeCut[i].w );
#endif
`;

const PARS = /* glsl */`
varying float vSeeCut;
varying float vSeeFade;
uniform vec4 uSeeThrough;
uniform vec4 uSeeUp;
uniform float uSeeIn;
uniform mat4 uSeeRoom;
uniform vec4 uSeeBox[2];
uniform float uSeeTop;
float seeThroughDither( vec2 p ) {
  // Interleaved gradient noise: even coverage without a visible grid.
  return fract( 52.9829189 * fract( dot( floor( p ), vec2( 0.06711056, 0.00583715 ) ) ) );
}
`;

/** vViewPosition is minus the view-space position in every lit three.js material. */
const DISCARD = /* glsl */`
if ( uSeeThrough.w > 0.0 ) {
  float seeOpen = 0.0;
  float seeRise = - dot( vViewPosition, uSeeUp.xyz ) - uSeeUp.w, seeStub = smoothstep( ${f(STUB)}, ${f(STUB + 0.35)}, seeRise );
  float seeShare = vViewPosition.z / max( - uSeeThrough.z, 0.1 );
  if ( seeShare < 1.0 ) {
    // Things right beside the character stay whole: leaning on a wall must not melt it.
    float seeFront = smoothstep( 0.95, 0.86, seeShare );
    seeOpen = smoothstep( ${f(BUILT_START)}, ${f(BUILT_END)}, seeShare );
    vec2 seeOff = - vViewPosition.xy - uSeeThrough.xy * seeShare;
    float seeWide = 1.0;
#ifdef SURFACED
    bool seeLeaf = vTexN.w > ${(CARD_LAYER - 0.5).toFixed(1)} || abs( vTexN.w - ${surfaceId('leaf').toFixed(1)} ) < 0.5;
    if ( seeLeaf || ( abs( vTexN.w - ${surfaceId('bark').toFixed(1)} ) < 0.5 && seeRise > ${f(BOUGHS)} ) ) {
      // Only leaves: bark that gave way as widely left a trunk sawn off at three metres. A trunk in the way goes as a whole (camera.ts).
      if ( seeLeaf ) seeWide = ${f(LEAVES)};
      // The camera in or over the crowns: whatever of them hangs between it and the ground goes. Its own height is minus the offset of the feet.
      seeOpen = max( seeOpen, smoothstep( ${f(ROOF_FROM)}, ${f(ROOF_FULL)}, - uSeeUp.w ) * smoothstep( ${f(BOUGHS)}, ${f(BOUGHS + 1.5)}, seeRise ) * smoothstep( 1.0, 0.9, seeShare ) );
    }
#endif
    seeOpen = max( seeOpen, seeFront * smoothstep( ${f(NARROW)}, ${f(NARROW_CORE)}, length( seeOff ) / max( seeShare, 0.02 ) / seeWide ) );
  }
  if ( uSeeIn > 0.5 && uSeeIn < 1.5 ) {
    // In a house the table makes way, and not the wall behind it.
    vec3 seeAt = ( uSeeRoom * vec4( - vViewPosition, 1.0 ) ).xyz;
    vec2 seeA = abs( seeAt.xz - uSeeBox[0].xy ) - uSeeBox[0].zw, seeB = abs( seeAt.xz - uSeeBox[1].xy ) - uSeeBox[1].zw;
    if ( min( max( seeA.x, seeA.y ), max( seeB.x, seeB.y ) ) > 0.0 || seeAt.y < 0.1 || seeAt.y > uSeeTop ) seeOpen = 0.0;
  }
  seeOpen = max( max( seeOpen, vSeeCut * seeStub ), vSeeFade );
  if ( seeOpen * uSeeThrough.w > seeThroughDither( gl_FragCoord.xy ) ) discard;
}
`;

/** Call from a material's onBeforeCompile, and add something to its customProgramCacheKey. */
export function patchSeeThrough(shader: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }): void {
  Object.assign(shader.uniforms, seeThroughUniforms);
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', `${VERT_PARS}\nvoid main() {`)
    .replace('#include <clipping_planes_vertex>', `#include <clipping_planes_vertex>\n${VERT_BODY}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', `${PARS}\nvoid main() {`)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${DISCARD}`);
}

/**
 * Bodies, standards, engines and smoke: what hangs right in front of the lens dissolves. Cutting
 * more would open up the very enemies the player is looking at, so only things listed as blockers
 * (a war tent in the way) go down to a stub like a house. Works for any material, lit or not.
 */
const LENS_VERT = /* glsl */`
vLensCut = 0.0;
for ( int i = 0; i < ${BLOCKERS}; i ++ ) if ( distance( modelMatrix[3].xz, uSeeCut[i].xy ) < min( uSeeCut[i].z, 0.3 ) ) vLensCut = max( vLensCut, uSeeCut[i].w );
if ( distance( modelMatrix[3].xz, uSeeSelf.xy ) < uSeeSelf.z ) vLensSelf = uSeeSelf.w; else vLensSelf = 0.0;
vLensRise = dot( mvPosition.xyz, uSeeUp.xyz ) - uSeeUp.w;
`;
const LENS = /* glsl */`
if ( uSeeThrough.w > 0.0 && max( max( vLensSelf, vLensCut * smoothstep( ${f(STUB)}, ${f(STUB + 0.35)}, vLensRise ) ), smoothstep( ${f(NEAR_START)}, ${f(NEAR_END)}, 1.0 / ( gl_FragCoord.w * max( - uSeeThrough.z, 0.1 ) ) ) ) > fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard;
`;
const cleared = new WeakSet<THREE.Material>();

/** Once per material, before it is first drawn. */
export function clearLens(material: THREE.Material): void {
  if (cleared.has(material)) return;
  cleared.add(material);
  const compile = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    Object.assign(shader.uniforms, seeThroughUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `uniform vec4 uSeeUp;\nuniform vec4 uSeeCut[${BLOCKERS}];\nvarying float vLensCut;\nuniform vec4 uSeeSelf;\nvarying float vLensSelf;\nvarying float vLensRise;\nvoid main() {`)
      .replace('#include <clipping_planes_vertex>', `#include <clipping_planes_vertex>\n${LENS_VERT}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec4 uSeeThrough;\nvarying float vLensSelf;\nvarying float vLensCut;\nvarying float vLensRise;\nvoid main() {')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${LENS}`);
  };
  material.customProgramCacheKey = () => `${key()}-lens`;
  material.needsUpdate = true;
}

const v = new THREE.Vector3(), toRoom = new THREE.Matrix4();

/** Once per frame after the camera has moved. (x, y, z) are the character's feet; `blockers` comes from the orbit camera. */
export function updateSeeThrough(camera: THREE.Camera, x: number, y: number, z: number, strength: number, blockers: readonly Blocker[] = [], closed: Closed | null = null, faded = 0): void {
  const u = seeThroughUniforms, home = closed?.home;
  u.uSeeSelf.value.set(x, z, faded > 0 ? SELF_M : -1, faded);
  u.uSeeIn.value = home ? 1 : closed ? 2 : 0;
  if (home) {
    const { s, room, scale: k } = home, c = Math.cos(s.yaw), n = Math.sin(s.yaw), wide = within(s, s.x + c, s.z - n)[0];
    u.uSeeRoom.value.set(c * wide, 0, -n * wide, 0, 0, 1 / k, 0, 0, n / k, 0, c / k, 0, 0, 0, 0, 1).multiply(toRoom.makeTranslation(-s.x, -home.y, -s.z)).multiply(camera.matrixWorld);
    for (let i = 0; i < 2; i++) { const f = room.floor[i] ?? room.floor[0]!; u.uSeeBox.value[i]!.set((f[0] + f[1]) / 2, (f[2] + f[3]) / 2, (f[1] - f[0]) / 2 - HUNG, (f[3] - f[2]) / 2 - HUNG); }
    u.uSeeTop.value = room.top - 0.35;
  }
  const view = camera.matrixWorldInverse;
  v.set(x, y + 1.05, z).applyMatrix4(view);
  seeThroughUniforms.uSeeThrough.value.set(v.x, v.y, v.z, strength);
  v.set(x, y, z).applyMatrix4(view);
  const m = view.elements, up = seeThroughUniforms.uSeeUp.value;
  up.set(m[4]!, m[5]!, m[6]!, 0);
  up.w = v.x * up.x + v.y * up.y + v.z * up.z;
  for (let i = 0; i < BLOCKERS; i++) {
    const b = blockers[i], cut = seeThroughUniforms.uSeeCut.value[i]!;
    if (b && b.w > 0) cut.set(b.x, b.z, b.r, b.w); else cut.set(0, 0, -1, 0);
  }
}

/** Nobody to look at (character select, previews): leave everything whole. */
export function closeSeeThrough(): void { seeThroughUniforms.uSeeThrough.value.w = 0; seeThroughUniforms.uSeeIn.value = 0; }
