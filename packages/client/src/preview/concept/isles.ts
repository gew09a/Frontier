import type * as THREE from 'three';
import { crest, dice, fbm, mix, smooth, soft, type P3 } from './kit.ts';
import { cut, earth, join, mass, skin, type Earth, type Mass } from './mass.ts';

/** An island in the air, put together out of columns of rock: shelves at many heights, horns that go up to a point, and under all of them roots of stone. */
export interface Column { x: number; z: number; r: number; /** Where it is flat above (a shelf) or comes to its point (a horn), and how far down it goes; over the middle shelf. */ top: number; down: number; horn?: boolean; lean?: readonly [number, number] }
export interface IsleLook { seed: number; r: number; at: P3; columns?: readonly Column[]; /** Horns made by itself: how many and how high. */ peaks?: readonly [number, number]; shelves?: number; deep?: number; step?: number; tex?: number; earth?: Partial<Earth>; path?: (x: number, z: number, y: number) => number; /** Long the one way, short the other. */ stretch?: readonly [number, number]; rough?: number }
export interface Isle extends Mass { mesh: THREE.Mesh; o: IsleLook; /** The highest ground at a place of the picture, in the picture's own metres. */ high(x: number, z: number, under?: number): number | null }
const EARTH: Earth = { grass: '#7aa445', grass2: '#5d8c3b', dry: '#b3ab58', rock: '#a99a88', rock2: '#7f7471', rock3: '#b98f6c', moss: '#64803c', flat: 0.70 };
export function columnsOf(o: IsleLook): Column[] {
  const r = dice(o.seed * 53 + 11), R = o.r, deep = (o.deep ?? 1.25) * R, out: Column[] = [{ x: 0, z: 0, r: R * 0.74, top: 0, down: deep }], n = o.shelves ?? 7;
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r() * 0.7, d = R * (0.52 + 0.34 * r()), q = R * (0.26 + 0.24 * r()); out.push({ x: Math.sin(a) * d, z: Math.cos(a) * d, r: q, top: R * (r() < 0.55 ? -0.05 - 0.24 * r() : 0.04 + 0.16 * r()), down: deep * (0.34 + 0.5 * r()) }); }
  const [k, h] = o.peaks ?? [0, 0]; for (let i = 0; i < k; i++) { const a = r() * 6.283, d = i ? R * (0.18 + 0.30 * r()) : R * 0.10, high = h * (i ? 0.35 + 0.42 * r() : 1); out.push({ x: Math.sin(a) * d, z: Math.cos(a) * d, r: Math.min(R * 0.62, high * (0.52 + 0.2 * r())), top: high, down: R * 0.4, horn: true, lean: [(r() - 0.5) * 0.5, (r() - 0.5) * 0.5] }); }
  return out;
}
export function isle(o: IsleLook): Isle {
  const cs = [...columnsOf({ ...o, ...(o.columns ? { shelves: o.shelves ?? 0, peaks: o.peaks ?? [0, 0] } : {}) }).slice(o.columns && o.shelves === undefined ? 1 : 0), ...(o.columns ?? [])], R = o.r, s = o.seed * 7.13, [ex, ez] = o.stretch ?? [1, 1], rough = o.rough ?? 1, f = Math.min(1, R / 120), k = Math.max(4, R * 0.07);
  const solid = (x: number, y: number, z: number): number => {
    const wx = x / ex + R * 0.06 * soft(z / (R * 0.3) + s, y / (R * 0.5), 1), wz = z / ez + R * 0.06 * soft(x / (R * 0.3) + s, 7, y / (R * 0.5)); let v = -1e9, roof = 1e9;
    for (const c of cs) {
      const d0 = Math.hypot(wx - c.x, wz - c.z); if (d0 > c.r * 1.7 + R * 0.12 && v > -1e8) continue;
      let q: number; if (c.horn) { const t = (y + 0.1 * R) / (c.top + 0.1 * R), u = Math.max(0, Math.min(1, t)), d = Math.hypot(wx - c.x - (c.lean?.[0] ?? 0) * y * 0.5, wz - c.z - (c.lean?.[1] ?? 0) * y * 0.5), w = c.r * (1 - u) ** 1.12; q = Math.min((w - d) * 0.72, y > 0 ? 1e9 : y + c.down); q += Math.min(c.r * 0.26, w * 0.6 + 3) * (crest(x / (c.r * 0.62) + s, y / (c.r * 1.5), z / (c.r * 0.62), 4) - 0.52) * 1.15; }
      else { const t = (y + c.down) / (c.top + c.down), u = Math.max(0, t), w = c.r * (t <= 0 ? 0 : Math.min(1.04, 1.12 * u ** 0.62)), wall = w - d0 - (t < 0 ? -y - c.down : 0), top = c.top + R * 0.035 * fbm(x / (R * 0.22) + s, 2, z / (R * 0.22), 3) - y; roof = Math.min(roof, Math.abs(top) + Math.max(0, -wall)); q = cut(wall, top, k * 0.5); }
      v = v < -1e8 ? q : join(v, q, k);
    }
    if (Math.abs(v) > R * 0.35) return v;
    // Flat ground stays calm; walls are cut into beds, ribs and hollows.
    const wild = smooth(1, 7 * f + 3, roof), bed = soft(x / (R * 0.9) + s, y / (9 * f + 2) + 0.8 * soft(x / (55 * f), s, z / (55 * f)), z / (R * 0.9)); v += wild * rough * f * (9 * fbm(x / (42 * f) + s, y / (46 * f), z / (42 * f), 3) + 3.4 * bed + 7.5 * (crest(x / (30 * f) + s, y / (130 * f), z / (30 * f), 3) - 0.5));
    return v;
  };
  const wide = R * 1.32 * Math.max(ex, ez), tops = Math.max(...cs.map((c) => c.top)), lows = Math.max(...cs.map((c) => c.down)), step = o.step ?? Math.max(1.6, R / 60), m = mass([-R * 1.32 * ex, -lows - R * 0.12, -R * 1.32 * ez], [R * 1.32 * ex, tops + R * 0.14, R * 1.32 * ez], step, solid, 1.5); void wide;
  const e = { ...EARTH, ...o.earth }, mesh = skin(m.geometry, earth(m, e, { size: Math.max(0.6, f), bands: 7 * f + 3, far: 14 * f + 4, seed: o.seed, path: o.path }), { tex: o.tex ?? Math.max(1.5, step * 1.4) }); mesh.position.set(...o.at);
  return { ...m, mesh, o, high: (x, z, under) => { const y = m.top(x - o.at[0], z - o.at[2], under === undefined ? undefined : under - o.at[1]); return y === null ? null : y + o.at[1]; } };
}
/** From inside to the edge of an island in a direction: the last place that is still flat ground near `about` (its own metres), and its height. */
export function rim(i: Isle, yaw: number, about = 0, room = 0.12): P3 { const R = i.o.r; let last: P3 = [0, 0, 0]; for (let d = R * 0.2; d < R * 1.5; d += 2) { const x = Math.sin(yaw) * d, z = Math.cos(yaw) * d, y = i.top(x, z); if (y === null || Math.abs(y - about) > R * room + 6) { if (last[0] !== 0 || last[2] !== 0) break; else continue; } last = [x, y, z]; } return [last[0] + i.o.at[0], last[1] + i.o.at[1], last[2] + i.o.at[2]]; }
export const between = (a: P3, b: P3, t: number, sag = 0): P3 => [mix(a[0], b[0], t), mix(a[1], b[1], t) - sag, mix(a[2], b[2], t)];
