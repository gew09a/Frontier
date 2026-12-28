import { cos, hypot, sin, sq } from '../exact.ts';
import { contHeight, contRoads, contSites } from '../continent/index.ts';
import { SPOTS } from '../finds/spots.ts';
import type { RegionId, Site } from '../continent/api.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { cultureOf } from '../settlements/cultures.ts';
import { buildTown, townSteps } from '../town/town.ts';
import { FOOTPRINTS, type StructureKind } from '../frontier/layout.ts';
import { halvesOf } from '../town/furnish.ts';
import { onFloor, roomOf as insideOf } from '../vale/rooms.ts';
import { onSteps, sillSpots, stepsOnRoad, type Sill } from './sills.ts';
import { ELSEWHERE } from '../town/plots.ts';
import { Grid, Line, beyond, toRim, within } from '../town/shape.ts';
import { madeOf, surfaceOf, type Surface } from '../town/surface.ts';
import type { Boundary, Placed, Steps, Town, TownInput, TownLand, TownStage } from '../town/types.ts';
import type { HubDraft } from './draft.ts';
import { depthAt, dry, type Spot } from './ground.ts';
import type { Door, HubPlan } from './hubs.ts';

/**
 * The towns of the realm out of the builder (town/): what an author asks for goes in, what the rest of the realm wants to know
 * about a hub comes out. Houses and walls are written into the plan; streets, gardens and everything small both sides work out
 * for themselves from the few lines in `HubPlan.town`, when somebody comes near.
 */
const STAGE: Readonly<Record<HubDraft['kind'], TownStage>> = { camp: 2, village: 4, town: 5, city: 6 };
/** Camps are no towns: they stay as their authors have laid them. */
export const isBuilt = (h: Pick<HubDraft, 'kind'>): boolean => h.kind !== 'camp';
/** Every town of a size has these, whether an author has thought of them or not. */
const USUAL: Readonly<Record<HubDraft['kind'], readonly string[]>> = { camp: [], village: ['chapel', 'smithy', 'tithe_barn'], town: ['stables', 'watch_house'], city: ['tree_ring*3', 'stables', 'watch_house', 'warehouse', 'fountain'] };

/** What does the work of something else in another country. */
const STANDS_FOR: Readonly<Record<string, readonly string[]>> = { smithy: ['lava_forge'], chapel: ['mead_hall', 'altar_stone', 'temple_face', 'spirit_poles', 'tomb_gate'], tithe_barn: ['barn', 'mead_hall'] };
/** Asked a hundred thousand times for one town, and water is slow to answer: every metre is asked once. What lies further off than a town reaches is not asked at all. */
const SHEET = 1024, OFF_SHEET = 700;
function realmLand(self: string, x0: number, z0: number): TownLand {
  const near = (x: number, z: number): boolean => Math.abs(x - x0) < OFF_SHEET && Math.abs(z - z0) < OFF_SHEET, others = contSites().filter((s) => s.id !== self && ['ruin', 'dungeon', 'landmark'].includes(s.kind)).map((s) => ({ x: s.x, z: s.z, rr: sq(Math.min(s.r, 30) + 5) })), finds = SPOTS[regionIn(self)] ?? [];
  const hers = others.filter((s) => near(s.x, s.z)), kept = finds.filter((f) => near(f[2], f[3])), sheet = new Uint8Array(SHEET * SHEET), i0 = Math.round(x0) - SHEET / 2, k0 = Math.round(z0) - SHEET / 2, inside = (x: number, z: number): boolean => Math.abs(x - x0) < SHEET / 2 && Math.abs(z - z0) < SHEET / 2;
  return {
    height: contHeight, roads: contRoads(), taken: (x, z) => { for (const s of inside(x, z) ? hers : others) { const dx = s.x - x, dz = s.z - z; if (dx * dx + dz * dz < s.rr) return true; } return false; }, kept: (x, z) => (inside(x, z) ? kept : finds).some((f) => sq(f[2] - x) + sq(f[3] - z) < 64),
    wet(x, z) { const i = Math.round(x), k = Math.round(z), u = i - i0, v = k - k0; if (u < 0 || v < 0 || u >= SHEET || v >= SHEET) return depthAt(i, k) > 0.08; const at = v * SHEET + u; return (sheet[at] ||= depthAt(i, k) > 0.08 ? 2 : 1) === 2; },
  };
}
const regionIn = (id: string): RegionId => id.split(':')[0] as RegionId;
function styleOf(region: RegionId): TownInput['style'] { const { fence } = cultureOf(region), side: Boundary = fence; return { front: fence === 'hedge' ? 'low_wall' : fence, side }; }

