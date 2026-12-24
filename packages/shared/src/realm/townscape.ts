import { CELL_M, type RegionId } from '../continent/api.ts';
import { growthDef } from '../continent/growth.ts';
import { contRoadDistance } from '../continent/index.ts';
import { findsNear } from '../finds/defs.ts';
import { FOOTPRINTS, type ScatterProp, type Structure, type StructureKind } from '../frontier/layout.ts';
import { hashString, mulberry32, type Rng } from '../rng.ts';
import { cultureOf, type CultureId } from '../settlements/cultures.ts';
import { BOOKS, bookOf } from './books.ts';
import { beside, beyondBox, outOf, sizeOf, touch, type Box } from './boxes.ts';
import { dry, unevenness, type Spot } from './ground.ts';
import { homeOf } from './homes.ts';
import type { HubPlan } from './hubs.ts';
import { realmCell } from './cell.ts';
import { cellKey, planOf, type Place, type RegionPlan } from './plan.ts';
import { wonderPieces } from './wonders.ts';

/**
 * What turns houses along a road into a town: an arch over the alley, a wall with a gate where two fronts leave a gap, benches
 * and tables on the square, and behind the houses what people keep there: beds, a pen, a few trees. It follows from the plan
 * as it is, so nothing is baked, nothing that stands moves, and nobody's door is blocked. The browser is not told where
 * guards and villagers stand (bake.ts), so nothing here may ask: both sides have to come to the same town.
 */
export interface Townscape { readonly structures: readonly Structure[]; readonly trees: readonly ScatterProp[] }
const NOTHING: Townscape = { structures: [], trees: [] };

const FRONTS: ReadonlySet<StructureKind> = new Set<StructureKind>(['cottage', 'longhouse', 'lodge', 'inn', 'townhouse', 'fine_house', 'smithy', 'store', 'armory', 'guildhall', 'storehouse', 'warehouse', 'stables', 'watch_house', 'harbour_house', 'chapel', 'mead_hall']);
/** Tall enough on both sides for a room over the alley. */
const TALL: ReadonlySet<StructureKind> = new Set<StructureKind>(['inn', 'townhouse', 'fine_house', 'store', 'guildhall', 'warehouse', 'watch_house', 'chapel']);
const WALLS: ReadonlySet<StructureKind> = new Set<StructureKind>(['palisade', 'palisade_gate', 'stone_wall', 'stone_gate', 'round_tower', 'watchtower', 'fence', 'hedge']);
const MIDDLES: readonly StructureKind[] = ['fountain', 'statue', 'well', 'campfire'];

