import type { Site } from '../continent/api.ts';
import { contRoads } from '../continent/index.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../frontier/layout.ts';
import { hashString, mulberry32, type Rng } from '../rng.ts';
import type { HubDraft } from './draft.ts';
import { depthAt, dry, unevenness, type Spot } from './ground.ts';
import { evenly } from './ways.ts';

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
}

interface Box extends Spot { hx: number; hz: number; yaw: number }
interface Street { points: Spot[]; half: number; /** Laid out here, not by the land. */ own?: boolean; /** Ends inside the wall. */ inner?: boolean }

/** Metres left between two buildings: room to walk, and for the camera. */
const ALLEY = 1.7;
/** What stands on the square, and how far from its middle. */
const ON_SQUARE: Readonly<Partial<Record<StructureKind, number>>> = { fountain: 0, well: 4.5, campfire: 3, statue: 5.5, waystone: 7, notice_board: 6.5, market: 8.5, banner: 5, gibbet: 9 };
/** What belongs outside, among the fields. */
const OUTSIDE: ReadonlySet<StructureKind> = new Set(['field', 'barn', 'windmill', 'haystack', 'scarecrow', 'burrow_hut', 'crypt', 'gravestone', 'angel_statue']);
const AT_WATER: ReadonlySet<StructureKind> = new Set(['dock', 'rowboat', 'fish_rack']);
/** Shops stand closer to the street than cottages do. */
const SETBACK: Readonly<Partial<Record<StructureKind, number>>> = { inn: 2.4, store: 1.6, smithy: 2.2, armory: 1.8, market: 0.8, chapel: 3.4, guildhall: 3.2, townhouse: 1.2, mage_tower: 3 };

export const sizeOf = (kind: StructureKind, s = 1): { hx: number; hz: number } => {
  const f = FOOTPRINTS[kind];
  if (f.k === 'none') return kind === 'field' ? { hx: 5.5 * s, hz: 4.5 * s } : kind === 'dock' ? { hx: 1.4, hz: 5 } : { hx: 0.8, hz: 0.8 };
  return f.k === 'circle' ? { hx: f.r * s, hz: f.r * s } : { hx: f.hx * s, hz: f.hz };
};

/** Do two turned boxes come closer than `gap`? Separating axes, the way it has always been done. */
function touch(a: Box, b: Box, gap: number): boolean {
  const dx = b.x - a.x, dz = b.z - a.z, far = Math.hypot(a.hx, a.hz) + Math.hypot(b.hx, b.hz) + gap;
  if (dx * dx + dz * dz > far * far) return false;
  for (const [p, q] of [[a, b], [b, a]] as const) {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), t = q.yaw - p.yaw, ct = Math.abs(Math.cos(t)), st = Math.abs(Math.sin(t));
    if (Math.abs(dx * c - dz * s) > p.hx + q.hx * ct + q.hz * st + gap || Math.abs(dx * s + dz * c) > p.hz + q.hx * st + q.hz * ct + gap) return false;
  }
  return true;
}
/** Metres from a point to a box, 0 inside. */
function beyondBox(b: Box, x: number, z: number): number {
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z;
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz));
}
/** A point given in the box's own terms: `right` of its middle, `before` its middle. */
const beside = (b: Box, right: number, before: number): Spot => ({ x: b.x + Math.cos(b.yaw) * right + Math.sin(b.yaw) * before, z: b.z - Math.sin(b.yaw) * right + Math.cos(b.yaw) * before });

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

