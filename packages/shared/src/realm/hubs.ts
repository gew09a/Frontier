import type { Site } from '../continent/api.ts';
import { contRoadDistance, contRoads } from '../continent/index.ts';
import type { Structure, StructureKind } from '../frontier/layout.ts';
import { hashString, mulberry32, type Rng } from '../rng.ts';
import { beside, beyondBox, sizeOf, touch, type Box, type Street } from './boxes.ts';
import { CITY_ROOFS, cityStreets, rowHouse } from './city.ts';
import type { HubDraft } from './draft.ts';
import { depthAt, dry, unevenness, type Spot } from './ground.ts';
import { enclose, within, type Wall } from './walls.ts';
import { evenly } from './ways.ts';
import { hubOfTown, isBuilt } from './builtTown.ts';
import type { TownInput } from '../town/types.ts';
import type { Sill } from './sills.ts';

/**
 * Lays out a town, village or camp where the land has a site for one: along the road that is there, or along
 * a lane of its own where there is none. The author only says what stands there, the most important first.
 * The same site and the same list always give the same place, on the server and on every screen.
 */
export interface Door extends Spot { yaw: number }
export interface HubPlan {
  structures: Structure[];
  /** Spots before the doors: 'inn', 'cottage', 'cottage#2'. */
  doors: ReadonlyMap<string, Door>;
  square: Spot; gates: readonly Door[]; guards: readonly Door[]; villagers: readonly Spot[];
  /** Where the dead wake up. */
  wake: Door;
  /** Where the waystone stands, on the square and in nobody's way. */
  stone: Door;
  /** Where the storehouse keeps people's things, if it has one. */
  chest: Door | null;
  /** Streets the land knows nothing about, as beaten or paved ground: a circle every few steps. */
  lanes: readonly { x: number; z: number; r: number }[];
  /** Metres from the middle to the last house. */
  r: number;
  /** Laid out by the rules of town/: what was asked for, so that everybody can work out the rest (builtTown.ts). And which of its houses stand open. */
  town?: TownInput; open?: readonly number[];
  /** Metres from the square to the end of its last field, if it has any. */
  far?: number;
  /**
   * What the first morning asks of every town, long before anybody comes to one of them, and for which alone nobody works out a town: how high the
   * street lies above the land where somebody stands from the beginning, in metres from its stone (`ups`: the stone itself, whoever waits beside it,
   * a stone by the road within the town); how many metres from its square there are stones on the ground at all (`paved`); and the same height before
   * the doors of those houses, by their place in the list, on whose steps the stone almost stands (`sills`).
   */
  ups?: readonly (readonly [dx: number, dz: number, up: number])[]; paved?: number; sills?: readonly (readonly [i: number, heights: Sill])[];
}

/** Metres left between two buildings: room to walk, and for the camera. */
const ALLEY = 1.7;
/** What stands on the square, and how far from its middle. */
const ON_SQUARE: Readonly<Partial<Record<StructureKind, number>>> = { fountain: 0, well: 4.5, campfire: 3, statue: 5.5, waystone: 7, notice_board: 6.5, market: 8.5, banner: 5, gibbet: 9 };
/** What belongs outside, among the fields. */
const OUTSIDE: ReadonlySet<StructureKind> = new Set(['field', 'barn', 'windmill', 'haystack', 'scarecrow', 'burrow_hut', 'crypt', 'gravestone', 'angel_statue']);
const HOUSES: ReadonlySet<StructureKind> = new Set(['cottage', 'townhouse', 'longhouse', 'lodge']);
const AT_WATER: ReadonlySet<StructureKind> = new Set(['dock', 'rowboat', 'fish_rack']);
/** Shops stand closer to the street than cottages do. */
const SETBACK: Readonly<Partial<Record<StructureKind, number>>> = { inn: 2.4, store: 1.6, smithy: 2.2, armory: 1.8, market: 0.8, chapel: 3.4, guildhall: 3.2, townhouse: 1.2, mage_tower: 3 };

