import { cos, hypot, sin } from '../exact.ts';
import { contHeight } from '../continent/index.ts';
import type { Paving } from '../continent/collision.ts';
import { FOOTPRINTS, structureColliders, type ScatterProp, type StructureKind } from '../frontier/layout.ts';
import { gateSeat } from '../sense/lean.ts';
import { halfAt } from '../town/streets.ts';
import { doorAt } from '../town/furnish.ts';
import { within } from '../town/shape.ts';
import { surfaceOf, type Surface } from '../town/surface.ts';
import { townSteps } from '../town/town.ts';
import type { Placed as Piece, Stands, Town, TownInput } from '../town/types.ts';
import { roomOf } from '../vale/rooms.ts';
import type { Collider } from '../world.ts';
import { BUILDINGS, type BuildingId } from './buildings.ts';
import { cultureOf, type Culture } from './cultures.ts';
import type { Deck } from './decks.ts';
import { floorsOf, opensHere, roomBehind, wallsOf } from './open.ts';
import { Layer, type Door, type Placed } from './layer.ts';
import { waterfront, type Post } from './outworks.ts';
import type { Pt } from './before/ground.ts';
import { keepsMark, planOf, planWithin, type TownPlan } from './plan.ts';
import type { Stage } from './stages.ts';
import type { SettlementState, WorksState } from './types.ts';

/**
 * What stands in a settlement, piece by piece: a pure function of its plan, its stage and what has been built. The town rules
 * (town/) say what there is and where; here it gets its floor, its footing and its door, and guards get their posts.
 * The server turns it into walls one bumps into, the client into walls one sees.
 */
export interface StreetPiece { points: Pt[]; half: number; /** 0 trodden, 1 gravel, 2 cobbles. */ paved: 0 | 1 | 2; kind: 'main' | 'side' | 'lane' }
export interface TownLayout {
  plan: TownPlan;
  stage: Stage;
  culture: Culture;
  structures: readonly Placed[];
  trees: readonly ScatterProp[];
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
  /** As the town rules made it, for whoever draws its streets and fields. Nothing before the first fire. */
  town: Town | null; paving: Surface | null;
}
export type LayoutState = Pick<SettlementState, 'id' | 'x' | 'z' | 'yaw' | 'region' | 'stage' | 'built' | 'origin' | 'keeps'> & { works: readonly Pick<WorksState, 'kind' | 'lot'>[] };

/** Everything about the looks of a place. The same key: the same place, stone by stone. */
export const layoutKey = (s: Pick<LayoutState, 'stage' | 'built' | 'works'>): string => `${s.stage}|${s.built.map((b) => `${b.kind}@${b.lot}${b.harmed ? '!' : ''}`).sort().join(',')}|${s.works.map((w) => `${w.kind}@${w.lot}`).sort().join(',')}`;

const kept = new Map<string, TownLayout>(), laying = new Map<string, Generator<undefined, TownLayout>>();
const nameOf = (s: LayoutState): string => `${s.id}|${s.x.toFixed(1)}|${s.z.toFixed(1)}${keepsMark(s.keeps)}|${layoutKey(s)}`;
export const layoutOf = (s: LayoutState): TownLayout => layoutWithin(s, () => true)!;
/** The same in pieces of some milliseconds, plan and all, as long as `more` says so: null until it is ready. */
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
      if (kept.size > 90) kept.delete(kept.keys().next().value!);
      kept.set(key, q.value);
      return q.value;
    }
    if (!more()) return null;
  }
}
/** Thought out already: whoever puts it up does that in a tick of its own. */
export const isLaidOut = (s: LayoutState): boolean => kept.has(nameOf(s));
export const forgetLayouts = (): void => { kept.clear(); laying.clear(); };

