import { FOOTPRINTS, structureColliders } from '../frontier/layout.ts';
import type { Collider } from '../world.ts';
import type { BuildingId } from './buildings.ts';
import { cultureOf, type Culture } from './cultures.ts';
import type { Deck } from './decks.ts';
import { floorsOf, opensHere, roomBehind, wallsOf } from './open.ts';
import { civicHouse, common, homestead, worksite } from './houses.ts';
import { Layer, inLot, type Door, type Placed } from './layer.ts';
import { bridge, farmland, lamps, wall, waterfront, type Post } from './outworks.ts';
import type { Pt } from './plan/ground.ts';
import { keepsMark, planOf, planWithin, type Street, type TownPlan } from './plan/plan.ts';
import { lengthOf, pointOn } from './plan/streets.ts';
import type { Stage } from './stages.ts';
import type { SettlementState, WorksState } from './types.ts';

/**
 * What stands in a settlement, piece by piece: a pure function of its plan, its stage and what has been built.
 * The server turns it into walls one bumps into, the client into walls one sees.
 */
export interface StreetPiece { points: Pt[]; half: number; /** 0 trodden, 1 gravel, 2 cobbles. */ paved: 0 | 1 | 2; kind: Street['kind'] }
export interface TownLayout {
  plan: TownPlan;
  stage: Stage;
  culture: Culture;
  structures: readonly Placed[];
  streets: readonly StreetPiece[];
  /** In front of every door, where somebody would knock. */
  doors: readonly Door[];
  /** Where the steward's buildings have their doors. */
  fronts: ReadonlyMap<BuildingId, Post>;
  /** Where guards stand, and which way they look. */
  posts: readonly Post[];
  decks: readonly Deck[];
  /** How far from the middle the place reaches. */
  radius: number;
}
export type LayoutState = Pick<SettlementState, 'id' | 'x' | 'z' | 'yaw' | 'region' | 'stage' | 'built' | 'origin' | 'keeps'> & { works: readonly Pick<WorksState, 'kind' | 'lot'>[] };

/** Everything about the looks of a place. The same key: the same place, stone by stone. */
export const layoutKey = (s: Pick<LayoutState, 'stage' | 'built' | 'works'>): string => `${s.stage}|${s.built.map((b) => `${b.kind}@${b.lot}${b.harmed ? '!' : ''}`).sort().join(',')}|${s.works.map((w) => `${w.kind}@${w.lot}`).sort().join(',')}`;

const kept = new Map<string, TownLayout>(), laying = new Map<string, Generator<undefined, TownLayout>>();
const nameOf = (s: LayoutState): string => `${s.id}|${s.x.toFixed(1)}|${s.z.toFixed(1)}${keepsMark(s.keeps)}|${layoutKey(s)}`;
export const layoutOf = (s: LayoutState): TownLayout => layoutWithin(s, () => true)!;
/** The same in pieces of a millisecond or two, plan and all, as long as `more` says so: null until it is ready. */
export function layoutWithin(s: LayoutState, more: () => boolean): TownLayout | null {
  const key = nameOf(s), known = kept.get(key);
  if (known) return known;
  if (!planWithin(s, more)) return null;
  let job = laying.get(key);
  // Whatever was begun for an earlier state of this place is of no use to anybody.
  if (!job) { for (const k of laying.keys()) if (k.startsWith(`${s.id}|`)) laying.delete(k); laying.set(key, job = laySteps(s)); }
  for (let q = job.next(); ; q = job.next()) {
    if (q.done) {
      laying.delete(key);
      if (kept.size > 120) kept.delete(kept.keys().next().value!);
      kept.set(key, q.value);
      return q.value;
    }
    if (!more()) return null;
  }
}
export const forgetLayouts = (): void => { kept.clear(); laying.clear(); };

/** Stalls on the green once there is a market. */
const STALLS = [0, 0, 0, 0, 3, 5, 6, 8];

