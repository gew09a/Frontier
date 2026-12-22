import { FOOTPRINTS, structureColliders, type ScatterKind, type ScatterProp, type Structure, type StructureKind } from '../frontier/layout.ts';
import { hashString, mulberry32 } from '../rng.ts';
import type { Collider } from '../world.ts';
import { AREAS, BARROWS, DEEP, KEEP, LAKE, QUARRY, TOWN, VALE_BOUNDS, VALE_ROADS, lakeAt, onRamp, valeGround, valeRoadDistance, type AreaId } from './terrain.ts';

/**
 * Everything that stands in Briarvale, laid by hand. Nothing here ever changes while the game runs.
 * Fronts are +z at yaw 0: a building with yaw `facing(...)` looks at that point.
 */
const facing = (x: number, z: number, atX: number, atZ: number) => Math.atan2(atX - x, atZ - z);

const list: Structure[] = [];
const rng = mulberry32(hashString('briarvale'));
const put = (kind: StructureKind, x: number, z: number, yaw = 0, s = 1): void => { list.push({ kind, x, z, yaw, s, seed: Math.floor(rng() * 1e9) }); };
/** Places relative to a centre, so an area can be read and moved as a whole. */
const at = (cx: number, cz: number) => (kind: StructureKind, dx: number, dz: number, yaw = 0, s = 1) => put(kind, cx + dx, cz + dz, yaw, s);
/** Pieces end to end from a to b. `leave` drops some of them: what is left of a fence. */
function row(kind: StructureKind, ax: number, az: number, bx: number, bz: number, leave: readonly number[] = []): void {
  const f = FOOTPRINTS[kind], len = Math.hypot(bx - ax, bz - az);
  if (f.k !== 'box') throw new Error(`${kind} does not come in rows`);
  const n = Math.max(1, Math.round(len / (f.hx * 2))), yaw = Math.atan2(-(bz - az), bx - ax);
  for (let i = 0; i < n; i++) if (!leave.includes(i)) put(kind, ax + ((bx - ax) * (i + 0.5)) / n, az + ((bz - az) * (i + 0.5)) / n, yaw, len / n / (f.hx * 2));
}
/** A closed wall with gates where the roads go through. `gaps`: where it has fallen, as angle and half width in radians. */
function ring(cx: number, cz: number, radius: number, wall: StructureKind, gate: StructureKind | null, exits: readonly number[], towers: { kind: StructureKind; at: readonly number[] } | null, gaps: readonly [number, number][] = []): void {
  const w = FOOTPRINTS[wall], g = gate ? FOOTPRINTS[gate] : null;
  if (w.k !== 'box' || (g && g.k !== 'gate')) throw new Error(`bad ring of ${wall}`);
  const half = g?.k === 'gate' ? Math.asin(g.hx / radius) : 0.12, sorted = [...exits].sort((a, b) => a - b);
  if (gate) for (const e of exits) put(gate, cx + Math.sin(e) * radius, cz + Math.cos(e) * radius, e);
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  sorted.forEach((e, i) => {
    const from = e + half, to = (i + 1 < sorted.length ? sorted[i + 1]! : sorted[0]! + Math.PI * 2) - half, n = Math.max(1, Math.round(((to - from) * radius) / (w.hx * 2 * 0.98)));
    for (let k = 0; k < n; k++) {
      const a = from + ((to - from) * (k + 0.5)) / n;
      if (gaps.some(([c, h]) => Math.abs(wrap(a - c)) < h)) continue;
      put(wall, cx + Math.sin(a) * radius, cz + Math.cos(a) * radius, a, ((to - from) * radius) / (n * w.hx * 2 * 0.98));
    }
  });
  for (const a of towers?.at ?? []) put(towers!.kind, cx + Math.sin(a) * radius, cz + Math.cos(a) * radius, a + Math.PI);
}

