import { FOOTPRINTS, type StructureKind } from '../frontier/layout.ts';
import { mulberry32 } from '../rng.ts';
import { BUILDINGS, type BuildingId } from './buildings.ts';
import type { Culture } from './cultures.ts';
import { halfOf, inLot, type Layer } from './layer.ts';
import { groundUnder, type Pt, type Rect } from './plan/ground.ts';
import type { Lot } from './plan/lots.ts';

/** What stands on a lot: homes that get better as the place grows, the steward's buildings, and ground that still waits. */

/** How good the house on a lot is by now: 0 a cottage, 1 a town house, 2 a fine one. Never goes down as the place grows. */
export function houseTier(l: Pick<Lot, 'seed' | 'from'>, stage: number): 0 | 1 | 2 {
  const p = l.seed % 100, { from } = l;
  if (stage <= 4) return 0;
  if (stage === 5) return (from === 3 && p < 85) || (from === 4 && p < 40) ? 1 : 0;
  if (stage === 6) return from <= 3 ? (p < 45 ? 2 : p < 95 ? 1 : 0) : from === 4 ? (p < 12 ? 2 : p < 85 ? 1 : 0) : from === 5 ? (p < 55 ? 1 : 0) : p < 20 ? 1 : 0;
  return from <= 4 ? (p < 88 ? 2 : 1) : from === 5 ? (p < 55 ? 2 : p < 94 ? 1 : 0) : from === 6 ? (p < 18 ? 2 : p < 80 ? 1 : 0) : p < 50 ? 1 : 0;
}

/** Somebody's house, or two where the lot has been divided, and what lies about behind it. */
export function homestead(t: Layer, l: Lot, stage: number, culture: Culture): void {
  const tier = houseTier(l, stage), r = mulberry32(l.seed), roll = r(), side = r() < 0.5 ? -1 : 1;
  const at = (kind: StructureKind, key: string, x: number, hz: number, setback: number): void => { const p = inLot(l, x, l.hz - setback - hz); t.house(kind, `${l.name}:${key}`, p.x, p.z, l.yaw); };
  if (tier === 0) {
    const long = l.kind === 'long' && stage >= 4 && l.from <= 5, back = Math.min(2.2, l.hz * 2 - (long ? 6 : 5) - 1.5) * (0.3 + r() * 0.7), hx = long ? 5.4 : 3;
    const x = long ? 0 : side * Math.max(0, l.hx - hx - 0.6) * (0.2 + roll * 0.7);
    at(long ? 'longhouse' : 'cottage', 'a', x, long ? 3 : 2.5, Math.max(0.2, back));
    // The other half of the ground is a garden, for now.
    if (!long && l.hx > 5.4) { const p = inLot(l, -Math.sign(x || side) * (l.hx - 1.9), l.hz - 4.2); t.lay('garden', `${l.name}:g`, p.x, p.z, l.yaw + Math.PI / 2, 2.6, 1.5); }
    if (r() < 0.7) { const p = inLot(l, side * (l.hx - 1.5), -l.hz + 1.3); t.put(r() < 0.5 ? 'log_pile' : r() < 0.5 ? 'haystack' : 'barrels', `${l.name}:y`, p.x, p.z, l.yaw, 0.85); }
    if (r() < 0.75) boundary(t, l, culture, `${l.name}:f`, r() < 0.5);
    return;
  }
  const kind: StructureKind = tier === 2 ? 'fine_house' : 'townhouse';
  if (l.hx > 5.6) { at(kind, 'a', -2.85, 2.6, 0.25 + r() * 0.5); at(kind, 'b', 2.85, 2.6, 0.25 + r() * 0.5); } else at(kind, 'a', side * Math.max(0, l.hx - 3.1) * 0.5, 2.6, 0.25 + r() * 0.5);
  if (r() < 0.55) { const p = inLot(l, side * (l.hx - 1.4), -l.hz + 1.4); t.put(r() < 0.5 ? 'crates' : 'barrels', `${l.name}:y`, p.x, p.z, l.yaw + r() * 3, 0.9); }
}

/** A hedge, rails or a low wall behind a yard, sometimes round its side as well. */
export function boundary(t: Layer, l: Rect, culture: Pick<Culture, 'fence'>, key: string, sides: boolean): void {
  const kind = culture.fence, f = FOOTPRINTS[kind], step = f.k === 'box' ? f.hx * 2 : 4;
  const run = (ax: number, az: number, bx: number, bz: number, k: string): void => {
    const a = inLot(l, ax, az), b = inLot(l, bx, bz), len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(len / step)), yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
    for (let i = 0; i < n; i++) { const q = (i + 0.5) / n; t.lay(kind, `${key}${k}${i}`, a.x + (b.x - a.x) * q, a.z + (b.z - a.z) * q, yaw, len / n / 2, 0, len / n / step); }
  };
  run(-l.hx + 0.3, -l.hz + 0.2, l.hx - 0.3, -l.hz + 0.2, 'b');
  if (sides) run(-l.hx + 0.2, -l.hz + 0.4, -l.hx + 0.2, l.hz - 3, 's');
}

