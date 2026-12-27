import * as THREE from 'three';
import { mulberry32, type DungeonDef, type DungeonGround } from '@frontier/shared';
import { styleOf } from './styles.ts';

/**
 * What one sees past the wall of a room that has no roof and stands on top of a mountain: a sea of cloud a little below one's feet,
 * and other mountains standing in it. Three draw calls, and nobody will ever get there.
 */
export interface Vista { readonly object: THREE.Group; /** Is it to be seen by somebody in `room`, who sees these? */ refresh(room: string, seen: ReadonlySet<string>): boolean; /** What lies under the clouds, for whoever is out in the open over them. */ hides(room: string, of: string): boolean; dispose(): void }

const CLOUDS_BELOW_M = 7, AROUND = 96;
/** Near ones first: how far away, how high over the clouds, and the colours of rock and snow through so much air. */
const RANGES = [{ r: 120, high: 21, rock: '#7f93a3', snow: '#eef4f8', seed: 5 }, { r: 185, high: 40, rock: '#a3b7c5', snow: '#e6eef4', seed: 11 }] as const;

export function createVista(def: DungeonDef, g: Pick<DungeonGround, 'height'>): Vista | null {
  const rooms = def.rooms.filter((r) => styleOf(r.style).vista), floor = def.floors.find((f) => f.room === rooms[0]?.id);
  if (!floor) return null;
  const x = floor.shape.reduce((s, p) => s + p[0], 0) / floor.shape.length, z = floor.shape.reduce((s, p) => s + p[1], 0) / floor.shape.length, y = g.height(x, z) - CLOUDS_BELOW_M;
  /** Whoever is still under the clouds has them neither in his way nor over his head. */
  const above = (room: string): boolean => def.floors.some((f) => f.room === room && Math.max(f.y, f.ramp?.y ?? f.y) > y + 3), under = def.floors.filter((f) => Math.min(f.y, f.ramp?.y ?? f.y) < y + 1 && above(f.room));
  /** Where a way comes up through them there are none. */
  const inWay = (px: number, pz: number): boolean => under.some((f) => { const xs = f.shape.map((p) => p[0]), zs = f.shape.map((p) => p[1]); return px > Math.min(...xs) - 2 && px < Math.max(...xs) + 2 && pz > Math.min(...zs) - 2 && pz < Math.max(...zs) + 2; });
  const object = new THREE.Group(), geos: THREE.BufferGeometry[] = [], mats: THREE.Material[] = [], c = new THREE.Color(), low = new THREE.Color();
  object.name = 'vista'; object.position.set(x, y, z);
  const add = (geo: THREE.BufferGeometry, order: number): void => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = order; geos.push(geo); mats.push(m); object.add(mesh); };
  // The clouds: rings of hummocks, white near by, the colour of the horizon far out.
  const rings = [4, 14, 19, 24, 29, 35, 42, 50, 60, 80, 104, 134, 170, 210], pos: number[] = [], col: number[] = [], idx: number[] = [], q = mulberry32(3);
  rings.forEach((r, i) => { for (let k = 0; k <= AROUND; k++) { const a = (k / AROUND) * Math.PI * 2, puff = k === AROUND ? 0 : q(), h = i < 2 ? 0 : 2.6 * (0.5 + 0.5 * Math.sin(a * 9 + i * 1.7)) * (0.4 + 0.6 * puff); pos.push(Math.sin(a) * r, h - 1.4, Math.cos(a) * r); c.set('#ffffff').lerp(low.set('#c3d2de'), Math.min(1, 0.16 + i * 0.05 + (2.6 - h) * 0.12)); col.push(c.r, c.g, c.b); const am = ((k - 0.5) / AROUND) * Math.PI * 2, rm = (r + (rings[i - 1] ?? 0)) / 2; if (i > 0 && k > 0 && !inWay(x + Math.sin(am) * rm, z + Math.cos(am) * rm)) { const b = i * (AROUND + 1) + k; idx.push(b, b - 1, b - AROUND - 2, b, b - AROUND - 2, b - AROUND - 1); } } });
  const sea = new THREE.BufferGeometry(); sea.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sea.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); sea.setIndex(idx); add(sea, 8);
  for (const m of RANGES) {
    const rnd = mulberry32(m.seed), p: number[] = [], v: number[] = [], f: number[] = [], n = AROUND, peak = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return m.high * Math.max(0.12, 0.42 + 0.34 * Math.sin(a * 3 + m.seed) + 0.22 * Math.sin(a * 7 + m.seed * 2) + (i % 2 ? 0.22 : -0.1) * (0.5 + rnd())); });
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, top = peak[i % n]!, line = m.high * 0.34 + (i % 3) * 1.4;
      for (const [h, hue] of [[-6, m.rock], [Math.min(top * 0.9, line), m.rock], [Math.min(top * 0.94, line + 0.6), m.snow], [top, m.snow]] as const) { p.push(Math.sin(a) * (m.r - h * 0.5), h, Math.cos(a) * (m.r - h * 0.5)); c.set(hue).multiplyScalar(i % 2 ? 1 : 0.9); v.push(c.r, c.g, c.b); }
      if (i > 0) for (let k = 0; k < 3; k++) { const b = i * 4 + k; f.push(b, b - 4, b + 1, b + 1, b - 4, b - 3); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(f); add(geo, 7);
  }
  return { object, hides: (room, of) => rooms.some((r) => r.id === room) && !above(of), refresh(room, seen) { return (object.visible = seen.has(room) && above(room) && rooms.some((r) => seen.has(r.id))); }, dispose() { for (const o of geos) o.dispose(); for (const o of mats) o.dispose(); } };
}
