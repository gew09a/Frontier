import * as THREE from 'three';
import { createMeshBuilder } from '../../materials/geo/index.ts';
import { createWorldMaterial } from '../../materials/index.ts';
import { stamp, type Placement, type Prop } from '../../env/kit/prop.ts';

/**
 * What never stands still over the capes: kites on their lines, the sails of the mills, gulls. One draw call for all of a zone; the card moves it, and nobody has to be asked anything while it does.
 * `turn`: round an axis through `at`. `fly`: hither and thither on the wind, the more the further from where the line is tied. `wheel`: round a place in the air, beating its wings.
 */
export type Motion = { readonly how: 'turn'; readonly at: readonly [number, number, number]; readonly axis: readonly [number, number, number]; readonly speed: number; readonly phase: number } | { readonly how: 'fly'; readonly line?: true; readonly from: readonly [number, number, number]; readonly to: readonly [number, number, number]; readonly phase: number } | { readonly how: 'wheel'; readonly at: readonly [number, number, number]; readonly speed: number; readonly phase: number };
export interface Mover { readonly prop: Prop; readonly at: Placement; readonly motion: Motion }

const MOVE = /* glsl */`
vec3 about( vec3 p, vec3 k, float a ) { float c = cos( a ), s = sin( a ); return p * c + cross( k, p ) * s + k * dot( k, p ) * ( 1.0 - c ); }
vec3 moved( vec3 p ) {
  if ( aHub.w < 0.5 ) return p;
  // A line as thin as that is dots in the distance: there only the kite is left.
  if ( aHub.w > 3.5 ) { if ( length( ( modelMatrix * vec4( aHub.xyz, 1.0 ) ).xyz - cameraPosition ) > 130.0 ) return aHub.xyz; }
  if ( aHub.w < 1.5 ) return aHub.xyz + about( p - aHub.xyz, aWay.xyz, aWay.w * uTime + aPhase );
  if ( aHub.w < 2.5 || aHub.w > 3.5 ) { float t = aWay.x * aWay.x, q = aPhase; vec3 gust = vec3( sin( uTime * 0.37 + q ) + 0.5 * sin( uTime * 0.83 + q * 2.1 ), 0.7 * sin( uTime * 0.51 + q * 1.7 ), cos( uTime * 0.31 + q * 1.3 ) + 0.4 * sin( uTime * 0.97 + q ) ); return p + gust * 5.0 * t + vec3( 0.0, 0.0, 1.0 ) * sin( uTime * 2.3 - aWay.y * 0.55 + q ) * aWay.z; }
  float a = aWay.w * uTime + aPhase; vec3 d = p - aHub.xyz; d.y += aWay.x * sin( uTime * 7.0 + aPhase * 5.0 ) * step( 0.0, sin( uTime * 0.6 + aPhase * 3.0 ) + 0.3 ) + 3.0 * sin( uTime * 0.21 + aPhase * 4.0 ); d = about( d, vec3( 0.0, 1.0, 0.0 ), a ); return aHub.xyz + d;
}`;
let material: THREE.MeshToonMaterial | null = null;
const moving = (): THREE.MeshToonMaterial => (material ??= Object.assign(createWorldMaterial({ key: 'cape-moving', fogBase: 0.3, patch: (s) => {
  s.vertexShader = s.vertexShader.replace('void main() {', `attribute vec4 aHub; attribute vec4 aWay; attribute float aPhase;\n${MOVE}\nvoid main() {`)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif ( aHub.w > 0.5 && aHub.w < 1.5 ) objectNormal = about( objectNormal, aWay.xyz, aWay.w * uTime + aPhase );')
    .replace('#include <project_vertex>', 'transformed = moved( transformed );\n#include <project_vertex>');
} }), { side: THREE.DoubleSide }));

/** `o`: the middle of the zone; everything is kept relative to it. */
export function createMoving(list: readonly Mover[], o: readonly [number, number, number]): THREE.Mesh {
  // The shapes one after the other, and how many corners each has: so it is known afterwards whose corner is whose.
  const parts = list.map((m) => { const one = createMeshBuilder(false); stamp(one, m.prop, { ...m.at, p: [m.at.p[0] - o[0], m.at.p[1] - o[1], m.at.p[2] - o[2]] }); return one.build(false); });
  const verts = parts.reduce((n, q) => n + q.attributes.position!.count, 0), tris = parts.reduce((n, q) => n + q.index!.count, 0), hub = new Float32Array(verts * 4), way = new Float32Array(verts * 4), phase = new Float32Array(verts), index = new Uint32Array(tris), g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(parts[0]!.attributes) as [string, THREE.BufferAttribute][]) { const all = new (a.array.constructor as new (n: number) => Float32Array)(verts * a.itemSize); let v = 0; for (const q of parts) { const b = q.attributes[name] as THREE.BufferAttribute; all.set(b.array.subarray(0, b.count * b.itemSize) as Float32Array, v); v += b.count * b.itemSize; } g.setAttribute(name, Object.assign(new THREE.BufferAttribute(all, a.itemSize, a.normalized), { gpuType: a.gpuType })); }
  let v = 0, n = 0;
  parts.forEach((q, i) => {
    const { motion: m } = list[i]!, p = q.attributes.position!, c = p.count; for (let k = 0; k < q.index!.count; k++) index[n + k] = q.index!.getX(k) + v; n += q.index!.count;
    for (let k = 0; k < c; k++) {
      const j = v + k; phase[j] = m.phase;
      if (m.how === 'turn') { hub.set([m.at[0] - o[0], m.at[1] - o[1], m.at[2] - o[2], 1], j * 4); way.set([...m.axis, m.speed], j * 4); }
      else if (m.how === 'wheel') { const x = p.getX(k); hub.set([m.at[0] - o[0], m.at[1] - o[1], m.at[2] - o[2], 3], j * 4); const wing = list[i]!.at, dx = x - (wing.p[0] - o[0]), dz = p.getZ(k) - (wing.p[2] - o[2]), y = wing.yaw ?? 0, across = Math.abs(dx * Math.cos(y) - dz * Math.sin(y)); way.set([across > 0.5 ? 0.55 * across : 0, 0, 0, m.speed], j * 4); }
      else { const dx = m.to[0] - m.from[0], dy = m.to[1] - m.from[1], dz = m.to[2] - m.from[2], l2 = dx * dx + dy * dy + dz * dz, t = Math.max(0, Math.min(1, ((p.getX(k) + o[0] - m.from[0]) * dx + (p.getY(k) + o[1] - m.from[1]) * dy + (p.getZ(k) + o[2] - m.from[2]) * dz) / l2)), away = Math.hypot(p.getX(k) + o[0] - m.to[0], p.getY(k) + o[1] - m.to[1], p.getZ(k) + o[2] - m.to[2]); hub.set(m.line ? [m.from[0] - o[0], m.from[1] - o[1], m.from[2] - o[2], 4] : [0, 0, 0, 2], j * 4); way.set([t, away, t >= 0.98 ? Math.min(2.2, Math.max(0, away - 7) * 0.09) : 0, 0], j * 4); }
    }
    v += c; q.dispose();
  });
  g.setAttribute('aHub', new THREE.BufferAttribute(hub, 4)); g.setAttribute('aWay', new THREE.BufferAttribute(way, 4)); g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1)); g.setIndex(new THREE.BufferAttribute(index, 1));
  const mesh = new THREE.Mesh(g, moving()); mesh.frustumCulled = false; mesh.position.set(o[0], o[1], o[2]); mesh.updateMatrixWorld(true); mesh.matrixAutoUpdate = false; mesh.name = 'capes in the air'; return mesh;
}
