import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { join, loft, rock, xf, type Poly } from '../../materials/geo/index.ts';

/**
 * The solid vocabulary: a handful of chunky shapes, faceted but for the clouds. All are built with their long axis along
 * +z (the direction of travel) and about one unit in size, so scale reads as metres.
 */
export type ShapeName = 'shard' | 'chunk' | 'puff' | 'arrow' | 'crystal' | 'flame' | 'plus' | 'keg';
export const SHAPES: readonly ShapeName[] = ['shard', 'chunk', 'puff', 'arrow', 'crystal', 'flame', 'plus', 'keg'];
/** Pool sizes. Together under 32k triangles with every pool full, which no real fight reaches. */
export const SHAPE_CAPACITY: Readonly<Record<ShapeName, number>> = { shard: 720, chunk: 220, puff: 130, arrow: 120, crystal: 110, flame: 200, plus: 48, keg: 24 };

/** Lofts grow along +y; effects travel along +z. */
const forward = (p: Poly): Poly => xf(p, { r: [Math.PI / 2, 0, 0] });

const build: Record<ShapeName, () => Poly> = {
  // Widest a third of the way back: it points where it is going.
  shard: () => forward(loft([{ y: -0.5, r: 0 }, { y: 0.16, r: 0.5 }, { y: 0.5, r: 0 }], { n: 4, capBot: false, capTop: false })),
  chunk: () => rock(mulberry32(11), 0.55, { detail: 0, cuts: 3, rough: 0.3, squash: [1, 0.82, 0.9] }),
  // Rounder than a chunk and flat underneath: dust and ash clouds are stacks of these. Shaded round, see cloud.ts.
  puff: () => rock(mulberry32(5), 0.52, { detail: 1, cuts: 0, rough: 0.07, squash: [1, 0.88, 1] }),
  // Tip at the origin, so an arrow that has arrived touches with its point.
  arrow: () => forward(join(
    loft([{ y: -0.16, rx: 0.075, rz: 0.03 }, { y: 0, r: 0 }], { n: 4, capTop: false }),
    loft([{ y: -0.98, r: 0.016 }, { y: -0.13, r: 0.016 }], { n: 3, capBot: false, capTop: false }),
    xf({ p: [0, -1, 0, 0, -0.78, 0, 0.085, -0.88, 0, 0.085, -1.06, 0, -0.085, -0.88, 0, -0.085, -1.06, 0, 0, -0.88, 0.085, 0, -1.06, 0.085], f: [0, 3, 2, 0, 2, 1, 0, 1, 4, 0, 4, 5, 0, 7, 6, 0, 6, 1], g: [0, 0, 1, 1, 2, 2] }, {}),
  )),
  // Stands on its base; the tip leans so a ring of them never looks machined.
  crystal: () => forward(loft([{ y: 0, r: 0.42 }, { y: 0.58, r: 0.5, x: 0.05 }, { y: 1, r: 0, x: 0.16, z: 0.06 }], { n: 5, capBot: false, capTop: false })),
  // Blunt head, whipped tail: one lick of fire. The bend gives it motion even in a still.
  flame: () => forward(loft([{ y: -1, r: 0, x: 0.16 }, { y: -0.45, r: 0.27, x: -0.09 }, { y: 0.02, r: 0.5 }, { y: 0.4, r: 0 }], { n: 5, capBot: false, capTop: false })),
  // Staves and three hoops. It has to be a keg at 25 m, tumbling, or nobody runs.
  keg: () => forward(join(
    loft([{ y: -0.5, r: 0.3 }, { y: -0.26, r: 0.385 }, { y: 0.26, r: 0.385 }, { y: 0.5, r: 0.3 }], { n: 9 }),
    ...[-0.38, 0, 0.38].map((y) => loft([{ y: y - 0.05, r: y === 0 ? 0.42 : 0.375 }, { y: y + 0.05, r: y === 0 ? 0.42 : 0.375 }], { n: 9 })),
  )),
  plus: () => {
    const a = 0.17, b = 0.5, d = 0.15, q = [[-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a], [-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b]] as const;
    const p: number[] = [], f: number[] = [], g: number[] = [];
    for (const z of [d, -d]) for (const [x, y] of q) p.push(x, y, z);
    // Front and back as three quads each, then the rim.
    for (const s of [0, 12]) for (const [i, j, k, l] of [[0, 5, 6, 11], [2, 3, 4, 1], [10, 7, 8, 9]] as const) {
      if (s === 0) f.push(i, j, k, i, k, l); else f.push(i + 12, k + 12, j + 12, i + 12, l + 12, k + 12);
      g.push(s, s);
    }
    for (let i = 0; i < 12; i++) { const j = (i + 1) % 12; f.push(i, i + 12, j + 12, i, j + 12, j); g.push(20 + i, 20 + i); }
    return { p, f, g };
  },
};

/** Flat-shaded, non-indexed: every facet owns its three corners and one normal. Clouds alone are round. */
export function shapeGeometry(name: ShapeName): THREE.InstancedBufferGeometry {
  const { p, f } = build[name]();
  const pos: number[] = [], nor: number[] = [], facet: number[] = [];
  for (let t = 0; t < f.length; t += 3) {
    const [a, b, c] = [f[t]! * 3, f[t + 1]! * 3, f[t + 2]! * 3];
    const ux = p[b]! - p[a]!, uy = p[b + 1]! - p[a + 1]!, uz = p[b + 2]! - p[a + 2]!, vx = p[c]! - p[a]!, vy = p[c + 1]! - p[a + 1]!, vz = p[c + 2]! - p[a + 2]!;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
    if (l < 1e-7) continue;
    for (const i of [a, b, c]) { pos.push(p[i]!, p[i + 1]!, p[i + 2]!); if (name === 'puff') { const r = Math.hypot(p[i]!, p[i + 1]!, p[i + 2]!) || 1; nor.push(p[i]! / r, p[i + 1]! / r, p[i + 2]! / r); } else nor.push(nx / l, ny / l, nz / l); facet.push(((t / 3) * 0.618) % 1); }
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('aFacet', new THREE.Float32BufferAttribute(facet, 1));
  return geo;
}
