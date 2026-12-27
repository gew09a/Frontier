import { atan2, cos, hypot, sin, sq } from '../exact.ts';
import { CELL_M } from '../continent/api.ts';
import type { Structure } from '../frontier/layout.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { sizeOf } from './boxes.ts';
import { dry, type Spot } from './ground.ts';
import { HEARTS } from './hearts.ts';
import { cellKey, type Heart, type RegionPlan } from './plan.ts';
import { DOWNS_WONDERS } from './wonders/downs.ts';
import { FENS_WONDERS } from './wonders/fens.ts';
import { GLOAM_WONDERS } from './wonders/gloam.ts';
import { WONDER_KINDS, type WonderKind } from './wonders/kinds.ts';
import type { Wonder } from './wonders/kit.ts';
import { WOODS_WONDERS } from './wonders/woods.ts';

/**
 * One large thing for every place that has a heart, so that one knows from the road where one is: a hedge higher than a
 * rider, a tor, a yard full of ships. One file for each country in wonders/. The plan as it is baked says where the middle of a place lies and which way it faces; what
 * stands here is laid over it when the land is there, on both sides alike. Nothing is drawn by lot that would have to be told.
 */
const WONDERS: Readonly<Record<string, Wonder>> = { ...DOWNS_WONDERS, ...FENS_WONDERS, ...WOODS_WONDERS, ...GLOAM_WONDERS };

const heartOf = (plan: Pick<RegionPlan, 'book'>, h: Heart): string | undefined => plan.book.draft.areas[h.area.slice(h.area.indexOf(':') + 1)]?.heart;
/** Where the middle of it lies: the plan only knows the spot where there is something to do. */
function middleOf(h: Heart, name: string): { at(right: number, before: number): Spot; yaw: number } {
  const [r, b] = (HEARTS as Record<string, { spot?: readonly [number, number] }>)[name]?.spot ?? [0, 0], c = cos(h.yaw), s = sin(h.yaw), x = h.x - r * c - b * s, z = h.z + r * s - b * c;
  return { yaw: h.yaw, at: (right, before) => ({ x: x + right * c + before * s, z: z - right * s + before * c }) };
}
/** Whether all of it would stand on dry ground, with its middle there. For whoever looks for the site. */
export const wouldBeDry = (name: string, area: string, at: (right: number, before: number) => Spot): boolean => (WONDERS[name]?.pieces(mulberry32(hashString(`${area} wonder`))) ?? []).every(([, right, before]) => { const p = at(right, before); return dry(p.x, p.z); });
/** What of it is large and has a line of its own (wonders/kinds.ts): where that would stand, and how far round its middle it reaches. The ground is looked for with it in mind, and nothing else is put there. */
export const seatsOf = (name: string, area: string, at: (right: number, before: number) => Spot): (Spot & { r: number; kind: Structure['kind'] })[] => (WONDERS[name]?.pieces(mulberry32(hashString(`${area} wonder`))) ?? []).flatMap(([kind, right, before, , s = 1]) => { const own = (WONDER_KINDS as Readonly<Record<string, WonderKind>>)[kind]; if (!own) return []; const f = sizeOf(kind, s); return [{ ...at(right, before), r: hypot(f.hx, f.hz) * (own.foot.k === 'circle' ? 0.71 : 1), kind }]; });
/** Every one of them with its pieces as they stand on the land, for tests and for tools. */
export function wondersOf(plan: Pick<RegionPlan, 'book' | 'hearts'>): { area: string; name: string; middle: Spot; yaw: number; pieces: Structure[] }[] {
  return plan.hearts.flatMap((h) => {
    const name = heartOf(plan, h), w = name && WONDERS[name]; if (!name || !w) return [];
    const m = middleOf(h, name), rng = mulberry32(hashString(`${h.area} wonder`));
    return [{ area: h.area, name, middle: m.at(0, 0), yaw: h.yaw, pieces: w.pieces(rng).map(([kind, right, before, turn = 0, s = 1, look], i): Structure => ({ kind, ...m.at(right, before), yaw: h.yaw + turn, s, seed: look === undefined ? hashString(`${h.area} ${i}`) % 4096 : look + 60 })) }];
  });
}

