import { atan2, cos, hypot, sin, sq } from '../exact.ts';
import { CELL_M, type RegionId } from '../continent/api.ts';
import { contHeight, waterAt } from '../continent/index.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../frontier/layout.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { contRoadDistance } from '../continent/index.ts';
import { clearOf } from '../sense/clear.ts';
import { PART_OF } from '../sense/roads.ts';
import { sizeOf } from './boxes.ts';
import { dry, type Spot } from './ground.ts';
import { homesOf, type Ground } from './grounds.ts';
import { HEARTS } from './hearts.ts';
import { cellKey, type Heart, type RegionPlan } from './plan.ts';
import { COAST_WONDERS } from './wonders/coast.ts';
import { DOWNS_WONDERS } from './wonders/downs.ts';
import { FENS_WONDERS } from './wonders/fens.ts';
import { MARCH_WONDERS } from './wonders/march.ts';
import { REACH_WONDERS } from './wonders/reach.ts';
import { GLOAM_WONDERS } from './wonders/gloam.ts';
import type { Wonder } from './wonders/kit.ts';
import { RIFT_WONDERS } from './wonders/rift.ts';
import { WONDER_KINDS, type WonderStructureKind } from './wonders/kinds.ts';
import { LIMBS } from './wonders/limbs.ts';
import { WYRM_WONDERS } from './wonders/wyrm.ts';
import { CROWN_WONDERS } from './wonders/crown.ts';
import { CINDER_WONDERS } from './wonders/cinder.ts';
import { PALE_WONDERS } from './wonders/pale.ts';
import { FROST_WONDERS } from './wonders/frost.ts';
import { DUNES_WONDERS } from './wonders/dunes.ts';
import { JADE_WONDERS } from './wonders/jade.ts';
import { VELDT_WONDERS } from './wonders/veldt.ts';
import { WOODS_WONDERS } from './wonders/woods.ts';

/**
 * One large thing for every place that has a heart, so that one knows from the road where one is: a hedge higher than a
 * rider, a tor, a yard full of ships. One file for each country in wonders/. The plan as it is baked says where the middle of a place lies and which way it faces; what
 * stands here is laid over it when the land is there, on both sides alike. Nothing is drawn by lot that would have to be told.
 */
export const WONDERS_BY_HEART: Readonly<Record<string, Wonder>> = { ...DOWNS_WONDERS, ...COAST_WONDERS, ...REACH_WONDERS, ...MARCH_WONDERS, ...VELDT_WONDERS, ...JADE_WONDERS, ...DUNES_WONDERS, ...FROST_WONDERS, ...PALE_WONDERS, ...CINDER_WONDERS, ...CROWN_WONDERS, ...WYRM_WONDERS, ...RIFT_WONDERS, ...FENS_WONDERS, ...WOODS_WONDERS, ...GLOAM_WONDERS };

