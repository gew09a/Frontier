import type { Steps } from '../../../steps.ts';
import { besideSmall, inToft, BRIDGES, BROOK, brookAt, clearOf, GALLERY, LIME, TOWN, VALE_BOUNDS as B, VALE_STRUCTURES, FOOTPRINTS, lakeAt, mulberry32, plotAt, quarryDistance, roundOf, SPREAD, townDistance, valeRoadDistance, valeScatter, valeSlope } from '@frontier/shared';
import { signOf } from '../kit/signs.ts';
import type { KitId } from '../kit/structures.ts';
import { RIPE, SHARE, SHARES, STUBBLE, type ValeCover } from './land.ts';

/**
 * What the shared layout does not know about, because nobody can bump into it: fresh graves, nails in doors, a white hand
 * on a wall, and what lies about on the ground. Only flat, harmless things belong here; whatever could stop an arrow or
 * a foot has to be a structure.
 */
export interface Dressing { kind: KitId; x: number; z: number; yaw: number; s: number; /** Which of its looks. Left out: one after the other. */ look?: number }
const graves = (x: number, z: number, n: number, yaw: number): Dressing[] => Array.from({ length: n }, (_, i) => ({ kind: 'fresh_grave' as const, x: x - (i % 4) * 1.9 * Math.cos(yaw) + Math.sin(i * 7.3) * 0.18, z: z - Math.floor(i / 4) * 3.3 + (i % 4) * 1.9 * Math.sin(yaw) + Math.cos(i * 5.1) * 0.2, yaw: yaw + Math.sin(i * 3.7) * 0.12, s: 0.92 + (i % 3) * 0.07 }));
/** Flat against the front of the building that stands nearest to a point: `across` metres to the right of its middle, `out` before it. */
function on(kind: KitId, x: number, z: number, across: number, look: number, s = 1): Dressing {
  const st = VALE_STRUCTURES.filter((q) => ['cottage', 'storehouse', 'windmill', 'longhouse', 'chapel', 'barn', 'warehouse'].includes(q.kind)).reduce((a, q) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(a.x - x, a.z - z) ? q : a)), f = FOOTPRINTS[st.kind], out = (f.k === 'box' ? f.hz : f.k === 'circle' ? f.r * 0.98 : 1) * st.s + 0.06, c = Math.cos(st.yaw), n = Math.sin(st.yaw);
  // A cottage has its door left or right of the middle, by the look it has.
  const to = st.kind === 'cottage' && across === 0 ? (st.seed % 3 === 1 ? 1.4 : -1.3) : across;
  return { kind, x: st.x + c * to + n * out, z: st.z - n * to + c * out, yaw: st.yaw, s, look };
}
const E = Math.PI / 2;
/** Over every door behind which one can buy or learn what the sign shows, and over no other. */
const signs = (): Dressing[] => VALE_STRUCTURES.flatMap((s): Dressing[] => { const q = signOf(s); if (!q) return []; const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [{ kind: 'shop_sign', x: s.x + q[0] * c + q[1] * n, z: s.z - q[0] * n + q[1] * c, yaw: s.yaw, s: q[3], look: q[2] }]; });
export const DRESSING: readonly Dressing[] = [
  // Two rows of four outside the north gate, laid by tired people: nothing is quite in line. And there are others.
  ...graves(-14.4, 58, 8, 0.12), ...graves(-124, 134, 3, 0.7), ...graves(153.2, 32, 2, 0.1), ...graves(56, -76, 5, 0.2), ...graves(-140, 97, 3, 0.5),
  // Nailed up: one in every place where people still live. The hand is on the mill, where all of them have to go.
  on('boarded', -121, 141, 0, 0), on('boarded', 164, 10, 0, 1), on('boarded', -161, 44, 0, 0), on('boarded', 78, 129, 0, 1), on('hand_mark', -112, 178, 1.9, 2), on('hand_mark', -112.8, 128.4, 1.9, 0), on('hand_mark', 149, 62, 2.6, 2), on('hand_mark', -166, 94, 2.4, 1),
  // Northwatch keeps the shields of those who held the wall, in the order in which they did not.
  ...([[2, -79.6], [-4, -79.8], [-15, -82], [21, -79.6], [-24, -90], [32, -84]] as const).map(([x, z], i) => hung('shields', x, z, i % 3)), on('shields', -16, -95, 2.6, 1),
  // Larkwell: lines across Gate Street and Cooper's Row, lanterns in the lime tree, signs and tubs along the fronts.
  ...line('washing', TOWN.x + 9.8, TOWN.z - 61.8, TOWN.x + 18.6, TOWN.z - 56.4, 1),
  ...hang('bunting', [[0, -24.6, 0, 0], [0, -31.4, 0, 1], [-34.4, 0.2, Math.PI / 2, 1], [-27.2, 0.2, Math.PI / 2, 0]]), ...line('bunting', LIME.x - 0.6, LIME.z + 0.8, TOWN.x + 4.6, TOWN.z + 24.2, 0), ...line('bunting', LIME.x, LIME.z + 0.8, TOWN.x + 14.5, TOWN.z + 18.4, 1), ...line('bunting', LIME.x - 0.8, LIME.z - 0.4, TOWN.x + 3.4, TOWN.z - 1.6, 1), ...hang('washing', [[0, -37.4, 0, 0], [-39, 0.2, Math.PI / 2, 1]]), { kind: 'rosette', x: TOWN.x, z: TOWN.z, yaw: 0, s: 1 }, { kind: 'tree_lights', x: LIME.x, z: LIME.z, yaw: 0, s: 1 },
  ...signs(),
  ...hang('planter', [[-5.6, -23.9, 0, 0], [-5.6, -27, 1, 1], [5.65, -30, 2, 2], [5.65, -24.2, 0, 0], [-5.6, -35.7, 0, 2], [5.65, -33, 0, 1], [-3.9, 23.6, 0, 0], [3.9, 23.6, 0, 1], [-36.6, 5.4, 0, 1]]),
  ...hang('ivy', [[-4.1, 23.94, Math.PI, 0], [4.2, 23.94, Math.PI, 1], [-6.02, -33, E, 1], [6.02, -29.9, -E, 0], [-36.4, -5.36, 0, 0]].slice(0, 8) as [number, number, number, number][]),
  // The first gallery of the Candlepit, and what it leads to.
  ...tunnel(), ...track([[-150, 68.2], [-163, 60.8], [-175, 55], [-188.5, 49.7], [-202, 45.4], [-218, 41.6]]), ...track([[-256.6, 21], [-247, 27.6], [-236, 35.6], [-218, 41.6]]), ...track([[-236, 35.6], [-238, 22], [-240.6, 6], [-243, -9]]), { kind: 'gallery_vault', x: GALLERY.chamber.x, z: GALLERY.chamber.z, yaw: 0, s: 1 },
  ...alongTheLark(),
  { kind: 'tree_lights', x: -141.6, z: 196, yaw: 1, s: 0.9 },
  // Beside the drowned spire, where its church is.
  { kind: 'drowned_nave', x: 224, z: 20, yaw: 0.38, s: 1.25, look: 0 },
];
/** Stones in the water and at its edge, reeds where it is slow, a trunk that came down with it: in hands of three, never in a row, and none under a bridge. */
function alongTheLark(): Dressing[] {
  const r = mulberry32(5150), out: Dressing[] = [];
  for (let i = 4; i < BROOK.length - 3; i += 3 + Math.floor(r() * 5)) {
    const p = BROOK[i]!, q = BROOK[i + 1]!, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, slow = (p.y - q.y) / l < 0.035, side = r() < 0.5 ? -1 : 1; if (BRIDGES.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < 6.5)) continue;
    for (let k = 0, n = 1 + Math.floor(r() * 3); k < n; k++) { const roll = r(), a = side * (roll < 0.3 ? r() * 1.4 : 1.9 + r() * 1.3), on = (r() - 0.5) * 3; out.push({ kind: roll < 0.3 ? 'mossstones' : roll < 0.62 ? (slow ? 'papyrus' : 'stones') : roll < 0.92 ? 'stones' : 'driftwood', x: p.x - ((q.z - p.z) / l) * a + ((q.x - p.x) / l) * on, z: p.z + ((q.x - p.x) / l) * a + ((q.z - p.z) / l) * on, yaw: r() * 6.283, s: 0.6 + r() * 0.7, look: Math.floor(r() * 97) }); }
  }
  return out.filter((q) => clearOf(q.kind, q.s, valeRoadDistance(q.x, q.z)));
}
/** A frame every three paces, from daylight to the chamber, and down the drift as far as it goes. */
function tunnel(): Dressing[] {
  const out: Dressing[] = [], { way, chamber: c, drift } = GALLERY;
  for (const line of [way.slice(0, 2), way.slice(1), drift]) for (let i = 0; i + 1 < line.length; i++) { const [ax, az] = line[i]!, [bx, bz] = line[i + 1]!, len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 2.9); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (Math.hypot(x - c.x, z - c.z) > c.r + 0.6) out.push({ kind: 'gallery_frame', x, z, yaw: Math.atan2(bx - ax, bz - az), s: line === drift ? 0.86 : 1, look: out.length }); } }
  return out;
}
/** Rails, laid from point to point. */
function track(way: readonly (readonly [number, number])[]): Dressing[] { return way.slice(1).flatMap(([bx, bz], i) => { const [ax, az] = way[i]!, len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 3)); return Array.from({ length: n }, (_, k): Dressing => ({ kind: 'rails', x: ax + ((bx - ax) * (k + 0.5)) / n, z: az + ((bz - az) * (k + 0.5)) / n, yaw: Math.atan2(bx - ax, bz - az), s: 1, look: k })); }); }
/** A line from one point to another; it hangs as much higher as it is longer. */
function line(kind: KitId, ax: number, az: number, bx: number, bz: number, look: number): Dressing[] { return [{ kind, x: (ax + bx) / 2, z: (az + bz) / 2, yaw: Math.atan2(-(bz - az), bx - ax), s: Math.hypot(bx - ax, bz - az) / 12.4, look }]; }
/** Offsets from the fountain. */
function hang(kind: KitId, spots: readonly (readonly [dx: number, dz: number, yaw: number, look: number])[]): Dressing[] { return spots.map(([dx, dz, yaw, look]) => ({ kind, x: TOWN.x + dx, z: TOWN.z + dz, yaw, s: 1, look })); }
/** Hung on the inside of a wall: the piece nearest to a point, on the side of that point. */
function hung(kind: KitId, x: number, z: number, look: number, s = 1): Dressing {
  const st = VALE_STRUCTURES.filter((q) => q.kind === 'palisade').reduce((a, q) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(a.x - x, a.z - z) ? q : a)), n = Math.sin(st.yaw), c = Math.cos(st.yaw), side = (x - st.x) * n + (z - st.z) * c > 0 ? 1 : -1;
  return { kind, x: st.x + n * 0.42 * side, z: st.z + c * 0.42 * side, yaw: st.yaw + (side > 0 ? 0 : Math.PI), s, look };
}
/** Where the crows wait. */
export const CROWS = { x: -16.8, z: 53.6 } as const;

