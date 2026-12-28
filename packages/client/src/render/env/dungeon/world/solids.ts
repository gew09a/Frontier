import { clamp } from './dice.ts';
import { fieldOf, inUnits, UNIT, type Box3, type Field, type Solid } from './field.ts';
import { archHeight } from './gothic.ts';
import type { FrontPlan, HallPlan } from './hall.ts';

/** Masonry as light sees it: walls, floors of the towers, vaults with their holes, piers. Coarse, for shade and sight only; nobody ever sees this shape. */
const slab = (v: number, mid: number, half: number): number => Math.abs(v - mid) - half;
const cut = (a: number, b: number): number => (a > b ? a : b);

/** In the frame of the hall: it begins at z = 0 and runs towards -z. */
export function hallSolid(p: HallPlan): Solid {
  const long = p.bays * p.bay, low = p.arcade - 0.9, gone = (x: number, z: number): number => { let d = Infinity; for (const f of p.fallen) d = Math.min(d, Math.hypot(x - f.x, z - f.z) - f.r); return d; };
  const vh = (x: number, z: number): number => { const u = clamp(Math.abs(x) / p.half), t = (-z / p.bay) % 1, w = Math.abs((t < 0 ? t + 1 : t) * 2 - 1), H = (q: number): number => archHeight(1, 1.35, q) / 1.35; return p.spring + (p.top - p.spring) * Math.max(H(u), H(w)); };
  return (x, y, z) => {
    const a = Math.abs(x), within = cut(z, -long - z);
    if (within > 12) return within;
    const side = x < 0 ? 0 : 1, aisle = p.aisles?.[Math.max(0, Math.min(p.bays - 1, Math.floor(-z / p.bay)))]?.[side] ?? p.aisle, wall = p.half + aisle + 0.55, open = p.loft && (p.loft.side > 0) === (side > 0) ? p.loft : null;
    let d = cut(cut(slab(a, wall, 0.55), y - low), within);
    // Windows let through what light there is.
    const t = Math.abs((((-z / p.bay) % 1) + 1) % 1 - 0.5) * p.bay, hole = cut(t - p.bay * 0.2, slab(y, (2.6 + low * 0.72) / 2, (low * 0.72 - 2.6) / 2)); d = cut(d, open ? -slab(y, (open.sill + open.top) / 2, (open.top - open.sill) / 2) : -hole);
    const g = gone(x, z), up = p.fallen.reduce((m, f) => (f.walls !== undefined && Math.hypot(x - f.x, z - f.z) < f.r + 2 ? Math.min(m, f.walls) : m), Infinity);
    d = Math.min(d, cut(cut(slab(a, p.half + 0.7, 0.7), p.arcade * 0.8 - y), cut(y - Math.min(p.top, up), within)));
    d = Math.min(d, cut(cut(slab(y, low + 0.3, 0.35), slab(a, p.half + aisle / 2, aisle / 2)), within));
    if (a < p.half + 0.5) d = Math.min(d, cut(cut((Math.abs(y - vh(x, z) - 0.35) - 0.35) * 0.7, -g * 0.7), within));
    // The nearest pier.
    const pz = -Math.round(-z / p.bay) * p.bay; if (within < 1) d = Math.min(d, cut(Math.hypot(a - p.half, z - pz) - 1.05, y - p.arcade));
    // Its far end is shut.
    return Math.min(d, cut(cut(slab(z, -long - 0.6, 0.6), a - wall), y - p.top));
  };
}
export function frontSolid(p: FrontPlan): Solid {
  const mid = p.wide / 2 - p.tower, door = mid * 0.5, arch = 5.4 + mid * 0.62;
  return (x, y, z) => {
    let d = cut(cut(slab(z, -1.6, 1.5), Math.abs(x) - mid), y - p.body - 1); d = cut(d, -cut(Math.abs(x) - door, y - arch));
    for (const e of [-1, 1]) d = Math.min(d, cut(cut(slab(x, e * (mid + p.tower / 2), p.tower / 2), slab(z, 0.9 - (p.tower + 1) / 2, (p.tower + 1) / 2)), y - Math.abs(p.up[e < 0 ? 0 : 1])));
    return d;
  };
}
/** The same thing somewhere else, turned. */
export const placed = (s: Solid, x0: number, y0: number, z0: number, yaw = 0): Solid => { const c = Math.cos(yaw), n = Math.sin(yaw); return (x, y, z) => { const dx = x - x0, dz = z - z0; return s(dx * c - dz * n, y - y0, dx * n + dz * c); }; };
/** Rock and masonry together, for light and sight. `box`: where the masonry is. */
export function withSolids(f: Field, list: readonly { solid: Solid; box: Box3 }[]): Field {
  const d = f.d.slice(), most = 12;
  for (const { solid, box: b } of list) {
    const lo = (v: number, from: number): number => Math.max(0, Math.floor((v - most - from) / f.cell)), hi = (v: number, from: number, n: number): number => Math.min(n - 1, Math.ceil((v + most - from) / f.cell));
    for (let k = lo(b.z0, f.box.z0), k1 = hi(b.z1, f.box.z0, f.nz); k <= k1; k++) { const z = f.box.z0 + k * f.cell, dz = Math.max(b.z0 - z, 0, z - b.z1); for (let j = lo(b.y0, f.box.y0), j1 = hi(b.y1, f.box.y0, f.ny); j <= j1; j++) { const y = f.box.y0 + j * f.cell, dy = Math.max(b.y0 - y, 0, y - b.y1); for (let i = lo(b.x0, f.box.x0), i1 = hi(b.x1, f.box.x0, f.nx); i <= i1; i++) {
      const c = (k * f.ny + j) * f.nx + i, was = d[c]! / UNIT; if (was <= 0) continue;
      const x = f.box.x0 + i * f.cell, dx = Math.max(b.x0 - x, 0, x - b.x1), off = Math.sqrt(dx * dx + dy * dy + dz * dz); if (off >= was) continue;
      // From outside its box: no nearer than that, and that will do.
      const v = off > 0.5 ? off : solid(x, y, z); if (v < was) d[c] = inUnits(v);
    } } }
  }
  // Nobody takes a step longer than this: further out nothing has been written down of what stands there.
  if (list.length) for (let c = 0; c < d.length; c++) if (d[c]! > most * UNIT) d[c] = most * UNIT;
  return fieldOf(f.box, f.cell, f.nx, f.ny, f.nz, d);
}