const made = new Map<string, Town>();
let madeFor: unknown = null;
const keyOfTown = (o: TownInput): string => `${o.id} ${o.stage} ${o.most}`, lookOf = (o: TownInput): Parameters<typeof buildTown>[2] => { const region = regionIn(o.id); return { culture: cultureOf(region).id, region }; };
function fresh(): void { if (madeFor !== contRoads()) { made.clear(); surfaces.clear(); madeFor = contRoads(); } }
/** For whoever wants to see them worked out once more: a test, a clock. */
export const forgetTowns = (): void => { made.clear(); surfaces.clear(); };
/** The town itself, worked out when somebody first asks. */
export function townOf(hub: Pick<HubPlan, 'town'>): Town | null {
  const { town: o } = hub; if (!o) return null; fresh();
  const key = keyOfTown(o); let t = made.get(key); if (!t) made.set(key, t = buildTown(o, realmLand(o.id, o.x, o.z), lookOf(o)));
  return t;
}
/** Or before anybody asks, in pieces of some milliseconds; null if there is nothing to do. That is what one should do: all at once it takes a quarter of a second. */
export function layTown(hub: Pick<HubPlan, 'town'>): Steps<void> | null {
  const { town: o } = hub; if (!o) return null; fresh();
  const key = keyOfTown(o); if (made.has(key)) return null;
  return (function* () { const t = yield* townSteps(o, realmLand(o.id, o.x, o.z), lookOf(o)); if (!made.has(key)) made.set(key, t); })();
}

/** One that somebody else has laid out from the same few lines, sent over as bare data: its streets are given back what a line can do. */
export function takeTown(hub: Pick<HubPlan, 'town'>, t: Town): void { fresh(); const key = keyOfTown(hub.town!); if (made.has(key)) return; for (const s of t.streets) if (!(s.line instanceof Line)) Object.setPrototypeOf(s.line, Line.prototype); made.set(key, t); }
/** Whether it has been worked out already, or is none that would have to be. */
export const townIsLaid = (hub: Pick<HubPlan, 'town'>): boolean => { if (!hub.town) return true; fresh(); return made.has(keyOfTown(hub.town)); };

const solids = new WeakMap<Town, Grid<Placed>>();
/** Metres from a point to the next thing between the houses that one would bump into; nine if there is none, nothing if one is indoors there. For whoever puts people there. */
function roomOf(t: Town, x: number, z: number): number {
  let g = solids.get(t); if (!g) { solids.set(t, g = new Grid(6)); for (const s of t.small) { const f = FOOTPRINTS[s.kind]; if (f.k === 'box' || f.k === 'circle') { const { hx, hz } = halvesOf(s.kind, s.s); g.round(s, s, hypot(hx, hz) + 2); } } }
  for (const s of t.structures) if (s.open && Math.abs(s.x - x) < 12 && Math.abs(s.z - z) < 12) { const room = insideOf(s); if (room && onFloor(s, room, x, z, 0.45)) return 0; }
  let d = 9; for (const s of g.at(x, z)) d = Math.min(d, FOOTPRINTS[s.kind].k === 'circle' ? hypot(s.x - x, s.z - z) - halvesOf(s.kind, s.s).hx : beyond({ x: s.x, z: s.z, yaw: s.yaw, ...halvesOf(s.kind, s.s) }, { x, z })); return d;
}
export const roomIn = (hub: Pick<HubPlan, 'town'>, x: number, z: number): number => { const t = townOf(hub); return t ? roomOf(t, x, z) : 9; };

