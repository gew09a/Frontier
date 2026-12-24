import * as THREE from 'three';
import { BROOK, brookAt, mulberry32 } from '@frontier/shared';
import { dist } from '../noise.ts';

/**
 * Trout in the Lark. Each has its place, nose into the current, and holds it with a flick of the tail; whoever wades in sees them
 * go, a few metres up or down, and after a while they are back. Only for the eye: no server has ever heard of them.
 */
export const TROUT = 14;
/** Seen from this near; frightened from that near. */
const SEEN = 34, SHY = 3.4;
/** Points of the brook lie about two metres apart: places along it are counted in points. */
const END = BROOK.length - 2;
interface Fish { id: number; /** Where it lives, where it is and where it wants to be, along the brook; and to the side, in metres. */ home: number; s: number; to: number; side: number; yaw: number; calm: number; seed: number; shown: boolean }

export function createTrout(mesh: THREE.BatchedMesh, model: number): (dt: number, time: number, px: number, pz: number) => void {
  const dice = mulberry32(61), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  const all: Fish[] = Array.from({ length: TROUT }, (_, i) => {
    const home = 2 + ((i + 0.2 + dice() * 0.6) / TROUT) * (END - 4), id = mesh.addInstance(model); mesh.setVisibleAt(id, false);
    return { id, home, s: home, to: home, side: (dice() - 0.5) * 2.2, yaw: 0, calm: 0, seed: dice() * 9, shown: false };
  });
  return (dt, time, px, pz) => {
    const close = brookAt(px, pz).d < 30;
    for (const f of all) {
      const i = Math.floor(f.s), k = f.s - i, a = BROOK[i]!, b = BROOK[i + 1]!, l = dist(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
      const x = a.x + (b.x - a.x) * k - dz * f.side, z = a.z + (b.z - a.z) * k + dx * f.side, d = close ? dist(x - px, z - pz) : Infinity, seen = d < SEEN;
      if (seen !== f.shown) { f.shown = seen; mesh.setVisibleAt(f.id, seen); }
      if (!seen) { f.s = f.to = f.home; continue; }
      f.calm -= dt;
      if (d < SHY && Math.abs(f.to - f.s) < 0.3) {
        // Away from him along the water, whichever way that is.
        const down = (x - px) * dx + (z - pz) * dz > 0 ? 1 : -1; f.to = Math.max(1, Math.min(END, f.s + down * (2.6 + dice() * 2))); f.side = (dice() - 0.5) * 2.4; f.calm = 7 + dice() * 8;
      } else if (f.calm < 0) f.to = f.home + Math.sin(time * 0.23 + f.seed) * 0.25;
      const away = f.to - f.s, dash = f.calm > 0, go = Math.sign(away) * Math.min(Math.abs(away), dt * (dash ? 3.6 : 0.35)); f.s += go;
      // Nose upstream, unless it is in a hurry the other way.
      const want = Math.atan2(-dx, -dz) + (dash && away > 0.3 ? Math.PI : 0), off = want - f.yaw; f.yaw += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * (dash ? 14 : 3));
      const flick = Math.sin(time * (Math.abs(away) > 0.3 ? 21 : 6) + f.seed) * (Math.abs(away) > 0.3 ? 0.3 : 0.12);
      mesh.setMatrixAt(f.id, M.compose(P.set(x, a.y + (b.y - a.y) * k - 0.24 + 0.02 * Math.sin(time * 1.3 + f.seed), z), Q.setFromEuler(E.set(0, f.yaw + flick, 0)), S.setScalar(0.85)));
    }
  };
}