type Heap = readonly (readonly [KitId, number])[];
/** What lies about, by country, as odds that add up to one. */
const HEAPS: Readonly<Record<'forest' | 'pine' | 'heath' | 'web' | 'grave' | 'blight' | 'stone' | 'shore' | 'meadow', Heap>> = {
  forest: [['fernclump', 0.22], ['mossstones', 0.2], ['twigs', 0.17], ['mushrooms', 0.13], ['hazel', 0.14], ['berrybush', 0.14]], pine: [['fernclump', 0.22], ['mossstones', 0.26], ['twigs', 0.24], ['mushrooms', 0.1], ['berrybush', 0.18]],
  heath: [['heatherbush', 0.4], ['gorse', 0.22], ['stones', 0.26], ['thornbush', 0.08], ['twigs', 0.04]], web: [['gloomshrooms', 0.2], ['bones', 0.16], ['twigs', 0.26], ['blightbush', 0.16], ['blackstones', 0.22]], grave: [['stones', 0.34], ['thornbush', 0.26], ['twigs', 0.2], ['bones', 0.14], ['skull', 0.06]],
  blight: [['blightbush', 0.28], ['blackstones', 0.34], ['bones', 0.14], ['thornbush', 0.24]], stone: [['stones', 0.8], ['twigs', 0.2]], shore: [['driftwood', 0.3], ['shells', 0.14], ['stones', 0.36], ['papyrus', 0.2]], meadow: [['stones', 0.26], ['hazel', 0.2], ['gorse', 0.14], ['berrybush', 0.16], ['fernclump', 0.12], ['twigs', 0.12]],
};
/** Paces from one thing to the next: no stretch of ground is only ground for longer than that. */
const PACE = 9.5;
/** Which hand a point lies in, twenty paces across and not square, and two dice that everybody in it shares: what grows there, and how thinly. */
function drift(x: number, z: number): [number, number] {
  const a = Math.floor((x + 8 * Math.sin(z * 0.11 + 1) + 4 * Math.sin(z * 0.31)) / 23), b = Math.floor((z + 8 * Math.sin(x * 0.09 - 2) + 4 * Math.sin(x * 0.27)) / 23), h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453, k = Math.sin(a * 269.5 + b * 183.3) * 24634.6345;
  return [h - Math.floor(h), k - Math.floor(k)];
}
export function* litter(cover: ValeCover): Steps<Dressing[]> {
  const r = mulberry32(60607), out: Dressing[] = [], share = new Float32Array(SHARES), taken = new Set<number>(), key = (x: number, z: number): number => Math.floor((x - B.minX) / 4) * 1000 + Math.floor((z - B.minZ) / 4);
  for (const t of valeScatter()) taken.add(key(t.x, t.z));
  const solid = VALE_STRUCTURES.map((s) => ({ x: s.x, z: s.z, r: roundOf(s) + 0.8 }));
  for (let z = B.minZ + 6; z < B.maxZ - 6; z += PACE) { yield (z - B.minZ) / (B.maxZ - B.minZ); for (let x0 = B.minX + 6; x0 < B.maxX - 6; x0 += PACE) {
    const x = x0 + (r() - 0.5) * PACE * 0.9, zz = z + (r() - 0.5) * PACE * 0.9, roll = r(), size = r(), yaw = r() * 6.283, own = drift(x, zz), lone = r(), skip = lone + 0.34 * (own[1] - 0.5); let pick = r();
    // Not one of everything everywhere: here the ferns have it, there a field of stones, there nothing at all for twenty paces.
    if (pick > 0.22) pick = own[0]; else pick /= 0.22;
    cover.shares(x, zz, share); const g = (k: keyof typeof SHARE): number => share[SHARE[k]]!;
    if (skip < 0.22 || (g('farm') > 0.4 && valeSlope(x, zz) < 0.32) || valeRoadDistance(x, zz) < 1.4 || townDistance(x, zz) < 4 || valeSlope(x, zz) > 0.9 || lakeAt(x, zz) < 1 || brookAt(x, zz).d < 2.7 || (quarryDistance(x, zz) < 12 && roll < 0.5) || taken.has(key(x, zz)) || /* nor among somebody's cabbages */ inToft(x, zz) || besideSmall(x, zz, 1.6) || solid.some((s) => Math.abs(s.x - x) < s.r && Math.abs(s.z - zz) < s.r)) continue;
    const land = (['web', 'blight', 'grave', 'stone', 'shore', 'forest', 'pine', 'heath'] as const).reduce<keyof typeof HEAPS>((a, k) => (g(k) > (a === 'meadow' ? 0.34 : g(a as 'web')) ? k : a), 'meadow'), heap = HEAPS[land];
    let kind = heap[0]![0]; for (const [k, odds] of heap) { if (pick < odds) { kind = k; break; } pick -= odds; }
    const wide = (SPREAD[kind] ?? 0.8) * (0.75 + size * 0.7); if (clearOf(kind, 0.75 + size * 0.7, valeRoadDistance(x, zz)) && !solid.some((s) => Math.hypot(s.x - x, s.z - zz) < s.r - 0.8 + wide * 0.9)) out.push({ kind, x, z: zz, yaw, s: 0.75 + size * 0.7, look: Math.floor(roll * 97) });
  } }
  return out;
}
/** What stands on a field that is not wheat: sheaves where it has been cut, and rows of whatever goes into a stew where it has been dug. */
export function* crops(cover: ValeCover): Steps<Dressing[]> {
  const out: Dressing[] = [], share = new Float32Array(SHARES), T = 0.35, c = Math.cos(T), n = Math.sin(T), solid = VALE_STRUCTURES.map((s) => { const f = FOOTPRINTS[s.kind]; return { x: s.x, z: s.z, r: (f.k === 'circle' ? f.r : f.k === 'none' ? (s.kind === 'field' ? 7 : 2) : Math.hypot(f.hx, f.hz)) * s.s + 1.6 }; });
  const free = (x: number, z: number): boolean => { cover.shares(x, z, share); return share[SHARE.farm]! > 0.55 && valeRoadDistance(x, z) > 2.2 && valeSlope(x, z) < 0.5 && !solid.some((s) => Math.abs(s.x - x) < s.r && Math.abs(s.z - z) < s.r); };
  for (let v = -60; v < 260; v += 1.9) { yield (v + 60) / 320; for (let u = -420; u < 60; u += 4.1) {
    const x = u * c + v * n, z = v * c - u * n, p = plotAt(x, z); if (Math.abs(x + 152) > 128 || Math.abs(z - 186) > 128 || p.edge < 2.2 || p.id < RIPE) continue;
    const row = Math.round((v + 60) / 1.9), i = Math.round((u + 420) / 4.1), dug = p.id >= STUBBLE;
    if (!dug && (row % 3 || (i + row) % 2)) continue;
    if (!free(x, z)) continue;
    out.push(dug ? { kind: 'crop_row', x, z, yaw: T, s: 1, look: Math.floor(p.id * 971) % 3 } : { kind: 'stook', x: x + Math.sin(i * 7 + row) * 0.5, z: z + Math.cos(i * 5 + row) * 0.5, yaw: i + row, s: 0.95 + ((i * 7 + row) % 4) * 0.07, look: i + row });
  } }
  return out;
}
export const LITTER_KINDS: readonly KitId[] = [...new Set<KitId>(['stook', 'crop_row', ...Object.values(HEAPS).flatMap((h) => h.map(([k]) => k))])];