/** What the town rules are told of a place: plain answers, which anybody can give who knows it. */
export function townInput(s: LayoutState, plan: TownPlan): TownInput {
  const culture = cultureOf(s.region), stage = Math.max(1, s.stage) as TownInput['stage'], has = (k: BuildingId): boolean => s.built.some((b) => b.kind === k), stands: Record<string, Stands> = {};
  for (const b of s.built) stands[b.lot] = { kind: BUILDINGS[b.kind].kind, ...(b.harmed || s.works.some((w) => w.lot === b.lot) ? { state: 'harmed' as const } : {}) };
  for (const w of s.works) stands[w.lot] ??= { kind: BUILDINGS[w.kind].kind, state: 'works' };
  return {
    ...plan.input, stage, style: { front: culture.fence === 'hedge' ? 'low_wall' : culture.fence, side: culture.fence }, stands, fields: culture.fields,
    wanted: ['notice_board@2', ...(['well', 'market', 'statue', 'fountain'] as const).filter(has), ...(culture.fields === 'none' ? [] : ['tithe_barn@4?']), 'tree_ring*3@6'],
    wall: has('bulwark') && stage >= 6 ? 'stone_wall' : has('palisade') && stage >= 5 ? 'palisade' : null,
  };
}

/** Goes up and down with the ground, piece by piece; and what is long and low and lies along the slope. */
/** Whatever one walks through and that is too heavy to lean. */
const PIERS: ReadonlySet<StructureKind> = new Set<StructureKind>(['stone_gate', 'palisade_gate', 'great_gate', 'tolbooth']);
const RUNS = /^(stone_wall|palisade|low_wall|wattle|hedge|fence|fruit_wall)$/, LIES: ReadonlySet<StructureKind> = new Set<StructureKind>(['veg_bed', 'flower_border', 'bean_row', 'wash_line', 'corn', 'herb_patch', 'garden', 'cold_frame']);
const HOUSE: ReadonlySet<StructureKind> = new Set<StructureKind>(['cottage', 'townhouse', 'fine_house', 'longhouse', 'lodge', 'barn', 'inn', 'store', 'smithy', 'armory', 'chapel', 'guildhall', 'storehouse', 'warehouse', 'stables', 'watch_house', 'harbour_house', 'gable_house', 'high_house', 'merchant_house', 'minster', 'great_tower', 'byre', 'tithe_barn', 'keep', 'grand_spire', 'windmill']);
/** Nobody knocks there. */
const DOORLESS: ReadonlySet<StructureKind> = new Set<StructureKind>(['byre', 'windmill']);
/** Whose door is open to everybody. In a village one knows one's neighbours, and nobody walks into their kitchen. */
const PUBLIC: ReadonlySet<StructureKind> = new Set<StructureKind>(['inn', 'store', 'smithy', 'armory', 'chapel', 'guildhall', 'storehouse', 'warehouse', 'stables', 'watch_house', 'harbour_house']);

/** What somebody can carry aside, the lightest first. */
const CARRIED: readonly StructureKind[] = ['produce', 'sack_heap', 'crates', 'barrels', 'rain_barrel', 'hand_cart', 'bench', 'banner', 'cart', 'ale_pole'];
/**
 * A stall, a lamp and a barrel, each where it may stand, can shut a door between them. Then one of them goes, and only then. Whoever steps out
 * of the door has to get four metres away from it, in steps of half a metre.
 */
function openDoors(t: Layer): void {
  const N = 8, STEP = 0.5, BODY = 0.55, W = 2 * N + 1;
  for (const d of t.doors) for (let tries = 0; tries < 3; tries++) {
    const near = t.out.filter((p) => Math.abs(p.x - d.x) < 16 && Math.abs(p.z - d.z) < 16), walls = structureColliders(near).filter((c) => hypot(c.x - d.x, c.z - d.z) < 5 + (c.k === 'circle' ? c.r : hypot(c.hx, c.hz)));
    const shut = (x: number, z: number): boolean => walls.some((c) => { const dx = x - c.x, dz = z - c.z; if (c.k === 'circle') return dx * dx + dz * dz < (c.r + BODY) ** 2; const n = sin(c.yaw), k = cos(c.yaw); return hypot(Math.max(0, Math.abs(dx * k - dz * n) - c.hx), Math.max(0, Math.abs(dx * n + dz * k) - c.hz)) < BODY; });
    const seen = new Uint8Array(W * W), queue = [N * W + N]; let out = false; seen[queue[0]!] = 1;
    for (let q = queue.pop(); q !== undefined && !out; q = queue.pop()) { const i = q % W, k = Math.floor(q / W); if (hypot(i - N, k - N) >= N - 0.5) { out = true; break; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const o = (k + b) * W + i + a; if (i + a < 0 || i + a >= W || k + b < 0 || k + b >= W || seen[o]) continue; seen[o] = 1; if (!shut(d.x + (i + a - N) * STEP, d.z + (k + b - N) * STEP)) queue.push(o); } }
    if (out) break;
    const goes = near.filter((p) => CARRIED.includes(p.kind) && hypot(p.x - d.x, p.z - d.z) < 3.4).sort((a, b) => CARRIED.indexOf(a.kind) - CARRIED.indexOf(b.kind))[0];
    if (!goes) break;
    t.out.splice(t.out.indexOf(goes), 1);
  }
}

