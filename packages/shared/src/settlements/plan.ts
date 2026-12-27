import { atan2, cos, hypot, sin, sq } from '../exact.ts';
import { contHeight, contRoads, contSites, waterAt } from '../continent/index.ts';
import { depthAt } from '../realm/ground.ts';
import { hashString } from '../rng.ts';
import { planSteps, type TownBase } from '../town/town.ts';
import { within } from '../town/shape.ts';
import { rooted } from '../town/streets.ts';
import type { LotAsk, LotSize as TownLot, TownInput, TownLand } from '../town/types.ts';
import { corner, groundUnder, isDry, readSteps, type Pt, type Rect } from './before/ground.ts';
import { shoreNear, type Shore } from './before/shore.ts';
import type { Stage } from './stages.ts';
import type { Keep } from './types.ts';

/**
 * What a founded place may ever become, worked out once from its name, its spot and the ground, by the rules every town has (town/). The
 * first fire burns where the fountain will stand, the lanes of the hamlet are the streets of the city, and whatever the steward is
 * going to build has had its ground from the first day. Whoever comes back after a year finds his way.
 */
export interface Spot extends Pt { yaw: number }
export interface Greens { hearth: Spot; waystone: Spot; board: Spot; well: Spot; statue: Spot; stalls: Spot[]; wake: Spot; crier: Spot; chest: Spot }
export type LotKind = TownLot | 'shore';
export interface Lot extends Rect {
  /** Never changes, whatever happens around it. The steward's buildings are saved with it. */
  name: string; kind: LotKind;
  /** First stage at which somebody may build here. */
  from: number;
}
export interface TownPlan {
  id: string;
  /** Its middle: the first fire, and the market round it. */
  centre: Pt;
  square: Pt & { rim: readonly Pt[] };
  greens: Greens;
  /** What is kept for the steward. */
  lots: Lot[];
  shore: Shore | null;
  /** How far from the middle anybody lives, by stage. */
  radius: number[];
  /** What the town rules build it from, and on what land. */
  base: TownBase; land: TownLand; input: TownInput;
}

/** Ground for the steward: as many of each size as there have always been, and from the same stage on. Every name begins in a way no older one did, so that a save tells what it was built by. */
const mine = (size: TownLot, ...from: number[]): LotAsk[] => from.map((f, i) => ({ name: `${size}.${i + 1}`, size, from: f as LotAsk['from'] }));
/** Whoever needs most room chooses first, or in the mountains there would be none left for a keep. */
export const KEPT: readonly LotAsk[] = [...mine('l', 5, 6, 7), ...mine('m', 3, 3, 4, 4, 5, 5, 6, 6, 7), ...mine('s', 3, 4, 5)];
const QUAY = 'shore.1', KNOWN: ReadonlySet<string> = new Set([...KEPT.map((l) => l.name), QUAY, 'green', 'ring']);
/** Is this the name of a lot in a plan like this one? If not, it comes out of an old save. */
export const isLotName = (name: string): boolean => KNOWN.has(name) || /* waits for one */ name.startsWith('-');
/** The same for whoever only wants to know what there might be, and does not want to wait for a plan. */
export const lotsKept = (): readonly { name: string; kind: LotKind; from: number }[] => [...KEPT.map((l) => ({ name: l.name, kind: l.size, from: l.from })), { name: QUAY, kind: 'shore', from: 5 }];

export type PlanSeat = { id: string; x: number; z: number; yaw: number; origin?: 'site' | 'charter'; keeps?: readonly Keep[] };
const marks = new WeakMap<readonly Keep[], string>();
/** The same things in the way, the same mark. Worked out once per list, because plans are asked for all the time. */
export function keepsMark(keeps: readonly Keep[] | undefined): string {
  if (!keeps?.length) return '';
  let m = marks.get(keeps);
  if (m === undefined) marks.set(keeps, m = `|${hashString(keeps.map((k) => `${k.x},${k.z},${k.r}`).join(';')).toString(36)}`);
  return m;
}
const keyOf = (s: PlanSeat): string => `${s.id}|${s.x.toFixed(1)}|${s.z.toFixed(1)}${keepsMark(s.keeps)}`;
const plans = new Map<string, TownPlan>(), drawing = new Map<string, Generator<undefined, TownPlan>>(), MOST_PLANS = 64;
/** How many have been worked out since the start: for tests, and for whoever wants to know why a server is slow. */
export const planWork = { plans: 0, layouts: 0 };
/** All at once, a third of a second. For tests, and for whoever has the time. */
export const planOf = (s: PlanSeat): TownPlan => plans.get(keyOf(s)) ?? planWithin(s, () => true)!;
/** In pieces of some milliseconds, as long as `more` says so: null until it is ready. For whoever has a tick or a frame to keep. */
export function planWithin(s: PlanSeat, more: () => boolean): TownPlan | null {
  const key = keyOf(s), known = plans.get(key); if (known) return known;
  let job = drawing.get(key); if (!job) drawing.set(key, job = steps(s));
  for (;;) {
    const q = job.next();
    if (q.done) { planWork.plans++; drawing.delete(key); if (plans.size >= MOST_PLANS) plans.delete(plans.keys().next().value!); plans.set(key, q.value); return q.value; }
    if (!more()) return null;
  }
}
export const isPlanned = (s: PlanSeat): boolean => plans.has(keyOf(s));
export const forgetPlans = (): void => { plans.clear(); drawing.clear(); };