/** The steward's buildings, each with the yard its trade needs. Returns the spot before the door. */
export function civicHouse(t: Layer, l: Lot, id: BuildingId): Pt {
  const { kind } = BUILDINGS[id], { hx, hz } = halfOf(kind), yard = l.hx * 2 - hx * 2, side = l.seed % 2 ? 1 : -1, x = yard > 3.4 ? side * (l.hx - hx - 0.3) : 0;
  const c = inLot(l, x, l.hz - hz - 0.5), door = t.house(kind, l.name, c.x, c.z, l.yaw), mx = -side * (l.hx - yard / 2 + 0.2);
  /** Beside the house, from the middle of the yard. */
  const put = (k: StructureKind, key: string, dx: number, z: number, turn = 0, s = 1): void => { if (x === 0) return; const p = inLot(l, mx + dx, z); t.put(k, `${l.name}:${key}`, p.x, p.z, l.yaw + turn, s); };
  switch (id) {
    case 'smithy': put('barrels', 'a', -0.8, 2); put('log_pile', 'b', 0.6, -1.5, 1.4); put('weapon_rack', 'c', 0.4, 4); put('crates', 'd', -0.6, -4); break;
    case 'storehouse': put('crates', 'a', 0.6, 3); put('barrels', 'b', -0.8, 1); put('cart', 'c', 0, -2.6, 0.3); break;
    case 'drillhall': put('training_dummy', 'a', -1.2, 1.5); put('training_dummy', 'b', 1.2, 2.2); put('archery_butt', 'c', 0, -4.6); put('weapon_rack', 'd', 1.4, 4.6); break;
    case 'stables': put('haystack', 'a', 0, -3); put('cart', 'b', 0.2, 2.2, 0.2); break;
    case 'inn': { const p = inLot(l, l.hx - 1, l.hz - 0.4), q = inLot(l, -l.hx + 1.2, l.hz - 0.2); t.put('barrels', `${l.name}:a`, p.x, p.z); t.put('bench', `${l.name}:b`, q.x, q.z, l.yaw); break; }
    case 'chapel': for (let i = 0; i < 7; i++) put('gravestone', `g${i}`, -1.7 + (i % 3) * 1.7, -4.6 + Math.floor(i / 3) * 2.6, 0.1 * (i % 2)); break;
    case 'warehouse': put('crates', 'a', 0.7, 2.4); put('crates', 'b', -0.6, 0.2, 1); put('cart', 'c', 0, -3.4, 0.4); break;
    case 'watch': put('weapon_rack', 'a', 0, 1.4, 1.57); put('barrels', 'b', 0, -2.4); break;
    case 'harbour': put('crates', 'a', 0, 2.4); put('barrels', 'b', 0.3, -0.4); put('fish_rack', 'c', 0, -3.4, 0.2); break;
    default:
  }
  return door;
}

/** Ground that waits for its building is used by whoever lives next to it. */
export function common(t: Layer, l: Lot, stage: number, culture: Culture): void {
  boundary(t, l, culture, `${l.name}:c`, true);
  if (stage >= 6 || culture.fields === 'none') {
    // In a city it is a little garden with a bench.
    for (const [i, x] of [-0.5, 0.5].entries()) { const p = inLot(l, l.hx * x, 0), q = inLot(l, l.hx * x, l.hz - 1.4); t.lay('garden', `${l.name}:p${i}`, p.x, p.z, l.yaw, 2.6, 1.5); t.put('bench', `${l.name}:q${i}`, q.x, q.z, l.yaw); }
    return;
  }
  const spot = (kind: StructureKind, key: string, u: number, v: number, turn = 0): void => { const p = inLot(l, l.hx * u, l.hz * v); t.put(kind, `${l.name}:${key}`, p.x, p.z, l.yaw + turn); };
  switch (l.seed % 3) {
    case 0: for (const [i, v] of [-0.45, 0.35].entries()) { const p = inLot(l, 0, l.hz * v); t.lay('garden', `${l.name}:g${i}`, p.x, p.z, l.yaw, 2.6, 1.5); } break;
    case 1: spot('haystack', 'h', 0.4, -0.3); spot('cart', 'k', -0.4, 0.2, 0.8); break;
    default: spot('log_pile', 'w', 0.45, -0.4); spot('log_pile', 'v', -0.35, -0.35, 0.3);
  }
}
/** Something is being built here: posts and beams, and what they are made of. */
export function worksite(t: Layer, l: Lot): void {
  const c = inLot(l, 0, 0.4), g = groundUnder({ ...l, ...c, hx: 3.4, hz: 2.8 }), floor = Math.max(g.door, g.hi - 0.6);
  t.put('worksite', l.name, c.x, c.z, l.yaw, 1, { y: floor, foot: Math.max(0, floor - g.lo + 0.3) });
  for (const [k, u, v] of [['crates', 0.8, 0.7], ['log_pile', -0.75, 0.75], ['barrels', 0.8, -0.6]] as const) { const p = inLot(l, l.hx * u, l.hz * v); t.put(k, `${l.name}:${k}`, p.x, p.z, l.yaw); }
}