/** Where whoever waits for travellers stands, from the stone: so far to its right as it looks, and so far behind it. */
export const BESIDE = { right: 4.5, back: 0.5 } as const;
/** What everybody wants to know of a town before anybody comes there (HubPlan). */
export function firstMorning(t: Town, square: Spot): Pick<HubPlan, 'ups' | 'paved' | 'sills'> {
  const { lift } = surfaceOf(t), { stone, input: { stage } } = t; let paved = 0; const reach = (p: Spot, r: number): void => { paved = Math.max(paved, hypot(p.x - square.x, p.z - square.z) + r); };
  for (const s of t.streets) if (madeOf(s.kind, stage) === 'stones') for (const p of s.line.points) reach(p, s.half + s.more);
  for (const p of t.paths) if (p.laid) for (const q of p.points) reach(q, p.half);
  if (t.market && !t.market.green && stage >= 5) for (const q of t.market.rim) reach(q, 0);
  const sills = t.structures.flatMap((s, i): [number, Sill][] => { const room = s.open && hypot(s.x - stone.x, s.z - stone.z) < 14 ? insideOf(s) : null; if (!room || !onSteps(s, room, stone.x, stone.z)) return []; const [a, b, c, d] = sillSpots(s, room).map((q) => lift(q.x, q.z)); return [[i, [a!, b!, c!, d!]]]; });
  // Where two streets meet the stones swell a little beyond both.
  const to = paved > 0 ? Math.ceil(paved) + 4 : 0, c = cos(stone.yaw), n = sin(stone.yaw), mm = (v: number): number => Math.round(v * 1000) / 1000;
  const spots = [stone, { x: stone.x - c * BESIDE.right - n * BESIDE.back, z: stone.z + n * BESIDE.right - c * BESIDE.back }, ...contSites().filter((s) => s.kind === 'waystone' && hypot(s.x - square.x, s.z - square.z) < to)];
  return { ups: spots.map((p) => [mm(p.x - stone.x), mm(p.z - stone.z), lift(p.x, p.z)] as const), paved: to, ...(sills.length ? { sills } : {}) };
}

