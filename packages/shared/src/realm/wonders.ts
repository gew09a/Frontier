import { CELL_M } from '../continent/api.ts';
import type { Structure, StructureKind } from '../frontier/layout.ts';
import { hashString, mulberry32, type Rng } from '../rng.ts';
import { sizeOf } from './boxes.ts';
import type { Spot } from './ground.ts';
import { HEARTS, type HeartName } from './hearts.ts';
import { cellKey, type Heart, type RegionPlan } from './plan.ts';

/**
 * One large thing for every place in Hollowdown, so that one knows from the road where one is: a hedge higher than a rider,
 * a tor, a yard full of ships. The plan as it is baked says where the middle of a place lies and which way it faces; what
 * stands here is laid over it when the land is there, on both sides alike. Nothing is drawn by lot that would have to be told.
 */
type Piece = readonly [kind: StructureKind, right: number, before: number, turn?: number, s?: number, look?: number];
interface Wonder {
  /** What the plan has put there becomes something else, at the same spot: [kind, size, how far from the middle that holds]. */
  as?: Readonly<Partial<Record<StructureKind, readonly [StructureKind, number?, number?]>>>;
  /** What the plan has put there goes: circles round [right, before, metres], and of which kinds. */
  gone?: readonly (readonly [right: number, before: number, r: number, kinds: readonly StructureKind[]])[];
  pieces(r: Rng): readonly Piece[];
}
const E = Math.PI / 2, W = -Math.PI / 2, N = Math.PI, both = (f: (s: -1 | 1) => readonly Piece[]): Piece[] => [...f(-1), ...f(1)];