/** What a yard is good for: things by where they are, the front of the nearest house being +z. `t`: a tree. */
type Piece = readonly [kind: StructureKind | 't', dx: number, dz: number, turn?: number, s?: number];
interface Use { r: number; pieces(side: StructureKind, r: Rng): readonly Piece[] }
const E = Math.PI / 2, row = (k: StructureKind, x: number, z: number, n: number, turn = 0): Piece[] => { const step = sizeOf(k).hx * 2; return Array.from({ length: n }, (_, i): Piece => { const t = (i - (n - 1) / 2) * step; return [k, turn ? x : x + t, turn ? z + t : z, turn]; }); };
const USES = {
  orchard: { r: 5.4, pieces: (side, r) => [['t', -2.7, -2.5], ['t', 2.5, -2.8], ['t', -2.4, 2.4], ['t', 2.8, 2.3], ['bench', 0, -0.2, r() * 0.6], ['barrels', 0.6, 3.6], ...row(side, 0, -5, 2)] },
  pen: { r: 5.2, pieces: (_side, r) => [...row('fence', 0, -3.6, 2), ...row('fence', -4.1, -1.8, 1, E), ...row('fence', -4.1, 2.2, 1, E), ...row('fence', 4.1, -1.8, 1, E), ...row('fence', -2, 4.1, 1), ['haystack', -2.2, -1.6, r() * 6, 0.72], ['log_pile', 2.3, -2.5, 0.06]] },
  beds: { r: 4.3, pieces: (side) => [['garden', 0, -1.9], ['garden', 0, 1.9], ...row(side, 0, -4, 1), ['barrels', 3.5, 0]] },
  garden: { r: 3.2, pieces: (side) => [['garden', 0, 0.4], ...row(side, 0, -2, 1)] },
  graves: { r: 3.2, pieces: (side, r) => [...[-1.9, -0.6, 0.8, 2].flatMap((x): Piece[] => [['gravestone', x + (r() - 0.5) * 0.3, 0.9, (r() - 0.5) * 0.3], ['gravestone', x + (r() - 0.5) * 0.3, -1.1, (r() - 0.5) * 0.3]]), ...row(side, 0, -2.6, 1)] },
  shade: { r: 2.1, pieces: () => [['t', 0, -0.3], ['bench', 0, 1.3]] },
  carts: { r: 2.6, pieces: (_side, r) => [['cart', -0.8, 0, (r() - 0.5) * 0.5], ['crates', 1.4, -0.9, r() * 6], ['barrels', 1.3, 1]] },
  tree: { r: 1.25, pieces: () => [['t', 0, 0]] },
  wood: { r: 1.7, pieces: (_side, r) => [['log_pile', 0, 0, (r() - 0.5) * 0.3]] },
  // Not everybody lives on beans.
  timber: { r: 2.9, pieces: (_side, r) => [['log_pile', -0.4, -1.1, 0.05], ['log_pile', -0.2, 0.9, (r() - 0.5) * 0.3], ['crates', 2, 0, r() * 6]] },
  hay: { r: 3.5, pieces: (_side, r) => [['haystack', -1.6, -1.2, r() * 6, 1.1], ['haystack', 1.4, -1.6, r() * 6, 0.9], ['haystack', -0.2, 1.7, r() * 6, 0.7], ['barrels', 2.4, 1]] },
  racks: { r: 2.6, pieces: (_side, r) => [['net_rack', 0, -1.2], ['fish_rack', 0.1, 0.7, (r() - 0.5) * 0.2], ['barrels', 1.9, 1.7]] },
  hides: { r: 2.4, pieces: (_side, r) => [['pelt_rack', -0.2, -1], ['pelt_rack', 0.2, 0.8, (r() - 0.5) * 0.4], ['barrels', 1.8, -0.2]] },
  horses: { r: 3.4, pieces: (_side, r) => [['horse_line', 0, -1], ['haystack', 1.9, 1.5, r() * 6, 0.65], ['barrels', -1.9, 1.3]] },
  drill: { r: 3.5, pieces: () => [['training_dummy', -1.9, -1.5], ['training_dummy', -0.4, -1.8], ['archery_butt', 1.9, -1.6], ['weapon_rack', -0.6, 1.8], ['bench', 2.1, 1.5]] },
  /** Where one sits in the evening. */
  fire: { r: 2.6, pieces: () => [['campfire', 0, 0], ['bench', 0, 1.8], ['bench', 1.8, -0.1, E], ['bench', -1.8, 0.1, E]] },
  awning: { r: 2.9, pieces: (_side, r) => [['awning', 0, 0], ['bench', -0.2, -0.7], ['crates', 1.5, 0.5, r() * 6]] },
  palms: { r: 2.8, pieces: () => [['t', -1.4, -1], ['t', 1.5, -0.6], ['t', -0.1, 1.5], ['bench', 0.1, 0]] },
  poles: { r: 1.6, pieces: () => [['spirit_poles', 0, -0.2], ['bench', 0, 1.1]] },
  post: { r: 1.9, pieces: () => [['carved_post', 0, -0.6], ['bench', 0, 0.9]] },
  runes: { r: 2.7, pieces: () => [['rune_stone', 0, -1.4], ['rune_stone', 1.4, 0.8, 1.9], ['rune_stone', -1.4, 0.8, -1.9]] },
  ore: { r: 2.4, pieces: (_side, r) => [['ore_cart', -0.7, 0, (r() - 0.5) * 0.4], ['crates', 1.4, -0.4, r() * 6], ['barrels', 1, 1.2]] },
  candles: { r: 2, pieces: () => [['gravestone', 0, -1], ['candle_cluster', 0, 0], ['bench', 0, 1.4]] },
  glow: { r: 1.6, pieces: () => [['glow_post', 0, -0.4], ['bench', 0, 0.9]] },
  bones: { r: 2.3, pieces: (_side, r) => [['bone_pile', 0, -0.9, r() * 6], ['pelt_rack', 0, 0.9]] },
  ruin: { r: 3, pieces: (_side, r) => [['ruin_wall', 0, -1.6], ['rubble', 1.3, 0.8, r() * 6, 0.8], ['t', -1.3, 0.9]] },
} satisfies Record<string, Use>;
type UseName = keyof typeof USES;
/** What people in a country keep behind their houses, in the order in which they want it. */
const WANTED: Readonly<Partial<Record<RegionId, readonly UseName[]>>> = {
  hollowdown: ['pen', 'orchard', 'beds', 'pen', 'garden', 'shade', 'garden', 'tree', 'wood', 'carts', 'garden', 'tree', 'shade', 'tree', 'garden', 'tree'],
  sallowfen: ['racks', 'beds', 'timber', 'racks', 'garden', 'shade', 'fire', 'wood', 'tree', 'racks', 'wood', 'tree'],
  elderwood: ['orchard', 'glow', 'beds', 'fire', 'shade', 'glow', 'timber', 'garden', 'tree', 'glow', 'tree', 'shade'],
  skerrow: ['racks', 'beds', 'fire', 'timber', 'racks', 'garden', 'shade', 'wood', 'racks', 'tree', 'carts', 'wood'],
  dawnreach: ['drill', 'orchard', 'beds', 'garden', 'shade', 'carts', 'garden', 'tree', 'shade', 'garden', 'tree', 'wood'],
  highmarch: ['drill', 'pen', 'hides', 'timber', 'post', 'fire', 'garden', 'hides', 'wood', 'tree', 'post', 'wood'],
  amberveldt: ['horses', 'hay', 'pen', 'poles', 'hay', 'garden', 'horses', 'carts', 'poles', 'tree', 'wood', 'tree'],
  jadewater: ['racks', 'palms', 'beds', 'palms', 'racks', 'garden', 'fire', 'tree', 'palms', 'tree', 'garden', 'tree'],
  sunscar: ['horses', 'palms', 'awning', 'palms', 'awning', 'carts', 'palms', 'awning', 'tree', 'carts', 'tree', 'tree'],
  frostmere: ['pen', 'timber', 'hides', 'fire', 'post', 'timber', 'hides', 'wood', 'tree', 'carts', 'wood', 'tree'],
  gloamwood: ['candles', 'timber', 'candles', 'garden', 'candles', 'shade', 'wood', 'fire', 'candles', 'wood', 'tree', 'tree'],
  palewaste: ['timber', 'hides', 'fire', 'timber', 'carts', 'hides', 'wood', 'post', 'wood', 'carts', 'tree', 'wood'],
  cinderlands: ['ore', 'fire', 'carts', 'ore', 'timber', 'tree', 'ore', 'wood', 'carts', 'tree', 'wood', 'ore'],
  stormcrown: ['runes', 'drill', 'pen', 'timber', 'fire', 'post', 'hides', 'garden', 'wood', 'tree', 'carts', 'wood'],
  wyrmspine: ['bones', 'fire', 'hides', 'carts', 'drill', 'bones', 'timber', 'wood', 'tree', 'hides', 'bones', 'wood'],
  riven: ['ruin', 'beds', 'carts', 'ruin', 'fire', 'garden', 'ore', 'shade', 'ruin', 'wood', 'tree'],
};
const USUAL: readonly UseName[] = ['beds', 'orchard', 'garden', 'shade', 'carts', 'garden', 'tree', 'wood', 'garden', 'tree', 'shade', 'tree'];