export function hubOfTown(id: string, h: HubDraft, site: Site, as: Partial<Pick<TownInput, 'stage' | 'most' | 'wanted' | 'wall' | 'beside'>> = {}): HubPlan {
  const region = regionIn(id), wanted = [...h.build, ...USUAL[h.kind].filter((k) => !h.build.some((b) => b.split('*')[0] === k) && !(STANDS_FOR[k] ?? []).some((q) => h.build.some((b) => b.split('*')[0] === q))).map((k) => `${k}?`)], homes = h.build.flatMap((w) => { const [k, n = '1'] = w.split('*') as [string, string?]; return ELSEWHERE.has(k as StructureKind) ? Array.from({ length: Number(n) }, () => k as StructureKind) : []; }), { fields } = cultureOf(region);
  const mm = (v: number): number => Math.round(v * 1000) / 1000, input: TownInput = { id, x: mm(site.x), z: mm(site.z), yaw: mm(site.yaw), stage: STAGE[h.kind], most: STAGE[h.kind], style: styleOf(region), wanted, wall: h.wall ?? null, ...(h.postern ? { postern: mm((Math.PI / 4) * (['s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw'] as const).indexOf(h.postern)) } : {}), ...(homes.length ? { homes } : {}), ...(fields === 'crops' || h.build.some((b) => b.startsWith('field')) ? {} : { fields }), ...as }, town = townOf({ town: input })!;
  const square: Spot = town.market ? { x: town.market.x, z: town.market.z } : { x: site.x, z: site.z }, r = Math.max(14, ...town.plots.flatMap((p) => p.quad.map((q) => hypot(q.x - square.x, q.z - square.z))), ...town.gates.map((g) => hypot(g.x - square.x, g.z - square.z)));
  const guards: Door[] = [], villagers: Spot[] = [], rng = mulberry32(hashString(`${id} people`));
  // Beside the way, a few steps inside, looking out.
  for (const g of town.gates) for (const side of [-1, 1]) if (guards.length < (h.guards ?? 0)) { const spots = [4, 2.4, 5.6, 0.8, 7.4, 9.5].flatMap((back) => [4.1, 3.3, 4.9, 2.6, 5.7].map((off) => ({ x: g.x + cos(g.yaw) * off * side - sin(g.yaw) * back, z: g.z - sin(g.yaw) * off * side - cos(g.yaw) * back, yaw: g.yaw }))); guards.push(spots.find((q) => roomOf(town, q.x, q.z) > 0.55) ?? spots[0]!); }
  // On land where no way leads anywhere there is nobody in the street either.
  for (let i = 0; i < 300 && town.streets.length > 0 && villagers.length < (h.villagers ?? 0); i++) { const s = town.streets[Math.floor(rng() * town.streets.length)]!, at = rng() * s.line.length, p = s.line.on(at), d = s.line.dir(at), side = rng() < 0.5 ? 1 : -1, off = s.half - 0.7, v = { x: p.x + d.uz * off * side, z: p.z - d.ux * off * side }; if (dry(v.x, v.z) && hypot(v.x - square.x, v.z - square.z) < r * 0.8 && villagers.every((o) => hypot(o.x - v.x, o.z - v.z) > 6)) villagers.push(v); }
  const own = town.streets.flatMap((s) => s.line.points.filter((_, i) => i % 2 === 0).map((p) => ({ x: mm(p.x), z: mm(p.z), r: s.half + s.more * 0.5 })));
  const more = firstMorning(town, square);
  return { structures: town.structures.map(({ kind, x, z, yaw, s, seed }) => ({ kind, x, z, yaw, s, seed })), open: town.structures.flatMap((s, i) => { const room = s.open ? insideOf(s) : null; return s.open && !(room && stepsOnRoad(s, room)) ? [i] : []; }), town: input, doors: town.doors, square, gates: town.gates, guards, villagers, wake: town.wake, stone: town.stone, chest: town.chest, lanes: own, r, far: Math.ceil(Math.max(r, ...town.strips.flatMap((q) => q.points.map((p) => hypot(p.x - square.x, p.z - square.z))))), ...more };
}

// ── What one walks on there ──
const surfaces = new Map<string, Surface>();
let near = new Map<number, HubPlan[]>();
const CELL = 64, keyOf = (x: number, z: number): number => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
/** Which towns have streets of their own to walk on. */
export function openSurfaces(hubs: readonly HubPlan[]): void {
  near = new Map(); surfaces.clear();
  for (const h of hubs) { if (!h.town) continue; const r = (h.far ?? h.r) + 24; for (let x = Math.floor((h.square.x - r) / CELL); x <= Math.floor((h.square.x + r) / CELL); x++) for (let z = Math.floor((h.square.z - r) / CELL); z <= Math.floor((h.square.z + r) / CELL); z++) { const k = x * 65536 + z, l = near.get(k); if (l) l.push(h); else near.set(k, [h]); } }
}
export const surfaceIn = (hub: HubPlan): Surface | null => { const t = townOf(hub); if (!t) return null; const key = `${t.input.id} ${t.input.stage}`; let s = surfaces.get(key); if (!s) surfaces.set(key, s = surfaceOf(t)); return s; };
/** Metres a street or a pavement lies above the land here; 0 where there is neither. */
export function liftAt(x: number, z: number): number { const l = near.get(keyOf(x, z)); let up = 0; if (l) for (const h of l) { if (h.paved !== undefined && sq(x - h.square.x) + sq(z - h.square.z) > h.paved * h.paved) continue; up = Math.max(up, writtenAt(h, x, z) ?? surfaceIn(h)!.lift(x, z)); } return up; }
function writtenAt(h: HubPlan, x: number, z: number): number | undefined { if (!h.ups) return undefined; const dx = x - h.stone.x, dz = z - h.stone.z; for (const [a, b, up] of h.ups) if (Math.abs(a - dx) < 0.004 && Math.abs(b - dz) < 0.004) return up; return undefined; }