/** So far from its middle anything of a place can lie. */
const REACH = 300;
/** The ground the town has to live with. The rules ask the same metre a hundred times, and water and neighbours are slow to answer. */
function landOf(s: PlanSeat, quay: readonly Rect[], way: readonly Pt[] | null): TownLand {
  const N = REACH * 2, x0 = Math.round(s.x) - REACH, z0 = Math.round(s.z) - REACH, wet = new Uint8Array(N * N), full = new Uint8Array(N * N);
  const others = [...contSites().filter((o) => o.id !== s.id && o.kind !== 'founding' && o.kind !== 'bridge').map((o) => ({ x: o.x, z: o.z, r: (o.kind === 'waystone' ? 5 : Math.min(o.r, 45)) + 6 })), ...(s.keeps ?? []).map((k) => ({ x: k.x, z: k.z, r: k.r + 2.5 }))].filter((o) => Math.abs(o.x - s.x) < REACH + o.r && Math.abs(o.z - s.z) < REACH + o.r);
  const ask = (sheet: Uint8Array, x: number, z: number, of: (i: number, k: number) => boolean): boolean => { const i = Math.round(x), k = Math.round(z), u = i - x0, v = k - z0; if (u < 0 || v < 0 || u >= N || v >= N) return of(i, k); const at = v * N + u; return (sheet[at] ||= of(i, k) ? 2 : 1) === 2; };
  // Roads run for miles; only what passes here counts.
  const FAR = REACH + 90, near = contRoads().flatMap((r) => { const out: { half: number; paved: boolean; points: Pt[] }[] = []; let run: Pt[] = []; for (const p of r.points) { if (Math.abs(p.x - s.x) < FAR && Math.abs(p.z - s.z) < FAR) run.push(p); else { if (run.length > 1) out.push({ half: r.half, paved: r.paved, points: run }); run = []; } } if (run.length > 1) out.push({ half: r.half, paved: r.paved, points: run }); return out; });
  return {
    height: contHeight, roads: way ? [...near, { half: 1.7, paved: false, points: way }] : near, /* Not even with one corner. */ wet: (x, z) => ask(wet, x, z, (i, k) => WET.some(([u, v]) => waterAt(i + u, k + v) !== null)),
    taken: (x, z) => ask(full, x, z, (i, k) => others.some((o) => sq(o.x - i) + sq(o.z - k) < o.r * o.r) || quay.some((q) => inBox(q, i, k))),
  };
}
const WET = [[0, 0], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]] as const;
const inBox = (r: Rect, x: number, z: number): boolean => { const c = cos(r.yaw), n = sin(r.yaw), dx = x - r.x, dz = z - r.z; return Math.abs(dx * c - dz * n) < r.hx && Math.abs(dx * n + dz * c) < r.hz; };

