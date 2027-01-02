import { atan2, cos, hypot, sin } from '../exact.ts';
import { contHeight, contRoadDistance, contSlope, waterAt } from '../continent/index.ts';
import type { Structure, StructureKind } from '../frontier/layout.ts';
import { FOOTPRINTS } from '../frontier/layout.ts';
import { hashString } from '../rng.ts';
import { HALLS } from './halls/list.ts';
import { standing } from './install.ts';
import { BEGIN } from './outposts/tuning.ts';
import { FRONT_ON } from './outposts/switch.ts';
import { FRONT_HOME, FRONT_NODES, FRONT_PLAN, FRONT_WAYS, FRONT_WILDS } from './plan.ts';
import { nodeOf } from './theatre.ts';
import type { WaysideDef } from './types.ts';

/**
 * What lies between the nodes. Halfway along every road stands one thing from before the war that one remembers the road by (which one: lands/), and off the roads the
 * places of the wild look like what they are: a den, a ruin, a hoard, a ring of stones their singers have chalked. All of it is out of the kit.
 */
const reachOf = (kind: StructureKind, s = 1): number => { const f = FOOTPRINTS[kind]; return f.k === 'circle' ? f.r * s : f.k === 'box' || f.k === 'gate' ? hypot(f.hx, f.hz) : 4; };
/** Room round a picket (war/yards.ts). */
const PICKET_M = 18;
/** Dry, off the road, on ground that is level enough for it, and in nobody's camp. Null: not here. */
function uneven(x: number, z: number, r: number): number | null {
  if (contRoadDistance(x, z) < r + 2.5 || contSlope(x, z, 3) > 0.4) return null;
  for (const n of FRONT_NODES) if (hypot(x - n.banner.x, z - n.banner.z) < 95 + r || n.camps.some((c) => hypot(x - c.x, z - c.z) < c.r + r + 12)) return null;
  if (FRONT_WILDS.some((w) => hypot(x - w.x, z - w.z) < w.r + r + 8)) return null;
  // Halfway is where a picket sits as well: their tents stand in nobody's lap.
  if (FRONT_PLAN.pickets.some((q) => hypot(x - q.x, z - q.z) < r + PICKET_M)) return null;
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < 12; i++) { const px = x + sin(i * 0.5236) * (r + 1), pz = z + cos(i * 0.5236) * (r + 1); if (waterAt(px, pz)) return null; const h = contHeight(px, pz); if (h < lo) lo = h; if (h > hi) hi = h; }
  return hi - lo;
}
function byRoad({ a, b, kind: what, s = 1 }: WaysideDef): Structure | null {
  const kind = what as StructureKind, p = FRONT_WAYS.find((w) => w.a === a && w.b === b)!.points, r = reachOf(kind, s); let best: Structure | null = null, least = 3.2;
  for (let i = Math.round(p.length * 0.3); i < p.length * 0.72; i++) for (const side of [-1, 1]) for (const off of [r + 7, r + 12, r + 18, r + 25]) {
    const q = p[i]!, n = p[i + 1]!, l = hypot(n[0] - q[0], n[1] - q[1]) || 1, x = q[0] + ((n[1] - q[1]) / l) * off * side, z = q[1] - ((n[0] - q[0]) / l) * off * side, u = uneven(x, z, r); if (u === null) continue;
    // Halfway is best, level ground is worth a detour, and near the road one sees it whole.
    const cost = u + 0.02 * off + 2.4 * Math.abs(i / p.length - 0.5); if (cost < least) { least = cost; best = { kind, x, z, yaw: atan2(q[0] - x, q[1] - z), s, seed: hashString(`wayside ${nodeOf(FRONT_PLAN, a).seed} ${nodeOf(FRONT_PLAN, b).seed}`) }; }
  }
  return best;
}
standing('wayside', () => {
  const structures = FRONT_PLAN.lands.flatMap((l) => l.wayside).flatMap((w) => byRoad(w) ?? []);
  return { structures, clears: structures.map((q) => ({ x: q.x, z: q.z, r: reachOf(q.kind, q.s) + 5 })) };
});