const heartOf = (plan: Pick<RegionPlan, 'book'>, h: Heart): string | undefined => plan.book.draft.areas[h.area.slice(h.area.indexOf(':') + 1)]?.heart;
/** Where the middle of it lies: the plan only knows the spot where there is something to do. */
function middleOf(h: Heart, name: string): { at(right: number, before: number): Spot; yaw: number } {
  const [r, b] = (HEARTS as Record<string, { spot?: readonly [number, number] }>)[name]?.spot ?? [0, 0], c = cos(h.yaw), s = sin(h.yaw), x = h.x - r * c - b * s, z = h.z + r * s - b * c;
  return { yaw: h.yaw, at: (right, before) => ({ x: x + right * c + before * s, z: z - right * s + before * c }) };
}
/** Whether all of it would stand on dry ground, with its middle there. For whoever looks for the site. */
export const wouldBeDry = (name: string, area: string, at: (right: number, before: number) => Spot): boolean => (WONDERS_BY_HEART[name]?.pieces(mulberry32(hashString(`${area} wonder`))) ?? []).every(([, right, before]) => { const p = at(right, before); return dry(p.x, p.z); });
/** Whether none of it would stand in a road: a middle that is no piece of road itself lies beside one. */
export const wouldBeClear = (name: string, area: string, at: (right: number, before: number) => Spot): boolean => (WONDERS_BY_HEART[name]?.pieces(mulberry32(hashString(`${area} wonder`))) ?? []).every(([kind, right, before, , s = 1]) => { const p = at(right, before); return PART_OF.test(kind) || clearOf(kind, s, contRoadDistance(p.x, p.z)); });
/** Whether one sees from the gate what the place is known for: the upper half of it over the ground between. For the same. */
export function wouldBeSeen(name: string, area: string, at: (right: number, before: number) => Spot, gate: readonly [number, number]): boolean {
  const w = WONDERS_BY_HEART[name]?.pieces(mulberry32(hashString(`${area} wonder`)))[0]; if (!w) return true;
  const [kind, right, before, , s = 1] = w, f = FOOTPRINTS[kind], tall = f.k === 'none' ? 9 * s : Math.max(4, f.h * (f.k === 'circle' ? s : 1)), a = at(gate[0], gate[1]), b = at(right, before), eye = contHeight(a.x, a.z) + 1.9, top = contHeight(b.x, b.z) + tall * 0.5, n = Math.max(2, Math.round(hypot(b.x - a.x, b.z - a.z) / 3));
  for (let i = 1; i < n - 1; i++) { const t = i / n; if (contHeight(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) > eye + (top - eye) * t) return false; }
  return true;
}
/** One more whenever the rules change by which a middle with a large thing finds its spot (filling.ts). */
const SEAT_RULE = 3;
/** What the middles of a country are laid from, for the key of its plan: whoever changes a layout, or how large a thing is, has to lay the plan anew, and is told so. */
export const middlesKey = (book: RegionPlan['book']): unknown[] => { const l = Object.values(book.draft.areas).flatMap((a) => (a.heart && (HEARTS as Record<string, Ground>)[a.heart]?.seat ? [a.heart] : [])); return l.length === 0 ? [] : [[SEAT_RULE, ...l.map((name) => { const { pieces, trees, ...rest } = (HEARTS as Record<string, Ground>)[name]!, w = WONDERS_BY_HEART[name]?.pieces(mulberry32(1)) ?? []; return [name, rest, pieces(mulberry32(1), homesOf('skerrow')), trees?.(mulberry32(1)) ?? 0, w, w.map(([kind]) => WONDER_KINDS[kind as WonderStructureKind]?.foot ?? 0)]; })]]; };
/** Every one of them with its pieces as they stand on the land, for tests and for tools. */
export function wondersOf(plan: Pick<RegionPlan, 'book' | 'hearts'>): { area: string; name: string; middle: Spot; yaw: number; pieces: Structure[] }[] {
  return plan.hearts.flatMap((h) => {
    const name = heartOf(plan, h), w = name && WONDERS_BY_HEART[name]; if (!name || !w) return [];
    const m = middleOf(h, name), rng = mulberry32(hashString(`${h.area} wonder`));
    const pieces = w.pieces(rng).map(([kind, right, before, turn = 0, s = 1, look], i): Structure => ({ kind, ...m.at(right, before), yaw: h.yaw + turn, s, seed: look === undefined ? hashString(`${h.area} ${i}`) % 4096 : look + 60 }));
    return [{ area: h.area, name, middle: m.at(0, 0), yaw: h.yaw, pieces: pieces.flatMap((p) => [p, ...limbsOf(p)]) }];
  });
}
/** Its elbows and heels, which one runs into although its footprint knows nothing of them. */
export function limbsOf(p: Structure): Structure[] {
  const c = cos(p.yaw), s = sin(p.yaw);
  return ((LIMBS as Partial<Record<StructureKind, readonly (readonly [number, number, number])[]>>)[p.kind] ?? []).map(([right, before, r]): Structure => ({ kind: 'limb', x: p.x + (right * c + before * s) * p.s, z: p.z + (before * c - right * s) * p.s, yaw: 0, s: r * p.s, seed: 0 }));
}

/** The way up to each of them, from its gate outwards: where that begins, and which way it looks. One sees the place from there, and nothing else may stand in between. */
export const avenuesOf = (plan: Pick<RegionPlan, 'book' | 'hearts'>): (Spot & { yaw: number; area: string })[] => plan.hearts.flatMap((h) => { const name = heartOf(plan, h); if (!name) return []; const m = middleOf(h, name), g = (HEARTS as Record<string, { gates?: readonly (readonly [number, number])[] }>)[name]?.gates?.[0] ?? [0, 20], out = atan2(g[0], g[1]); return [{ ...m.at(g[0], g[1]), yaw: h.yaw + out, area: h.area }]; });