/** What makes a city of it: spokes where the land's roads leave too wide a gap, a crooked ring that ties them together, and a small square on three of the crossings. */
function cityStreets(site: Site, r: number, open: number, roads: readonly Street[], rng: Rng): { streets: Street[]; quarters: Spot[] } {
  const TAU = Math.PI * 2, out: Street[] = [], a1 = rng() * TAU, a2 = rng() * TAU;
  const ringAt = (a: number): number => r * 0.53 * (1 + 0.09 * Math.sin(a * 2 + a1) + 0.05 * Math.sin(a * 3 + a2));
  /** Leaves out what lies in a river: a street has two ends there. */
  const lay = (points: Spot[], half: number): void => { let run: Spot[] = []; const flush = (): void => { if (run.length > 6) out.push({ points: run, half, own: true, inner: true }); run = []; }; for (const p of points) if (dry(p.x, p.z)) run.push(p); else flush(); flush(); };
  const ways = roads.flatMap((s) => { const e = s.points.filter((p) => Math.abs(Math.hypot(p.x - site.x, p.z - site.z) - r * 0.7) < 1.6); return e.map((p) => Math.atan2(p.x - site.x, p.z - site.z)); });
  const taken = ways.filter((a, i) => ways.findIndex((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.3) === i);
  if (taken.length === 0) taken.push(site.yaw);
  while (taken.length < 8) {
    const s = [...taken].map((a) => (a + TAU) % TAU).sort((a, b) => a - b);
    let at = 0, wide = 0;
    s.forEach((a, i) => { const gap = (i + 1 < s.length ? s[i + 1]! : s[0]! + TAU) - a; if (gap > wide) { wide = gap; at = a; } });
    if (wide < 1.05) break;
    const n = Math.max(2, Math.round(wide / 0.95)), a = at + wide / n + (rng() - 0.5) * 0.16, bend = (rng() - 0.5) * 0.3, points: Spot[] = [];
    for (let d = open * 0.8; d < r * 0.9; d += 2) { const b = a + bend * (d / r) ** 2; points.push({ x: site.x + Math.sin(b) * d, z: site.z + Math.cos(b) * d }); }
    taken.push(a);
    lay(points, 1.9);
  }
  const ring: Spot[] = [], n = Math.round((TAU * r * 0.53) / 2);
  for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, d = ringAt(a); ring.push({ x: site.x + Math.sin(a) * d, z: site.z + Math.cos(a) * d }); }
  lay(ring, 2);
  const quarters: Spot[] = [], order = [...taken].sort((a, b) => a - b), first = Math.floor(rng() * order.length);
  for (let i = 0; i < order.length && quarters.length < 3; i++) { const a = order[(first + i * Math.max(1, Math.round(order.length / 3))) % order.length]!, d = ringAt(a), q = { x: site.x + Math.sin(a) * d, z: site.z + Math.cos(a) * d }; if (dry(q.x, q.z) && unevenness(q.x, q.z, 8) < 2 && quarters.every((o) => Math.hypot(o.x - q.x, o.z - q.z) > 40)) quarters.push(q); }
  return { streets: out, quarters };
}