/**
 * And in between, every hundred paces or so, a sign that somebody goes this way: posts, heads, a cairn, what an axle left behind. Small, a step off the road, never the same
 * twice in a row, and nowhere near a place that is fought for. [kind, along the road, away from it, yaw, scale]; yaw 0 looks at the road.
 */
type Sign = readonly (readonly [kind: StructureKind, along: number, off: number, yaw?: number, s?: number])[];
const SIGNS: readonly Sign[] = [
  [['vhar_post', 0, 0], ['bone_pile', 1.7, 0.8, 1, 0.8]], [['f_cairn', 0, 0.8], ['vhar_post', -2.2, 0.5, 0.3]], [['cart', 0, 1.4, 1.9], ['sack_heap', 2.2, 0.8], ['bone_pile', -2.4, 1.4, 0.6, 0.7]], [['vhar_post', -1.6, 0, 0.25], ['vhar_post', 1.5, 0.6, -0.2], ['vhar_hide', 0, 2.2]], [['gibbet', 0, 0.6, 0.4], ['bone_pile', 0.9, 1.4, 2, 0.8]],
  [['vhar_mast', 0, 1.6], ['vhar_post', -2.6, 0.6, 0.2]], [['log_pile', 0, 1, 0.2], ['chop_block', 1.9, 0.6]], [['vhar_fence', -2, 1, 0.1], ['vhar_fence', 2.2, 1.3, -0.12], ['haystack', 0.4, 3.2]], [['gravestone', -0.8, 1, 0.1], ['gravestone', 0.5, 1.3, -0.1], ['vhar_post', 2, 0.6, -0.3]], [['campfire', 0, 1.8], ['log_pile', 2.4, 2.2, 1.2], ['vhar_post', -2.2, 0.4]],
];
standing('waymarks', () => {
  const structures: Structure[] = [], taken: { x: number; z: number }[] = [];
  for (const w of FRONT_WAYS) {
    const name = `${nodeOf(FRONT_PLAN, w.a).seed} ${nodeOf(FRONT_PLAN, w.b).seed}`, h = hashString(`waymarks ${name}`); let run = 0, next = 60, k = h % SIGNS.length;
    for (let i = 1; i < w.points.length - 1; i++) {
      const [x0, z0] = w.points[i - 1]!, [x, z] = w.points[i]!; run += hypot(x - x0, z - z0); if (run < next) continue; const l = hypot(x - x0, z - z0) || 1, dx = (x - x0) / l, dz = (z - z0) / l;
      // Within a hundred metres of a place its own posts begin; two roads that run together share theirs.
      if (FRONT_NODES.some((n) => hypot(x - n.banner.x, z - n.banner.z) < 112) || FRONT_PLAN.pickets.some((q) => hypot(x - q.x, z - q.z) < PICKET_M + 6) || taken.some((t) => hypot(t.x - x, t.z - z) < 62)) { next = run + 12; continue; }
      const side = (h >> (k % 9)) & 1 ? 1 : -1; let laid = false;
      for (const e of [side, -side]) { if (laid) break; for (const off of [4.4, 5.6, 7, 8.6]) {
        const nx = dz * e, nz = -dx * e, facing = atan2(-nx, -nz), all = SIGNS[k % SIGNS.length]!.map(([kind, a, o, yaw = 0, s = 1], j): Structure => ({ kind, x: x + dx * a + nx * (off + o), z: z + dz * a + nz * (off + o), yaw: facing + yaw, s, seed: hashString(`${name} ${k} ${j}`) }));
        if (all.some((q) => contRoadDistance(q.x, q.z) < 1.6 + (q.kind === 'cart' || q.kind === 'log_pile' ? 0.9 : 0) || contSlope(q.x, q.z, 2) > 0.42 || waterAt(q.x, q.z) !== null) || FRONT_NODES.some((n) => n.camps.some((c) => hypot(x - c.x, z - c.z) < c.r + 16)) || FRONT_WILDS.some((q) => hypot(x - q.x, z - q.z) < q.r + 12) || HALLS.some(({ at }) => hypot(x - at.x, z - at.z) < 45)) continue;
        structures.push(...all); taken.push({ x, z }); laid = true; break;
      } }
      k += laid ? 1 + (h % 3) : 0; next = run + (laid ? 95 + (h >> (k % 11)) % 40 : 14);
    }
  }
  return { structures: structures.map(takenDown), clears: structures.map((q) => ({ x: q.x, z: q.z, r: 1.8 })) };
});
/** Round the portal nobody of ours leaves their posts standing: sawn off, and our banner where their mast was. In the same spots, for the outposts have been laid round them (outposts/sites.ts). */
const OVER: Readonly<Partial<Record<StructureKind, StructureKind>>> = { vhar_post: 'field_stumps', vhar_mast: 'ours_banner', vhar_fence: 'cord_wood', vhar_hide: 'tool_rack' };
const takenDown = (q: Structure): Structure => (FRONT_ON && OVER[q.kind] && hypot(q.x - FRONT_HOME.x, q.z - FRONT_HOME.z) < BEGIN.quiet ? { ...q, kind: OVER[q.kind]! } : q);

