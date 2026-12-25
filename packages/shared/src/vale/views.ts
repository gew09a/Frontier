import { hypot } from '../exact.ts';
import type { ScatterProp } from '../frontier/layout.ts';
import { valeHeight } from './relief.ts';
import { VALE_ROADS } from './terrain.ts';

/**
 * What one walks towards. Along every road a window is kept open to something that stands out against the sky: the
 * castle on its hill, the mill, a beacon, the lake. The land decides what can be seen from where; only the trees that
 * hang in the way are taken out, so a window is as wide as a glance and no road looks like a gap in a hedge.
 */
export interface Landmark { id: string; x: number; z: number; /** Metres over its own ground: from where it is worth seeing, and its top. */ low: number; top: number; /** Half as wide as what one wants to see of it. */ wide: number }
const mark = (id: string, x: number, z: number, low: number, top: number, wide = 3): Landmark => ({ id, x, z, low, top, wide });
export const LANDMARKS: readonly Landmark[] = [
  mark('thornkeep', -34, -268, 4, 34, 36), mark('the mill', -112, 178, 9, 19, 7), mark('northwatch', -1, -88, 8, 17), mark('the straw king', -85, 209, 5, 9), mark('the drowned spire', 224, 20, 8, 21), mark('lord candle', -153, 101, 5, 10), mark('redsash tower', 106, -194, 8, 18), mark('the mourner', 234, -180, 5, 11),
  mark('the lookout\'s beacon', 205.5, -83, 9, 17), mark('the old oak', 152, 238, 30, 60, 9), mark('the lake', 222, 52, 0, 1, 16), mark('stillmere\'s chapel', 158, 25, 5, 10), mark('the shore light', 265.4, 115, 6, 12), mark('the quarry cranes', -190, 66, 5, 10),
  mark('the tithe post', -76, -62, 6, 10), mark('larkwell\'s tower', -23, 146, 8, 16), mark('larkwell\'s chapel', 24, 143, 6, 10), mark('the paymaster\'s hall', 120, -263, 7, 13), mark('the distaff', -161, -207, 16, 34, 6),
  mark('the sash mast', 98.4, -166.4, 6, 11), mark('the gate of boats', 153.8, 97.4, 2.5, 5.6), mark('the shepherds', -261, -272, 4, 9), mark('the mother hive', -248.6, 165, 3, 6.4), mark('the pit gate', -182.9, 53.6, 3.5, 8, 5),
];
/** How high somebody's eyes are, with the camera behind them. */
const EYE = 3.1;
/** Between a glance and an errand: nearer than this one is there already, further off it is only haze. */
const NEAR = 80, FAR = 430;

/** Crowns by kind: how wide for their height, and where the leaves begin. */
export const CROWN: Readonly<Record<string, readonly [wide: number, from: number]>> = { oak: [0.40, 0.34], beech: [0.30, 0.36], fir: [0.17, 0.2], webtree: [0.17, 0.25], birch: [0.16, 0.36], willow: [0.42, 0.25], snag: [0.08, 0.4], chestnut: [0.30, 0.34], mossoak: [0.40, 0.34], fieldelm: [0.32, 0.36], poplar: [0.10, 0.12], spruce: [0.17, 0.16], larch: [0.18, 0.2], rowan: [0.3, 0.35], appletree: [0.45, 0.3], burnttree: [0.1, 0.4] };
export interface Sight { x: number; y: number; z: number; to: Landmark; far: number; /** Height one looks at. */ aim: number }
/** Does the land itself let one see it from here? */
export function overLand(x: number, z: number, m: Landmark): Sight | null {
  const y = valeHeight(x, z) + EYE, far = hypot(m.x - x, m.z - z);
  if (far < NEAR || far > FAR) return null;
  const aim = valeHeight(m.x, m.z) + (m.top < 2 ? 0 : m.low + (m.top - m.low) * (m.wide > 30 ? 0.3 : 0.35));
  for (let d = 10; d < far - (m.top < 2 ? 34 : 12); d += 7) { const t = d / far; if (valeHeight(x + (m.x - x) * t, z + (m.z - z) * t) + 0.8 > y + (aim - y) * t) return null; }
  return { x, y, z, to: m, far, aim };
}
/** Does this tree hang in the way? `room`: metres to spare on either side. */
export function hides(s: Sight, p: ScatterProp, room: number): boolean {
  const dx = (s.to.x - s.x) / s.far, dz = (s.to.z - s.z) / s.far, ox = p.x - s.x, oz = p.z - s.z, on = ox * dx + oz * dz;
  if (on < 5 || on > s.far - 10) return false;
  const off = Math.abs(ox * dz - oz * dx) - s.to.wide * (on / s.far) * (room > 0 ? 1 : 0.25), k = CROWN[p.kind];
  if (!k) return p.h > 4 && off < p.r + room * 0.4 && s.y + (s.aim - s.y) * (on / s.far) < valeHeight(p.x, p.z) + p.h;
  const wide = p.h * k[0]; if (off > wide * 0.72 + room) return false;
  const ray = s.y + (s.aim - s.y) * (on / s.far) - valeHeight(p.x, p.z);
  if (ray > p.h * 0.96 || ray < 0) return false;
  // Under the crown there is only the trunk.
  return ray > p.h * k[1] - 0.6 ? off < wide * 0.72 * (1 - 0.5 * Math.max(0, (ray / p.h - 0.6) / 0.4)) + room : off < p.r + room * 0.35;
}
/** Every so many metres of road: where one is, and which way the road goes there. */
export function roadStops(step: number): { x: number; z: number; ux: number; uz: number }[] {
  const out: { x: number; z: number; ux: number; uz: number }[] = [];
  for (const r of VALE_ROADS) { let left = step * 0.5; for (let i = 1; i < r.points.length; i++) { const a = r.points[i - 1]!, b = r.points[i]!, len = hypot(b.x - a.x, b.z - a.z); for (; left < len; left += step) { const t = left / len; out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, ux: (b.x - a.x) / len, uz: (b.z - a.z) / len }); } left -= len; } }
  return out;
}
/** Takes out what hangs in the way, for whoever walks a road in either direction. Planted trees stay: `keep` is how many come first in the list. */
export function openViews(trees: readonly ScatterProp[], keep: number): ScatterProp[] {
  const gone = new Uint8Array(trees.length), stops = roadStops(26);
  for (const s of stops) for (const way of [1, -1]) {
    let best: number[] | null = null, worth = Infinity;
    for (const m of LANDMARKS) {
      const sight = overLand(s.x, s.z, m); if (!sight) continue;
      const ahead = (((m.x - s.x) * s.ux + (m.z - s.z) * s.uz) * way) / sight.far; if (ahead < 0.42) continue;
      const cut: number[] = []; let old = false; for (let i = 0; i < trees.length; i++) if (!gone[i] && hides(sight, trees[i]!, 1.8)) { if (i < keep) { old = true; break; } cut.push(i); }
      // The straighter ahead the better, and nobody fells a wood for a view.
      // Out of Larkwell's north gate one sees where all this is going to end, whatever it costs in timber.
      const must = m.id === 'thornkeep' && Math.abs(s.x) < 15 && s.z < 80 && s.z > -70, cost = must ? -1 : cut.length + (1 - ahead) * 7 + (m.top < 2 ? 1 : 0); if (!old && (must || cut.length < 26) && cost < worth) { worth = cost; best = cut; }
    }
    if (best) for (const i of best) gone[i] = 1;
  }
  return trees.filter((_, i) => !gone[i]);
}