function* laySteps(s: LayoutState): Generator<undefined, TownLayout> {
  const plan = planOf(s), culture = cultureOf(s.region), { stage } = s, t = new Layer(s.id, (k) => opensHere(k, culture.id, stage)), fronts = new Map<BuildingId, Post>(), posts: Post[] = [], decks: Deck[] = [];
  const { greens: g } = plan, has = (k: BuildingId): boolean => s.built.some((b) => b.kind === k);
  if (stage === 0) {
    // Good ground, and nobody stays. But there is a post with nothing on it yet, and somebody has left firewood.
    t.put('signpost', 'post', g.board.x, g.board.z, g.board.yaw);
    t.put('log_pile', 'wood', g.hearth.x + 1.9, g.hearth.z - 0.8, 0.5);
    return { plan, stage, culture, structures: t.out, streets: [], doors: [], fronts, posts, decks, radius: 7 };
  }

  // The green.
  if (has('fountain')) { t.put('fountain', 'hearth', g.hearth.x, g.hearth.z); fronts.set('fountain', g.crier); } else if (stage <= 4) t.put('campfire', 'hearth', g.hearth.x, g.hearth.z);
  if (stage >= 2) { t.put('notice_board', 'board', g.board.x, g.board.z, g.board.yaw); t.put('banner', 'banner', g.waystone.x + 2.2, g.waystone.z + 1.2, 0.4); }
  if (stage >= 3) t.put('waystone', 'stone', g.waystone.x, g.waystone.z, g.waystone.yaw);
  if (has('well')) { t.put('well', 'well', g.well.x, g.well.z, g.well.yaw); fronts.set('well', g.well); }
  if (has('statue')) { t.put('statue', 'statue', g.statue.x, g.statue.z, g.statue.yaw); fronts.set('statue', g.statue); }
  if (stage <= 2) camp(t, plan, stage);
  if (has('market')) {
    g.stalls.slice(0, STALLS[stage]).forEach((q, i) => t.put('market', `stall${i}`, q.x, q.z, q.yaw));
    const q = g.stalls[0];
    if (q) fronts.set('market', { x: q.x + Math.sin(q.yaw) * 1.9, z: q.z + Math.cos(q.yaw) * 1.9, yaw: q.yaw });
  }

  // Lots.
  if (stage >= 3) for (const [i, l] of plan.lots.entries()) {
    if (i % 24 === 23) yield;
    const works = s.works.find((w) => w.lot === l.name), built = s.built.find((b) => b.lot === l.name);
    if (l.kind === 'house' || l.kind === 'wide' || l.kind === 'long') { if (l.from <= stage) homestead(t, l, stage, culture); continue; }
    if (built) {
      const p = civicHouse(t, l, built.kind);
      fronts.set(built.kind, { ...p, yaw: l.yaw });
      if (works || built.harmed) { const q = inLot(l, l.hx - 0.9, 0); t.put('scaffold', `${l.name}:up`, q.x, q.z, l.yaw + Math.PI / 2); }
    } else if (works) worksite(t, l); else if (l.from <= stage + 2 && Math.hypot(l.x - plan.centre.x, l.z - plan.centre.z) < plan.radius[stage]!) common(t, l, stage, culture);
  }

  // Everything around and between them.
  yield;
  const streets = stage < 3 ? [] : plan.streets.flatMap((st) => paving(st, plan.shown.get(st)![stage]!, stage));
  if (stage >= 3) for (const [i, st] of plan.streets.entries()) for (const [a, b] of st.bridges) if (plan.shown.get(st)![stage]! > a) bridge(t, decks, st, a, b, i);
  if (stage >= 5) { yield; lamps(t, plan, stage); }
  for (const ring of plan.rings) { yield; wall(t, ring, plan, s, posts); }
  yield;
  if (plan.shore) waterfront(t, plan, stage, has('harbour'), decks);
  if (stage >= 3 && culture.fields !== 'none') farmland(t, plan, stage, culture);
  // Without a wall somebody still looks down every way in.
  if (posts.length === 0 && stage >= 3) for (const st of plan.streets) {
    const at = plan.shown.get(st)![stage]!;
    if ((st.kind !== 'main' && st.kind !== 'road') || at < 12 || posts.length > 4 || st.points[0] === st.points[st.points.length - 1]) continue;
    const p = pointOn(st.points, at);
    posts.push({ x: p.x - p.dz * (st.half + 0.8), z: p.z + p.dx * (st.half + 0.8), yaw: Math.atan2(p.dx, p.dz) });
  }
  return { plan, stage, culture, structures: t.out, streets, doors: t.doors, fronts, posts, decks, radius: plan.radius[stage]! };
}