/** Metres from the middle to the edge, before the land has its say. */
export const HUB_R: Readonly<Record<HubDraft['kind'], number>> = { city: 95, town: 60, village: 40, camp: 18 };
export function layOutHub(id: string, h: HubDraft, site: Site): HubPlan {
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
  const place = (kind: StructureKind): boolean => {
    const s = kind === 'field' ? 1.2 + rng() * 0.3 : 0.96 + rng() * 0.08, { hx, hz } = sizeOf(kind, s), back = SETBACK[kind] ?? 2.8, tries: { b: Box; score: number }[] = [];
    if (OUTSIDE.has(kind)) {
      for (let i = 0; i < 160; i++) { const a = rng() * Math.PI * 2, d = r * (0.72 + rng() * 0.75); tries.push({ b: { x: middle.x + Math.sin(a) * d, z: middle.z + Math.cos(a) * d, hx, hz, yaw: a + Math.PI + (rng() - 0.5) * 0.9 }, score: d + rng() * 30 }); }
    } else {
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, d = open + hz + 1.5; tries.push({ b: { x: middle.x + Math.sin(a) * d, z: middle.z + Math.cos(a) * d, hx, hz, yaw: a + Math.PI }, score: d + rng() * 5 }); }
      for (const p of alongStreets) for (const side of [-1, 1]) {
        const off = (p.half + back + hz) * side + (rng() - 0.5) * 1.2 * side, x = p.x - p.uz * off, z = p.z + p.ux * off;
        tries.push({ b: { x, z, hx, hz, yaw: Math.atan2(p.uz * side, -p.ux * side) + (rng() - 0.5) * 0.16 }, score: Math.hypot(x - middle.x, z - middle.z) + rng() * 6 });
      }
      // Second row and back lanes, for places with more houses than street.
      for (let i = 0; i < 120; i++) { const a = rng() * Math.PI * 2, d = open + hz + rng() * (r - open); tries.push({ b: { x: middle.x + Math.sin(a) * d, z: middle.z + Math.cos(a) * d, hx, hz, yaw: a + Math.PI + (rng() - 0.5) * 0.5 }, score: d + 26 }); }
    }
    tries.sort((a, b) => a.score - b.score);
    for (const { b } of tries) {
      const d = Math.hypot(b.x - middle.x, b.z - middle.z);
      if (d - Math.min(hx, hz) < open - 1 || (!OUTSIDE.has(kind) && d > r) || streetGap(b, kind === 'field' ? 1.5 : 0.7) < 0 || !free(b, kind === 'field' ? 1 : alley) || !level(b, kind === 'field' ? 3 : 1.7)) continue;
      put(kind, b, s);
      doors.set(name(kind), { ...beside(b, 0, hz + 1.4), yaw: b.yaw });
      return true;
    }
    return false;
  };
  for (const kind of wanted) if (ON_SQUARE[kind] === undefined && !AT_WATER.has(kind)) place(kind);
  // ── At the water, if there is any ──
  const shores: Door[] = [];
  if (wanted.some((k) => AT_WATER.has(k))) for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    for (let d = open; d < r * 1.9; d += 2) { const x = middle.x + Math.sin(a) * d, z = middle.z + Math.cos(a) * d; if (depthAt(x, z) > 0.35) { shores.push({ x, z, yaw: a }); break; } }
  }
  shores.sort((a, b) => Math.hypot(a.x - middle.x, a.z - middle.z) - Math.hypot(b.x - middle.x, b.z - middle.z));
  for (const kind of wanted.filter((k) => AT_WATER.has(k))) {
    const inland = { dock: 2.5, rowboat: -1.5, fish_rack: 6 }[kind as 'dock'], at = shores.map((s): Box => ({ x: s.x - Math.sin(s.yaw) * inland, z: s.z - Math.cos(s.yaw) * inland, ...sizeOf(kind), yaw: kind === 'dock' ? s.yaw : s.yaw + 0.5 })).find((b) => free(b, 1.2));
    if (at) { put(kind, at); doors.set(name(kind), { ...beside(at, 0, -(at.hz + 1.2)), yaw: at.yaw + Math.PI }); }
  }

  const reach = boxes.reduce((m, b, i) => (OUTSIDE.has(structures[i]!.kind) ? m : Math.max(m, Math.hypot(b.x - middle.x, b.z - middle.z) + Math.max(b.hx, b.hz))), open + 4);
  const wall = h.wall ? enclose(h.wall, middle, boxes.filter((_, i) => !OUTSIDE.has(structures[i]!.kind) && !AT_WATER.has(structures[i]!.kind)), streets.filter((s) => !s.inner), open, rng, city ? 24 : 15) : null;
  const gates: Door[] = wall ? wall.gates : [];
  if (wall) for (const w of wall.pieces) { structures.push(w); const f = sizeOf(w.kind, w.s); boxes.push({ x: w.x, z: w.z, hx: w.kind.endsWith('gate') ? 0.1 : f.hx, hz: w.kind.endsWith('gate') ? 0.1 : f.hz, yaw: w.yaw }); }
  else for (const s of streets.filter((s) => !s.inner)) for (const [p, q] of [[s.points[0], s.points[3]], [s.points.at(-1), s.points.at(-4)]] as const) if (p && q && Math.hypot(p.x - middle.x, p.z - middle.z) > reach * 0.6) gates.push({ x: p.x, z: p.z, yaw: Math.atan2(p.x - q.x, p.z - q.z) });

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
  for (const g of gates.slice(0, 3)) small('signpost', g.x + Math.cos(g.yaw) * 4.6 + Math.sin(g.yaw) * 4, g.z - Math.sin(g.yaw) * 4.6 + Math.cos(g.yaw) * 4, g.yaw);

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