/** [kind, right, before, yaw, scale], metres from the middle of the place. */
type Piece = readonly [kind: StructureKind, x: number, z: number, yaw?: number, s?: number];
const DEN: readonly Piece[] = [['f_ribs', -7, 4, 0.7, 1.5], ['f_ribs', 6, 7, 2.2, 1.2], ['bone_pile', -3, -5, 0, 1.3], ['bone_pile', 4, -2, 1.4], ['bone_pile', -10, -3, 2.6], ['bone_pile', 9.5, -5, 0.6], ['f_nest', 0.5, -9.5, 0, 1.8], ['f_nest', 4.6, -10.4, 1, 1.3], ['f_bones', 1, 3], ['f_bones', -5, 10, 1], ['rubble', -11, 8, 0.4], ['rubble', 11, 2, 2]];
const RUIN: readonly Piece[] = [
  ['broken_tower', -13, -11, 0.4], ['obelisk', 11.5, 11, 0.1], ['altar_stone', 0, -7, 0, 1.3], ['tomb_guardian', -5, -8.5, 0.12], ['tomb_guardian', 5, -8.2, -0.16],
  ['tomb_column', -6.5, 2.2], ['tomb_column', 6.6, 2], ['tomb_column', -6.6, 8.6], ['rubble', 6.4, 8.4, 0.7], ['tomb_column', -6.4, 14.6], ['rubble', 6.8, 14.4, 2],
  ['tomb_wall', -3.2, -13.6, 0.03], ['tomb_wall', 3.1, -13.8, -0.04], ['ruin_wall', 13, -6.4, 1.62], ['ruin_wall', 13.4, -1, 1.5], ['gravestone', -14.5, 5, 0.9], ['gravestone', -13.8, 8, 1.2],
];
/** What stands there is a way up (incidents/hoard.ts). */
const HOARD: readonly Piece[] = [];
/** The rock is there already; what is in front of its mouth says that something goes in and out (wild/ has the way in). */
const MOUTH: readonly Piece[] = [['rubble', -5.4, 2.2, 0.4], ['rubble', 5.8, 1.4, 2.1], ['bone_pile', 3.6, 5.6, 0.8, 0.8], ['f_cairn', -4.6, 7.4]];
/** Where a war gate can be raised (incidents/gate.ts): they keep to the edge, for whatever comes to stand in the middle. */
const SUNG: readonly Piece[] = [['ear_stone', -6.2, -10.4, 0.7, 0.9], ['ear_stone', 6.6, -10.2, -0.8, 0.8], ['vhar_post', -12.4, 6.2, 1.8], ['vhar_post', 12.8, 2.6, -1.4]];
const LOOK: Readonly<Record<(typeof FRONT_WILDS)[number]['kind'], readonly Piece[]>> = { den: DEN, ruin: RUIN, cache: HOARD, rift: SUNG, cave: MOUTH };
standing('wilds', () => ({
  structures: FRONT_WILDS.flatMap((w) => { const c = cos(w.yaw), s = sin(w.yaw); return LOOK[w.kind].map(([kind, x, z, yaw = 0, size = 1], i): Structure => ({ kind, x: w.x + x * c + z * s, z: w.z - x * s + z * c, yaw: w.yaw + yaw, s: size, seed: hashString(`${w.id} ${i}`) })); }),
  clears: FRONT_WILDS.map((w) => ({ x: w.x, z: w.z, r: w.r })),
}));
