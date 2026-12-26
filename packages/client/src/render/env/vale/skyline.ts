import * as THREE from 'three';
import { AREAS, VALE_BOUNDS as B, VALE_CELL, mulberry32, valeHeight } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { createMeshBuilder } from '../../materials/geo/index.ts';
import { PLAIN } from '../../graphics.ts';
import { tone as hex, toonWorldMaterial } from '../../materials/index.ts';
import { outsideOf, rangeSteps } from '../frontier/range.ts';
import { forest, type Distant, type Placed } from '../frontier/woods.ts';
import { stamp } from '../kit/index.ts';
import { KIT } from '../kit/structures.ts';
import { fbm, noise2, smoothstep } from '../noise.ts';

/**
 * The hills around the vale: wooded shoulders first, then blue mountains. To the east they part for
 * the road, and far down it stands Dawnhold. Nobody ever sees where the world ends.
 */
const EXTENT = 380;
/** Where the road leaves, and how wide the gap in the hills is. */
const GAP_Z = AREAS.dawnroad.z;
const gapAt = (x: number, z: number): number => (x > B.maxX - 40 ? Math.exp(-(((z - GAP_Z) / (26 + Math.max(0, x - B.maxX) * 0.16)) ** 2)) : 0);

/** Behind Thornkeep the mountains stand back: a castle has to have the sky behind it. */
const pass = (x: number, z: number): number => 0.86 * Math.exp(-(((x + 44) / 150) ** 2)) * smoothstep(-300, -420, z);
function height(x: number, z: number): number {
  const d = outsideOf(B, x, z), base = valeHeight(Math.min(B.maxX, Math.max(B.minX, x)), Math.min(B.maxZ, Math.max(B.minZ, z)));
  if (d <= 0) return base;
  const north = smoothstep(40, -320, z), gap = gapAt(x, z);
  const shoulder = smoothstep(0, 40, d) * (9 + 9 * noise2(x * 0.03, z * 0.03)), rise = smoothstep(26, 260, d);
  const q = noise2(x * 0.0085 + 15, z * 0.0085 - 8) * 2 - 1, ridge = Math.pow(1 - Math.sqrt(q * q + 0.006), 1.4) * 0.85 + fbm(x * 0.02, z * 0.02) * 0.36;
  return base * (1 - gap * smoothstep(0, 60, d) * 0.8) + (shoulder + rise * ridge * (74 + 58 * north) * (1 - pass(x, z))) * (1 - gap * 0.97);
}

/** Two metres of earth hanging from the inner edge of the hills, all the way round. */
function hem(): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), step = VALE_CELL * 2;
  const side = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number): void => {
    const n = Math.round(Math.hypot(bx - ax, bz - az) / step), from = pos.length / 3;
    for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, y = valeHeight(x, z); c.copy(hex(noise2(x * 0.1, z * 0.1) > 0.5 ? '#525238' : '#46432f')); for (const d of [0, 2.4]) { pos.push(x, y - d, z); nor.push(nx, 0.5, nz); col.push(c.r, c.g, c.b); } if (i) { const k = from + i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1, k - 2, k, k - 1, k, k + 1, k - 1); } }
  };
  side(B.minX, B.minZ, B.maxX, B.minZ, 0, 1); side(B.minX, B.maxZ, B.maxX, B.maxZ, 0, -1); side(B.minX, B.minZ, B.minX, B.maxZ, 1, 0); side(B.maxX, B.minZ, B.maxX, B.maxZ, -1, 0);
  const g = new THREE.BufferGeometry(), v = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(v * 3), 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}

export interface Hills { readonly object: THREE.Group; dispose(): void }

