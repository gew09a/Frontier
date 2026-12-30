import type * as THREE from 'three';
import { crest, dice, fbm, mix, smooth, soft, type P3 } from './kit.ts';
import { cut, earth, join, mass, skin, type Earth, type Mass } from './mass.ts';

/** An island in the air, put together out of columns of rock: shelves at many heights, horns that go up to a point, and under all of them roots of stone. */
export interface Column { x: number; z: number; r: number; /** Where it is flat above (a shelf) or comes to its point (a horn), and how far down it goes; over the middle shelf. */ top: number; down: number; horn?: boolean; lean?: readonly [number, number] }
export interface IsleLook { seed: number; r: number; at: P3; columns?: readonly Column[]; /** Horns made by itself: how many and how high. */ peaks?: readonly [number, number]; shelves?: number; /** No shelf stands over the middle one. */ low?: boolean; deep?: number; step?: number; tex?: number; earth?: Partial<Earth>; path?: (x: number, z: number, y: number) => number; /** Tunnels through it, so that there are arches: through a place (over the middle shelf), as wide as `r`, `high` times as high, running towards `yaw`. */ holes?: readonly { at: P3; r: number; yaw: number; high?: number }[]; /** Long the one way, short the other. */ stretch?: readonly [number, number]; rough?: number }
export interface Isle extends Mass { mesh: THREE.Mesh; o: IsleLook; /** The highest ground at a place of the picture, in the picture's own metres. */ high(x: number, z: number, under?: number): number | null }
const cell2 = (n: number): number => { const q = Math.sin(n * 127.1) * 43758.5; return q - Math.floor(q); };
const EARTH: Earth = { grass: '#7aa445', grass2: '#5d8c3b', dry: '#b3ab58', rock: '#c2b39c', rock2: '#8f8580', rock3: '#c99f78', moss: '#6b8a3e', flat: 0.70, wall: 'redrock' };
export function columnsOf(o: IsleLook): Column[] {
  const r = dice(o.seed * 53 + 11), R = o.r, deep = (o.deep ?? 1.25) * R, out: Column[] = [{ x: 0, z: 0, r: R * 0.74, top: 0, down: deep }], n = o.shelves ?? 7;
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r() * 0.7, d = R * (0.52 + 0.34 * r()), q = R * (0.26 + 0.24 * r()); out.push({ x: Math.sin(a) * d, z: Math.cos(a) * d, r: q, top: R * (r() < 0.55 || o.low ? -0.05 - 0.24 * r() : 0.04 + 0.16 * r()), down: deep * (0.34 + 0.5 * r()) }); }
  const [k, h] = o.peaks ?? [0, 0]; for (let i = 0; i < k; i++) { const a = r() * 6.283, d = i ? R * (0.18 + 0.30 * r()) : R * 0.10, high = h * (i ? 0.35 + 0.42 * r() : 1); out.push({ x: Math.sin(a) * d, z: Math.cos(a) * d, r: Math.min(R * 0.62, high * (0.52 + 0.2 * r())), top: high, down: R * 0.4, horn: true, lean: [(r() - 0.5) * 0.5, (r() - 0.5) * 0.5] }); }
  return out;
}
export function isle(o: IsleLook): Isle {
  const cs = [...columnsOf({ ...o, ...(o.columns ? { shelves: o.shelves ?? 0, peaks: o.peaks ?? [0, 0] } : {}) }).slice(o.columns && o.shelves === undefined ? 1 : 0), ...(o.columns ?? [])], R = o.r, s = o.seed * 7.13, [ex, ez] = o.stretch ?? [1, 1], rough = o.rough ?? 1, f = Math.min(1, R / 120), k = Math.max(4, R * 0.07);
  const solid = (x: number, y: number, z: number): number => {
    const wx = x / ex + R * 0.06 * soft(z / (R * 0.3) + s, y / (R * 0.5), 1), wz = z / ez + R * 0.06 * soft(x / (R * 0.3) + s, 7, y / (R * 0.5)); let v = -1e9, roof = 1e9, slim = 1;
    for (const c of cs) {
      const d0 = Math.hypot(wx - c.x, wz - c.z); if (d0 > c.r * 1.7 + R * 0.12 && v > -1e8) continue;
      let q: number; if (c.horn) {
        // A horn: ribs run down from its point, with gullies between them, and one side is steeper than the other.
        const u = (y + 0.1 * R) / (c.top + 0.1 * R), dx = wx - c.x - (c.lean?.[0] ?? 0) * y * 0.55, dz = wz - c.z - (c.lean?.[1] ?? 0) * y * 0.55, d = Math.hypot(dx, dz) + 1e-3, w = c.r * Math.max(0, 1 - u) ** 1.18;
        if (u >= 1) q = -(y - c.top) * 0.8 - d; else { const a = soft((dx / d) * 1.7 + s + c.x, 5 + y / (c.top * 1.6), (dz / d) * 1.7), rib = 1 - Math.abs(soft((dx / d) * 3.1 + c.z, 9 + s + y / (c.top * 1.1), (dz / d) * 3.1)); q = (w * (0.80 + 0.34 * a + 0.42 * (rib - 0.55)) - d) * 0.7; q += w * 0.34 * (crest(x / (c.r * 0.42) + s, y / (c.r * 1.9), z / (c.r * 0.42), 4) - 0.5); if (y < 0) q = Math.min(q, y + c.down); if (q > v - k) slim = Math.min(1, w / (R * 0.12)); }
      }
      else { const t = (y + c.down) / (c.top + c.down), u = Math.max(0, t), w = c.r * (t <= 0 ? 0 : Math.min(1.04, 1.12 * u ** 0.62)), wall = w - d0 - (t < 0 ? -y - c.down : 0), top = c.top + R * 0.035 * fbm(x / (R * 0.22) + s, 2, z / (R * 0.22), 3) - y; roof = Math.min(roof, Math.abs(top) + Math.max(0, -wall)); q = cut(wall, top, k * 0.5); }
      v = v < -1e8 ? q : join(v, q, k);
    }
    if (Math.abs(v) > R * 0.35) return v;
    // Flat ground stays calm; walls are cut into beds, ribs and hollows.
    const wild = smooth(1, 7 * f + 3, roof) * slim, H = 17 * f + 3, l = y / H + 1.3 * soft(x / (70 * f) + s, y / (90 * f), z / (70 * f)), e = l - Math.floor(l), bed = (e < 0.8 ? e / 0.8 : (1 - e) / 0.2) - 0.5; v += wild * rough * f * (9 * fbm(x / (42 * f) + s, y / (60 * f), z / (42 * f), 3) + 5 * bed * (0.5 + 0.9 * cell2(Math.floor(l) + s)) * (0.35 + 0.65 * smooth(R * 0.35, R * 0.05, y)) + 8.5 * (crest(x / (26 * f) + s, y / (150 * f), z / (26 * f), 3) - 0.5));
    for (const h of o.holes ?? []) { const dx = x - h.at[0], dy = (y - h.at[1]) / (h.high ?? 1.4), dz = z - h.at[2], a = dx * Math.cos(h.yaw) - dz * Math.sin(h.yaw); v = Math.min(v, Math.hypot(a, dy) - h.r * (1 + 0.25 * soft(x / (h.r * 0.8), y / h.r, z / (h.r * 0.8)))); }
    return v;
  };
  const wide = R * 1.32 * Math.max(ex, ez), tops = Math.max(...cs.map((c) => c.top)), lows = Math.max(...cs.map((c) => c.down)), step = o.step ?? Math.max(1.6, R / 60), m = mass([-R * 1.32 * ex, -lows - R * 0.12, -R * 1.32 * ez], [R * 1.32 * ex, tops + R * 0.14, R * 1.32 * ez], step, solid, 1.5); void wide;
  const e = { ...EARTH, ...o.earth }, paint = earth(m, e, { size: Math.max(0.6, f), bands: 7 * f + 3, far: 14 * f + 4, seed: o.seed, path: o.path }), mesh = skin(m.geometry, (p, n, out, i) => { const w = paint(p, n, out, i); return w === 'redrock' && p.y > R * 0.16 + 12 * soft(p.x / 20, 3, p.z / 20) ? 'stone' : w; }, { tex: o.tex ?? Math.max(1.5, step * 1.4) }); mesh.position.set(...o.at);
  return { ...m, mesh, o, high: (x, z, under) => { const y = m.top(x - o.at[0], z - o.at[2], under === undefined ? undefined : under - o.at[1]); return y === null ? null : y + o.at[1]; } };
}
/** From inside to the edge of an island in a direction: the last place that is still flat ground near `about` (its own metres), and its height. */
export function rim(i: Isle, yaw: number, about = 0, room = 0.12): P3 { const R = i.o.r; let last: P3 = [0, 0, 0]; for (let d = R * 0.2; d < R * 1.5; d += 2) { const x = Math.sin(yaw) * d, z = Math.cos(yaw) * d, y = i.top(x, z); if (y === null || Math.abs(y - about) > R * room + 6) { if (last[0] !== 0 || last[2] !== 0) break; else continue; } last = [x, y, z]; } return [last[0] + i.o.at[0], last[1] + i.o.at[1], last[2] + i.o.at[2]]; }
export const between = (a: P3, b: P3, t: number, sag = 0): P3 => [mix(a[0], b[0], t), mix(a[1], b[1], t) - sag, mix(a[2], b[2], t)];
/** Places under the lips of its shelves, for whatever hangs down there: where, and which way is out. */
export function lips(i: Isle, n: number, seed: number, under = 6, high = 0.22): { at: P3; yaw: number }[] {
  const g = i.geometry, p = g.getAttribute('position'), q = g.getAttribute('normal'), r = dice(seed * 19 + 3), out: { at: P3; yaw: number }[] = []; for (let k = 0; k < n * 40 && out.length < n; k++) { const v = Math.floor(r() * p.count), nx = q.getX(v), ny = q.getY(v), nz = q.getZ(v); if (Math.abs(ny) > 0.45) continue; const x = p.getX(v), y = p.getY(v), z = p.getZ(v), l = Math.hypot(nx, nz); if (y > i.o.r * high && r() > 0.12) continue; const top = i.top(x - (nx / l) * 5, z - (nz / l) * 5, y + under * 2); if (top === null || top - y > under || top - y < -1) continue; const f = i.top(x - (nx / l) * 9, z - (nz / l) * 9, y + under * 2); if (f === null || Math.abs(f - top) > 4) continue; out.push({ at: [x + (nx / l) * 0.6 + i.o.at[0], top + i.o.at[1] - 0.3, z + (nz / l) * 0.6 + i.o.at[2]], yaw: Math.atan2(nx, nz) }); } return out;
}
