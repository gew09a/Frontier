import * as THREE from 'three';
import { NEAR_ON, type Land, type RiverLine } from '@frontier/shared';
import { ownFall } from '@frontier/shared/frontline';
import type { Steps } from '../../../steps.ts';
import { smoothstep } from '../noise.ts';
import { falling } from './flows.ts';
import { createWaterMaterial } from './water.ts';

/**
 * Water that goes down a face of rock. On the grid of the land (build.ts) it would hang there in sheets as large as the squares; so where a river
 * drops steeply it leaves the grid and gets a skin of its own, which lies on the rock point by point: over the edge, down the face, over every ledge.
 */
/** Across, as shares of half the width; metres it begins before the edge and goes on beyond the foot; metres of rock between two rows. */
const ACROSS = [-1.15, -0.62, 0, 0.62, 1.15] as const, BEFORE = [8, 5.5, 3, 1.4], BEYOND = [1.4, 3, 5], ROW = 1.2;
/** Farther off the river's ribbon does for it. */
const SEEN_M = 900;

export interface Falls { readonly object: THREE.Group; look(eye: THREE.Vector3): void; /** The rock under them is another now (a neighbor's ground has come or gone): each is laid anew when somebody is near enough to see it. */ renew(there: (x0: number, z0: number, x1: number, z1: number) => boolean): void; dispose(): void }
export function* fallSteps(land: Pick<Land, 'rivers' | 'height'>): Steps<Falls> {
  const object = new THREE.Group(), mat = createWaterMaterial(), all: { mesh: THREE.Mesh; at: THREE.Vector3; r: RiverLine; from: number; to: number; stale: boolean }[] = [], n = ACROSS.length;
  object.name = 'falls';
  /** All of one that hangs together, from point `from` of its river to `i`, and a few paces of the river above and below. */
  const lay = (r: RiverLine, from: number, i: number): THREE.BufferGeometry => {
    const pos: number[] = [], level: number[] = [], deep: number[] = [], flow: number[] = [], idx: number[] = [], box = new THREE.Box3(), v = new THREE.Vector3();
    const row = (x: number, z: number, dx: number, dz: number, half: number, on: number | null, below: number, white: number): void => {
      const o = pos.length / 3, mid = land.height(x, z) + 0.44;
      for (const k of ACROSS) {
        // Its sides follow the middle, or on a wall that runs aslant one of them would climb it and the other hang in the air. In the bed above it lies as deep as the bed is.
        const u = x - dz * k * half, w = z + dx * k * half, rim = Math.abs(k) > 1, ground = land.height(u, w), lies = Math.max(mid - 1.7, Math.min(mid + 1.1, ground + 0.10 + 0.34 * Math.max(0, 1 - k * k))) - (rim ? 0.35 : 0), y = on === null ? lies : Math.min(on + (lies - on) * below, ground + (rim ? 0.2 : 1.3));
        pos.push(u, 0.01, w); level.push(y, y); deep.push(y - 0.45, y - 0.45); flow.push((dx * 4.5 * 127) / 8, (dz * 4.5 * 127) / 8, 40, 1 + white * 126); box.expandByPoint(v.set(u, y, w));
      }
      if (o) for (let q = 1; q < n; q++) idx.push(o - n + q - 1, o + q - 1, o + q, o - n + q - 1, o + q, o - n + q);
    };
    const first = r.points[from]!, last = r.points[i]!, dir = (a: typeof first, b: typeof first): [number, number] => { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l]; };
    /** So many metres along the river from point `k`, up it or down it, round its bends; never as far as the next fall. */
    const flat = (k: number, way: 1 | -1, m: number, white: number): void => {
      for (let o = k; ; o += way) {
        const a = r.points[o]!, b = r.points[o + way], l = b ? Math.hypot(b.x - a.x, b.z - a.z) : 0;
        // Where the river itself begins or ends there, straight on for as far as its strip leaves room.
        if (!b) { const c = r.points[o - way]; if (c && m < 3.2) { const [dx, dz] = way > 0 ? dir(c, a) : dir(a, c); row(a.x + dx * way * m, a.z + dz * way * m, dx, dz, a.half, a.level - 0.02, 0, white); } return; }
        if (falling(way > 0 ? a : b, way > 0 ? b : a)) return;
        if (m > l) { m -= l; continue; }
        const t = m / (l || 1), [dx, dz] = way > 0 ? dir(a, b) : dir(b, a); row(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, dx, dz, a.half + (b.half - a.half) * t, a.level + (b.level - a.level) * t - 0.02, 0, white); return;
      }
    };
    for (const m of BEFORE) flat(from, -1, m, m < 2 ? 0.5 : 0.1);
    for (let k = from; k < i; k++) {
      const a = r.points[k]!, b = r.points[k + 1]!, [dx, dz] = dir(a, b), l = Math.hypot(b.x - a.x, b.z - a.z), rows = Math.min(40, Math.max(3, Math.ceil(Math.hypot(l, a.level - b.level) / ROW)));
      // Narrower in the air than above and below it.
      for (let q = k === from ? 0 : 1; q <= rows; q++) { const t = q / rows, whole = (k - from + t) / (i - from), slim = 1 - 0.32 * smoothstep(0, 0.22, whole) * (1 - 0.7 * smoothstep(0.8, 1, whole)); row(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, dx, dz, (a.half + (b.half - a.half) * t) * slim, k === i - 1 && q === rows ? last.level + 0.05 : null, 0, 0.7); }
    }
    for (const m of BEYOND) flat(i, 1, m, m < 4 ? 0.8 : 0.3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aLevel', new THREE.BufferAttribute(new Float32Array(level), 2)); g.setAttribute('aH', new THREE.BufferAttribute(new Float32Array(deep), 2)); g.setAttribute('aFlow', new THREE.BufferAttribute(Int8Array.from(flow, (f) => Math.max(-127, Math.min(127, f))), 4));
    g.setIndex(idx); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return g;
  };
  for (const r of land.rivers) if (r.kind === 'river') for (let i = 1; i < r.points.length; i++) {
    if (!falling(r.points[i - 1]!, r.points[i]!)) continue;
    const from = i - 1; while (i + 1 < r.points.length && falling(r.points[i]!, r.points[i + 1]!)) i++;
    // One of them is four hundred metres high and has a painter of its own.
    if (NEAR_ON && ownFall(r.points[from]!.x, r.points[from]!.z)) continue;
    const m = new THREE.Mesh(lay(r, from, i), mat); m.name = 'water'; m.renderOrder = -1; m.matrixAutoUpdate = false; m.receiveShadow = true; object.add(m); all.push({ mesh: m, at: m.geometry.boundingSphere!.center.clone(), r, from, to: i, stale: false });
    yield 0.5;
  }
  const look = (eye: THREE.Vector3): void => {
    for (const q of all) { const seen = q.mesh.visible = q.at.distanceToSquared(eye) < SEEN_M * SEEN_M; if (!seen || !q.stale) continue; q.stale = false; q.mesh.geometry.dispose(); q.mesh.geometry = lay(q.r, q.from, q.to); q.at.copy(q.mesh.geometry.boundingSphere!.center); }
  };
  const renew: Falls['renew'] = (there) => { for (const q of all) { const p = q.r.points[q.from]!; if (there(p.x - 8, p.z - 8, p.x + 8, p.z + 8)) q.stale = true; } };
  return { object, look, renew, dispose() { object.removeFromParent(); for (const q of all) q.mesh.geometry.dispose(); mat.dispose(); } };
}