/** The way up to each of them, from its gate outwards: where that begins, and which way it looks. One sees the place from there, and nothing else may stand in between. */
export const avenuesOf = (plan: Pick<RegionPlan, 'book' | 'hearts'>): (Spot & { yaw: number; area: string })[] => plan.hearts.flatMap((h) => { const name = heartOf(plan, h); if (!name) return []; const m = middleOf(h, name), g = (HEARTS as Record<string, { gates?: readonly (readonly [number, number])[] }>)[name]?.gates?.[0] ?? [0, 20], out = atan2(g[0], g[1]); return [{ ...m.at(g[0], g[1]), yaw: h.yaw + out, area: h.area }]; });

/** What one walks on there, for whoever paints the ground. */
export const wonderFloors = (plan: RegionPlan): { x: number; z: number; r: number; grade: number }[] => plan.hearts.flatMap((h) => { const name = heartOf(plan, h), floor = name && WONDERS[name]?.floor; if (!name || !floor) return []; const m = middleOf(h, name); return floor.map(([right, before, r, grade]) => ({ ...m.at(right, before), r, grade })); });

/** What the plan has put round the middle of such a place, as it stands there in the end: some of it is something else, and some of it is gone. */
function dressed(list: readonly Structure[], name: string, middle: Spot, yaw: number): Structure[] {
  const { as, gone } = WONDERS[name]!, c = cos(yaw), s = sin(yaw), near = (o: Structure): { right: number; before: number; d: number } => { const x = o.x - middle.x, z = o.z - middle.z; return { right: x * c - z * s, before: x * s + z * c, d: hypot(x, z) }; };
  if (as) for (const o of list) { const to = as[o.kind]; if (to && near(o).d < (to[2] ?? 60)) { o.kind = to[0]; if (to[1] !== undefined) o.s = to[1]; } }
  return gone ? list.filter((o) => { const n = near(o); return !gone.some(([x, z, r, kinds]) => kinds.includes(o.kind) && sq(n.right - x) + sq(n.before - z) < r * r); }) : [...list];
}
/** The same for whoever has to know it while the country is still being laid out (sense.ts). */
export const asTheyWillStand = (plan: RegionPlan): Structure[] => wondersOf(plan).reduce<Structure[]>((l, w) => dressed(l, w.name, w.middle, w.yaw), [...plan.structures]);

const byCell = new Map<number, Structure[]>(), settled = new WeakSet<RegionPlan>();
/** Once the plans are there, and before anybody asks for a cell. */
export function openWonders(plans: readonly RegionPlan[]): void {
  byCell.clear();
  for (const plan of plans) {
    for (const { name, middle, yaw, pieces } of wondersOf(plan)) {
      for (const p of pieces) { const k = cellKey(Math.floor(p.x / CELL_M), Math.floor(p.z / CELL_M)), l = byCell.get(k); if (l) l.push(p); else byCell.set(k, [p]); }
      if (settled.has(plan)) continue;
      const list = plan.structures as Structure[], left = dressed(list, name, middle, yaw); list.splice(0, list.length, ...left);
    }
    settled.add(plan);
  }
}
export const wonderPieces = (cx: number, cz: number): readonly Structure[] => byCell.get(cellKey(cx, cz)) ?? NONE;
const NONE: readonly Structure[] = [];
/** How far round a piece nothing grows: a tree does not come up through a ship. */
export const roomRound = (s: Structure): number => { const f = sizeOf(s.kind, s.s); return Math.max(2.4, hypot(f.hx, f.hz) + 0.8); };
/** Trees and bushes that keep clear of what stands here, also when its middle lies in the next cell. */
export function clearOfWonders<T extends { x: number; z: number; r?: number }>(list: readonly T[], cx: number, cz: number): readonly T[] {
  if (byCell.size === 0) return list;
  const near: Structure[] = []; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) near.push(...wonderPieces(cx + i, cz + k));
  return near.length === 0 ? list : list.filter((t) => !near.some((s) => sq(s.x - t.x) + sq(s.z - t.z) < sq(roomRound(s) + (t.r ?? 0))));
}
