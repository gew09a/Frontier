import type * as THREE from 'three';
import { known, making, rotate, warp, type Poly } from '../../../materials/geo/index.ts';
import { carver, type Told } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';
import { carve, type Age, type Solid } from './carve.ts';
import { Heap, type Map3 } from './heap.ts';

/**
 * Any model at all out of carved parts: what stands in a dungeon is built by its own hands (dungeon/pieces), not by the kit, but it is built of the same
 * blocks, posts and houses. `Cut` says what a carver has to know that no block says of itself.
 */
export interface Cut {
  /** What the years have done to it; nobody in a dungeon has looked after anything. */ age?: Age;
  /** It grew, or a chisel made a figure of it: no stones laid on stones. */ whole?: boolean;
  /** What is painted as stone was cut by a chisel and is no wall: no courses are laid, it gets the picture of hewn stone (dungeon/world/stone.ts). */ hewn?: true;
  /** Bone-coloured things are dressed stone. */ dressed?: boolean;
  /** Indoors: thin boards, cushions, no moss. */ room?: boolean;
  /** How much grows on its stones; 1 a town that looks after itself. */ moss?: number;
  /** So many corners that it is put together only for whoever comes near (dungeon/world/closeUp.ts); it needs a plain dress. */ heavy?: true; /** Then from so many metres on the plain one. */ lod?: number;
  /** Nobody ever goes in or sees its walls from within: from afar it has none there. */ shut?: true;
  /** Up to so many metres every stone is laid by itself (5.6). */ reach?: number;
  /** It lies in the world's metres, not on a foot of its own. */ world?: boolean;
  /** The river stood in it: so many metres up it is dark and green (dungeon/world/settle.ts). */ tide?: number;
  /** Is left out altogether: `also` puts something else there. */ skip?: (S: Solid) => boolean;
  /** Laid over all of it: the ground has given way, a ridge hangs. */ over?: Map3;
  /** What it has besides. Heights over its own foot. */ also?: (h: Heap, v: number, far: boolean) => void;
}
export function carvedPiece(make: () => Prop, v: number, far: boolean, o: Cut = {}): THREE.BufferGeometry | null {
  const h = new Heap(far, v * 131 + 977), told: Told[] = [], had = carver.all; let share = 0;
  making.on = true; carver.all = told;
  carver.told = (t, p = [0, 0, 0], yaw = 0) => { told.push(t); return [part(known({ p: [], f: [], g: [] }, { as: 'told', size: [1, 1, 1], told: told.length - 1, at: (x, y, z) => { const q = rotate([x, y, z], [0, yaw, 0]); return [q[0] + p[0], q[1] + p[1], q[2] + p[2]]; } }), { c: '#000000' })]; };
  try {
    let prop = make(); if (o.over) { const over = o.over; prop = prop.map((q) => ({ poly: warp(q.poly, over) as Poly, paint: q.paint })); }
    if (o.hewn) prop = prop.map((q) => (q.paint.surf === 'stone' ? { poly: q.poly, paint: { ...q.paint, surf: 'mud' as const } } : q));
    // A flame is a small block that glows, and no pane of glass.
    prop = prop.map((q) => (typeof q.paint.glow === 'number' && q.paint.glow >= 0.3 && q.poly.made?.length && q.poly.made.every((m) => m.as === 'block' && Math.max(...m.size) < 0.22) ? { poly: { ...q.poly, made: undefined }, paint: q.paint } : q));
    making.on = false; carver.told = null; h.moss = o.moss ?? 1.15; if (o.reach !== undefined) h.reach = o.reach; share = carve(h, prop, told, false, o.age ?? 'sunk', o.skip, { whole: o.whole ?? false, dressed: o.dressed ?? false, room: o.room ?? false });
    if (o.also) { o.also(h, v, far); share = 1; }
  } finally { making.on = false; carver.told = null; carver.all = had; }
  if (share < 0.02) return null;
  const g = h.build(o.world ? { weather: false } : {}), fx = g.getAttribute('aFx').array, col = g.getAttribute('color').array, tex = g.getAttribute('aTexN').array;
  // Panes that know day and night: down here somebody has a candle behind each of them, and there is no day. From afar a window is a warm spot and nothing else.
  for (let i = 0, k = 0; i < fx.length; i += 3, k += 4) if (fx[i]! > 1.5) { const [r, a, b] = far ? [1, 0.45, 0.085] : [1, 0.54, 0.19], q = 0.86 + 0.14 * Math.sin(k * 0.0007 + v); fx[i] = 1; col[i] = r * q; col[i + 1] = a * q; col[i + 2] = b * q; if (far) tex[k + 3] = 0; }
  if (far && o.shut) thinned(g); return g;
}
/** From afar nobody sees the backs of timbers that lie on a wall, nor their ends: half of every one of them. */
function thinned(g: THREE.BufferGeometry): void {
  g.computeBoundingBox(); const b = g.boundingBox!, mx = (b.min.x + b.max.x) / 2, mz = (b.min.z + b.max.z) / 2, p = g.getAttribute('position').array, idx = g.index!.array, keep: number[] = [];
  for (let t = 0; t < idx.length; t += 3) {
    const i = idx[t]! * 3, j = idx[t + 1]! * 3, k = idx[t + 2]! * 3, ux = p[j]! - p[i]!, uy = p[j + 1]! - p[i + 1]!, uz = p[j + 2]! - p[i + 2]!, vx = p[k]! - p[i]!, vy = p[k + 1]! - p[i + 1]!, vz = p[k + 2]! - p[i + 2]!, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (l < 0.075) continue;
    const cx = (p[i]! + p[j]! + p[k]!) / 3 - mx, cz = (p[i + 2]! + p[j + 2]! + p[k + 2]!) / 3 - mz, slim = l < 1.3; if (slim && Math.abs(ny) < l * 0.3 && nx * cx + nz * cz < -0.35 * l * Math.hypot(cx, cz)) continue; keep.push(idx[t]!, idx[t + 1]!, idx[t + 2]!);
  }
  g.setIndex(keep);
}