/** What is asked of the town rules on the day of the plan: for the largest it can become. */
const planInput = (s: PlanSeat): TownInput => ({ id: s.id, x: s.x, z: s.z, yaw: s.yaw, stage: 7, most: 7, style: { front: 'low_wall', side: 'hedge' }, wanted: ['tithe_barn@4?', 'tree_ring*3@6'], wall: 'palisade', lots: KEPT, /* Whoever plants a charter means this spot; the land only means about here. */ ...(s.origin === 'charter' ? { here: true as const } : {}) });
function* steps(s: PlanSeat): Generator<undefined, TownPlan> {
  const asked = planInput(s); yield; const plain = landOf(s, [], null); yield; const at = asked.here ? asked : rooted(asked, plain); yield;
  // ── Is there water that carries a boat? Then one street of the town leads down to it ──
  let shore: ReturnType<typeof shoreNear> = null, wet = 0; for (let a = 0; a < 40; a++) { if (a % 5 === 4) yield; for (let d = 24; d < 190; d += 9) if (depthAt(at.x + sin(a * 0.1571) * d, at.z + cos(a * 0.1571) * d) > 1.5) wet++; }
  if (wet > 0) { yield; const g = yield* readSteps(at.x, at.z, s.id, s.keeps); yield; shore = shoreNear(g, at); }
  const mid = shore?.line[shore.line.length >> 1], out = shore ? atan2(shore.ox, shore.oz) : 0, back = (d: number): Pt => ({ x: mid!.x - shore!.ox * d, z: mid!.z - shore!.oz * d });
  const bank: Rect | null = mid ? { ...back(9), yaw: out, hx: Math.min(34, shore!.line.length * 2 + 3), hz: 10 } : null, way: Pt[] | null = mid ? (() => { const a = { x: at.x, z: at.z }, b = back(3), l = hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.ceil(l / 6)); return Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })); })() : null;
  // The harbour house beside that way, with its door to the quay: where the bank is level, dry and nobody's, as near to the boats as may be.
  const beside = (no: (c: Pt) => boolean): Rect | null => { let house: Rect | null = null, worst = Infinity; if (mid) for (const d of [9.5, 15, 21, 27]) for (const u of [10.5, -10.5, 17, -17, 23, -23, 29, -29, 35, -35]) {
    const q: Rect = { x: back(d).x + cos(out) * u, z: back(d).z - sin(out) * u, yaw: out, hx: 6.5, hz: 5.5 }, near = Math.abs(u) * 0.08 + d * 0.12; if (near >= worst) continue;
    const g = groundUnder(q), full = [-1, -0.5, 0, 0.5, 1].some((a) => [-1, -0.5, 0, 0.5, 1].some((b) => no(corner(q, a * 1.12, b * 1.12)))), cost = near + g.hi - g.lo + (isDry(q) ? 0 : 20) + (full ? 20 : 0); if (cost < worst) { worst = cost; house = q; }
  } return house; };
  let house = beside((c) => plain.taken!(c.x, c.z));
  yield; const land = landOf(s, [bank, house].filter((q) => q !== null), way), input: TownInput = { ...asked, x: at.x, z: at.z, here: true }, job = planSteps(input, land); let base: TownBase; for (;;) { const q = job.next(); if (q.done) { base = q.value; break; } yield; }
  // A road that was here before may run along that bank: then the house goes where neither street nor neighbour is.
  if (house) { const { net } = base.ways, inIt = (r: Rect): boolean => [-1, -0.5, 0, 0.5, 1].some((a) => [-1, -0.5, 0, 0.5, 1].some((b) => net.edge(corner(r, a, b)) < -0.1)); if (inIt(house)) { yield; const round = base.plots.filter((q) => hypot(q.x - mid!.x, q.z - mid!.z) < 80); house = beside((c) => plain.taken!(c.x, c.z) || net.edge(c) < 0 || round.some((q) => within(q.quad, c.x, c.z))); yield; } }
  const p = base.places!, { market } = base.ways, centre: Pt = { x: p.hearth.x, z: p.hearth.z }, off = (q: Pt): number => hypot(q.x - centre.x, q.z - centre.z);
  const lots: Lot[] = base.plots.filter((q) => q.lot !== undefined).map((q): Lot => { const c = { x: (q.quad[0].x + q.quad[1].x + q.quad[2].x + q.quad[3].x) / 4, z: (q.quad[0].z + q.quad[1].z + q.quad[2].z + q.quad[3].z) / 4 }; return { ...c, yaw: q.yaw, hx: q.w / 2, hz: q.d / 2, name: q.lot!, kind: q.lot!.split('.')[0] as TownLot, from: q.from }; });
  if (house) lots.push({ ...house, name: QUAY, kind: 'shore', from: 5 });
  const radius = Array.from({ length: 8 }, (_, st) => (st < 3 ? (st ? 16 : 7) : Math.max(24, market ? market.hx : 0, ...base.plots.filter((q) => q.from <= st).map((q) => off(q) + 13))));
  return {
    id: s.id, centre, square: { ...centre, rim: market?.rim ?? Array.from({ length: 16 }, (_, i) => ({ x: centre.x + sin(i * 0.3927) * 12, z: centre.z + cos(i * 0.3927) * 12 })) },
    greens: { hearth: p.hearth, waystone: p.stone, board: p.board, well: p.well, statue: p.statue, stalls: p.stalls, wake: p.wake, crier: p.crier, chest: p.chest }, lots, shore, radius, base, land, input,
  };
}
export type { Stage };