/** The roads through a place, each a point about every two metres; a lane where there is none. */
function streetsAt(site: Site, r: number, rng: Rng): Street[] {
  const out: Street[] = [];
  let near: { p: Spot; d: number } | null = null;
  for (const road of contRoads()) {
    let run: Spot[] = [];
    const flush = (): void => { if (run.length > 4) out.push({ points: run, half: road.half }); run = []; };
    for (const p of road.points.length > 1 && road.points.some((q) => Math.hypot(q.x - site.x, q.z - site.z) < r + 60) ? evenly(road.points, 2) : []) {
      const d = Math.hypot(p.x - site.x, p.z - site.z);
      if (!near || d < near.d) near = { p, d };
      if (d < r + 14) run.push(p); else flush();
    }
    flush();
  }
  // Nothing passes close enough: a lane from the road to the middle and on, or one of its own.
  if (!near || near.d > 9) {
    const yaw = near && near.d < r + 30 ? Math.atan2(near.p.x - site.x, near.p.z - site.z) : site.yaw, bend = (rng() - 0.5) * 0.7, points: Spot[] = [];
    for (let k = -r * 0.8; k <= (near && near.d < r + 30 ? near.d : r); k += 2) { const a = yaw + bend * Math.sin(k / r * 1.6); points.push({ x: site.x + Math.sin(a) * k, z: site.z + Math.cos(a) * k }); }
    out.push({ points: points.filter((p) => dry(p.x, p.z)), half: 1.9, own: true });
  }
  return out;
}

