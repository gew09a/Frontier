import { atan2, cos, hypot, sin } from '../exact.ts';
import { contHeight, contRoadDistance, contSlope, waterAt } from '../continent/index.ts';
import type { Structure, StructureKind } from '../frontier/layout.ts';
import { FOOTPRINTS } from '../frontier/layout.ts';
import { hashString } from '../rng.ts';
import { standing } from './install.ts';
import { FRONT_NODES, FRONT_WAYS, FRONT_WILDS } from './plan.ts';
import type { NodeId } from './types.ts';

/**
 * What lies between the nodes. Halfway along every road stands one thing from before the war that one remembers the road by, and off the roads the
 * places of the wild look like what they are: a den, a ruin, a hoard, ground on which the sky has torn before. All of it is out of the kit.
 */
type Way = readonly [a: NodeId, b: NodeId, kind: StructureKind, s?: number];
const BY_ROAD: readonly Way[] = [
  ['n0', 'n1', 'wreck_prow', 1.5], ['n0', 'n2', 'tusk_pair'], ['n1', 'n2', 'colossus_feet'], ['n1', 'n3', 'obelisk', 1.2], ['n2', 'n4', 'threaded_rock'], ['n2', 'n5', 'antler_seat'], ['n3', 'n5', 'horn_arch'],
  ['n3', 'n6', 'hammer_rock'], ['n4', 'n5', 'seated_giant'], ['n4', 'n7', 'moss_chair'], ['n5', 'n7', 'verse_cairn'], ['n6', 'n7', 'helmet_nest'], ['n6', 'n8', 'hung_stones'], ['n7', 'n8', 'wall_throne'],
];
const reachOf = (kind: StructureKind, s = 1): number => { const f = FOOTPRINTS[kind]; return f.k === 'circle' ? f.r * s : f.k === 'box' || f.k === 'gate' ? hypot(f.hx, f.hz) : 4; };
/** Dry, off the road, on ground that is level enough for it, and in nobody's camp. Null: not here. */
function uneven(x: number, z: number, r: number): number | null {
  if (contRoadDistance(x, z) < r + 2.5 || contSlope(x, z, 3) > 0.4) return null;
  for (const n of FRONT_NODES) if (hypot(x - n.banner.x, z - n.banner.z) < 95 + r || n.camps.some((c) => hypot(x - c.x, z - c.z) < c.r + r + 12)) return null;
  if (FRONT_WILDS.some((w) => hypot(x - w.x, z - w.z) < w.r + r + 8)) return null;
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < 12; i++) { const px = x + sin(i * 0.5236) * (r + 1), pz = z + cos(i * 0.5236) * (r + 1); if (waterAt(px, pz)) return null; const h = contHeight(px, pz); if (h < lo) lo = h; if (h > hi) hi = h; }
  return hi - lo;
}
function byRoad([a, b, kind, s = 1]: Way): Structure | null {
  const p = FRONT_WAYS.find((w) => w.a === a && w.b === b)!.points, r = reachOf(kind, s); let best: Structure | null = null, least = 3.2;
  for (let i = Math.round(p.length * 0.3); i < p.length * 0.72; i++) for (const side of [-1, 1]) for (const off of [r + 7, r + 12, r + 18, r + 25]) {
    const q = p[i]!, n = p[i + 1]!, l = hypot(n[0] - q[0], n[1] - q[1]) || 1, x = q[0] + ((n[1] - q[1]) / l) * off * side, z = q[1] - ((n[0] - q[0]) / l) * off * side, u = uneven(x, z, r); if (u === null) continue;
    // Halfway is best, level ground is worth a detour, and near the road one sees it whole.
    const cost = u + 0.02 * off + 2.4 * Math.abs(i / p.length - 0.5); if (cost < least) { least = cost; best = { kind, x, z, yaw: atan2(q[0] - x, q[1] - z), s, seed: hashString(`wayside ${a} ${b}`) }; }
  }
  return best;
}
standing('wayside', () => {
  const structures = BY_ROAD.flatMap((w) => byRoad(w) ?? []);
  return { structures, clears: structures.map((q) => ({ x: q.x, z: q.z, r: reachOf(q.kind, q.s) + 5 })) };
});

/** [kind, right, before, yaw, scale], metres from the middle of the place. */
type Piece = readonly [kind: StructureKind, x: number, z: number, yaw?: number, s?: number];
const DEN: readonly Piece[] = [['f_ribs', -7, 4, 0.7, 1.5], ['f_ribs', 6, 7, 2.2, 1.2], ['bone_pile', -3, -5, 0, 1.3], ['bone_pile', 4, -2, 1.4], ['bone_pile', -10, -3, 2.6], ['bone_pile', 9.5, -5, 0.6], ['f_nest', 0.5, -9.5, 0, 1.8], ['f_nest', 4.6, -10.4, 1, 1.3], ['f_bones', 1, 3], ['f_bones', -5, 10, 1], ['rubble', -11, 8, 0.4], ['rubble', 11, 2, 2]];
const RUIN: readonly Piece[] = [
  ['broken_tower', -13, -11, 0.4], ['obelisk', 11.5, 11, 0.1], ['altar_stone', 0, -7, 0, 1.3], ['tomb_guardian', -5, -8.5, 0.12], ['tomb_guardian', 5, -8.2, -0.16],
  ['tomb_column', -6.5, 2.2], ['tomb_column', 6.6, 2], ['tomb_column', -6.6, 8.6], ['rubble', 6.4, 8.4, 0.7], ['tomb_column', -6.4, 14.6], ['rubble', 6.8, 14.4, 2],
  ['tomb_wall', -3.2, -13.6, 0.03], ['tomb_wall', 3.1, -13.8, -0.04], ['ruin_wall', 13, -6.4, 1.62], ['ruin_wall', 13.4, -1, 1.5], ['gravestone', -14.5, 5, 0.9], ['gravestone', -13.8, 8, 1.2],
];
const HOARD: readonly Piece[] = [['chest_stack', 0, -2.4, 0], ['f_strongbox', 2.6, -1.4, -0.4], ['f_idol', -3.4, -2.2, 0.5, 1.2], ['f_cairn', 5.6, 3.4], ['f_carved', -6, 3, 0.8]];
const TORN: readonly Piece[] = [['ear_stone', -6, -5, 0.8], ['ear_stone', 6.4, -4, -0.9, 0.9], ['aunt_stone', 0.6, 7.4, 3.1], ['bone_totem', -7.6, 4.6, 1.8], ['rubble', 4.8, 4.6, 0.3]];
const LOOK: Readonly<Record<(typeof FRONT_WILDS)[number]['kind'], readonly Piece[]>> = { den: DEN, ruin: RUIN, cache: HOARD, rift: TORN };
standing('wilds', () => ({
  structures: FRONT_WILDS.flatMap((w) => { const c = cos(w.yaw), s = sin(w.yaw); return LOOK[w.kind].map(([kind, x, z, yaw = 0, size = 1], i): Structure => ({ kind, x: w.x + x * c + z * s, z: w.z - x * s + z * c, yaw: w.yaw + yaw, s: size, seed: hashString(`${w.id} ${i}`) })); }),
  clears: FRONT_WILDS.map((w) => ({ x: w.x, z: w.z, r: w.r })),
}));