// ── Larkwell ────────────────────────────────────────────────────────────────────
const NORTH = Math.PI, EAST = Math.PI / 2, WEST = -Math.PI / 2, SOUTH = 0;
{
  const t = at(TOWN.x, TOWN.z), look = (dx: number, dz: number) => facing(dx, dz, 0, 0);
  const house = (kind: StructureKind, dx: number, dz: number, yaw = look(dx, dz)) => t(kind, dx, dz, yaw);
  ring(TOWN.x, TOWN.z, TOWN.wall, 'palisade', 'palisade_gate', [NORTH, EAST, WEST], { kind: 'watchtower', at: [NORTH + 0.24, NORTH - 0.24, EAST + 0.24, EAST - 0.24, WEST + 0.24, WEST - 0.24, 0.5, -0.5] });
  t('fountain', 0, 0);
  t('waystone', -9.5, 15.5);
  // Around the square.
  house('guildhall', 0, 28); house('inn', -21, -17); house('store', -25, 9.5, EAST); house('smithy', 19, -17); house('armory', 28, -9.5, facing(28, -9.5, 14, 0));
  house('chapel', 24, 23); house('storehouse', 14.5, 21, NORTH); house('mage_tower', -23, 26);
  // Where people live.
  house('cottage', -39, 8, EAST); house('cottage', -37, 19); house('townhouse', -10.5, -35, EAST); house('cottage', -12, 39); house('cottage', 12, 40); house('townhouse', 9.5, -30, WEST); house('cottage', 10, -39, WEST);
  house('cottage', -25.5, 34.5); house('cottage', 32, 30.5); house('townhouse', 26, -32); house('cottage', -29, -33); house('cottage', -20, -36, SOUTH);
  // Warriors train by the east road, archers behind the inn.
  for (const [x, z] of [[33, 9], [36.5, 11], [40, 9]] as const) t('training_dummy', x, z, NORTH);
  t('weapon_rack', 31, 15, NORTH); row('fence', TOWN.x + 30, TOWN.z + 18, TOWN.x + 42, TOWN.z + 18);
  for (const z of [-20, -15.5, -11]) t('archery_butt', -42, z, EAST);
  t('weapon_rack', -31, -22, SOUTH);
  // Before the gates: what is meant to stop a charge, and what is meant to stop a thief.
  for (const [x, z, yaw] of [[-7.5, -56.5, 0.15], [57, -7.5, 1.45], [57, 7.5, 1.7], [-57, -7.5, -1.7], [-57, 7.8, -1.4]] as const) t('barricade', x, z, yaw);
  t('gibbet', 13, -68, 0.4);
  // Stalls, and what stands about in a town that is doing well.
  t('market', 9.5, -8.5, facing(9.5, -8.5, 0, 0)); t('market', -9.5, 8.5, facing(-9.5, 8.5, 0, 0)); t('market', 11, 6, facing(11, 6, 0, 0));
  t('well', -13, -5.8); t('notice_board', 5.2, -9.8, SOUTH);
  for (const [x, z] of [[-4.5, -8], [4.8, 8.5], [-8, -4.5], [8, 4], [-3.8, -22], [3.8, -35], [22, 3.8], [36, -3.8], [-22, -3.8], [-36, 3.8]] as const) t('lamp_post', x, z);
  for (const [x, z] of [[-6.5, 17.5], [6.5, 17.5], [5.6, 0], [-5.6, 0]] as const) t('flower_bed', x, z, rng() * 6);
  t('barrels', -13.4, -21.5); t('barrels', 25, -14.5); t('crates', -20, 14.5); t('crates', 10, 17.4); t('cart', -31, 5.4, EAST); t('cart', 37, -7.2, WEST); t('log_pile', 24.5, -20.5, 0.4);
  t('hedge', -8.2, 22.5, EAST); t('hedge', 8.2, 22.5, EAST); t('statue', 0, 21);
  t('signpost', 4.2, -44, 0); t('signpost', -43.5, -4, 0); t('signpost', 43.5, 4, 0);
}

// ── Goldmeadow Farms ────────────────────────────────────────────────────────────
{
  const f = at(-152, 186);
  f('barn', -16, -9, EAST); f('windmill', 17, 22); f('cottage', 21, -5, facing(21, -5, 0, 2)); f('cottage', -9, 13, facing(-9, 13, 0, 0));
  for (const [x, z, y] of [[-34, 14, 0.2], [-38, -22, -0.1], [-18, 36, 0.1], [40, 6, 0.4], [30, -28, 0.3], [2, 46, -0.2], [-46, 40, 0.3]] as const) f('field', x, z, y, 1.35);
  for (const [x, z] of [[-26, 0], [-24, 3.4], [24, 11], [-30, 28], [34, -12]] as const) f('haystack', x, z, rng() * 6);
  f('scarecrow', -34, 14, 1); f('scarecrow', 40, 6, -1); f('scarecrow', 2, 46, 2);
  f('cart', 3.5, -10, 0.8); f('well', 1, 5.5); f('barrels', 17.5, 0.8); f('crates', -9.5, -3.5); f('log_pile', -13.5, 15, 0.6);
  row('fence', -152 - 28, 186 - 8, -152 - 28, 186 + 8, [2]); row('fence', -152 + 22, 186 + 30, -152 + 4, 186 + 34, [1]); row('fence', -152 + 30, 186 - 18, -152 + 44, 186 - 14, [2]); row('fence', -152 - 44, 186 + 26, -152 - 28, 186 + 34, [0]);
}

