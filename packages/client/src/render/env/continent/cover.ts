import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { createWorldMaterial } from '../../materials/index.ts';
import { BLOOM_LAYER } from '../../materials/surfaces.ts';
import { coverProp, type CoverId } from '../kit/biomes/index.ts';
import { propGeometry } from '../kit/prop.ts';
import { landUniforms } from './ground.ts';
import { COARSE, COVERS, COVER_MOST, FINE, patchUniforms, type Patch } from './patch.ts';

/**
 * Grass, flowers, ferns, heather, pebbles: what covers the ground around the player. A fixed set of
 * tufts of each kind lives on a tile that wraps with his position in the vertex shader, which reads
 * from the patch how high the ground is there, whether the kind grows there and in which colour. So
 * an endless land is planted without the processor ever touching a blade.
 */
const focus = { value: new THREE.Vector2() };
/** Side of the tile the full crop lives on, and of the wider one that thins out into the distance. */
const TILE = 62, WIDE = 132;
/** What stands high enough to be seen from further off. */
const TALL: ReadonlySet<CoverId> = new Set<CoverId>(['tallgrass', 'plumes', 'heather', 'fern', 'reeds', 'flowers', 'bells', 'spires', 'grass']);
/** Least and greatest depth of water a kind stands in. All others only grow on dry land. */
const WET: Partial<Record<CoverId, readonly [number, number]>> = { reeds: [-0.35, 0.7], seagrass: [-0.1, 1.6] };
const SCALE: Record<CoverId, readonly [number, number]> = { grass: [0.8, 1.7], turfgrass: [0.8, 1.5], tallgrass: [0.65, 1.6], plumes: [0.7, 1.4], flowers: [0.65, 1.35], bells: [0.8, 1.4], spires: [0.8, 1.5], fern: [0.8, 1.9], heather: [0.7, 1.4], reeds: [0.85, 1.5], moss: [0.8, 2.1], clover: [0.9, 1.9], litter: [0.7, 1.5], pebbles: [0.6, 2.4], thornweed: [0.7, 1.5], cinderweed: [0.7, 1.6], seagrass: [0.6, 1.2], glowcaps: [0.8, 1.7] };
/** Petals are painted in this and nothing else is; the shader puts the country's own colour in its place. */
const MARK = '#ff00ff';

