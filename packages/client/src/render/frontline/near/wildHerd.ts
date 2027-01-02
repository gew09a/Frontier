import * as THREE from 'three';
import { contHeight } from '@frontier/shared';
import { createHerd } from '../../env/vale/herd.ts';
import { horse } from '../../env/kit/vale/beasts.ts';
import { propGeometry } from '../../env/kit/prop.ts';
import { toonWorldMaterial } from '../../materials/index.ts';

/** Animals that run past, for the eye alone: a herd on a way that closes, always the same hour the same place, so that two who stand together see the same. The server knows nothing of them and nobody can stop or touch them. */
export interface Running { readonly way: readonly (readonly [number, number])[]; readonly many: number; readonly speed: number }
const SEEN_M = 430, STEP_M = 4;
/** For pictures on a slow machine: the herd runs by the picture and not by the clock, and the first of it is at a place of one's choice. */
export const herdClock: { slow: boolean; at: readonly [number, number] | null } = { slow: false, at: null };
export function createRunning(all: readonly Running[], at: { x: number; z: number }): { object: THREE.Object3D; update(dt: number, x: number, z: number): void; dispose(): void } {
  const object = new THREE.Group(), material = toonWorldMaterial(), geos = [horse(false, false), horse(true, false)].map(propGeometry), mesh = new THREE.BatchedMesh(all.reduce((n, a) => n + a.many, 0), geos.reduce((n, g) => n + g.attributes.position!.count, 0), geos.reduce((n, g) => n + (g.index?.count ?? 0), 0), material), ids = geos.map((g) => mesh.addGeometry(g)), herd = createHerd(mesh);
  object.name = 'wild horses'; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; object.add(mesh, herd.object); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), K = new THREE.Vector3();
  const herds = all.map((h, k) => {
    const curve = new THREE.CatmullRomCurve3(h.way.map(([x, z]) => new THREE.Vector3(at.x + x, 0, at.z + z)), true, 'centripetal'), long = curve.getLength(), n = Math.ceil(long / STEP_M), spots = curve.getSpacedPoints(n), heads = Array.from({ length: h.many }, (_, i) => { const r = (q: number): number => { const s = Math.sin((i + 1) * 127.1 + k * 311.7 + q * 74.7) * 43758.5453; return s - Math.floor(s); }; return { id: herd.addInstance(ids[0]!), back: -(r(1) ** 0.8) * 46 - 2 * (i % 5), beside: (r(2) - 0.5) * (9 + 17 * r(3)), phase: r(4) * 6.28, size: 0.92 + 0.22 * r(5), name: r(6) < 0.28 ? 'greyHorse' : 'horse' }; });
    for (const q of heads) { herd.setVisibleAt(q.id, false); herd.becomes?.(q.id, q.name, false); }
    return { speed: h.speed, long, n, spots, heads, on: false };
  });
  let held = 0;
  return {
    object,
    update(real, x, z) {
      const dt = herdClock.slow ? Math.min(real, 0.08) : real;
      if (herdClock.at) { const [ax, az] = herdClock.at; herdClock.at = null; let best = Infinity; for (const h of herds) h.spots.forEach((s, i) => { const d = Math.hypot(s.x - ax, s.z - az); if (d < best) { best = d; held = (i / h.n) * h.long / h.speed; } }); }
      const now = herdClock.slow ? (held += dt) : Date.now() / 1000; let any = false;
      for (const h of herds) {
        const first = (now * h.speed) % h.long, lead = h.spots[Math.floor((first / h.long) * h.n) % h.n]!, on = Math.hypot(lead.x - x, lead.z - z) < SEEN_M + (h.on ? 30 : 0);
        if (on !== h.on) { h.on = on; for (const q of h.heads) herd.setVisibleAt(q.id, on); } if (!on) continue; any = true;
        for (const q of h.heads) {
          // Each has its own pace in the herd, now falling back, now coming up, and nobody stays in his lane.
          const m = first + q.back + 3.5 * Math.sin(now * 0.23 + q.phase), f = ((((m % h.long) + h.long) % h.long) / h.long) * h.n, i = Math.floor(f) % h.n, a = h.spots[i]!, b = h.spots[(i + 1) % h.n]!, t = f - Math.floor(f), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, off = q.beside + 1.6 * Math.sin(now * 0.31 + q.phase * 2);
          P.set(a.x + dx * t + (dz / l) * off, 0, a.z + dz * t - (dx / l) * off); P.y = contHeight(P.x, P.z); Q.setFromAxisAngle(UP, Math.atan2(dx, dz)); K.setScalar(q.size); herd.setMatrixAt(q.id, M.compose(P, Q, K));
        }
      }
      object.visible = any; if (any) herd.update(dt);
    },
    dispose() { herd.dispose(); mesh.dispose(); for (const g of geos) g.dispose(); },
  };
}
