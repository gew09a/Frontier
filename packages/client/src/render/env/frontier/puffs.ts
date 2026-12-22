import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { createWorldMaterial, tone, worldUniforms } from '../../materials/index.ts';
import { rock } from '../../materials/geo/index.ts';
import { createMeshBuilder } from '../../materials/geo/index.ts';
import { dist } from '../noise.ts';
import type { Item } from './batch.ts';

/**
 * Smoke and dust as faceted puffs that grow, drift and shrink away. Nothing is simulated: a puff is
 * a birth time and a few constants, the vertex shader does the rest. Looping puffs are chimneys;
 * the ring buffer behind them is dust from things being built or falling down.
 */
/** Chimneys need a few puffs; a burning roof needs a solid column. */
const PER_PLUME = 7, PER_FIRE = 18, MAX_PLUMES = 34, LOOP = 460, DUST = 260;

const PARS = /* glsl */`
attribute vec4 aOrigin; // xyz, birth time (or phase when looping)
attribute vec4 aLife;   // seconds, size, rise, +loop (2 = heavy smoke) / -once
attribute vec3 aTint;
varying float vSolid;
`;
const BODY = /* glsl */`
{
  float life = aLife.x, age = aLife.w > 0.0 ? mod( uTime + aOrigin.w, life ) : uTime - aOrigin.w;
  float k = clamp( age / life, 0.0, 1.0 );
  float grow = aLife.w > 0.0 ? smoothstep( 0.0, 0.16, k ) * mix( 0.7, aLife.w > 1.5 ? 2.7 : 1.9, k ) * ( 1.0 - 0.75 * smoothstep( 0.65, 1.0, k ) ) : pow( k, 0.35 ) * ( 1.0 - 0.6 * smoothstep( 0.5, 1.0, k ) ) * 1.35;
  if ( age < 0.0 || age > life ) grow = 0.0;
  // Thins out as it spreads. The fragment shader dithers with it, like the see-through walls do.
  vSolid = aLife.w > 1.5 ? mix( 1.02, 0.5, k * k ) : aLife.w > 0.0 ? mix( 0.92, 0.42, k ) : mix( 0.95, 0.30, k );
  float seed = fract( aOrigin.x * 0.731 + aOrigin.z * 0.317 + aOrigin.w * 1.7 ) * 6.283, a = seed + age * 0.35;
  transformed = transformed * aLife.y * grow;
  transformed.xz = mat2( cos( a ), sin( a ), -sin( a ), cos( a ) ) * transformed.xz;
  float up = aLife.w > 0.0 ? age * aLife.z : aLife.z * ( 1.0 - exp( -age * 2.4 ) );
  vec2 out2 = aLife.w > 0.0 ? vec2( 0.55, 0.22 ) * age * age * 0.045 * aLife.z + vec2( sin( seed + age ), cos( seed * 1.7 + age ) ) * 0.12 * k * aLife.y : vec2( cos( seed ), sin( seed ) ) * aLife.y * 2.1 * ( 1.0 - exp( -age * 3.2 ) );
  transformed += aOrigin.xyz + vec3( out2.x, up, out2.y );
}
`;

export interface Puffs {
  readonly mesh: THREE.Mesh;
  /** Give the nearest smoking structures their columns. */
  assign(items: Iterable<Item>, x: number, z: number, extra?: readonly Item[]): void;
  /** One dust cloud now. */
  dust(x: number, y: number, z: number, size: number, ash: number): void;
  update(): void;
  dispose(): void;
}