// ── The Southwood: a trapper's lodge at its edge ────────────────────────────────
{
  const l = at(116, 188);
  l('lodge', 7, 5, facing(7, 5, 0, 0)); l('campfire', 0, 1); l('pelt_rack', 2.5, 7.5, 2.6); l('pelt_rack', -3.6, 6.4, -2.4); l('log_pile', 10.5, -1.5, 1.2); l('barrels', 3.2, 9.6); l('signpost', -4.4, -4.2);
  l('bone_pile', 41, 60); l('bone_pile', 66, 41);
}

// ── Stillmere: a hamlet on the west shore ───────────────────────────────────────
{
  const h = at(172, 68);
  h('cottage', -9, -9, facing(-9, -9, 2, 0)); h('cottage', -11, 8, facing(-11, 8, 2, 0)); h('cottage', 0, 19, facing(0, 19, 3, 0));
  h('dock', 14.5, -9, EAST); h('dock', 15.5, 12, EAST); h('rowboat', 21, -13, 1.2); h('rowboat', 20.5, 16.5, 2.4); h('rowboat', 9.5, 4, 0.5);
  h('fish_rack', 5.5, -4.5, EAST); h('fish_rack', 6, 7.5, EAST); h('barrels', 3, -9.8); h('crates', 7, 13.5); h('campfire', -1.5, 1); h('lamp_post', 9.5, -7); h('lamp_post', 9.8, 10); h('signpost', -8.5, 15.8);
}

// ── The Old North Road ──────────────────────────────────────────────────────────
put('signpost', 9, 3); put('cart', -13.5, -28, 0.9); put('crates', -16.4, -25.6); put('ruin_wall', 24, -30, 0.4); put('ruin_wall', 29, -26.5, 1.4); put('rubble', 25.5, -24.5);
put('ruin_house', -36, 22, 0.8); put('rubble', -31.5, 27);

// ── Candlepit Quarry ────────────────────────────────────────────────────────────
{
  const { x: cx, z: cz, floor, rim } = QUARRY, q = at(cx, cz);
  // The edge is rock all around, except where the ramp comes in.
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2, r = (floor + rim) / 2 + 0.6 + (i % 3) * 0.7;
    if (onRamp(cx + Math.sin(a) * r, cz + Math.cos(a) * r) < 0.05) put('cliff', cx + Math.sin(a) * r, cz + Math.cos(a) * r, a, 1.1 + (i % 4) * 0.09);
  }
  const mouth = (a: number) => q('mine_entrance', Math.sin(a) * (floor - 1.6), Math.cos(a) * (floor - 1.6), a + Math.PI);
  mouth(-2.5); mouth(-1.35); mouth(-0.2); mouth(2.65);
  for (const [x, z, y] of [[-6, -20, 0.3], [14, -14, 1.2], [-18, 12, 2.2]] as const) q('scaffold', x, z, y);
  for (const [x, z, y] of [[-3, -8, 0.4], [9, 9, 1.8], [-14, -12, 2.5], [-19, 1, 0.1]] as const) q('ore_cart', x, z, y);
  for (const [x, z] of [[-10, -3], [2, 14], [15, -3], [-20, -8], [-8, 18], [5, -22]] as const) q('burrow_hut', x, z, facing(x, z, 0, 0));
  for (const [x, z] of [[-6.5, -4.5], [4.5, 10.5], [11.5, -5], [-16.5, -9.5], [-5, 15], [2, -19], [0, 0], [-22, 8], [18, 6]] as const) q('candle_cluster', x, z, rng() * 6);
  for (const [x, z] of [[-1.5, -4], [7, 14.5], [-12, 8], [12, -20]] as const) q('rubble', x, z, rng() * 6);
  q('crates', -9, -14.5); q('barrels', 17, 2.5);
  // Where the watch keeps an eye on it, at the top of the ramp.
  const c = at(-176, 56); c('tent', -4, 8.5, 2.6); c('campfire', -1, 5.2); c('barricade', -8.5, -6.5, 1.25); c('crates', 2.6, 8.8); c('signpost', 6.5, 5.6);
}