/** A wall round everything that needs one: it follows the backs of the houses, and opens where a street goes through. */
function enclose(kind: NonNullable<HubDraft['wall']>, middle: Spot, boxes: readonly Box[], streets: readonly Street[], open: number, rng: Rng, N: number): { pieces: Structure[]; gates: Door[]; r: number } {
  const radii: number[] = [], turn = rng() * 0.4;
  for (let i = 0; i < N; i++) {
    const a = turn + (i / N) * Math.PI * 2;
    let far = open + 9;
    for (const b of boxes) {
      const e = Math.hypot(b.hx, b.hz), dx = b.x - middle.x, dz = b.z - middle.z, along = dx * Math.sin(a) + dz * Math.cos(a), across = Math.abs(dx * Math.cos(a) - dz * Math.sin(a));
      if (along > 0 && across < e + along * 0.24) far = Math.max(far, along + e + 3.4);
    }
    radii.push(far + rng() * 2);
  }
  const at = (i: number): Spot => { const k = (i + N) % N, d = Math.max(radii[k]!, (radii[(k + 1) % N]! + radii[(k + N - 1) % N]!) / 2 - 1), a = turn + (k / N) * Math.PI * 2; return { x: middle.x + Math.sin(a) * d, z: middle.z + Math.cos(a) * d }; };
  const gateKind: StructureKind | null = kind === 'palisade' ? 'palisade_gate' : kind === 'stone_wall' ? 'stone_gate' : null, g = gateKind ? FOOTPRINTS[gateKind] : null, gap = g?.k === 'gate' ? g.hx : 3.2, w = FOOTPRINTS[kind], hx = w.k === 'box' ? w.hx : 2;
  const pieces: Structure[] = [], gates: Door[] = [], add = (k: StructureKind, x: number, z: number, yaw: number, s = 1): void => { pieces.push({ kind: k, x, z, yaw, s, seed: Math.floor(rng() * 1e9) }); };
  for (let i = 0; i < N; i++) {
    const a = at(i), b = at(i + 1), len = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / len, uz = (b.z - a.z) / len, cuts: number[] = [];
    for (const s of streets) for (let k = 1; k < s.points.length; k++) {
      const p = s.points[k - 1]!, q = s.points[k]!, sp = (p.x - a.x) * uz - (p.z - a.z) * ux, sq = (q.x - a.x) * uz - (q.z - a.z) * ux;
      if (sp * sq > 0 || sp === sq) continue;
      const t = sp / (sp - sq), x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t, l = (x - a.x) * ux + (z - a.z) * uz;
      if (l < 0 || l > len || gates.some((o) => Math.hypot(o.x - x, o.z - z) < 14)) continue;
      // The gate stands across the wall, not across the street: a leaning gate between straight walls looks like an accident.
      const mid = Math.max(gap, Math.min(len - gap, l)), gx = a.x + ux * mid, gz = a.z + uz * mid, yaw = Math.atan2(-uz, ux), out = (gx - middle.x) * Math.sin(yaw) + (gz - middle.z) * Math.cos(yaw) > 0 ? yaw : yaw + Math.PI;
      if (gateKind) add(gateKind, gx, gz, out);
      gates.push({ x: gx, z: gz, yaw: out }); cuts.push(mid);
    }
    let from = 0;
    for (const c of [...cuts.sort((x, y) => x - y).flatMap((m) => [[from, m - gap, from = m + gap]]), [from, len, 0]] as [number, number, number][]) {
      const n = Math.max(1, Math.round((c[1] - c[0]) / (hx * 2)));
      if (c[1] - c[0] < 0.8) continue;
      // Nobody builds a fence into the river.
      for (let k = 0; k < n; k++) { const l = c[0] + ((c[1] - c[0]) * (k + 0.5)) / n, x = a.x + ux * l, z = a.z + uz * l; if (dry(x, z)) add(kind, x, z, Math.atan2(-uz, ux), (c[1] - c[0]) / n / (hx * 2)); }
    }
    if ((kind === 'palisade' || kind === 'stone_wall') && i % 3 === 0 && dry(a.x, a.z)) add(kind === 'palisade' ? 'watchtower' : 'round_tower', a.x, a.z, Math.atan2(middle.x - a.x, middle.z - a.z));
  }
  return { pieces, gates, r: Math.max(...radii) + 1 };
}