const made = new WeakMap<HubPlan, Townscape>();
export function townscapeOf(plan: RegionPlan, id: string, { hub }: Place): Townscape {
  if (!hub) return NOTHING;
  const known = made.get(hub);
  if (known) return known;
  const kind = bookOf(plan.region)?.draft.hubs[id.slice(plan.region.length + 1)]?.kind;
  const t = kind && kind !== 'camp' ? lay(plan, id, hub, kind === 'village') : NOTHING;
  made.set(hub, t);
  return t;
}

function lay(plan: RegionPlan, id: string, hub: HubPlan, small: boolean): Townscape {
  const rng = mulberry32(hashString(`${id} townscape`)), { square } = hub, culture = cultureOf(plan.region), out: Structure[] = [], spots: { x: number; z: number; on: keyof Planted; roll: number }[] = [];
  /** Sorted into squares of eight metres, each with all that is nearer to it than anybody asks for: a city has eight hundred things to look out for. */
  const around = new Map<number, { boxes: (Box & { far: number })[]; keep: { x: number; z: number; r: number }[] }>(), key = (i: number, k: number): number => (i + 4096) * 8192 + k + 4096, REACH = 6.2;
  const sort = (what: 'boxes' | 'keep', o: { x: number; z: number }, r: number): void => { const q = r + REACH; for (let i = Math.floor((o.x - q) / 8); i <= Math.floor((o.x + q) / 8); i++) for (let k = Math.floor((o.z - q) / 8); k <= Math.floor((o.z + q) / 8); k++) { const a = key(i, k); let l = around.get(a); if (!l) around.set(a, l = { boxes: [], keep: [] }); (l[what] as unknown[]).push(o); } };
  const near = (x: number, z: number, r: number): boolean => (x - square.x) ** 2 + (z - square.z) ** 2 < r * r;
  // Two hubs may share their houses, where one author has built what another one names.
  const there = plan.structures.filter((s) => near(s.x, s.z, hub.r + 26)), boxes: (Box & { far: number })[] = [], keep: { x: number; z: number; r: number }[] = [];
  const block = (s: Pick<Structure, 'kind' | 'x' | 'z' | 'yaw' | 's'>): void => { const f = FOOTPRINTS[s.kind], gate = f.k === 'gate', { hx, hz } = gate ? { hx: f.hx, hz: f.hz } : s.kind === 'garden' ? { hx: 2.7, hz: 1.6 } : sizeOf(s.kind, s.s); boxes.push({ x: s.x, z: s.z, yaw: s.yaw, hx, hz, far: Math.hypot(hx, hz) }); sort('boxes', boxes.at(-1)!, Math.hypot(hx, hz)); };
  for (const s of there) {
    block(s);
    // The way out of every door, and round the gates, where the guards are.
    const h = homeOf(s); if (h) { const p = beside({ x: s.x, z: s.z, yaw: s.yaw, hx: 0, hz: 0 }, h.room.door[0] * s.s, h.front + 1.7); keep.push({ ...p, r: 1.7 }); }
    if (s.kind.endsWith('_gate')) keep.push({ x: s.x, z: s.z, r: 8.5 });
  }
  for (const d of hub.doors.values()) keep.push({ x: d.x, z: d.z, r: 1.5 });
  for (const p of plan.people.values()) if (near(p.x, p.z, hub.r + 20)) keep.push({ x: p.x, z: p.z, r: 1.9 });
  for (const f of findsNear(square.x, square.z, hub.r + 20)) keep.push({ x: f.x, z: f.z, r: 5 });
  // Of what lies about in a town the browser knows only that nothing is to grow there.
  const own = new Set(there.map((s) => `${s.x.toFixed(2)} ${s.z.toFixed(2)}`)); for (const c of plan.clearings) if (c.r < 4 && near(c.x, c.z, hub.r + 6) && !own.has(`${c.x.toFixed(2)} ${c.z.toFixed(2)}`)) keep.push({ x: c.x, z: c.z, r: 2 });
  for (const l of hub.lanes) keep.push({ x: l.x, z: l.z, r: l.r + 0.3 });
  keep.push({ ...hub.wake, r: 2.6 }, { ...hub.stone, r: 3 }, ...(hub.chest ? [{ ...hub.chest, r: 1.8 }] : []));
  for (const k of keep) sort('keep', k, k.r);
  /** Metres to whatever is nearest, up to `most`; the road counts from its edge. */
  const room = (x: number, z: number, most: number, road = true): number => {
    const l = around.get(key(Math.floor(x / 8), Math.floor(z / 8))); let m = most;
    if (l) {
      for (const k of l.keep) { if (m <= 0) return 0; const dx = k.x - x, dz = k.z - z, q = m + k.r; if (dx * dx + dz * dz < q * q) m = Math.min(m, Math.hypot(dx, dz) - k.r); }
      for (const b of l.boxes) { if (m <= 0) return 0; const dx = b.x - x, dz = b.z - z, q = m + b.far; if (dx * dx + dz * dz < q * q) m = Math.min(m, beyondBox(b, x, z)); }
    }
    return m <= 0 ? 0 : road ? Math.min(m, contRoadDistance(x, z) - 0.9) : m;
  };
  const put = (k: StructureKind, x: number, z: number, yaw: number, s = 1, seed = Math.floor(rng() * 1e9)): void => { const t = { kind: k, x, z, yaw, s, seed }; out.push(t); block(t); };
  /** Room for this, with so much round it to get past. */
  const fits = (k: StructureKind, x: number, z: number, yaw: number, gap: number): boolean => { const f = sizeOf(k), b: Box = { x, z, yaw, hx: f.hx, hz: f.hz }, far = Math.hypot(f.hx, f.hz) + gap; const l = around.get(key(Math.floor(x / 8), Math.floor(z / 8))); return !l?.keep.some((q) => beyondBox(b, q.x, q.z) < q.r) && !l?.boxes.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (far + o.far) ** 2 && touch(b, o, gap)) && contRoadDistance(x, z) > Math.min(f.hx, f.hz) + 0.5 && dry(x, z); };

  // ── From front to front ──
  const fronts = there.filter((s) => FRONTS.has(s.kind)), side: StructureKind = culture.id === 'vale' && plan.region === 'hollowdown' ? 'low_wall' : culture.fence;
  for (const a of fronts) {
    const A = sizeOf(a.kind, a.s), c = Math.cos(a.yaw), n = Math.sin(a.yaw), from = beside({ ...a, hx: 0, hz: 0 }, A.hx, A.hz - 0.5);
    let best: { b: Structure; to: Spot; l: number } | null = null;
    for (const b of fronts) {
      const dx = b.x - a.x, dz = b.z - a.z; if (a === b || dx * dx + dz * dz > 400 || Math.cos(b.yaw - a.yaw) < 0.72 || dx * c - dz * n < 2) continue;
      const B = sizeOf(b.kind, b.s), to = beside({ ...b, hx: 0, hz: 0 }, -B.hx, B.hz - 0.5), l = Math.hypot(to.x - from.x, to.z - from.z), along = ((to.x - from.x) * c - (to.z - from.z) * n) / (l || 1);
      if (l > 0.9 && l < 9.5 && along > 0.78 && (!best || l < best.l)) best = { b, to, l };
    }
    if (!best) continue;
    const { b, to, l } = best, yaw = Math.atan2(-(to.z - from.z), to.x - from.x), x = (from.x + to.x) / 2, z = (from.z + to.z) / 2, ux = Math.cos(yaw), uz = -Math.sin(yaw), at = (t: number): Spot => ({ x: x + ux * t, z: z + uz * t });
    const clear = (t: number, half: number, deep: number): boolean => { const p = at(t), box: Box = { ...p, yaw, hx: half, hz: deep }; return !boxes.some((o) => (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < (o.far + half + 1) ** 2 && touch(box, o, 0)); };
    if (l < 3.5) { if (clear(0, Math.max(0.2, l / 2 - 0.35), 0.2)) { const over = TALL.has(a.kind) && TALL.has(b.kind); out.push({ kind: 'alley_arch', x, z, yaw, s: Math.max(0.74, l / 2.4), seed: 3 * Math.floor(rng() * 1e8) + (over && l > 1.9 ? 2 : rng() < 0.5 ? 0 : 1) }); } continue; }
    if (small && rng() < 0.35) continue;
    // The gate where one would walk, the rest is wall; nothing before a door, not even low.
    const rest = (l - 2.8) / 2, w = sizeOf(side).hx * 2; if (!clear(0, 1.2, 0.2) || unevenness(x, z, l / 2) > 1.4) continue;
    const parts = rest > 0.5 ? [-1, 1].flatMap((d) => { const k = Math.max(1, Math.round(rest / w)); return Array.from({ length: k }, (_, i) => ({ t: d * (1.4 + (rest * (i + 0.5)) / k), s: rest / k / w })); }) : [];
    if (parts.some((p) => !clear(p.t, (p.s * w) / 2 - 0.3, 0.15) || keep.some((q) => { const o = at(p.t); return beyondBox({ ...o, yaw, hx: (p.s * w) / 2, hz: 0.2 }, q.x, q.z) < Math.min(q.r, 1.1); }))) continue;
    put('yard_gate', x, z, yaw); for (const p of parts) { const o = at(p.t); put(side, o.x, o.z, yaw, p.s); }
  }

  // ── The square ──
  // Something in the middle that this place has and no other, if nobody has put it there yet: every country has its own (client env/continent/realm.ts).
  let marked = small || there.some((s) => s.kind === 'statue' && near(s.x, s.z, 20));
  for (const [want, size] of [[2.4, 1], [1.95, 1], [1.6, 0.8]] as const) for (let i = 0; i < 130 && !marked; i++) { const a = i * 2.4, d = 1 + i * 0.14, x = square.x + Math.sin(a) * d, z = square.z + Math.cos(a) * d; if (room(x, z, 3) < want || unevenness(x, z, 1.5) > 0.7 || !dry(x, z)) continue; put('statue', x, z, Math.atan2(square.x - x, square.z - z), size); marked = true; }
  const middle = MIDDLES.map((k) => [...there, ...out].find((s) => s.kind === k && near(s.x, s.z, 16))).find((s) => s) ?? null, wide = small ? 9 : 13;
  if (!small && !['desert', 'ash'].includes(culture.id)) for (let i = 0; i < 80; i++) { const a = i * 2.4 + rng() * 0.3, d = 5 + (i / 80) * (wide - 2), x = square.x + Math.sin(a) * d, z = square.z + Math.cos(a) * d; if (room(x, z, 4) < 3.7 || unevenness(x, z, 2.6) > 0.5) continue; put('tree_ring', x, z, rng() * 6); spots.push({ x, z, on: 'square', roll: rng() }); break; }
  if (middle) { const f = sizeOf(middle.kind, middle.s); for (let i = 0, k = 0; i < 12 && k < (small ? 2 : 3); i++) { const a = middle.yaw + (i * Math.PI) / 6 * 5, d = f.hx + 1.5, x = middle.x + Math.sin(a) * d, z = middle.z + Math.cos(a) * d; if (fits('bench', x, z, a, 0.45)) { put('bench', x, z, a); k++; } } }
  for (const s of there) {
    const f = sizeOf(s.kind, s.s), b: Box = { ...s, ...f };
    if (s.kind === 'inn') { let k = 0; for (const [u, v] of [[-4.4, 1.7], [4.4, 1.7], [-3, 2], [3, 2], [5.6, 1.6], [-5.6, 1.6], [-4.2, 3.4], [4.2, 3.4], [7.6, 0], [-7.6, 0]] as const) { const p = beside(b, u, f.hz + v); if (k < 2 && fits('tavern_table', p.x, p.z, s.yaw + 0.2, 0.55)) { put('tavern_table', p.x, p.z, s.yaw + (rng() - 0.5) * 0.5); k++; } } }
    if (s.kind === 'market') for (const u of [-1, 1]) { const p = beside(b, u * (f.hx + 1), -f.hz + 0.4); if (rng() < 0.7 && fits('crates', p.x, p.z, s.yaw, 0.15)) { put(rng() < 0.5 ? 'crates' : 'barrels', p.x, p.z, s.yaw + rng()); break; } }
    if (s.kind === 'guildhall' || s.kind === 'mead_hall') for (const u of [-1, 1]) { const p = beside(b, u * (f.hx - 1.2), f.hz + 0.75); if (fits('flower_bed', p.x, p.z, s.yaw, 0.1)) put('flower_bed', p.x, p.z, s.yaw); }
  }

  // ── Behind the houses ──
  /** Within the walls is where one can see the square, or could but for the houses. */
  const walls = hub.structures.filter((s) => WALLS.has(s.kind)).map((s) => { const f = FOOTPRINTS[s.kind], hx = (f.k === 'gate' ? f.hx : sizeOf(s.kind, s.s).hx) + 0.4, c = Math.cos(s.yaw) * hx, n = Math.sin(s.yaw) * hx; return { ax: s.x - c, az: s.z + n, bx: s.x + c, bz: s.z - n }; });
  const cross = (ax: number, az: number, bx: number, bz: number, x: number, z: number): boolean => (bx - ax) * (z - az) - (bz - az) * (x - ax) > 0;
  const inside = (x: number, z: number): boolean => { const d = Math.hypot(x - square.x, z - square.z); return d > 7 && d < hub.r * (walls.length ? 1.1 : 0.94) && !walls.some((w) => cross(x, z, square.x, square.z, w.ax, w.az) !== cross(x, z, square.x, square.z, w.bx, w.bz) && cross(w.ax, w.az, w.bx, w.bz, x, z) !== cross(w.ax, w.az, w.bx, w.bz, square.x, square.z)); };
  const free: { x: number; z: number; m: number }[] = [], STEP = 2.3;
  for (let i = -Math.ceil(hub.r / STEP); i <= hub.r / STEP; i++) for (let k = -Math.ceil(hub.r / STEP); k <= hub.r / STEP; k++) { const x = square.x + (i + (k % 2) * 0.5) * STEP, z = square.z + k * STEP; let m = room(x, z, 6, false); if (m > 1.3 && inside(x, z) && (m = Math.min(m, contRoadDistance(x, z) - 0.9)) > 1.3) free.push({ x, z, m }); }
  const chapel = there.find((s) => s.kind === 'chapel'), list: UseName[] = [...(chapel ? ['graves' as const] : []), ...(WANTED[plan.region] ?? USUAL)], rounds = small ? 1 : Math.max(1, Math.round((hub.r / 60) ** 2 * 1.6));
  for (let round = 0; round < rounds; round++) for (const name of list) {
    if (name === 'graves' && round > 0) continue;
    const use: Use = USES[name], gap = 0.75; let best: (typeof free)[number] | null = null, score = Infinity;
    // As snug as it fits, so that the wide places stay for what needs them, and what belongs to the chapel by the chapel.
    for (const p of free) { if (p.m < use.r + gap) continue; const q = p.m - use.r + rng() * 1.4 + (name === 'graves' ? Math.hypot(p.x - chapel!.x, p.z - chapel!.z) * 0.5 : 0); if (q < score && room(p.x, p.z, use.r + gap) >= use.r + gap - 0.01) { best = p; score = q; } }
    if (!best || (name === 'graves' && score > 11)) continue;
    if (!dry(best.x, best.z)) { best.m = 0; continue; }
    if (unevenness(best.x, best.z, use.r) > (use.r > 4 ? 2.2 : 1.6)) continue;
    const { x, z } = best; let by: Structure | null = null, d = 1e9; for (const s of fronts) { const q = (s.x - x) ** 2 + (s.z - z) ** 2; if (q < d) { d = q; by = s; } }
    // Square to the house it belongs to, and its back to whatever is behind it.
    const yaw = (by?.yaw ?? 0) + (by ? Math.round((Math.atan2(by.x - x, by.z - z) - by.yaw) / E) * E : rng() * 6), c = Math.cos(yaw), n = Math.sin(yaw);
    for (const [k, dx, dz, turn = 0, s = 1] of use.pieces(side, rng)) { const px = x + dx * c + dz * n, pz = z - dx * n + dz * c; if (k === 't') { spots.push({ x: px, z: pz, on: name === 'orchard' ? 'rows' : 'about', roll: rng() }); boxes.push({ x: px, z: pz, yaw: 0, hx: 0.6, hz: 0.6, far: 0.85 }); sort('boxes', boxes.at(-1)!, 0.85); } else put(k, px, pz, yaw + turn, s); }
    for (const p of free) { const q = Math.hypot(p.x - x, p.z - z) - use.r; if (q < p.m) p.m = q; }
  }

  return { structures: out, trees: planted(plan.region, spots) };
}