function* laySteps(s: LayoutState): Generator<undefined, TownLayout> {
  const plan = planOf(s), culture = cultureOf(s.region), { stage } = s, t = new Layer(s.id), fronts = new Map<BuildingId, Post>(), posts: Post[] = [], decks: Deck[] = [], { greens: g } = plan, has = (k: BuildingId): boolean => s.built.some((b) => b.kind === k);
  if (stage === 0) {
    // Good ground, and nobody stays. But there is a post with nothing on it yet, and somebody has left firewood.
    t.put('signpost', 'post', g.board.x, g.board.z, g.board.yaw);
    t.put('log_pile', 'wood', g.hearth.x + 1.9, g.hearth.z - 0.8, 0.5);
    return { plan, stage, culture, structures: t.out, trees: [], streets: [], doors: [], fronts, posts, decks, radius: plan.radius[0]!, town: null, paving: null };
  }
  const job = townSteps(townInput(s, plan), plan.land, { culture: culture.id, region: s.region }, plan.base); let town: Town; for (;;) { const q = job.next(); if (q.done) { town = q.value; break; } yield; }
  const paving = surfaceOf(town); yield;

  // ── Everything gets its floor ──
  const base = plan.base.plots; let n = 0;
  for (const p of [...town.structures, ...town.small]) { if (++n % 60 === 0) yield; settle(t, p, paving.lift(p.x, p.z), HOUSE.has(p.kind) && PUBLIC.has(p.kind) && p.plot !== undefined && base[p.plot]?.lot !== undefined && opensHere(p.kind, culture.id, stage)); }
  yield;
  openDoors(t); yield;
  if (stage >= 3) t.put('waystone', 'stone', g.waystone.x, g.waystone.z, g.waystone.yaw, 1, { y: contHeight(g.waystone.x, g.waystone.z) + paving.lift(g.waystone.x, g.waystone.z) });
if (stage >= 2) {
    // The colours of the place beside the stone, not between it and whoever arrives.
    const w = g.waystone, side = [-1, 1].map((k) => ({ x: w.x + cos(w.yaw) * 2.6 * k, z: w.z - sin(w.yaw) * 2.6 * k })).reduce((a, b) => (hypot(a.x - g.wake.x, a.z - g.wake.z) >= hypot(b.x - g.wake.x, b.z - g.wake.z) ? a : b)); t.put('banner', 'banner', side.x, side.z, 0.4);
  }

  // ── Where one finds whom ──
  const door = (k: BuildingId, name: StructureKind = BUILDINGS[k].kind): void => { const d = town.doors.get(name); if (has(k) && d) fronts.set(k, { x: d.x, z: d.z, yaw: d.yaw }); };
  for (const b of Object.values(BUILDINGS)) if (b.lot === 's' || b.lot === 'm' || b.lot === 'l') door(b.id);
  if (has('well')) fronts.set('well', g.well); if (has('statue')) fronts.set('statue', g.statue); if (has('fountain')) fronts.set('fountain', g.crier);
  if (has('market')) { const q = g.stalls[0]; if (q) fronts.set('market', { x: q.x + sin(q.yaw) * 1.9, z: q.z + cos(q.yaw) * 1.9, yaw: q.yaw }); }

  // ── By the water ──
  if (plan.shore && stage >= 4) {
    waterfront(t, plan.shore, stage, has('harbour'), decks);
    const l = plan.lots.find((q) => q.kind === 'shore'), built = s.built.find((b) => b.kind === 'harbour'), going = s.works.some((w) => w.kind === 'harbour');
    if (l && built) { const p = t.house('harbour_house', l.name, l.x, l.z, l.yaw, true, { side: doorAt('harbour_house', 0, 1), ...(opensHere('harbour_house', culture.id, stage) ? { open: true as const } : {}) }); fronts.set('harbour', { ...p, yaw: l.yaw }); for (const [k, u, v] of [['crates', 5.4, 2], ['barrels', 5.6, -0.6], ['fish_rack', -5.4, 1.4]] as const) t.put(k, `${l.name}:${k}`, l.x + cos(l.yaw) * u + sin(l.yaw) * v, l.z - sin(l.yaw) * u + cos(l.yaw) * v, l.yaw); if (going || built.harmed) t.put('scaffold', `${l.name}:up`, l.x + cos(l.yaw) * 4.6, l.z - sin(l.yaw) * 4.6, l.yaw + Math.PI / 2); } else if (l && going) t.put('worksite', l.name, l.x, l.z, l.yaw);
  }

  // ── Who looks down every way in ──
  const walled = town.input.wall !== null, gate = FOOTPRINTS[town.input.wall === 'stone_wall' ? 'stone_gate' : 'palisade_gate'], off = walled && gate.k === 'gate' ? gate.open - 0.6 : 2.9;
  for (const q of town.gates) for (const side of walled ? [-1, 1] : [1]) posts.push({ x: q.x + cos(q.yaw) * off * side - sin(q.yaw) * 2.6, z: q.z - sin(q.yaw) * off * side - cos(q.yaw) * 2.6, yaw: q.yaw });
  // A wall that is still being built: scaffolds where the gates will be.
  if (s.works.some((w) => w.kind === 'palisade' || w.kind === 'bulwark')) town.gates.forEach((q, i) => { for (const side of [-1, 1]) t.put('scaffold', `w${i}:${side}`, q.x + cos(q.yaw) * 6.4 * side, q.z - sin(q.yaw) * 6.4 * side, q.yaw); });
  yield;
  const streets = stage < 3 ? [] : town.streets.map((st): StreetPiece => ({ points: st.line.points.map(({ x, z }) => ({ x, z })), half: halfAt(st, st.line.length / 2), kind: st.kind, paved: stage >= 6 ? (st.kind === 'lane' ? 1 : 2) : stage === 5 ? (st.kind === 'main' ? 2 : st.kind === 'side' ? 1 : 0) : 0 }));
  const l: TownLayout = { plan, stage, culture, structures: t.out, trees: town.trees, streets, doors: t.doors, fronts, posts, decks, radius: Math.max(plan.radius[stage]!, ...(walled ? town.gates.map((q) => hypot(q.x - plan.centre.x, q.z - plan.centre.z)) : [])), town, paving };
  yield; townBuilt(l); yield; return l;
}