// ── The Webwood ─────────────────────────────────────────────────────────────────
{
  const w = at(-186, -126);
  for (const [x, z, y] of [[-14, 26, 0.3], [10, 18, 1.4], [26, -6, 2.2], [-34, 6, 0.9], [-8, -18, 1.9], [30, 24, 0.5], [-52, 20, 1.1], [44, -22, 0.2], [-40, -26, 2.6], [8, -46, 0.7]] as const) w('web_wall', x, z, y);
  for (const [x, z] of [[-16, 22], [12, 14], [23, -10], [-31, 9], [-11, -22], [33, 21], [-44, -31], [-33, -45], [-20, -40], [5, -42]] as const) w('cocoon', x, z, rng() * 6);
  // The Silkmother's hollow, closed off by rock but for one side.
  for (let i = 0; i < 9; i++) { const a = -2.5 - 0.62 + ((i - 4) / 4) * 2.1; w('cliff', -36 + Math.sin(a) * 20, -42 + Math.cos(a) * 20, a, 1.15); }
  w('bone_pile', -34, -44); w('bone_pile', -42, -36);
  const c = at(-180, -56); c('tent', -5.5, 3, 0.9); c('campfire', -1.5, 5.5); c('barricade', -3.5, -5.5, 0.1); c('signpost', 5, 3);
}

// ── Northwatch Camp ─────────────────────────────────────────────────────────────
{
  const { x, z } = AREAS.northwatch, n = at(x, z);
  ring(x, z, 17, 'palisade', 'palisade_gate', [0.02, 2.23, -2.62], { kind: 'watchtower', at: [1.1, -1.2] });
  n('tent', -8.5, 3.5, facing(-8.5, 3.5, 0, 0)); n('tent', -9, -4, facing(-9, -4, 0, 0)); n('tent', 9.5, 3, facing(9.5, 3, 0, 0)); n('campfire', 0.5, 0.5); n('banner', 4.6, 3.4); n('banner', -4.6, 4.2);
  n('weapon_rack', 6.8, -5.4, -0.7); n('crates', 9.6, -2.4); n('barrels', -5, -9.8); n('waystone', -2.4, 9, 0, 0.8);
}

// ── Redsash Hold ────────────────────────────────────────────────────────────────
{
  const b = at(98, -172);
  b('broken_tower', 8, -22);
  const camp = (x: number, z: number, n: number, turn: number) => { b('campfire', x, z); for (let i = 0; i < n; i++) { const a = turn + (i / n) * Math.PI * 2; b('bandit_tent', x + Math.sin(a) * 6.8, z + Math.cos(a) * 6.8, a + Math.PI); } };
  camp(-26, 10, 3, 0.6); camp(22, 14, 3, 2.1); camp(-24, -26, 2, 1.2); camp(36, -14, 2, 0.2);
  for (const [x, z, y] of [[-7, 21, 0.2], [6.5, 22.5, -0.3], [-10, -10, 0.7], [20, -8, -0.8], [-2, -40, 0.1]] as const) b('barricade', x, z, y);
  for (const [x, z] of [[2, -13.5], [15.5, -26], [-31, 13.5], [27.5, 17]] as const) b('loot_pile', x, z, rng() * 6);
  b('crates', -20, 14.6); b('barrels', 17.5, 10); b('cart', -13, 25.5, 1.1); b('banner', 3.6, -14.8); b('banner', 12.8, -15);
}

// ── The Barrowfield ─────────────────────────────────────────────────────────────
{
  const g = at(228, -176);
  for (const b of BARROWS) { const a = facing(b.x, b.z, 228, -172); put('crypt', b.x + Math.sin(a) * (b.r - 1.5), b.z + Math.cos(a) * (b.r - 1.5), a); }
  // Rows of graves, older and more broken the further north.
  for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) { if (rng() < 0.24) continue; g('gravestone', -24 + c * 5.2 + (rng() - 0.5) * 1.5, 24 - r * 6.4 + (rng() - 0.5) * 1.3, (rng() - 0.5) * 0.5, 0.9 + rng() * 0.3); }
  row('iron_fence', 196, -138, 226, -136, [3]); row('iron_fence', 234, -136, 262, -132, [2, 5]); row('iron_fence', 190, -152, 188, -186, [2, 6]);
  g('angel_statue', -8.5, 32, 0); g('angel_statue', 9, 33, 0.2); g('angel_statue', 22, -13, -0.8); g('ruin_house', -28, -20, 0.6, 1.2); g('ruin_wall', -24.5, -26, 0.3); g('rubble', -22.5, -17);
  const c = at(196, -152); c('campfire', -2, 5); c('tent', -6.5, 2.2, 1.4);
}

