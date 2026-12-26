import { block, join, xf, type V3 } from '../../materials/geo/index.ts';
import { lit, timber, windowAt, type Detail } from './carpentry.ts';
import { BUILDS } from '../../materials/way.ts';
import { part, type Prop } from './prop.ts';

/**
 * No house turns a wall without a window to somebody. The models were made to be looked at from the front; in a town one sees them from
 * every side. So whatever wall of a house has none gets two small ones: where the wall is, is asked of the model itself, by a straight
 * look at it from outside.
 */
const LIVED: ReadonlySet<string> = new Set(['cottage', 'longhouse', 'townhouse', 'fine_house', 'gable_house', 'high_house', 'merchant_house', 'inn', 'store', 'storehouse', 'smithy', 'chapel', 'armory', 'guildhall', 'stables', 'watch_house', 'warehouse', 'harbour_house', 'lodge', 'mead_hall', 'mage_tower']);
/** Where corn and cattle are: a hole to let the air in, and no light. */
const STORED: ReadonlySet<string> = new Set(['barn', 'tithe_barn', 'byre', 'stables', 'warehouse', 'storehouse', 'smithy']);
const kindOf = (id: string): string => id.replace(/^.*\./, '').replace(/_open$/, '');
export const hasEyes = (id: string): boolean => LIVED.has(kindOf(id)) || STORED.has(kindOf(id));

/** A small window without shutters, as behind and at the sides, where nobody has paid for more. */
export function peep(w: number, h: number, p: V3, yaw: number, d: Detail, dark = false): Prop {
  if (BUILDS && !dark) return windowAt(w, h, p, yaw, d, null);
  const t = { p, r: [0, yaw, 0] as V3 }, out: Prop = [part(xf(block(w, h, 0.07), t), dark ? { c: '#17130f', v: 0.02, surf: 'none', glow: 0 } : d ? lit : { ...lit, glow: 0.6 })];
  if (!d) out.push(part(xf(join(xf(block(w + 0.26, 0.11, 0.2, { bev: 0.02 }), { p: [0, h / 2 + 0.05, 0] }), xf(block(w + 0.3, 0.1, 0.24, { bev: 0.02 }), { p: [0, -h / 2 - 0.05, 0.02] }), ...[-1, 1].map((s) => xf(block(0.1, h, 0.17), { p: [s * (w / 2 + 0.04), 0, 0] })), block(0.05, h, 0.12), ...(dark ? [] : [block(w, 0.05, 0.11)])), t), timber));
  return out;
}

interface Hit { far: number; flat: boolean }
/**
 * The first thing one meets coming from outside along `n`: how far out it is, and whether it is an upright wall. One house asks this up to two
 * hundred times of ten thousand triangles, so whatever lies beside the look or above or below it goes before anything is worked out, and no lists are made.
 */
function look(prop: Prop, n: V3, u: number, y: number): Hit | null {
  const nx = n[0], nz = n[2], ox = nx * 40 + nz * u, oz = nz * 40 - nx * u, dx = -nx, dz = -nz, lo = u - 1e-6, hi = u + 1e-6; let far = -Infinity, flat = false, met = false;
  for (const { poly: { p, f } } of prop) for (let i = 0; i < f.length; i += 3) {
    const a = f[i]! * 3, b = f[i + 1]! * 3, c = f[i + 2]! * 3, ay = p[a + 1]!, by = p[b + 1]!, cy = p[c + 1]!;
    if ((ay > y && by > y && cy > y) || (ay < y && by < y && cy < y)) continue;
    const ax = p[a]!, az = p[a + 2]!, bx = p[b]!, bz = p[b + 2]!, cx = p[c]!, cz = p[c + 2]!, ua = ax * nz - az * nx, ub = bx * nz - bz * nx, uc = cx * nz - cz * nx;
    if ((ua > hi && ub > hi && uc > hi) || (ua < lo && ub < lo && uc < lo)) continue;
    const ex = bx - ax, ey = by - ay, ez = bz - az, fx = cx - ax, fy = cy - ay, fz = cz - az, hx = -dz * fy, hy = dz * fx - dx * fz, hz = dx * fy, det = ex * hx + ey * hy + ez * hz;
    if (Math.abs(det) < 1e-7) continue;
    const sx = ox - ax, sy = y - ay, sz = oz - az, v = (sx * hx + sy * hy + sz * hz) / det; if (v < 0 || v > 1) continue;
    const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, w = (dx * qx + dz * qz) / det; if (w < 0 || v + w > 1) continue;
    const out = 40 - (fx * qx + fy * qy + fz * qz) / det; if (met && out <= far) continue;
    const mx = ey * fz - ez * fy, my = ez * fx - ex * fz, mz = ex * fy - ey * fx, l = Math.sqrt(mx * mx + my * my + mz * mz) || 1; far = out; met = true; flat = Math.abs((mx * nx + mz * nz) / l) > 0.97;
  }
  return met ? { far, flat } : null;
}

/** The windows a house still wants, seen from the right, from behind and from the left. */
export function eyes(id: string, prop: Prop, d: Detail): Prop {
  const out: Prop = [], dark = STORED.has(kindOf(id));
  let hx = 0, hz = 0; for (const { poly } of prop) for (let i = 0; i < poly.p.length; i += 3) if (poly.p[i + 1]! > 0.8 && poly.p[i + 1]! < 2.4) { hx = Math.max(hx, Math.abs(poly.p[i]!)); hz = Math.max(hz, Math.abs(poly.p[i + 2]!)); }
  for (const [n, half] of [[[1, 0, 0], hz], [[0, 0, -1], hx], [[-1, 0, 0], hz]] as readonly [V3, number][]) {
    const side = (x: number, z: number): number => x * n[0] + z * n[2], wall = Math.max(...[-0.5, -0.2, 0.1, 0.35, 0.6].map((u) => look(prop, n, half * u, 1.85)?.far ?? 0)); let has = wall === 0;
    for (const { poly, paint } of prop) if (paint.glow !== undefined && !has) for (let i = 0; i < poly.p.length && !has; i += 3) if (poly.p[i + 1]! > 0.9 && side(poly.p[i]!, poly.p[i + 2]!) > wall - 0.22) has = true;
    if (has) continue;
    for (const y of [1.85, 4.25]) { let n0 = 0; for (const u of [0.42, -0.4, 0.05, 0.25, -0.22, 0.6, -0.6]) {
      if (n0 > 1) break;
      const at = half * u, hit = look(prop, n, at, y), up = look(prop, n, at, y + 0.42), down = look(prop, n, at, y - 0.42); if (!hit?.flat || !up?.flat || !down?.flat || Math.abs(up.far - down.far) > 0.12 || hit.far < 0.6) continue;
      // Not on what stands before the wall: a chimney, a leaning ladder.
      const beside = look(prop, n, at + 0.36, y), other = look(prop, n, at - 0.36, y); if (!beside || !other || Math.abs(beside.far - hit.far) > 0.08 || Math.abs(other.far - hit.far) > 0.08) continue;
      out.push(...peep(dark ? 0.62 : 0.56, dark ? 0.44 : 0.7, [n[0] * (hit.far + 0.02) + n[2] * at, y, n[2] * (hit.far + 0.02) - n[0] * at], Math.atan2(n[0], n[2]), d, dark)); n0++;
    } }
  }
  return out;
}