/** One piece of the town: on its floor, along the ground, or simply where it is. Its name says what it is and where, so it stays the same thing for as long as it stands there. */
function settle(t: Layer, p: Piece, up: number, open: boolean): void {
  const key = `${p.x.toFixed(1)},${p.z.toFixed(1)}`, { kind, x, z, yaw, s, seed } = p, f = FOOTPRINTS[kind];
  if (HOUSE.has(kind)) { t.house(kind, key, x, z, yaw, !DOORLESS.has(kind), { s, seed, side: open ? (roomOf({ kind, x, z, yaw, s, seed })?.door[0] ?? 0) : doorAt(kind, seed, s), ...(open ? { open: true as const } : {}), ...(p.plot === undefined ? {} : { plot: p.plot }) } as Partial<Placed>); return; }
  const more: Partial<Placed> = { seed, y: contHeight(x, z) + up, ...(up > 0 ? { up } : {}) };
  if (PIERS.has(kind)) { const g = gateSeat(kind, x, z, yaw, contHeight); t.put(kind, key, x, z, yaw, s, { ...more, y: g.y, foot: g.foot }); return; }
  if (f.k === 'gate') { const c = cos(yaw), n = sin(yaw), l = contHeight(x + c * f.hx, z - n * f.hx), r = contHeight(x - c * f.hx, z + n * f.hx); t.put(kind, key, x, z, yaw, s, { ...more, y: Math.min(contHeight(x, z), l + 0.6, r + 0.6) }); return; }
  if (RUNS.test(kind) && f.k === 'box') { t.lay(kind, key, x, z, yaw, f.hx * s, 0, s, seed); return; }
  if (LIES.has(kind)) { t.lay(kind, key, x, z, yaw, 1.4, 0.6, s, seed); return; }
  if (kind === 'round_tower' || kind === 'watchtower') more.y = contHeight(x, z) - 0.25;
  t.put(kind, key, x, z, yaw, s, more);
}