/** One program for all kinds: what differs is in uniforms, or every new country would cost a shader in the middle of a ride. */
const PARS = /* glsl */`
uniform sampler2D uPatchH, uPatchC, uNear;
uniform mediump sampler2DArray uPatchK;
uniform vec4 uPatchAt, uNearAt;
uniform vec2 uCover;
uniform vec4 uCrop; // side of the tile, least and greatest depth of water, first layer of its patches
uniform float uWideCrop;
#define TILE uCrop.x
#define WET uCrop.yz
#define SLOT uCrop.w
float coverH( vec2 p ) {
  // Exactly the ground's own triangles.
  vec2 g = clamp( ( p - uPatchAt.xy ) / 2.0, vec2( 0.0 ), vec2( ${(FINE - 1.001).toFixed(3)} ) ), c = floor( g ), f = g - c;
  ivec2 i = ivec2( c );
  float a = texelFetch( uPatchH, i, 0 ).r, b = texelFetch( uPatchH, i + ivec2( 1, 0 ), 0 ).r, d = texelFetch( uPatchH, i + ivec2( 0, 1 ), 0 ).r, e = texelFetch( uPatchH, i + ivec2( 1, 1 ), 0 ).r;
  return f.x >= f.y ? a + ( b - a ) * f.x + ( e - b ) * f.y : a + ( e - d ) * f.x + ( d - a ) * f.y;
}
float cHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
vec3 vSpot;
vec3 vPos;
`;
const PLACE = /* glsl */`
{
  vec2 b = instanceMatrix[3].xz;
  b += floor( ( uCover - b ) / TILE + 0.5 ) * TILE;
  vec2 q = ( b - uPatchAt.xy ) * uPatchAt.w, k = ( q * ${(COARSE - 1).toFixed(1)} + 0.5 ) / ${COARSE.toFixed(1)};
  vec4 dark = textureLod( uPatchK, vec3( k, SLOT ), 0.0 ), light = textureLod( uPatchK, vec3( k, SLOT + 1.0 ), 0.0 ), petal = textureLod( uPatchK, vec3( k, SLOT + 2.0 ), 0.0 );
  vec4 soil = textureLod( uPatchC, ( q * ${(FINE - 1).toFixed(1)} + 0.5 ) / ${FINE.toFixed(1)}, 0.0 ), way = textureLod( uNear, ( b - uNearAt.xy ) * uNearAt.w, 0.0 );
  float r = cHash( floor( b * 5.0 ) + 0.5 ), dice = cHash( floor( b * 7.0 ) + 9.5 ), deep = ( petal.a * 255.0 - 128.0 ) / 64.0, d = length( b - uCover );
  float alive = step( r, dark.a * 1.02 - 0.004 ) * step( dice, soil.a * 1.1 ) * step( WET.x, deep ) * step( deep, WET.y );
  float road = ( 1.0 - way.r ) * 8.0;
  alive *= step( way.g, 0.36 + 0.1 * dice ) * step( 2.7 + r * 0.8, road ) * step( 0.0, q.x ) * step( q.x, 1.0 ) * step( 0.0, q.y ) * step( q.y, 1.0 );
  if ( uWideCrop > 0.5 ) {
    // Where the full crop ends, fewer and larger ones carry it on.
    float keep = smoothstep( 19.0, 27.0, d ) * ( 1.0 - smoothstep( 44.0, 63.0, d ) ), size = 1.35 + 0.35 * dice;
    alive *= step( dice, keep ) * size;
  } else {
    // Shrink toward the edge of the tile, so nothing pops in.
    alive *= 1.0 - smoothstep( 23.0, 30.5, d );
  }
  vSpot = vec3( b, alive );
  vPos = vec3( b.x, coverH( b ), b.y );
  float shade = cHash( floor( b * 3.0 ) + 4.5 );
  vec3 paint = mix( dark.rgb * dark.rgb, light.rgb * light.rgb, shade * 0.7 + 0.3 * cHash( floor( b * 0.16 ) ) );
  paint = mix( paint, soil.rgb * soil.rgb * ( 1.05 + 0.3 * shade ), light.a );
  if ( color.r > 0.55 && color.g < 0.12 && color.b > 0.55 ) vColor.rgb = petal.rgb * petal.rgb * color.r;
  else if ( min( color.r, min( color.g, color.b ) ) > 0.28 ) vColor.rgb = color.rgb * paint;
  else vColor.rgb = color.rgb;
  vCoverPetal = petal.rgb;
}
`;

export interface Cover {
  readonly object: THREE.Group;
  /** Call every frame. `share`: how much of it all to draw, 0..1. `most`: triangles it may cost; where ten kinds grow side by side, each has to give a little. */
  update(x: number, z: number, share: number, most: number): void;
  /** Everything that grows here, at once and in its final number: for somebody who has just arrived. */
  ripen(): void;
  dispose(): void;
}