const WONDERS: Readonly<Partial<Record<HeartName, Wonder>>> = {
  hedge_maze: { as: { hedge: ['high_hedge', 1, 36] }, pieces: () => [['hedge_arch', 0, 24.5], ['hedge_arch', 14, -24.5, N], ...both((s) => [['topiary', s * 6.3, 32, s * -0.5, 1, s < 0 ? 0 : 2], ['topiary', s * 7.8, 37.4, s * 0.4, 1, 1], ['topiary', s * 8, 43, s * -0.3, 1, s < 0 ? 2 : 0], ['high_hedge', s * 30.6, 26.5, s * 0.5, 1, 2], ['high_hedge', s * 32.4, -20, E, 1, 2]])] },
  star_fold: { pieces: () => [['horn_arch', -2.55, 11.2, -0.224], ['stone_shepherd', -5.6, -4.6, 0.5, 1.35, 1], ...[0.1, 1.25, 2.5, 3.77, 5.03].map((a, i): Piece => ['straw_ewe', Math.sin(a) * 21, Math.cos(a) * 21, a + 0.4, 1.1, i]), ['hay_cover', 29, 21, 0.6, 1, 0], ['hung_flock', 7.4, 4.2, 0.9]] },
  offerings: { pieces: () => [['horn_arch', 0, 14.4], ...both((s) => [19, 24.5, 30].map((z, i): Piece => ['straw_ewe', s * (5.3 + i * 0.3), z, s * 0.25 + (s < 0 ? 0 : N), 1.05, i + (s < 0 ? 1 : 0)])), ...both((s) => [['old_stone', s * 6.4, -9.4, 0.3 * s, 1.3, s + 1], ['old_stone', s * 9.6, -5.2, 0.8 * s, 1, s + 2]])] },
  nine_stones: { pieces: () => [...Array.from({ length: 9 }, (_, i): Piece => { const a = 0.12 + (i / 9) * Math.PI * 2, d = 15.2 + (i % 3) * 0.7; return ['aunt_stone', Math.sin(a) * d, Math.cos(a) * d * 0.9, a + Math.PI + (i % 2 ? 0.2 : -0.15), 1.24, i]; }), ['horn_arch', 0, 31]] },
  great_tor: { gone: [[0, -2, 24, ['cliff']]], pieces: () => [['tor_stack', 0, -4, 0.2, 1.5, 0], ['tor_stack', -15.5, -7, 1.4, 1.1, 1], ['tor_stack', 19, -13, -0.8, 1.1, 1], ['tor_stack', 22, 5, 2.2, 0.62, 0], ['tor_stack', -23, 5, 0.3, 0.55, 1], ['ogre_table', -7, 20.5, 0.35], ['skull_gate', 0, 36]] },
  three_mills: { pieces: () => [['mill_wheel', -28, 13, E], ['mill_wheel', 0, 13, E], ['mill_wheel', 28, 13, W], ['harvest_wagon', 11, -14, 0.5], ['coal_sacks', -20.8, -0.6, 0.3], ['coal_sacks', 8.1, -1.6, 1.2], ['stone_sled', -9, -9, 0.7]] },
  basket_yard: { as: { net_rack: ['osier_rack', 1, 40] }, pieces: () => [['basket_heap', 2, -12.6, 0.4, 2.7, 1], ['basket_heap', -8.8, 8.8, 0.8, 1, 0], ['basket_heap', 7.8, 8.4, 2, 1, 2], ['basket_heap', -5.6, -4.6, 1.1, 1.2, 2], ['basket_heap', 10.8, 1.6, 0.2, 1.1, 0], ['osier_rack', -9.6, -4.6, 0.6, 1, 1], ['osier_rack', 19.6, -3.4, -0.5, 1, 0], ...both((s) => [['osier_rack', s * 5.4, 25.6, E, 1, s + 1], ['basket_heap', s * 4.8, 30.2, s, 1.35, s + 1]])] },
  great_gallows: { gone: [[0, -9, 2, ['gibbet']]], pieces: () => [['triple_tree', 0, -9.2, N], ['rubble', 0, -14.75, 0.4, 0.9], ...both((s) => [['wheel_post', s * 12.6, 8, s, 1, 0], ['wheel_post', s * 10.6, 24, s * 2, 1.15, 1], ['wheel_post', s * 8.4, 37, s * 3, 1, 0], ['iron_fence', s * 7.6, -12.4, 0.1 * s], ['iron_fence', s * 11.8, -12, -0.08 * s]])] },
  barge_yard: { as: { rowboat: ['barge', 1, 60], crane: ['tread_crane', 1] }, pieces: () => [['barge', -51, -7, 1.2, 1, 1], ['tread_crane', 24, 2.6, 0.3], ['boardwalk', -20, 8, 0], ['boardwalk', 9, 8.4, 0], ['drying_sail', -6, -8.4, 0.4], ['drying_sail', 16, -8, 1.1], ['ferry_post', -4, -30]] },
  potters_field: { pieces: () => [['penny_hand', 0, 1.4, 0, 1.25], ...both((s) => [['grave_light', s * 5, -9.4, s], ['grave_light', s * 5, 16, s], ['old_stone', s * 7.4, 42.6, s, 1.1, s + 1], ['grave_light', s * 24, -12, s]])] },
  dry_quay: { as: { rowboat: ['barge', 1, 60], crane: ['tread_crane', 1] }, pieces: () => [['tread_crane', -40, -13, 0.1], ['lake_gate', -53, -14, E], ['drying_sail', 9, -16.6, 0.5], ['drying_sail', -22, -16, 1.2], ['chest_stack', 24, -17.4, 0.1]] },
  great_abbey: { pieces: () => [...both((s) => [['angel_statue', s * 5.4, 34, s * -0.5, 1.5, s + 1], ['grave_light', s * 3.6, 39.5, 0, 1]]), ['stone_sled', -20, 18.4, 0.8], ['scaffold', 10.8, -3, E]] },
  great_farm: { gone: [[-30, 10, 3, ['haystack']], [30, 3, 3, ['haystack']]], pieces: () => [['harvest_wagon', 5.6, 13.6, 0.35], ['hay_cover', 31.4, 3.6, 0.1, 1, 0], ['hay_cover', -29.4, -17, 0, 1, 1], ['hay_cover', -30.4, 9.4, 0.05, 1, 0], ['stone_shepherd', 0, 24.6, 0, 0.8, 2]] },
  show_ring: { gone: [[-17.6, 0, 9, ['bench']], [17.6, 0, 9, ['bench']]], pieces: () => [...both((s) => [-3.75, 3.75].map((z): Piece => ['grand_stand', s * 18, z, s < 0 ? E : W, 0.7])), ['rosette_post', 0, -21, 0, 1.5, 0], ['rosette_post', -6.4, -20.4, 0.2, 1.15, 1], ['rosette_post', 6.4, -20.4, -0.2, 1.15, 2], ...both((s) => [['rosette_post', s * 8.6, 50.4, 0, 1.1, s + 1], ['topiary', s * 6.8, 17.6, s * -0.6, 1, 0]]), ['harvest_wagon', -30, 4, 0.2]] },
};

