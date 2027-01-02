import * as THREE from 'three';
import type { RiverLine } from '@frontier/shared';
import type { Item } from '../frontier/batch.ts';
import { RIVER, SALT } from './build.ts';
import { createWaterMaterial } from './water.ts';

/**
 * Rivers as one sees them from a few hundred metres on: a ribbon along the line the land gives, drawn
 * by the same shader as the water up close. The chunks out there leave a trench for it (build.ts).
 */
/** Vertices across, as shares of the half width, and how deep it is there as a share of the middle. */
const ACROSS = [-1.06, -0.55, 0, 0.55, 1.06] as const;
/** Rivers are cut into pieces this long, metres, and all pieces of a square this wide are drawn as one: a land has a hundred of them. */
const PIECE = 700, SQUARE = 2048;

/** Farther than this from the eye a square is drawn plainly: fewer rows where the river runs straight, and three across. So far a bend may be off, in metres, and the water in height. Nobody tells the two apart, and all the rivers of a continent cost what one does. */
const PLAIN_M = 900, OFF = 1.4, DROP = 0.6;

/** The last point that is still drawn: where a river is as wide open as the sea and as high, the sea's own water lies already. */
const lastOf = (p: RiverLine['points']): number => { const k = p.findIndex((q) => (q.open ?? 0) > 0.995 && q.level < 0.03); return k < 0 ? p.length - 1 : Math.min(p.length - 1, k + 1); };

export interface Rivers { readonly object: THREE.Group; /** Spray at the foot of every fall, as whoever draws smoke wants it. */ readonly mists: readonly Item[]; look(eye: THREE.Vector3): void; dispose(): void }

export function createRivers(lines: readonly RiverLine[]): Rivers {
  interface Bed { pos: number[]; level: number[]; height: number[]; flow: number[]; idx: number[]; plain: number[]; box: THREE.Box3 }
  const object = new THREE.Group(), mat = createWaterMaterial(true), geos: THREE.BufferGeometry[] = [], n = ACROSS.length, beds = new Map<number, Bed>(), v = new THREE.Vector3(), mists: Item[] = [];
  object.name = 'rivers';
  for (const r of lines) if (r.kind !== 'lava') for (let from = 0, end = lastOf(r.points); from < end;) {
    let to = from + 1, len = 0;
    while (to < end && len < PIECE) { len += Math.hypot(r.points[to]!.x - r.points[to - 1]!.x, r.points[to]!.z - r.points[to - 1]!.z); to++; }
    const rows = to - from + 1, mid = r.points[(from + to) >> 1]!, key = Math.floor(mid.x / SQUARE) * 64 + Math.floor(mid.z / SQUARE);
    let bed = beds.get(key);
    if (!bed) beds.set(key, (bed = { pos: [], level: [], height: [], flow: [], idx: [], plain: [], box: new THREE.Box3() }));
    const { pos, level, height, flow, idx, plain, box } = bed, first = pos.length / 3;
    for (let i = 0; i < rows; i++) {
      const p = r.points[from + i]!, a = r.points[Math.max(0, from + i - 1)]!, b = r.points[Math.min(r.points.length - 1, from + i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
      const fall = Math.max(0, (a.level - b.level) / l), speed = 0.5 + 4.5 * Math.sqrt(Math.min(0.6, fall)), open = p.open ?? 0, deep = (0.4 + Math.min(3.6, 0.13 * p.half)) * (1 - open) + 0.9 * open, white = Math.min(1, Math.max(0, (fall - 0.05) / 0.25));
      ACROSS.forEach((k, q) => {
        const o = first + i * n + q, x = p.x - dz * k * p.half, z = p.z + dx * k * p.half, h = p.level - deep * Math.max(0.04, 1 - k * k);
        // y is the size of a square for the shader's morph: next to nothing, so it always takes the second of each pair.
        pos.push(x, 0.01, z); level.push(p.level, p.level); height.push(h, h);
        flow.push((dx * speed * 127) / 8, (dz * speed * 127) / 8, RIVER + Math.round(SALT * open * open), 1 + white * 126);
        box.expandByPoint(v.set(x, p.level, z));
        if (i > 0 && q > 0) idx.push(o - n - 1, o - 1, o, o - n - 1, o, o - n);
      });
    }
    for (let a = 0; a < rows - 1;) {
      const p = r.points[from + a]!, straight = (b: number): boolean => { const q = r.points[from + b]!, l = Math.hypot(q.x - p.x, q.z - p.z) || 1; for (let i = a + 1; i < b; i++) { const o = r.points[from + i]!, t = (i - a) / (b - a); if (Math.abs((o.x - p.x) * (q.z - p.z) - (o.z - p.z) * (q.x - p.x)) / l > OFF || Math.abs(o.half - p.half - (q.half - p.half) * t) > OFF || Math.abs(o.level - p.level - (q.level - p.level) * t) > DROP) return false; } return true; };
      let b = a + 1; while (b + 1 < rows && b - a < 12 && straight(b + 1)) b++;
      const mid = n >> 1; for (const [u, v] of [[0, mid], [mid, n - 1]] as const) { const o = first + a * n, q = first + b * n; plain.push(o + u, q + u, q + v, o + u, q + v, o + v); }
      a = b;
    }
    from = to;
  }
  for (const r of lines) if (r.kind === 'river') for (let i = 1, top = r.points[0]!.level; i < r.points.length; i++) {
    const a = r.points[i - 1]!, b = r.points[i]!, falls = (p: typeof a, q: typeof a): boolean => p.level - q.level > 0.42 * Math.hypot(q.x - p.x, q.z - p.z);
    if (!falls(a, b)) { top = b.level; continue; }
    const c = r.points[i + 1]; if (c && falls(b, c)) continue;
    const drop = top - b.level; if (drop > 2.2) mists.push({ id: -2 - mists.length, near: 0, far: 0, x: b.x, y: b.level + 0.1, z: b.z, yaw: 0, sx: 1, sy: 1, sz: 1, gx: 0, gz: 0, lx: 0, lz: 0, lod: 0, hide: 0, plume: { at: [0, 0, 0], size: Math.min(1.5, 0.45 + 0.09 * drop + 0.05 * b.half), soot: 0, tall: 0.45, wet: true }, key: 'mist', harm: 0, quiet: false });
  }
  const squares: { mesh: THREE.Mesh; near: THREE.BufferGeometry; far: THREE.BufferGeometry; box: THREE.Box3 }[] = [];
  for (const { pos, level, height, flow, idx, plain, box } of beds.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aLevel', new THREE.BufferAttribute(new Float32Array(level), 2)); g.setAttribute('aH', new THREE.BufferAttribute(new Float32Array(height), 2)); g.setAttribute('aFlow', new THREE.BufferAttribute(new Int8Array(flow), 4));
    g.setIndex(idx); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const far = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) far.setAttribute(k, a); far.setIndex(plain); far.boundingSphere = g.boundingSphere;
    geos.push(g, far);
    const m = new THREE.Mesh(g, mat); squares.push({ mesh: m, near: g, far, box });
    m.name = 'water'; m.renderOrder = -1; m.matrixAutoUpdate = false; object.add(m);
  }
  return { object, mists, look(eye) { for (const q of squares) { const d = Math.hypot(Math.max(q.box.min.x - eye.x, 0, eye.x - q.box.max.x), Math.max(q.box.min.z - eye.z, 0, eye.z - q.box.max.z)); q.mesh.geometry = d > PLAIN_M ? q.far : q.near; } }, dispose() { object.removeFromParent(); for (const g of geos) g.dispose(); mat.dispose(); } };
}