export function createGroundCover(patch: Patch): Cover {
  const object = new THREE.Group(), made: { mesh: THREE.InstancedMesh; mat: THREE.Material; n: number; slot: number; tris: number }[] = [], missing: { slot: number; wide: boolean }[] = [];
  object.name = 'foliage';
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), geos = new Map<CoverId, THREE.BufferGeometry>();
  COVERS.forEach((id, slot) => { missing.push({ slot, wide: false }); if (TALL.has(id)) missing.push({ slot, wide: true }); });

  let thin = 1, settled = false;
  /** Kinds are made when they first grow somewhere near. */
  const make = (slot: number, wide: boolean): void => {
    const id = COVERS[slot]!, tile = wide ? WIDE : TILE, n = Math.round(COVER_MOST.get(id)! * (wide ? 1.5 : 1)), rnd = mulberry32(31337 + slot * 97 + (wide ? 11 : 0)), [lo, hi] = SCALE[id];
    const [dry, deep] = WET[id] ?? [-9, 0.02], crop = new THREE.Vector4(tile, dry, deep, slot * 3);
    const mat = createWorldMaterial({
      key: 'continent-cover',
      patch: (sh) => {
        Object.assign(sh.uniforms, patchUniforms, { uCover: focus, uNear: landUniforms.uNear, uNearAt: landUniforms.uNearAt, uCrop: { value: crop }, uWideCrop: { value: wide ? 1 : 0 } });
        sh.vertexShader = sh.vertexShader
          .replace('void main() {', `${PARS}\nvec3 vCoverPetal;\nvoid main() {`)
          .replace('#include <color_vertex>', `#include <color_vertex>\n${PLACE}`)
          .replace('vTex = aTex; vTexN = aTexN;', `vTex = aTex; vTexN = aTexN; if ( aTexN.w > ${(BLOOM_LAYER - 0.5).toFixed(1)} ) vTexN.xyz = max( vCoverPetal * 127.0, vec3( 1.0 ) );`)
          .replace('#include <project_vertex>', 'vec3 wpos = mat3( instanceMatrix ) * transformed * vSpot.z + vPos;\nvec4 mvPosition = viewMatrix * vec4( wpos, 1.0 );\ngl_Position = projectionMatrix * mvPosition;')
          .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4( wpos, 1.0 );')
          // Wind phase must come from the wrapped position, not from the tile.
          .replace('vec3 wp = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;', 'vec3 wp = vPos + transformed;');
      },
    });
    let g = geos.get(id);
    if (!g) { g = propGeometry(coverProp(id, MARK)); geos.set(id, g); }
    const mesh = new THREE.InstancedMesh(g, mat, n);
    for (let i = 0; i < n; i++) mesh.setMatrixAt(i, m.compose(p.set((rnd() - 0.5) * tile, 0, (rnd() - 0.5) * tile), q.setFromAxisAngle(up, rnd() * 6.283), s.setScalar(lo + (hi - lo) * rnd() ** 1.5)));
    mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.name = `cover-${id}`; mesh.matrixAutoUpdate = false;
    object.add(mesh);
    made.push({ mesh, mat, n, slot, tris: (g.index?.count ?? g.getAttribute('position').count) / 3 });
  };

  return {
    object,
    update(x, z, share, most) {
      focus.value.set(x, z);
      object.visible = share > 0.01;
      if (!object.visible) return;
      for (let i = 0; i < missing.length; i++) if (patch.there[missing[i]!.slot]! > 0.02) { const w = missing.splice(i, 1)[0]!; make(w.slot, w.wide); break; }
      // Instances are in random order, so drawing fewer thins evenly.
      let sum = 0;
      for (const f of made) if (patch.there[f.slot]! > 0.02) sum += f.n * f.tris;
      // Slowly, so that nobody sees a meadow blink when one more kind comes into reach.
      const want = Math.min(1, most / Math.max(1, sum));
      if (!settled) { thin = want; settled = true; } else thin += (want - thin) * (thin > want ? 0.08 : 0.02);
      for (const f of made) { f.mesh.count = patch.there[f.slot]! > 0.02 ? Math.round(f.n * share * thin) : 0; f.mesh.visible = f.mesh.count > 0; }
    },
    ripen() {
      for (let i = missing.length - 1; i >= 0; i--) if (patch.there[missing[i]!.slot]! > 0.02) { const w = missing.splice(i, 1)[0]!; make(w.slot, w.wide); }
      settled = false;
    },
    dispose() { object.removeFromParent(); for (const f of made) { f.mesh.dispose(); f.mat.dispose(); } for (const g of geos.values()) g.dispose(); },
  };
}