/** Where the middle of it lies: the plan only knows the spot where there is something to do. */
function middleOf(h: Heart, name: HeartName): { at(right: number, before: number): Spot; yaw: number } {
  const [r, b] = (HEARTS[name] as { spot?: readonly [number, number] }).spot ?? [0, 0], c = Math.cos(h.yaw), s = Math.sin(h.yaw), x = h.x - r * c - b * s, z = h.z + r * s - b * c;
  return { yaw: h.yaw, at: (right, before) => ({ x: x + right * c + before * s, z: z - right * s + before * c }) };
}
/** Every one of them with its pieces as they stand on the land, for tests and for tools. */
export function wondersOf(plan: RegionPlan): { area: string; name: HeartName; middle: Spot; yaw: number; pieces: Structure[] }[] {
  return plan.hearts.flatMap((h) => {
    const name = plan.book.draft.areas[h.area.slice(h.area.indexOf(':') + 1)]?.heart, w = name && WONDERS[name]; if (!name || !w) return [];
    const m = middleOf(h, name), rng = mulberry32(hashString(`${h.area} wonder`));
    return [{ area: h.area, name, middle: m.at(0, 0), yaw: h.yaw, pieces: w.pieces(rng).map(([kind, right, before, turn = 0, s = 1, look], i): Structure => ({ kind, ...m.at(right, before), yaw: h.yaw + turn, s, seed: look === undefined ? hashString(`${h.area} ${i}`) % 4096 : look + 60 })) }];
  });
}

const byCell = new Map<number, Structure[]>(), settled = new WeakSet<RegionPlan>();
/** Once the plans are there, and before anybody asks for a cell. */
export function openWonders(plans: readonly RegionPlan[]): void {
  byCell.clear();
  for (const plan of plans) {
    for (const { name, middle, yaw, pieces } of wondersOf(plan)) {
      for (const p of pieces) { const k = cellKey(Math.floor(p.x / CELL_M), Math.floor(p.z / CELL_M)), l = byCell.get(k); if (l) l.push(p); else byCell.set(k, [p]); }
      if (settled.has(plan)) continue;
      const { as, gone } = WONDERS[name]!, c = Math.cos(yaw), s = Math.sin(yaw), list = plan.structures as Structure[], near = (o: Structure): { right: number; before: number; d: number } => { const x = o.x - middle.x, z = o.z - middle.z; return { right: x * c - z * s, before: x * s + z * c, d: Math.hypot(x, z) }; };
      if (as) for (const o of list) { const to = as[o.kind]; if (to && near(o).d < (to[2] ?? 60)) { o.kind = to[0]; o.s = to[1] ?? 1; } }
      if (gone) { const left = list.filter((o) => { const n = near(o); return !gone.some(([x, z, r, kinds]) => kinds.includes(o.kind) && (n.right - x) ** 2 + (n.before - z) ** 2 < r * r); }); list.splice(0, list.length, ...left); }
    }
    settled.add(plan);
  }
}
export const wonderPieces = (cx: number, cz: number): readonly Structure[] => byCell.get(cellKey(cx, cz)) ?? NONE;
const NONE: readonly Structure[] = [];
/** How far round a piece nothing grows: a tree does not come up through a ship. */
export const roomRound = (s: Structure): number => { const f = sizeOf(s.kind, s.s); return Math.max(2.4, Math.hypot(f.hx, f.hz) + 0.8); };
/** Trees and bushes that keep clear of what stands here, also when its middle lies in the next cell. */
export function clearOfWonders<T extends { x: number; z: number; r?: number }>(list: readonly T[], cx: number, cz: number): readonly T[] {
  if (byCell.size === 0) return list;
  const near: Structure[] = []; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) near.push(...wonderPieces(cx + i, cz + k));
  return near.length === 0 ? list : list.filter((t) => !near.some((s) => (s.x - t.x) ** 2 + (s.z - t.z) ** 2 < (roomRound(s) + (t.r ?? 0)) ** 2));
}
