import { VALE_BOUNDS as B, brookAt, clearOf, lakeAt, VALE_STRUCTURES, FOOTPRINTS, mulberry32, valeRoadDistance, valeScatter, valeSlope, townDistance } from '@frontier/shared';
import { noise2 } from '../noise.ts';
import { SHARE, SHARES, type ValeCover } from './land.ts';

/**
 * Bushes. One walks through them, so nobody but the eye has to know where they are: they fill the
 * space between the trunks, and give the moor and the meadows something that is neither tree nor grass.
 */
export interface Bush { x: number; z: number; yaw: number; s: number; look: number }
const MOST = 1500;

export function bushes(cover: ValeCover): Bush[] {
  const r = mulberry32(40419), out: Bush[] = [], share = new Float32Array(SHARES), cell = 6, taken = new Set<number>(), key = (x: number, z: number) => Math.floor((x - B.minX) / cell) * 1000 + Math.floor((z - B.minZ) / cell);
  for (const t of valeScatter()) if (t.kind === 'boulder') taken.add(key(t.x, t.z));
  const solid = VALE_STRUCTURES.map((s) => { const f = FOOTPRINTS[s.kind]; return { x: s.x, z: s.z, r: (f.k === 'circle' ? f.r : f.k === 'none' ? 1.5 : Math.hypot(f.hx, f.hz)) * s.s + 1.6 }; });
  for (let i = 0; i < 24_000 && out.length < MOST; i++) {
    const x = B.minX + 5 + r() * (B.maxX - B.minX - 10), z = B.minZ + 5 + r() * (B.maxZ - B.minZ - 10), dice = r(), yaw = r() * 6.283, size = r(), pick = r();
    cover.shares(x, z, share);
    const g = (k: keyof typeof SHARE) => share[SHARE[k]]!, wood = g('forest'), firs = g('pine'), moor = g('heath');
    // In drifts, as they seed themselves.
    const drift = noise2(x * 0.07 + 11, z * 0.07 - 5), odds = (wood * 1.1 + firs * 0.6 + moor + (g('farm') > 0.4 && valeSlope(x, z) > 0.34 ? 0.9 : 0) + 0.25 * (1 - Math.min(1, wood + firs + moor))) * Math.max(0, drift * 2.2 - 0.6) * (1 - g('farm') * (valeSlope(x, z) > 0.34 ? 0.2 : 1)) * (1 - g('stone')) * (1 - g('blight') * 0.8) * (1 - g('grave') * 0.6) * (1 - g('shore') * 0.8) * (1 - g('web') * 0.7);
    if (dice > odds || !clearOf('bush', 0.65 + size * 0.75, valeRoadDistance(x, z)) || lakeAt(x, z) < 1.04 || brookAt(x, z).d < 4 || townDistance(x, z) < 5 || valeSlope(x, z) > 1.2) continue;
    const at = key(x, z);
    if (taken.has(at) || solid.some((s) => Math.hypot(s.x - x, s.z - z) < s.r)) continue;
    taken.add(at);
    const look = moor > 0.5 ? (pick < 0.75 ? 3 : 2) : firs > 0.5 ? (pick < 0.7 ? 2 : 4) : g('grave') + g('blight') + g('web') > 0.4 ? 4 : pick < 0.68 ? 0 : pick < 0.86 ? 1 : 4;
    out.push({ x, z, yaw, s: 0.65 + size * 0.75, look });
  }
  return out;
}