// ── Thornkeep ───────────────────────────────────────────────────────────────────
{
  const k = at(KEEP.x, KEEP.z), gate = 0.02;
  ring(KEEP.x, KEEP.z, 29, 'castle_wall', 'castle_gate', [gate], { kind: 'castle_tower', at: [0.62, -0.6, 1.9, -1.9, 2.9, -2.8] }, [[1.25, 0.16], [-2.35, 0.2]]);
  k('throne_ruin', 0, -19, SOUTH); k('statue', -7.5, -15, 0.4); k('statue', 7.5, -15, -0.4);
  row('ruin_wall', KEEP.x - 14, KEEP.z + 3, KEEP.x - 6, KEEP.z + 3); row('ruin_wall', KEEP.x + 6, KEEP.z + 3, KEEP.x + 14, KEEP.z + 3, [0]);
  for (const [x, z] of [[-17, -10], [18, -6], [13, 14], [-15, 14], [20, 6]] as const) k('rubble', x, z, rng() * 6);
  for (const [x, z] of [[-22, 0], [22, -14], [-20, -17], [11, -23], [-12, 22], [15, 21]] as const) k('thorn_wall', x, z, rng() * 6);
  for (const [x, z] of [[-10, 39], [12, 40], [-22, 38], [24, 37]] as const) k('thorn_wall', x, z, rng() * 6);
  k('ember_brazier', -4.2, -13.5); k('ember_brazier', 4.2, -13.5);
}

// ── The way out ─────────────────────────────────────────────────────────────────
put('stone_gate', 304, 139.6, EAST); put('round_tower', 304, 129.4); put('round_tower', 304, 149.8); put('cart', 288, 147.5, 1.4); put('signpost', 284, 132.8); put('campfire', 281, 148); put('crates', 292, 148.8); put('lamp_post', 296, 134.4);

export const VALE_STRUCTURES: readonly Structure[] = list;

// ── Trees and rocks ─────────────────────────────────────────────────────────────

const BASE: Readonly<Record<ScatterKind, { r: number; h: number }>> = {
  tree: { r: 0.55, h: 5.5 }, pine: { r: 0.5, h: 6.5 }, deadtree: { r: 0.45, h: 4 }, boulder: { r: 1.2, h: 2.2 }, obsidian: { r: 0.9, h: 3 },
  oak: { r: 0.95, h: 8 }, birch: { r: 0.4, h: 6.5 }, willow: { r: 0.8, h: 6 }, webtree: { r: 0.6, h: 7.5 },
};
/** Places where something happens, and nothing may grow: centre and radius. Filled in by whoever puts people and things there. */
const CLEARINGS: { x: number; z: number; r: number }[] = [{ x: 116, z: 188, r: 13 }, { x: 172, z: 68, r: 26 }, { x: -176, z: 56, r: 11 }, { x: -180, z: -56, r: 10 }, { x: 196, z: -152, r: 9 }, { x: 288, z: 140, r: 16 }, { x: -222, z: -168, r: 19 }, { x: 14, z: -98, r: 23 }];