export function* hillSteps(): Steps<Hills> {
  const object = new THREE.Group(), geos: THREE.BufferGeometry[] = [], mat = toonWorldMaterial();
  object.name = 'skyline';
  const add = (g: THREE.BufferGeometry, name: string) => { geos.push(g); const m = new THREE.Mesh(g, mat); m.name = name; m.matrixAutoUpdate = false; object.add(m); };
  const work = rangeSteps({
    bounds: B, extent: EXTENT, height, cell: VALE_CELL * 2,
    paint(x, y, z, slope, out) {
      const n = fbm(x * 0.045 + 3, z * 0.045), wild = smoothstep(-150, -330, z);
      out.copy(hex(n > 0.55 ? '#5a6140' : n > 0.42 ? '#434d34' : '#38422f')).lerp(hex('#716f4c'), smoothstep(0.6, 0.72, noise2(x * 0.02, z * 0.02)) * 0.7);
      out.lerp(hex('#443f4a'), wild * 0.45);
      const up = Math.max(smoothstep(0.09, 0.28, slope), smoothstep(52, 92, y));
      out.lerp(hex(wild > 0.6 ? '#3b3843' : noise2(x * 0.04, z * 0.04) > 0.5 ? '#4a5054' : '#555a5c'), up * 0.94);
      // What little snow the wind has left.
      out.lerp(hex('#8b9297'), smoothstep(105, 140, y + (noise2(x * 0.05, z * 0.05) - 0.5) * 24) * smoothstep(0.5, 0.2, slope) * 0.8);
      const road = Math.abs(z - GAP_Z - (x - B.maxX) * 0.03);
      if (x > B.maxX - 2) out.lerp(hex('#5f5040'), (1 - smoothstep(3, 8, road)) * 0.9);
    },
  });
  for (;;) {
    const s = work.next();
    if (!s.done) { yield s.value * 0.5; continue; }
    for (const [name, g] of s.value) add(g, `range-${name}`);
    break;
  }

  // Between two corners of the sheet the ground of the vale goes its own way, a hand lower or a foot; a hem hangs down there, or one would see the sky under the hills.
  add(hem(), 'range-hem');
  // The forest goes on beyond the border, cut into sides so that most of it is culled.
  const r = mulberry32(6021), sides: Record<'n' | 's' | 'w' | 'e', Placed[]> = { n: [], s: [], w: [], e: [] };
  for (let i = 0, tries = 0; i < (PLAIN ? 420 : 1000) && tries < 9000; tries++) {
    const x = (r() - 0.5) * 900, z = (r() - 0.5) * 900, d = outsideOf(B, x, z);
    if (d < 3 || d > 125 || r() < d / 180 || gapAt(x, z) > 0.45 || (z < B.minZ && Math.abs(x + 44) < 105)) continue;
    const dead = z < -240 && Math.abs(x + 40) < 130, pick = r(), kind: Distant = dead ? (pick < 0.55 ? 'snag' : 'pine') : pick < 0.5 ? 'pine' : pick < 0.78 ? 'broad' : pick < 0.9 ? 'sickly' : pick < 0.95 ? 'autumn' : 'snag';
    sides[z < B.minZ ? 'n' : z > B.maxZ ? 's' : x < 0 ? 'w' : 'e'].push({ kind, look: i, x, y: height(x, z) - 0.5, z, yaw: r() * 6, scale: (kind === 'pine' ? 2.5 : 2.2) + r() * 1.1 });
    i++;
    if (i % 60 === 0) yield 0.5 + (0.3 * i) / 1000;
  }
  // The road down to Dawnhold has trees on both sides, as a road has that somebody still pays for; and on the slopes of the gap stands what holds on there.
  for (let k = 0; k < 15; k++) for (const s of [-1, 1]) { if (r() < 0.14) continue; const x = B.maxX + 7 + k * 12.5 + r() * 3, z = GAP_Z + (x - B.maxX) * 0.03 + s * (8 + r() * 1.6 + k * 0.95); sides.e.push({ kind: r() < 0.7 ? 'broad' : 'autumn', look: k, x, y: height(x, z) - 0.4, z, yaw: r() * 6, scale: 1.5 + r() * 0.5 }); }
  for (let k = 0; k < 90; k++) { const x = B.maxX + 4 + r() * 130, s = r() < 0.5 ? -1 : 1, z = GAP_Z + s * (17 + r() * 34); sides.e.push({ kind: r() < 0.62 ? 'pine' : r() < 0.6 ? 'broad' : 'autumn', look: k, x, y: height(x, z) - 0.6, z, yaw: r() * 6, scale: 1.5 + r() * 1.3 }); }
  for (const [side, trees] of Object.entries(sides)) { add(forest(trees), `slope-woods-${side}`); yield 0.88; }

  // Dawnhold, at the end of the road: where all this leads. Too far off for whoever sees a hundred and fifty metres.
  if (PLAIN) return { object, dispose() { for (const g of geos) g.dispose(); } };
  const far = createMeshBuilder(false), at = (dx: number, dz: number): [number, number, number] => [B.maxX + 215 + dx, height(B.maxX + 215 + dx, GAP_Z + 6 + dz), GAP_Z + 6 + dz];
  for (const [kind, v, dx, dz, k] of [['keep', 0, 10, -2, 1.5], ['chapel', 0, -4, -16, 1.5], ['guildhall', 1, -4, 12, 1.4], ['townhouse', 0, -12, 4, 1.4], ['townhouse', 1, -11, -7, 1.4], ['round_tower', 0, -20, -24, 1.5], ['round_tower', 1, -20, 22, 1.5], ['stone_gate', 0, -22, 0, 1.5]] as const) stamp(far, KIT[kind].build(v, 1), { p: at(dx, dz), yaw: -Math.PI / 2, scale: k });
  yield 0.95;
  for (let i = -3; i <= 3; i++) if (i) stamp(far, KIT.stone_wall.build(0, 1), { p: at(-21, i * 7.4), yaw: -Math.PI / 2, scale: 1.5 });
  add(far.build(false), 'dawnhold');
  return { object, dispose() { for (const g of geos) g.dispose(); } };
}
