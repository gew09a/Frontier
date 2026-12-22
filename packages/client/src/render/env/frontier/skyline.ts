import * as THREE from 'three';
import type { Steps } from '../../../steps.ts';
import { FRONTIER_BOUNDS as B, ashAt, frontierHeight, mulberry32 } from '@frontier/shared';
import { PAL, tone as hex, toonWorldMaterial } from '../../materials/index.ts';
import { createMeshBuilder, rock } from '../../materials/geo/index.ts';
import { stamp, volcano } from '../kit/index.ts';
import { fbm, noise2, smoothstep } from '../noise.ts';
import { baseTone } from './ground.ts';
import { outsideOf, rangeSteps } from './range.ts';
import { forest, type Distant, type Placed } from './woods.ts';

/** Everything past the playable bounds: framing ranges on all sides and the mountain the war comes from. */
export const VOLCANO = { x: 0, z: -570, r: 225, h: 262 };
const EXTENT = 330;

const outside = (x: number, z: number) => outsideOf(B, x, z);

function height(x: number, z: number): number {
  const d = outside(x, z), cx = Math.min(B.maxX, Math.max(B.minX, x)), cz = Math.min(B.maxZ, Math.max(B.minZ, z)), base = frontierHeight(cx, cz);
  if (d <= 0) return base;
  const north = smoothstep(40, -260, z), south = smoothstep(180, 300, z);
  // A scarp right at the border says "this far", then real mountains stack up behind it.
  const scarp = smoothstep(1, 16, d) * (3.5 + 6 * noise2(x * 0.05, z * 0.05)), rise = smoothstep(8, 190, d);
  const q = noise2(x * 0.0115 + 5, z * 0.0115 - 3) * 2 - 1, ridge = Math.pow(1 - Math.sqrt(q * q + 0.006), 1.5) * 0.8 + fbm(x * 0.024, z * 0.024) * 0.36;
  // The northern range opens like a gate so nothing hides the volcano's foot.
  const gap = 1 - 0.8 * Math.exp(-((x / 110) ** 2)) * smoothstep(-300, -360, z);
  return base * (1 - rise) + scarp * gap + rise * ridge * (78 - 38 * south + 34 * north) * gap;
}

export interface Skyline { readonly object: THREE.Group; dispose(): void }

export function* skylineSteps(): Steps<Skyline> {
  const object = new THREE.Group(), geos: THREE.BufferGeometry[] = [], mat = toonWorldMaterial();
  object.name = 'skyline';
  const add = (g: THREE.BufferGeometry, name: string) => { geos.push(g); const m = new THREE.Mesh(g, mat); m.name = name; m.matrixAutoUpdate = false; object.add(m); return m; };

  const t = new THREE.Color();
  const sides = rangeSteps({
    bounds: B, extent: EXTENT, height,
    paint(x, y, z, slope, out) {
      const ash = ashAt(x, z);
      baseTone(x, z, 0, out, t);
      // Grass gives up on the slopes; above it is cold rock, and what little snow the wind has left.
      const up = Math.max(smoothstep(0.06, 0.24, slope), smoothstep(14, 46, y));
      out.lerp(hex(ash > 0.5 ? '#3c343e' : noise2(x * 0.04, z * 0.04) > 0.5 ? '#4b5055' : '#565a5c'), up * 0.94);
      if (ash < 0.45) out.lerp(hex('#8d9499'), smoothstep(60, 88, y + (noise2(x * 0.05, z * 0.05) - 0.5) * 24) * smoothstep(0.5, 0.2, slope) * 0.8);
    },
  });
  for (;;) {
    const s = sides.next();
    if (!s.done) { yield s.value * 0.7; continue; }
    for (const [name, g] of s.value) add(g, `range-${name}`);
    break;
  }

  // Woods and snags on the slopes.
  const r = mulberry32(5150), trees: Placed[] = [];
  for (let tries = 0; trees.length < 420 && tries < 6000; tries++) {
    const x = (r() - 0.5) * 660, z = -25 + (r() - 0.5) * 800, d = outside(x, z);
    if (d < 6 || d > 115 || r() < d / 170 || (z < B.minZ && Math.abs(x) < 70)) continue;
    const ash = ashAt(x, z), pick = r(), kind: Distant = ash > 0.55 ? 'snag' : pick < 0.6 ? 'pine' : pick < 0.8 ? 'broad' : pick < 0.93 ? 'sickly' : 'snag';
    trees.push({ kind, look: trees.length, x, y: height(x, z) - 0.6, z, yaw: r() * 6, scale: 1 + r() * 0.8 });
  }
  add(forest(trees), 'slope-woods');
  yield 0.8;

  const v = createMeshBuilder(false);
  stamp(v, volcano(VOLCANO.r, VOLCANO.h, 5), { p: [VOLCANO.x, -14, VOLCANO.z], yaw: -0.12 });
  // Ash column: a stack of faceted billows lit from below, leaning with the wind.
  for (let i = 0; i < 15; i++) {
    const k = i / 14, y = VOLCANO.h - 22 + k * 330, s = 30 + k * 74 + r() * 14;
    v.place(rock(r, s, { detail: 1, cuts: 2, rough: 0.16, squash: [1.15, 0.8, 1] }), { c: (f) => (f.ny < -0.1 && k < 0.42 ? (k < 0.16 ? PAL.emberHot : '#c9542e') : f.ny > 0.35 ? '#7a6570' : '#51434f'), glow: (f) => (f.ny < -0.1 && k < 0.42 ? 0.8 - k * 1.5 : 0), v: 0.07, top: 0.14 }, { p: [VOLCANO.x + k * k * 190 + (r() - 0.5) * 34, y, VOLCANO.z + (r() - 0.5) * 34] });
  }
  add(v.build(false), 'volcano');
  return { object, dispose() { for (const g of geos) g.dispose(); } };
}