let scattered: ScatterProp[] | null = null;
export function valeScatter(): readonly ScatterProp[] {
  if (scattered) return scattered;
  const r = mulberry32(77031), out: ScatterProp[] = [], b = VALE_BOUNDS, CELL = 6;
  const near = new Map<number, ScatterProp[]>(), key = (x: number, z: number) => Math.floor((x + 400) / CELL) * 1000 + Math.floor((z + 400) / CELL);
  const crowded = (x: number, z: number, gap: number) => { for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (near.get(key(x + i * CELL, z + k * CELL))?.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < gap * gap)) return true; return false; };
  const solid = list.map((s) => { const f = FOOTPRINTS[s.kind]; return { x: s.x, z: s.z, r: (f.k === 'circle' ? f.r : f.k === 'none' ? (s.kind === 'field' ? 5.5 : s.kind === 'dock' ? 5 : 2) : Math.hypot(f.hx, f.hz)) * s.s }; });
  for (let i = 0; i < 26_000 && out.length < 2100; i++) {
    const x = b.minX + 3 + r() * (b.maxX - b.minX - 6), z = b.minZ + 3 + r() * (b.maxZ - b.minZ - 6), roll = r(), pick = r(), size = r();
    const g = valeGround(x, z);
    if (g.town > 0.02 || g.road > 0 || lakeAt(x, z) < 1.04 || valeRoadDistance(x, z) < 2.4) continue;
    const q = Math.hypot(x - QUARRY.x, z - QUARRY.z);
    if (q < QUARRY.rim + 4 || (g.stone > 0.5 && roll > 0.25) || Math.hypot(x - KEEP.x, z - KEEP.z) < 31 || Math.hypot(x - TOWN.x, z - TOWN.z) < TOWN.wall + 7) continue;
    // Woods stand dense, meadows in clumps with open ground between, fields and graves almost bare.
    const clump = 0.5 + 0.5 * Math.sin(x * 0.047 + 2.2) * Math.cos(z * 0.043 - 0.7);
    const density = Math.max(0.1 + 0.3 * clump * clump, g.forest * 0.95, g.web * 0.88) * (1 - 0.72 * g.farm) * (1 - 0.62 * g.grave) * (1 - 0.35 * g.blight);
    if (roll > density) continue;
    const wood = Math.max(g.forest, g.web);
    if (crowded(x, z, wood > 0.6 ? 4.6 : 5.6) || CLEARINGS.some((c) => Math.hypot(c.x - x, c.z - z) < c.r) || solid.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 1.7)) continue;
    const kind: ScatterKind = g.web > 0.45 ? (pick < 0.62 ? 'webtree' : pick < 0.86 ? 'pine' : 'deadtree')
      : g.grave > 0.4 || g.blight > 0.4 ? (pick < 0.72 ? 'deadtree' : pick < 0.86 ? 'pine' : 'boulder')
      : lakeAt(x, z) < 1.5 ? (pick < 0.6 ? 'willow' : pick < 0.85 ? 'birch' : 'boulder')
      : g.stone > 0.3 ? 'boulder'
      : g.forest > 0.5 ? (pick < 0.46 ? 'oak' : pick < 0.7 ? 'tree' : pick < 0.92 ? 'pine' : 'boulder')
      : pick < 0.3 ? 'birch' : pick < 0.58 ? 'tree' : pick < 0.74 ? 'oak' : pick < 0.88 ? 'pine' : 'boulder';
    const s = 0.8 + size * 0.55, base = BASE[kind];
    const p: ScatterProp = { kind, x, z, r: base.r * s, h: base.h * s, s, yaw: r() * Math.PI * 2, seed: Math.floor(r() * 1e9) };
    out.push(p);
    const cell = near.get(key(x, z)); if (cell) cell.push(p); else near.set(key(x, z), [p]);
  }
  return scattered = out;
}

/** Too deep to wade: circles inside the lake's outline. Low, so arrows and spells cross the water. */
function deepWater(): Collider[] {
  const out: Collider[] = [];
  for (let x = LAKE.x - LAKE.rx - 8; x <= LAKE.x + LAKE.rx + 8; x += 6) for (let z = LAKE.z - LAKE.rz - 8; z <= LAKE.z + LAKE.rz + 8; z += 6) {
    // A circle stays inside the deep part when its whole rim does.
    for (const r of [7, 5, 3.4]) {
      if (![0, 1, 2, 3, 4, 5, 6, 7].every((k) => lakeAt(x + Math.sin(k * 0.785) * r, z + Math.cos(k * 0.785) * r) < DEEP)) continue;
      out.push({ k: 'circle', x, z, r, h: 0.2, tag: 'deepwater' });
      break;
    }
  }
  return out;
}

let colliders: Collider[] | null = null;
export const valeColliders = (): Collider[] => (colliders ??= [
  ...valeScatter().map((p): Collider => ({ k: 'circle', x: p.x, z: p.z, r: p.r, h: p.h, tag: p.kind })), ...structureColliders(VALE_STRUCTURES), ...deepWater(),
]);

/** Middle of an area, for whoever wants to put something there. */
export const centreOf = (id: AreaId): { x: number; z: number } => ({ x: AREAS[id].x, z: AREAS[id].z });
export const VALE_ROAD_ENDS = VALE_ROADS.map((r) => r.points.at(-1)!);