export function createPuffs(): Puffs {
  const mb = createMeshBuilder();
  mb.add(rock(mulberry32(17), 1, { detail: 0, cuts: 0, rough: 0.12 }), { c: '#ffffff', v: 0.05, top: 0.1 });
  const base = mb.build(false), geo = new THREE.InstancedBufferGeometry();
  geo.setIndex(base.index);
  for (const n of ['position', 'normal', 'color', 'aFx']) geo.setAttribute(n, base.getAttribute(n));
  const N = LOOP + DUST, dyn = (size: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * size), size); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const origin = dyn(4), life = dyn(4), tint = dyn(3);
  geo.setAttribute('aOrigin', origin); geo.setAttribute('aLife', life); geo.setAttribute('aTint', tint);
  const mat = createWorldMaterial({
    key: 'puff', fogBase: 0.3,
    patch: (s) => {
      // Smoke is lit through, not lit on: lift the shaded side most of the way so facets only hint at volume.
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', 'varying float vSolid;\nvoid main() {\n  if ( fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) ) > vSolid ) discard;')
        .replace('#include <opaque_fragment>', 'outgoingLight = mix( outgoingLight, diffuseColor.rgb * 0.92, 0.72 );\n#include <opaque_fragment>');
      s.vertexShader = s.vertexShader.replace('void main() {', `${PARS}\nvoid main() {`).replace('#include <project_vertex>', `${BODY}\n#include <project_vertex>`).replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= aTint;');
    },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'puffs'; mesh.frustumCulled = false; mesh.receiveShadow = false;
  geo.instanceCount = 0;

  let loops = 0, next = 0, dustUntil = -1;
  // A partial upload queued in the same frame as a full one would win and drop the rest.
  let full = false;
  mesh.onAfterRender = () => { full = false; };
  const pale = tone('#efe6da'), soot = tone('#55495a'), dirt = tone('#c7a67c'), cinder = tone('#6f5f60'), c = new THREE.Color();
  // Fixed-size insertion list: nearest plumes without allocating or sorting everything.
  const best: (Item | null)[] = new Array(MAX_PLUMES).fill(null), bestD = new Float32Array(MAX_PLUMES);

  return {
    mesh,
    assign(items, x, z, extra = []) {
      let n = 0;
      for (const list of [extra, items]) for (const it of list) {
        if (!it.plume || it.quiet) continue;
        // Big columns count as closer: a burning citadel matters more than the next chimney.
        const d = dist(it.x - x, it.z - z) / Math.max(1, it.plume.size * 1.6);
        if (d > 150 || (n === MAX_PLUMES && d >= bestD[n - 1]!)) continue;
        let i = Math.min(n, MAX_PLUMES - 1);
        while (i > 0 && bestD[i - 1]! > d) { best[i] = best[i - 1]!; bestD[i] = bestD[i - 1]!; i--; }
        best[i] = it; bestD[i] = d;
        if (n < MAX_PLUMES) n++;
      }
      loops = 0;
      for (let i = 0; i < n; i++) {
        const it = best[i]!, p = it.plume!, heavy = (p.tall ?? 1) > 1.5, count = Math.min(LOOP - loops, heavy ? PER_FIRE : PER_PLUME), cs = Math.cos(it.yaw), sn = Math.sin(it.yaw), px = p.at[0] * it.sx, pz = p.at[2] * it.sz;
        const wx = it.x + px * cs + pz * sn, wy = it.y + p.at[1] * it.sy, wz = it.z - px * sn + pz * cs, tall = p.tall ?? 1, secs = (4.6 + p.size * 2.4) * (0.6 + 0.4 * tall);
        c.copy(pale).lerp(soot, p.soot);
        for (let k = 0; k < count; k++) {
          const j = loops + k;
          origin.setXYZW(j, wx, wy, wz, (k / count) * secs + ((it.x * 7.3 + it.z * 3.1) % secs));
          life.setXYZW(j, secs, p.size, (0.62 + p.size * 0.5) * (0.4 + 0.6 * tall), heavy ? 2 : 1);
          tint.setXYZ(j, c.r, c.g, c.b);
        }
        loops += count;
      }
      best.fill(null);
      // Unused loop slots are parked with zero size so dust can live behind them.
      for (let j = loops; j < LOOP; j++) life.setXYZW(j, 1, 0, 0, 1);
      full = true;
      for (const a of [origin, life, tint]) { a.clearUpdateRanges(); a.needsUpdate = true; }
    },
    dust(x, y, z, size, ash) {
      const j = LOOP + next;
      next = (next + 1) % DUST;
      const now = worldUniforms.uTime.value as number;
      origin.setXYZW(j, x, y, z, now);
      life.setXYZW(j, 1.1 + size * 0.35, size, size * 0.9, -1);
      c.copy(dirt).lerp(cinder, ash);
      tint.setXYZ(j, c.r, c.g, c.b);
      for (const [a, w] of [[origin, 4], [life, 4], [tint, 3]] as const) { if (!full) a.addUpdateRange(j * w, w); a.needsUpdate = true; }
      dustUntil = now + 4;
    },
    update() { geo.instanceCount = (worldUniforms.uTime.value as number) < dustUntil ? N : loops; },
    dispose() { geo.dispose(); base.dispose(); mat.dispose(); },
  };
}