/** What people plant: the one on the square, fruit trees in rows, and what stands about behind a house. A kind, and how big it is let grow. */
type Tree = readonly [ScatterProp['kind'], number];
interface Planted { square: Tree; rows: Tree; about: readonly Tree[] }
const PLANTED: Readonly<Record<CultureId, Planted>> = {
  vale: { square: ['chestnut', 0.55], rows: ['appletree', 0.85], about: [['fieldelm', 0.62], ['rowan', 0.95], ['appletree', 1]] },
  marsh: { square: ['willow', 0.72], rows: ['appletree', 0.72], about: [['willow', 0.6], ['birch', 0.5]] },
  coast: { square: ['seapine', 0.85], rows: ['hawthorn', 0.72], about: [['hawthorn', 0.95], ['rowan', 0.8]] },
  highland: { square: ['rowan', 1.25], rows: ['appletree', 0.72], about: [['rowan', 0.95], ['birch', 0.5], ['stormpine', 0.5]] },
  steppe: { square: ['poplar', 0.6], rows: ['appletree', 0.8], about: [['poplar', 0.5], ['drythorn', 1]] },
  jungle: { square: ['shorepalm', 1], rows: ['treefern', 0.72], about: [['shorepalm', 0.85], ['treefern', 1]] },
  desert: { square: ['datepalm', 0.8], rows: ['olive', 0.62], about: [['datepalm', 0.7], ['olive', 0.6]] },
  north: { square: ['larch', 0.5], rows: ['tundrabirch', 1], about: [['tundrabirch', 1.2], ['spruce', 0.36]] },
  gloom: { square: ['birch', 0.62], rows: ['appletree', 0.72], about: [['birch', 0.5], ['rowan', 0.85]] },
  ash: { square: ['burnttree', 0.55], rows: ['burnttree', 0.4], about: [['burnttree', 0.45]] },
};
const OWN_TREES: Readonly<Partial<Record<RegionId, Planted>>> = { elderwood: { square: ['mossoak', 0.6], rows: ['appletree', 0.85], about: [['mossoak', 0.4], ['rowan', 1], ['birch', 0.55]] } };
const planted = (region: RegionId, spots: readonly { x: number; z: number; on: keyof Planted; roll: number }[]): ScatterProp[] => {
  const like = OWN_TREES[region] ?? PLANTED[cultureOf(region).id];
  return spots.map(({ x, z, on, roll }): ScatterProp => { const [kind, size] = on === 'about' ? like.about[Math.floor(roll * like.about.length)]! : like[on], s = size * (0.88 + ((roll * 7) % 1) * 0.24), { r, h } = growthDef(kind); return { kind, x, z, s, r: r * s, h: h * s, yaw: roll * 40, seed: Math.floor(roll * 1e9) }; });
};