/**
 * What the place does to the land around it: walls to bump into, decks and stones to walk on, and room that trees had to make.
 * Goes into `LandCollision.put` as it is, the same on both sides.
 */
export interface TownBuilt { colliders: Collider[]; clears: { x: number; z: number; r: number }[]; decks: readonly Deck[]; paving?: Paving }
const walls = new WeakMap<TownLayout, TownBuilt>();
export function townBuilt(l: TownLayout): TownBuilt { let b = walls.get(l); if (!b) walls.set(l, b = wallsOfTown(l)); return b; }
function wallsOfTown(l: TownLayout): TownBuilt {
  const clears: TownBuilt['clears'] = [], { plan, stage, town } = l, room = (x: number, z: number, r: number): void => { clears.push({ x, z, r }); };
  // Old trees are wide: a village leaves some of them standing between the houses, a town has long burned them.
  const wide = stage >= 5 ? 9 : stage >= 3 ? 4.5 : 1.5;
  if (stage > 0) { const { rim } = plan.square, xs = rim.map((p) => p.x), zs = rim.map((p) => p.z); for (const p of rim) room(p.x, p.z, 2 + wide * 0.6); for (let x = Math.min(...xs); x <= Math.max(...xs); x += 6) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 6) if (within(rim, x, z)) room(x, z, 4.6); }
  for (const s of l.structures) {
    const f = FOOTPRINTS[s.kind], tall = f.k !== 'none' && f.h > 3;
    room(s.x, s.z, f.k === 'none' ? 2 : f.k === 'circle' ? f.r * s.s + (tall ? 3 : 1) : hypot(f.hx * s.s, f.hz) + (tall ? wide : 1));
  }
  for (const s of l.streets) for (const [i, p] of s.points.entries()) if (i % 2 === 0) room(p.x, p.z, s.half + 2 + wide * 0.4);
  for (const s of stage >= 3 ? town?.paths ?? [] : []) if (s.half > 1) for (const p of s.points) room(p.x, p.z, s.half + 1.6);
  // Where the plough goes nothing stands, and what is somebody's garden has been cleared long ago.
  for (const s of town?.strips ?? []) for (const [i, p] of s.points.entries()) if (i % 2 === 0) room(p.x, p.z, s.half + 2);
  for (const p of stage >= 3 ? town?.plots ?? [] : []) { const [a, b, c, d] = p.quad; const n = Math.max(2, Math.ceil(p.d / Math.max(4, p.w * 0.7))); for (let i = 0; i < n; i++) { const v = (i + 0.5) / n; room(((a.x + b.x) * (1 - v) + (c.x + d.x) * v) / 2, ((a.z + b.z) * (1 - v) + (c.z + d.z) * v) / 2, p.w * 0.55); } }
  const shut: Placed[] = [], colliders: Collider[] = [], decks = [...l.decks];
  for (const s of l.structures) { const r = roomBehind(s), f = FOOTPRINTS[s.kind]; if (!r) { shut.push(s); continue; } colliders.push(...wallsOf(s, r)); decks.push(...floorsOf(s, r, f.k === 'box' ? f.hz : 3)); }
  for (const p of l.trees) if (p.r > 0) colliders.push({ k: 'circle', x: p.x, z: p.z, r: p.r, h: p.h, tag: 'town' });
  return { colliders: [...structureColliders(shut).map((c): Collider => ({ ...c, tag: 'town' })), ...colliders], clears, decks, ...(l.paving ? { paving: l.paving } : {}) };
}