/** The part of a street that is there by now, narrower and rougher while the place is small. */
function paving(st: Street, upTo: number, stage: number): StreetPiece[] {
  // The land draws its own roads; a village gives them a better surface.
  if (upTo < 3 || (st.kind === 'road' && stage < 4)) return [];
  // The way to the next place goes on where the houses end.
  const inner = st.kind === 'main' || st.kind === 'road', len = lengthOf(st.points), n = Math.min(len, st.kind === 'main' ? upTo + 34 : upTo >= len - 1 ? len : upTo);
  const paved = stage >= 6 ? (inner || st.from <= 5 ? 2 : 1) : stage === 5 ? (inner ? 2 : st.from <= 3 ? 1 : 0) : stage === 4 && inner ? 1 : 0;
  const pieces = Math.max(1, Math.round(n / 3)), points = Array.from({ length: pieces + 1 }, (_, i) => { const p = pointOn(st.points, (n * i) / pieces); return { x: p.x, z: p.z }; });
  return [{ points, half: st.half * (stage <= 3 ? 0.62 : stage === 4 ? 0.82 : 1), paved, kind: st.kind }];
}

/** Before there are houses: somebody's fire, then everybody's tents. */
function camp(t: Layer, plan: TownPlan, stage: number): void {
  const { hearth, stalls } = plan.greens;
  stalls.slice(0, stage === 1 ? 1 : 5).forEach((q, i) => t.put('tent', `tent${i}`, q.x, q.z, q.yaw));
  t.put('log_pile', 'wood', hearth.x + 2.4, hearth.z - 1.5, 0.7);
  if (stage < 2) return;
  const beside = (i: number, d: number): Pt => { const q = stalls[i % stalls.length]!; return { x: q.x + Math.cos(q.yaw) * d, z: q.z - Math.sin(q.yaw) * d }; }, a = beside(1, 2.9), b = beside(3, 3.1), c = stalls[5];
  t.put('barrels', 'camp', a.x, a.z); t.put('crates', 'camp', b.x, b.z);
  if (c) t.put('cart', 'camp', c.x, c.z, c.yaw + 1.2);
}

/**
 * What the place does to the land around it: walls to bump into, decks to walk on, and room that trees had to make.
 * Goes into `LandCollision.put` as it is, the same on both sides.
 */
export interface TownBuilt { colliders: Collider[]; clears: { x: number; z: number; r: number }[]; decks: readonly Deck[] }
export function townBuilt(l: TownLayout): TownBuilt {
  const clears: TownBuilt['clears'] = [], { plan, stage } = l, room = (x: number, z: number, r: number): void => { clears.push({ x, z, r }); };
  // Old trees are wide: a village leaves some of them standing between the houses, a town has long burned them.
  const wide = stage >= 5 ? 9 : stage >= 3 ? 4.5 : 1.5;
  if (stage > 0) for (const p of plan.square.rim) { room(p.x, p.z, 2 + wide * 0.6); room((p.x + plan.centre.x) / 2, (p.z + plan.centre.z) / 2, 7); }
  for (const s of l.structures) {
    const f = FOOTPRINTS[s.kind], tall = f.k !== 'none' && f.h > 3;
    room(s.x, s.z, f.k === 'none' ? (s.kind === 'field' ? 6 : 3) : f.k === 'circle' ? f.r * s.s + (tall ? 3 : 1) : Math.hypot(f.hx, f.hz) + (tall ? wide : 1));
  }
  for (const s of l.streets) for (const [i, p] of s.points.entries()) if (i % 2 === 0) room(p.x, p.z, s.half + 2 + wide * 0.4);
  const shut: Placed[] = [], colliders: Collider[] = [], decks = [...l.decks];
  for (const s of l.structures) { const r = roomBehind(s), f = FOOTPRINTS[s.kind]; if (!r) { shut.push(s); continue; } colliders.push(...wallsOf(s, r)); decks.push(...floorsOf(s, r, f.k === 'box' ? f.hz : 3)); }
  return { colliders: [...structureColliders(shut).map((c): Collider => ({ ...c, tag: 'town' })), ...colliders], clears, decks };
}