/** What one walks on there, for whoever paints the ground. */
export const wonderFloors = (plan: RegionPlan): { x: number; z: number; r: number; grade: number }[] => plan.hearts.flatMap((h) => { const name = heartOf(plan, h), floor = name && WONDERS_BY_HEART[name]?.floor; if (!name || !floor) return []; const m = middleOf(h, name); return floor.map(([right, before, r, grade]) => ({ ...m.at(right, before), r, grade })); });

/** What the plan has put round the middle of such a place, as it stands there in the end: some of it is something else, and some of it is gone. */
function dressed(list: readonly Structure[], name: string, middle: Spot, yaw: number): Structure[] {
  const { as, gone } = WONDERS_BY_HEART[name]!, c = cos(yaw), s = sin(yaw), near = (o: Structure): { right: number; before: number; d: number } => { const x = o.x - middle.x, z = o.z - middle.z; return { right: x * c - z * s, before: x * s + z * c, d: hypot(x, z) }; };
  if (as) for (const o of list) { const to = as[o.kind]; if (to && near(o).d < (to[2] ?? 60)) { o.kind = to[0]; if (to[1] !== undefined) o.s = to[1]; } }
  return gone ? list.filter((o) => { const n = near(o); return !gone.some(([x, z, r, kinds]) => kinds.includes(o.kind) && sq(n.right - x) + sq(n.before - z) < r * r); }) : [...list];
}
/** The same for whoever has to know it while the country is still being laid out (sense.ts). */
export const asTheyWillStand = (plan: RegionPlan): Structure[] => wondersOf(plan).reduce<Structure[]>((l, w) => dressed(l, w.name, w.middle, w.yaw), [...plan.structures]);

/**
 * What a country is known by from far off, if that is not the middle of a place: a ship at anchor. It lies by a place and goes along with it when the
 * land moves: so many metres east and south of its middle, and from there the deepest water near by, lengthwise.
 */
interface Afar { kind: StructureKind; by: string; east: number; south: number; within: number; /** Half of its length. */ half: number }
const AFAR: Readonly<Partial<Record<RegionId, Afar>>> = { skerrow: { kind: 'charlotte', by: 'needles', east: -100, south: 40, within: 170, half: 20 } };
export function afarOf(plan: Pick<RegionPlan, 'book' | 'places'>): Structure | null {
  const id = plan.book.id, a = AFAR[id], p = a && plan.places.get(`${id}:${a.by}`); if (!a || !p) return null;
  const deep = (x: number, z: number): number => waterAt(x, z)?.depth ?? -1; let best = 0, at: { x: number; z: number; yaw: number } | null = null;
  for (let i = -a.within; i <= a.within; i += 14) for (let k = -a.within; k <= a.within; k += 14) {
    const x = p.outline.x + a.east + i, z = p.outline.z + a.south + k, far = hypot(i, k); if (far > a.within || deep(x, z) < 2.5) continue;
    for (let q = 0; q < 6; q++) { const yaw = (q * Math.PI) / 6, s = sin(yaw), c = cos(yaw); let least = 9; for (const u of [-1, -0.6, -0.3, 0.3, 0.6, 1, 1.4]) for (const v of [-6, 6]) least = Math.min(least, deep(x + s * u * a.half + c * v, z + c * u * a.half - s * v)); const good = least - far * 0.012; if (least > 2 && good > best) { best = good; at = { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, yaw }; } }
  }
  return at && { kind: a.kind, ...at, s: 1, seed: 0 };
}

const byCell = new Map<number, Structure[]>(), settled = new WeakSet<RegionPlan>();
/** Once the plans are there, and before anybody asks for a cell. */
export function openWonders(plans: readonly RegionPlan[]): void {
  byCell.clear();
  const put = (p: Structure): void => { const k = cellKey(Math.floor(p.x / CELL_M), Math.floor(p.z / CELL_M)), l = byCell.get(k); if (l) l.push(p); else byCell.set(k, [p]); };
  for (const plan of plans) {
    const far = afarOf(plan); if (far) put(far);
    for (const { name, middle, yaw, pieces } of wondersOf(plan)) {
      pieces.forEach(put);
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