// ── By cells, for whoever builds the land bit by bit ────────────────────────────
interface Square { plan: RegionPlan; id: string; place: Place }
const byCell = new Map<number, Square[]>();
/** Which towns reach into which squares. Laying one out waits until somebody comes near. */
export function openTownscapes(): void {
  byCell.clear();
  for (const b of BOOKS) { const plan = planOf(b.id); if (!plan) continue; for (const [id, place] of plan.places) { const { hub } = place; if (!hub) continue; const r = hub.r + 14; for (let x = Math.floor((hub.square.x - r) / CELL_M); x <= Math.floor((hub.square.x + r) / CELL_M); x++) for (let z = Math.floor((hub.square.z - r) / CELL_M); z <= Math.floor((hub.square.z + r) / CELL_M); z++) { const k = cellKey(x, z), l = byCell.get(k); if (l) l.push({ plan, id, place }); else byCell.set(k, [{ plan, id, place }]); } } }
}
/** One errand for each town, for whoever has a quiet moment before anybody comes: laying one out takes some hundredths of a second. */
export const townsToLay = (): (() => void)[] => [...new Map([...byCell.values()].flat().map((t) => [t.id, t])).values()].map((t) => () => { townscapeOf(t.plan, t.id, t.place); });
const inCell = (cx: number, cz: number) => (p: Spot): boolean => Math.floor(p.x / CELL_M) === cx && Math.floor(p.z / CELL_M) === cz;
/** What is worked out here and nowhere baked: between the houses of a town, and in the middle of a place (wonders.ts). */
export const townPieces = (cx: number, cz: number): readonly Structure[] => { const l = byCell.get(cellKey(cx, cz)), w = wonderPieces(cx, cz); return l ? [...l.flatMap((t) => townscapeOf(t.plan, t.id, t.place).structures.filter(inCell(cx, cz))), ...w] : w; };
export const townTrees = (cx: number, cz: number): readonly ScatterProp[] => { const l = byCell.get(cellKey(cx, cz)); return l ? l.flatMap((t) => townscapeOf(t.plan, t.id, t.place).trees.filter(inCell(cx, cz))) : NOTHING.trees; };
/** For villagers, of whom the browser is not told: a step out of whatever has come to stand there. */
export function besideTown(p: Spot, r = 0.6): Spot {
  const cx = Math.floor(p.x / CELL_M), cz = Math.floor(p.z / CELL_M), town = townPieces(cx, cz), clear = (list: readonly Structure[], q: Spot): boolean => { const o = outOf(list, q, r - 0.05); return o.x === q.x && o.z === q.z; };
  if (clear(town, p)) return p;
  const all = [...town, ...realmCell(cx, cz).structures], q = outOf(all, p, r); if (clear(all, q)) return q;
  for (let d = 0.8; d < 6; d += 0.6) for (let i = 0; i < 10; i++) { const o = { x: p.x + Math.sin(i * 0.63 + d) * d, z: p.z + Math.cos(i * 0.63 + d) * d }; if (clear(all, o)) return o; }
  return p;
}