/** Metres from the middle to the edge, before the land has its say. */
export const HUB_R: Readonly<Record<HubDraft['kind'], number>> = { city: 95, town: 60, village: 40, camp: 18 };
/** How far places of a kind reach, in relation to each other: that much of the land between two of them is theirs. */
const REACHES: Readonly<Record<HubDraft['kind'], number>> = { camp: 40, village: 95, town: 125, city: 150 };
export function layOutHub(id: string, h: HubDraft, site: Site, others: readonly (Spot & { kind: HubDraft['kind'] })[] = []): HubPlan {
  if (isBuilt(h)) { const near = others.filter((o) => Math.hypot(o.x - site.x, o.z - site.z) < 260); return hubOfTown(id, h, site, near.length ? { beside: near.map((o) => ({ x: o.x, z: o.z, share: Math.round((REACHES[o.kind] / REACHES[h.kind]) * 100) / 100 })) } : {}); }
  const rng = mulberry32(hashString(`hub ${id}`)), size = HUB_R[h.kind], r = Math.max(size, Math.min(site.r, size * (h.kind === 'city' ? 1.12 : 1.4))), open = { city: 15, town: 11, village: 8, camp: 5 }[h.kind], alley = h.kind === 'city' ? 1.25 : ALLEY;
  const middle: Spot = { x: site.x, z: site.z }, streets = streetsAt(site, r, rng), city = h.kind === 'city' ? cityStreets(site, r, open, streets, rng) : null, quarters = city?.quarters ?? [], boxes: Box[] = [], kept: Box[] = [], structures: Structure[] = [], doors = new Map<string, Door>(), count: Record<string, number> = {};
  if (city) streets.push(...city.streets);
  const alongStreets = streets.flatMap((s) => s.points.map((p, i) => { const q = s.points[Math.min(i + 1, s.points.length - 1)]!, o = s.points[Math.max(0, i - 1)]!, l = Math.hypot(q.x - o.x, q.z - o.z) || 1; return { ...p, ux: (q.x - o.x) / l, uz: (q.z - o.z) / l, half: s.half, d: Math.hypot(p.x - middle.x, p.z - middle.z) }; }));
  const streetGap = (b: Box, wide = 0): number => alongStreets.reduce((m, p) => Math.min(m, Math.abs(p.x - b.x) > 22 || Math.abs(p.z - b.z) > 22 ? m : beyondBox(b, p.x, p.z) - p.half - wide), 99);
  const put = (kind: StructureKind, b: Box, s = 1): void => { structures.push({ kind, x: b.x, z: b.z, yaw: b.yaw, s, seed: Math.floor(rng() * 1e9) }); boxes.push(b); };
  const level = (b: Box, most: number): boolean => { const e = Math.max(b.hx, b.hz); return dry(b.x, b.z) && [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([i, k]) => { const p = beside(b, b.hx * i!, b.hz * k!); return dry(p.x, p.z); }) && unevenness(b.x, b.z, e) < most; };
  const free = (b: Box, gap: number): boolean => !boxes.some((o) => touch(o, b, gap)) && !kept.some((o) => touch(o, b, gap + 0.6));
  const name = (kind: string): string => { const n = count[kind] = (count[kind] ?? 0) + 1; return n === 1 ? kind : `${kind}#${n}`; };

  // ── The square ──
  const square = middle, wide = open;
  const wanted = h.build.flatMap((w) => { const [kind, n = '1'] = w.split('*'); return Array.from({ length: Number(n) }, () => kind as StructureKind); });
  for (const kind of wanted.filter((k) => ON_SQUARE[k] !== undefined)) {
    const from = ON_SQUARE[kind]!, { hx, hz } = sizeOf(kind), already = count[kind] ?? 0, most = kind === 'market' ? 3 : 1;
    // The great square has room for one of each. The next ones make the small squares worth crossing.
    const middle = quarters.length > 0 && already >= most ? quarters[(already - most) % quarters.length]! : square, open = middle === square ? wide : 8;
    let done = false;
    for (let i = 0; i < 90 && !done; i++) {
      const a = rng() * Math.PI * 2, d = from === 0 && i === 0 ? 0 : from + (i / 90) * open, b: Box = { x: middle.x + Math.sin(a) * d, z: middle.z + Math.cos(a) * d, hx, hz, yaw: a + Math.PI };
      if (streetGap(b) < 0.5 || !free(b, 1.5) || !level(b, 1)) continue;
      put(kind, b); doors.set(name(kind), { ...beside(b, 0, hz + 1.3), yaw: b.yaw }); done = true;
    }
  }
  // Its waystone, facing the middle: every hub has one, so the generator keeps the place.
  let stone: Door = { x: middle.x + open * 0.7, z: middle.z, yaw: -Math.PI / 2 };
  for (let i = 0; i < 72; i++) { const a = i * 2.4 + 0.7, d = open * 0.62 + i * 0.06, b: Box = { x: middle.x + Math.sin(a) * d, z: middle.z + Math.cos(a) * d, hx: 1, hz: 1, yaw: a + Math.PI }; if (streetGap(b) > 0.4 && free(b, 1.6) && level(b, 1)) { stone = { x: b.x, z: b.z, yaw: b.yaw }; break; } }
  kept.push({ ...stone, hx: 1, hz: 1 });
  quarters.forEach((q, i) => { kept.push({ ...q, hx: 6, hz: 6, yaw: 0 }); doors.set(i ? `quarter#${i + 1}` : 'quarter', { x: q.x + 4.5, z: q.z, yaw: -Math.PI / 2 }); });
  // ── Along the streets, the first ones nearest to the middle ──
  // Every place has a side it has grown to, and one where nobody wanted to live.
  const [lean, pull, side, waist] = [rng() * Math.PI * 2, 0.12 + rng() * 0.14, rng() * Math.PI * 2, 0.08 + rng() * 0.12];
  const out = (x: number, z: number): number => { const a = Math.atan2(x - middle.x, z - middle.z); return Math.hypot(x - middle.x, z - middle.z) / (1 + pull * Math.sin(a + lean) + waist * Math.sin(2 * a + side)); };
  const place = (kind: StructureKind): boolean => {
    // The second smith of a city has gone where the first one is not.
    const more = count[kind] ?? 0, own = quarters.length > 0 && more > 0 && !HOUSES.has(kind) ? quarters[(more - 1) % quarters.length]! : null;
    const s = kind === 'field' ? 1.2 + rng() * 0.3 : 0.96 + rng() * 0.08, { hx, hz } = sizeOf(kind, s), back = SETBACK[kind] ?? 2.8, tries: { b: Box; score: number }[] = [];
    if (OUTSIDE.has(kind)) {
      for (let i = 0; i < 160; i++) { const a = rng() * Math.PI * 2, d = r * (0.72 + rng() * 0.75); tries.push({ b: { x: middle.x + Math.sin(a) * d, z: middle.z + Math.cos(a) * d, hx, hz, yaw: a + Math.PI + (rng() - 0.5) * 0.9 }, score: d + rng() * 30 }); }
    } else {
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, d = open + hz + 1.5; tries.push({ b: { x: middle.x + Math.sin(a) * d, z: middle.z + Math.cos(a) * d, hx, hz, yaw: a + Math.PI }, score: d + rng() * 5 }); }
      for (const p of alongStreets) for (const side of [-1, 1]) {
        const off = (p.half + back + hz) * side + (rng() - 0.5) * 1.2 * side, x = p.x - p.uz * off, z = p.z + p.ux * off;
        tries.push({ b: { x, z, hx, hz, yaw: Math.atan2(p.uz * side, -p.ux * side) + (rng() - 0.5) * 0.16 }, score: (own ? Math.hypot(x - own.x, z - own.z) : out(x, z)) + rng() * 6 });
      }
      // Second row and back lanes, for places with more houses than street.
      for (let i = 0; i < 120; i++) { const a = rng() * Math.PI * 2, d = open + hz + rng() * (r - open), x = middle.x + Math.sin(a) * d, z = middle.z + Math.cos(a) * d; tries.push({ b: { x, z, hx, hz, yaw: a + Math.PI + (rng() - 0.5) * 0.5 }, score: out(x, z) + 26 }); }
    }
    tries.sort((a, b) => a.score - b.score);
    for (const { b } of tries) {
      const d = Math.hypot(b.x - middle.x, b.z - middle.z);
      if (d - Math.min(hx, hz) < open - 1 || (!OUTSIDE.has(kind) && d > r) || streetGap(b, kind === 'field' ? 1.5 : 0.7) < 0 || !free(b, kind === 'field' ? 1 : alley) || !level(b, kind === 'field' ? 3 : 1.7) || (wall && OUTSIDE.has(kind) && within(wall.line, b))) continue;
      put(kind, b, s);
      doors.set(name(kind), { ...beside(b, 0, hz + 1.4), yaw: b.yaw });
      return true;
    }
    return false;
  };
  let wall: Wall | null = null;
  for (const kind of wanted) if (ON_SQUARE[kind] === undefined && !AT_WATER.has(kind) && !OUTSIDE.has(kind)) place(kind);
  if (city) for (let i = structures.length, miss = 0; i < CITY_ROOFS && miss < 6; i++) if (!place(rowHouse(rng))) miss++;
  // ── At the water, if there is any ──
  const shores: Door[] = [];
  if (wanted.some((k) => AT_WATER.has(k))) for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    for (let d = open; d < r * 1.9; d += 2) { const x = middle.x + Math.sin(a) * d, z = middle.z + Math.cos(a) * d; if (depthAt(x, z) > 0.35) { shores.push({ x, z, yaw: a }); break; } }
  }
  shores.sort((a, b) => Math.hypot(a.x - middle.x, a.z - middle.z) - Math.hypot(b.x - middle.x, b.z - middle.z));
  for (const kind of wanted.filter((k) => AT_WATER.has(k))) {
    const at = { dock: [2.5], rowboat: [-1.5], fish_rack: [6, 9, 13] }[kind as 'dock'].flatMap((inland) => shores.map((s): Box => ({ x: s.x - Math.sin(s.yaw) * inland, z: s.z - Math.cos(s.yaw) * inland, ...sizeOf(kind), yaw: kind === 'dock' ? s.yaw : s.yaw + 0.5 }))).find((b) => free(b, 1.2));
    if (at) { put(kind, at); doors.set(name(kind), { ...beside(at, 0, -(at.hz + 1.2)), yaw: at.yaw + Math.PI }); }
  }

  const reach = boxes.reduce((m, b, i) => (OUTSIDE.has(structures[i]!.kind) ? m : Math.max(m, Math.hypot(b.x - middle.x, b.z - middle.z) + Math.max(b.hx, b.hz))), open + 4);
  wall = h.wall ? enclose(h.wall, middle, boxes.filter((_, i) => !OUTSIDE.has(structures[i]!.kind) && !AT_WATER.has(structures[i]!.kind)), streets, open, rng) : null;
  const gates: Door[] = wall ? wall.gates : [];
  if (wall) for (const w of wall.pieces) { structures.push(w); const f = sizeOf(w.kind, w.s); boxes.push({ x: w.x, z: w.z, hx: w.kind.endsWith('gate') ? 0.1 : f.hx, hz: w.kind.endsWith('gate') ? 0.1 : f.hz, yaw: w.yaw }); }
  else for (const s of streets.filter((s) => !s.inner)) for (const [p, q] of [[s.points[0], s.points[3]], [s.points.at(-1), s.points.at(-4)]] as const) if (p && q && Math.hypot(p.x - middle.x, p.z - middle.z) > reach * 0.6) gates.push({ x: p.x, z: p.z, yaw: Math.atan2(p.x - q.x, p.z - q.z) });

  // ── What belongs outside ──
  for (const kind of wanted) if (OUTSIDE.has(kind)) place(kind);

  // ── What makes it look lived in ──
  const small = (kind: StructureKind, x: number, z: number, yaw = 0): void => { const b: Box = { x, z, ...sizeOf(kind), yaw }; if (streetGap(b) > -0.2 && free(b, 0.25) && dry(x, z)) put(kind, b); };
  for (const [i, s] of structures.slice(0, boxes.length).entries()) {
    const b = boxes[i]!, side = i % 2 ? 1 : -1;
    if (['inn', 'store', 'smithy', 'storehouse', 'armory'].includes(s.kind)) { const p = beside(b, (b.hx + 1) * side, b.hz * 0.5); small(i % 3 === 0 ? 'crates' : 'barrels', p.x, p.z); }
    if (['cottage', 'lodge', 'smithy', 'longhouse'].includes(s.kind) && rng() < 0.6) { const p = beside(b, (b.hx + 1.2) * -side, -b.hz * 0.3); small('log_pile', p.x, p.z, b.yaw + Math.PI / 2); }
    if (s.kind === 'cottage' && h.kind !== 'camp' && rng() < 0.45) { const p = beside(b, b.hx * 0.7 * side, b.hz + 0.8); small('flower_bed', p.x, p.z, b.yaw); }
  }
  if (h.kind !== 'camp') for (const s of streets) for (let i = 4, k = 0; i < s.points.length - 2; i += 8, k++) {
    const p = s.points[i]!, q = s.points[i + 1]!, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, off = (s.half + 0.9) * (k % 2 ? 1 : -1), x = p.x - ((q.z - p.z) / l) * off, z = p.z + ((q.x - p.x) / l) * off;
    if (Math.hypot(x - middle.x, z - middle.z) < reach + 2) small('lamp_post', x, z);
  }
  for (const g of gates.slice(0, 3)) {
    // Beside the road and not in it, on whichever side of the gate there is room.
    const p = [4.6, 5.3, 6, 6.8, -4.6, -5.3, -6, -6.8].map((r) => ({ x: g.x + Math.cos(g.yaw) * r + Math.sin(g.yaw) * 4, z: g.z - Math.sin(g.yaw) * r + Math.cos(g.yaw) * 4 })).find((q) => contRoadDistance(q.x, q.z) > 2.1); if (p) small('signpost', p.x, p.z, g.yaw);
  }

  // ── People ──
  const roomFor = (x: number, z: number, gap = 0.9): boolean => dry(x, z) && !boxes.some((b) => beyondBox(b, x, z) < gap) && !kept.some((b) => beyondBox(b, x, z) < gap + 0.8);
  const guards: Door[] = [];
  for (const g of gates) for (const side of [-1, 1]) {
    if (guards.length >= (h.guards ?? 0)) break;
    // Beside the way, a few steps inside, looking out.
    const x = g.x + Math.cos(g.yaw) * 4.4 * side - Math.sin(g.yaw) * 5, z = g.z - Math.sin(g.yaw) * 4.4 * side - Math.cos(g.yaw) * 5;
    if (roomFor(x, z, 0.6)) guards.push({ x, z, yaw: g.yaw });
  }
  const villagers: Spot[] = [];
  for (let i = 0; i < 300 && villagers.length < (h.villagers ?? 0); i++) { const a = rng() * Math.PI * 2, d = 4 + rng() * reach * 0.8, x = middle.x + Math.sin(a) * d, z = middle.z + Math.cos(a) * d; if (roomFor(x, z) && villagers.every((v) => Math.hypot(v.x - x, v.z - z) > 5)) villagers.push({ x, z }); }
  let wake: Door = { ...middle, yaw: site.yaw };
  for (let i = 0; i < 60; i++) { const a = i * 2.4, d = i * 0.2, x = middle.x + Math.sin(a) * d, z = middle.z + Math.cos(a) * d; if (roomFor(x, z, 1)) { wake = { x, z, yaw: a }; break; } }
  const store = doors.get('storehouse');
  return { structures, doors, square: middle, gates, guards, villagers, wake, stone, chest: store ? { x: store.x + Math.cos(store.yaw) * 1.5, z: store.z - Math.sin(store.yaw) * 1.5, yaw: store.yaw } : null, lanes: streets.filter((s) => s.own).flatMap((s) => s.points.filter((_, i) => i % 2 === 0).map((p) => ({ x: p.x, z: p.z, r: s.half + 0.5 }))), r: wall ? Math.max(reach, wall.r) : reach };
}