/** Does this belong to a street, the market place or somebody's plot? Nothing grows there by itself. */
export function builtOver(x: number, z: number): boolean {
  const l = near.get(keyOf(x, z)); if (!l) return false;
  for (const h of l) { const t = townOf(h)!; if (surfaceIn(h)!.worn(x, z) < 0.7 || surfaceIn(h)!.field(x, z) < 0.4 || (t.market && within(t.market.rim, x, z)) || t.plots.some((p) => Math.abs(p.x - x) < 40 && Math.abs(p.z - z) < 40 && within(p.quad, x, z))) return true; }
  return false;
}

/** Asked of a country that is still being laid out: does this, or anything within `r` metres of it, belong to a plot, a street or a strip of corn of one of these towns? What lies between towns keeps off. */
export function tilledIn(hubs: readonly HubPlan[]): (x: number, z: number, r: number) => boolean {
  const all = hubs.flatMap((h) => { const t = townOf(h); return t ? [{ t, x: h.square.x, z: h.square.z, far: Math.max(h.far ?? 0, h.r) + 14 }] : []; });
  return (x, z, r) => all.some(({ t, x: tx, z: tz, far }) => hypot(tx - x, tz - z) < far + r && (t.plots.some((q) => Math.abs(q.x - x) < 60 && Math.abs(q.z - z) < 60 && toRim(q.quad, { x, z }) < r + 0.8) || t.strips.some((q) => q.points.some((c) => hypot(c.x - x, c.z - z) < q.half + r + 0.8)) || t.streets.some((q) => q.line.near({ x, z }).d < q.half + q.more + r + 0.6)));
}

/** What people put up first, by stage, where nobody has said anything else. */
export const GROWS: Readonly<Record<TownStage, readonly string[]>> = {
  1: ['campfire'], 2: ['campfire', 'notice_board'], 3: ['campfire', 'notice_board'], 4: ['well', 'notice_board', 'inn', 'smithy', 'store', 'chapel', 'tithe_barn'], 5: ['well', 'statue', 'notice_board', 'market*4', 'guildhall', 'inn', 'store', 'smithy', 'armory', 'chapel', 'storehouse', 'mage_tower', 'stables', 'watch_house', 'barn'],
  6: ['fountain', 'statue', 'well', 'notice_board', 'market*7', 'guildhall', 'inn*2', 'store*2', 'smithy*2', 'armory', 'chapel*2', 'storehouse', 'warehouse', 'mage_tower', 'stables', 'watch_house*2', 'keep'], 7: ['fountain', 'statue', 'notice_board', 'market*11', 'guildhall', 'inn*3', 'store*3', 'smithy*2', 'armory*2', 'chapel*3', 'storehouse', 'warehouse*2', 'mage_tower', 'stables*2', 'watch_house*3', 'keep', 'grand_spire'],
};
/** The same as one list, for a place that may become so large: everything with the stage at which it comes. */
export function growing(most: TownStage): string[] {
  const had = new Map<string, number>(), out: string[] = [];
  for (let s = 3; s <= most; s++) for (const w of GROWS[s as TownStage]) { const [k, n = '1'] = w.split('*') as [string, string?], more = Number(n) - (had.get(k) ?? 0); if (more > 0) { out.push(`${k}*${more}@${s}`); had.set(k, Number(n)); } }
  return out;
}
