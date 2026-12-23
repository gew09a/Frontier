import { FOOTPRINTS, structureColliders, type HomeScatterKind, type ScatterKind, type ScatterProp, type Structure, type StructureKind } from '../frontier/layout.ts';
import { hashString, mulberry32 } from '../rng.ts';
import type { Collider } from '../world.ts';
import { valeGround, type ValeGround } from './ground.ts';
import { valeSlope } from './relief.ts';
import { AREAS, BARROWS, DEEP, KEEP, LAKE, NORTHWATCH_WALL, QUARRY, TOWN, VALE_BOUNDS, VALE_ROADS, keepDistance, lakeAt, onRamp, quarryDistance, townDistance, valeRoadDistance, type AreaId, type Outline } from './terrain.ts';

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
/**
 * A wall along an outline, with a gate wherever a road goes through and towers at some of the corners.
 * `gates`: where they stand, from the middle, and which way they look. `fallen`: pieces that are gone, as [side, piece].
 */
function enclosure(cx: number, cz: number, outline: Outline, wall: StructureKind, gate: StructureKind, gates: readonly (readonly [dx: number, dz: number, yaw: number])[], tower: StructureKind, corners: readonly number[], fallen: readonly (readonly [side: number, piece: number])[] = []): void {
  const g = FOOTPRINTS[gate];
  if (g.k !== 'gate') throw new Error(`${gate} is no gate`);
  for (const [dx, dz, yaw] of gates) put(gate, cx + dx, cz + dz, yaw);
  outline.forEach(([ax, az], side) => {
    const [bx, bz] = outline[(side + 1) % outline.length]!, len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, gone = fallen.filter((f) => f[0] === side).map((f) => f[1]);
    const through = gates.find(([dx, dz]) => Math.abs((dx - ax) * uz - (dz - az) * ux) < 1.2 && (dx - ax) * ux + (dz - az) * uz > 0 && (dx - ax) * ux + (dz - az) * uz < len);
    const run = (from: number, to: number) => { if (to - from > 0.8) row(wall, cx + ax + ux * from, cz + az + uz * from, cx + ax + ux * to, cz + az + uz * to, gone); };
    if (!through) { run(0, len); return; }
    const mid = (through[0] - ax) * ux + (through[1] - az) * uz;
    run(0, mid - g.hx); run(mid + g.hx, len);
  });
  for (const c of corners) { const [dx, dz] = outline[c]!; put(tower, cx + dx, cz + dz, Math.atan2(-dx, -dz)); }
}

// ── Larkwell ────────────────────────────────────────────────────────────────────
const NORTH = Math.PI, EAST = Math.PI / 2, WEST = -Math.PI / 2, SOUTH = 0;
{
  const t = at(TOWN.x, TOWN.z), look = (dx: number, dz: number) => facing(dx, dz, 0, 0);
  const house = (kind: StructureKind, dx: number, dz: number, yaw = look(dx, dz)) => t(kind, dx, dz, yaw);
  enclosure(TOWN.x, TOWN.z, TOWN.outline, 'palisade', 'palisade_gate', [[0, -48, NORTH], [48, 0, EAST], [-48, 0, WEST]], 'watchtower', [0, 1, 4, 5, 8, 10, 12, 13]);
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
  const { x: cx, z: cz, floor } = QUARRY, q = at(cx, cz);
  // The edge is rock all around, except where the ramp comes in.
  floor.forEach(([ax, az], side) => {
    const [bx, bz] = floor[(side + 1) % floor.length]!, len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len, out = quarryDistance(cx + (ax + bx) / 2 + nx, cz + (az + bz) / 2 + nz) > 0 ? 1 : -1;
    for (let k = 0, n = Math.max(1, Math.round(len / 7)); k < n; k++) {
      const t = (k + 0.5) / n, off = (5.2 + ((side * 3 + k) % 3) * 0.8) * out, x = cx + ax + (bx - ax) * t + nx * off, z = cz + az + (bz - az) * t + nz * off;
      if (onRamp(x, z) < 0.05) put('cliff', x, z, Math.atan2(nx * out, nz * out), 1.1 + ((side + k) % 4) * 0.09);
    }
  });
  // Tunnels, each in the middle of a side of the pit, looking across it.
  const mouth = (side: number) => { const [ax, az] = floor[side]!, [bx, bz] = floor[(side + 1) % floor.length]!, len = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, sx = -(bz - az) / len, sz = (bx - ax) / len, k = quarryDistance(cx + mx + sx, cz + mz + sz) < 0 ? 1 : -1; q('mine_entrance', mx + sx * k * 1.6, mz + sz * k * 1.6, Math.atan2(sx * k, sz * k)); };
  mouth(11); mouth(8); mouth(4); mouth(13);
  for (const [x, z, y] of [[-6, -20, 0.3], [14, -14, 1.2], [-18, 12, 2.2], [-19, -39, 0.9], [9, 40, 2.6]] as const) q('scaffold', x, z, y);
  for (const [x, z, y] of [[-3, -8, 0.4], [9, 9, 1.8], [-14, -12, 2.5], [-19, 1, 0.1], [-6, -33, 1.1], [-1, 33, 0.7]] as const) q('ore_cart', x, z, y);
  for (const [x, z] of [[-10, -3], [2, 14], [15, -3], [-22, -8], [-8, 18], [5, -22], [-9, -42], [-6, 42]] as const) q('burrow_hut', x, z, facing(x, z, 0, 0));
  for (const [x, z] of [[-6.5, -4.5], [4.5, 10.5], [11.5, -5], [-17.5, -9.5], [-5, 15], [2, -19], [0, 0], [-22, 8], [18, 6], [-12, -34], [-3, 47], [6, 29], [-16, -28]] as const) q('candle_cluster', x, z, rng() * 6);
  for (const [x, z] of [[-1.5, -4], [7, 14.5], [-12, 8], [12, -20], [0, -40], [-9, 34]] as const) q('rubble', x, z, rng() * 6);
  q('crates', -9, -14.5); q('barrels', 17, 2.5); q('crates', 1.5, 50); q('barrels', -21, -30);
  // Where the watch keeps an eye on it, at the top of the ramp.
  const c = at(-176, 56); c('tent', -4, 8.5, 2.6); c('campfire', -1, 5.2); c('barricade', -8.5, -6.5, 1.25); c('crates', 2.6, 8.8); c('signpost', 6.5, 5.6);
}

// ── The Webwood ─────────────────────────────────────────────────────────────────
{
  const w = at(-186, -126);
  for (const [x, z, y] of [[-14, 26, 0.3], [10, 18, 1.4], [26, -6, 2.2], [-34, 6, 0.9], [-8, -18, 1.9], [30, 24, 0.5], [-52, 20, 1.1], [44, -22, 0.2], [-40, -26, 2.6], [8, -46, 0.7]] as const) w('web_wall', x, z, y);
  for (const [x, z] of [[-16, 22], [12, 14], [23, -10], [-31, 9], [-11, -22], [33, 21], [-44, -31], [-33, -45], [-20, -40], [5, -42]] as const) w('cocoon', x, z, rng() * 6);
  // The Silkmother's hollow, closed off by rock but for one side.
  for (const [dx, dz, s] of [[-21.5, 13.5, 1.05], [-27, 6.5, 1.2], [-25, -1.5, 1.1], [-21, -9, 1.2], [-23.5, -17, 1.05], [-16, -22.5, 1.2], [-7, -20.5, 1.1], [0.5, -23.5, 1.2], [8, -18.5, 1.05], [16.5, -14, 1.15], [19.5, -6, 1.1]] as const) w('cliff', -36 + dx, -42 + dz, Math.atan2(dx, dz), s);
  w('bone_pile', -34, -44); w('bone_pile', -42, -36);
  const c = at(-180, -56); c('tent', -5.5, 3, 0.9); c('campfire', -1.5, 5.5); c('barricade', -3.5, -5.5, 0.1); c('signpost', 5, 3);
}

// ── Northwatch Camp ─────────────────────────────────────────────────────────────
{
  const { x, z } = AREAS.northwatch, n = at(x, z);
  enclosure(x, z, NORTHWATCH_WALL, 'palisade', 'palisade_gate', [[0.3, 17, 0.02], [13.4, -10.4, 2.23], [-8.5, -14.7, -2.62]], 'watchtower', [2, 7]);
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
  for (const b of BARROWS) put('crypt', b.x + Math.sin(b.turn) * (b.long - 2), b.z + Math.cos(b.turn) * (b.long - 2), b.turn);
  // Rows of graves, older and more broken the further north.
  for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) { if (rng() < 0.24) continue; g('gravestone', -24 + c * 5.2 + (rng() - 0.5) * 1.5, 24 - r * 6.4 + (rng() - 0.5) * 1.3, (rng() - 0.5) * 0.5, 0.9 + rng() * 0.3); }
  row('iron_fence', 196, -138, 226, -136, [3]); row('iron_fence', 234, -136, 262, -132, [2, 5]); row('iron_fence', 190, -152, 188, -186, [2, 6]);
  g('angel_statue', -8.5, 32, 0); g('angel_statue', 9, 33, 0.2); g('angel_statue', 22, -13, -0.8); g('ruin_house', -28, -20, 0.6, 1.2); g('ruin_wall', -24.5, -26, 0.3); g('rubble', -22.5, -17);
  const c = at(196, -152); c('campfire', -2, 5); c('tent', -6.5, 2.2, 1.4);
}

// ── Thornkeep ───────────────────────────────────────────────────────────────────
{
  const k = at(KEEP.x, KEEP.z);
  enclosure(KEEP.x, KEEP.z, KEEP.outline, 'castle_wall', 'castle_gate', [[0.6, 28.85, 0.02]], 'castle_tower', [0, 1, 3, 5, 7, 8], [[2, 1], [2, 2], [6, 1]]);
  k('throne_ruin', 0, -19, SOUTH); k('statue', -7.5, -15, 0.4); k('statue', 7.5, -15, -0.4);
  row('ruin_wall', KEEP.x - 14, KEEP.z + 3, KEEP.x - 6, KEEP.z + 3); row('ruin_wall', KEEP.x + 6, KEEP.z + 3, KEEP.x + 14, KEEP.z + 3, [0]);
  for (const [x, z] of [[-17, -10], [18, -6], [13, 14], [-15, 14], [20, 6]] as const) k('rubble', x, z, rng() * 6);
  for (const [x, z] of [[-22, 0], [22, -14], [-20, -17], [11, -23], [-12, 22], [15, 21]] as const) k('thorn_wall', x, z, rng() * 6);
  for (const [x, z] of [[-10, 39], [12, 40], [-22, 38], [24, 37]] as const) k('thorn_wall', x, z, rng() * 6);
  k('ember_brazier', -4.2, -13.5); k('ember_brazier', 4.2, -13.5);
}

// ── The way out ─────────────────────────────────────────────────────────────────
put('stone_gate', 304, 139.6, EAST); put('round_tower', 304, 129.4); put('round_tower', 304, 149.8); put('cart', 288, 147.5, 1.4); put('signpost', 284, 132.8); put('campfire', 281, 148); put('crates', 292, 148.8); put('lamp_post', 296, 134.4);

// ── Cobb's Orchard: a cottage, a press, and five husbands ───────────────────────
/** One tree each, and a stone at its foot. Slender birches stand in for apple trees: nothing with leaves may hang at eye level. */
export const HUSBANDS: readonly (readonly [x: number, z: number])[] = [[-24, 268], [-14.5, 271.5], [-4.5, 272], [4.5, 268.5], [11, 261]];
{
  const o = at(AREAS.orchard.x, AREAS.orchard.z);
  o('cottage', 9, -14, facing(9, -14, 0, 0)); o('barrels', 3.6, -11.6); o('barrels', 2.2, -13.6); o('crates', -7, -5); o('cart', -13, -3.6, 1.1); o('haystack', 16, 1.4, 0.7, 0.8); o('log_pile', 15.4, -7.4, 1.2); o('signpost', -14.5, -10.5); o('campfire', 0, 0);
  for (const [i, [x, z]] of HUSBANDS.entries()) put('gravestone', x + (i % 2 ? 0.5 : -0.4), z - 2.2, 0.2 * (i - 2), 0.95);
  row('fence', -34, 262, -22, 277, [1]); row('fence', -14, 280, 6, 280, [3]); row('fence', 17, 271, 21, 255, [2]);
}

// ── Sowhollow: brambles, and a plough nobody went back for ──────────────────────
{
  const h = at(AREAS.sowhollow.x, AREAS.sowhollow.z);
  h('cart', 13, -9, 2.3); h('ruin_house', -20, 13, 0.7); h('rubble', -14, 17.6); h('ruin_wall', -25.5, 6, 1.5); h('scarecrow', 7, 5, 2.4); h('bone_pile', -9, -13); h('log_pile', 22, 8, 0.4);
  row('fence', -238 + 24, 260 - 20, -238 + 33, 260 - 6, [1, 2]);
}

// ── Fell's Hives ────────────────────────────────────────────────────────────────
{
  const h = at(AREAS.hives.x, AREAS.hives.z);
  h('cottage', -8, -7, facing(-8, -7, 2, 2)); h('barrels', -3.4, -9.4); h('signpost', 9, -9.5); h('campfire', 1.5, -3.5); h('log_pile', -12.6, -1.6, 1.5);
  // Straw hives: small haystacks, which is about what they are.
  for (const [x, z, s] of [[-4, 7.5, 0.5], [-0.6, 9, 0.46], [3, 9.8, 0.52], [6.6, 9.4, 0.47], [10, 7.8, 0.5], [12.6, 5, 0.45]] as const) h('haystack', x, z, rng() * 6, s);
  for (const [x, z] of [[-2.6, 4.6], [2.4, 6], [6.8, 5.4], [12, 0.6], [-7, 5]] as const) h('flower_bed', x, z, rng() * 6);
  row('fence', -258 - 8, 146 + 13, -258 + 14, 146 + 14, [3]);
}

// ── The Smoulder: charcoal burners, keeping their heads down ────────────────────
{
  const c = at(AREAS.smoulder.x, AREAS.smoulder.z);
  c('tent', -6, 7.5, facing(-6, 7.5, 0, 0)); c('tent', 1.4, 10.6, facing(1.4, 10.6, 0, 0)); c('campfire', 0, 2.4); c('log_pile', 8.5, 5.4, 0.5); c('log_pile', 10.4, 1.4, 1.4); c('log_pile', -12, 1.6, 0.1); c('cart', 4.8, -9, 0.4); c('barrels', -8.8, -5.6);
  // The clamps: wood under earth, burning for a week without a flame.
  for (const [x, z, s] of [[-2.5, -13, 1.15], [13, -8, 1]] as const) { c('burrow_hut', x, z, facing(x, z, 0, 0), s); c('rubble', x + 3.6, z + 1.2, rng() * 6, 0.7); }
}

// ── The Far Shore: a ferry landing without a ferry ──────────────────────────────
{
  const f = at(270, 100);
  f('dock', -5, -8, WEST); f('tent', 4.4, 4.6, facing(4.4, 4.6, -2, 0)); f('campfire', -1.6, 3.6); f('fish_rack', 1.4, 8.4, 0.2); f('barrels', 5.8, 0.4); f('lamp_post', -2.8, -4.6); f('rowboat', 1.6, -5.4, 0.3); f('signpost', -5.6, 7);
}

// ── The Tithe Post: what the Host takes, it takes in writing ────────────────────
{
  const p = at(AREAS.tithepost.x, AREAS.tithepost.z);
  p('watchtower', -14, -13, 0.8); p('war_tent', -3, -12, facing(-3, -12, 0, 0)); p('tent', 11, -11, facing(11, -11, 0, 0)); p('tent', 14.5, 9.5, facing(14.5, 9.5, 0, 0)); p('tent', -15, 8, facing(-15, 8, 0, 0)); p('campfire', 6, 4.4); p('campfire', -9, -2);
  p('banner', -6.6, -8.6); p('banner', 1, -8.4); p('notice_board', 17, 0.5, EAST); p('cart', 21.5, -6, 0.3); p('cart', 24, 8.4, 1.9); p('crates', 5, -14); p('crates', 7.4, -15.6); p('barrels', 0.6, -15); p('crates', 19, 13); p('weapon_rack', -10.6, 11.6, 2.6); p('scaffold', 0, 11.5, 0);
  for (const [x, z, y] of [[27, 2.2, EAST + 0.2], [27, -11, EAST - 0.3], [-24, 0, WEST], [-6, 21, 0.2], [8, 22, -0.3], [2, -24, 0.1]] as const) p('barricade', x, z, y);
}

// ── The Lookout ─────────────────────────────────────────────────────────────────
{
  const l = at(AREAS.lookout.x, AREAS.lookout.z);
  l('watchtower', 7.5, 4, 0.4); l('tent', -7, -8, facing(-7, -8, 0, 0)); l('tent', 10.5, -9, facing(10.5, -9, 0, 0)); l('campfire', -1, -9.6); l('banner', 3, 7.5); l('crates', 13.4, -4); l('barrels', 12.2, 0.8); l('log_pile', -8.4, 1.8, 1.3); l('log_pile', -7.6, 4.8, 1.6);
  for (const [x, z, y] of [[-16, -2, WEST], [-14, 11, -0.6], [3, 14, 0.1], [19, 6, 1.2]] as const) l('barricade', x, z, y);
}

// ── Highfold: an old sheepfold up on the moor ───────────────────────────────────
{
  const h = at(AREAS.highfold.x, AREAS.highfold.z);
  h('ruin_house', 12, 7, facing(12, 7, 0, 0), 1.1); h('campfire', 6, 3); h('haystack', 15.6, 1.4, 0.4, 0.9); h('log_pile', 8.4, 11.4, 0.2); h('barrels', 16.4, 9.4);
  row('ruin_wall', -212 - 20, -254 - 14, -212 - 3, -254 - 17, [2]); row('ruin_wall', -212 - 21, -254 - 11, -212 - 19, -254 + 7, [1]); row('ruin_wall', -212 - 16, -254 + 11, -212 - 3, -254 + 9, [2]);
  for (const [x, z] of [[-14, -9], [-9, -13], [-15.6, 1], [-6, 5.4]] as const) h('cocoon', x, z, rng() * 6);
  h('web_wall', -12, -4, 0.7); h('web_wall', -4, -11, 2.1); h('bone_pile', -9, 0);
}

// ── The Paymaster's Camp: the wagon road goes through the middle of it ──────────
{
  const w = at(AREAS.wagonroad.x, AREAS.wagonroad.z);
  w('war_tent', -13, 3, facing(-13, 3, 0, 0)); w('tent', -16, -9, facing(-16, -9, 0, 0)); w('tent', 17, -10, facing(17, -10, 0, 0)); w('tent', 19, 9, facing(19, 9, 0, 0)); w('campfire', -6.4, -4); w('campfire', 12, 1); w('banner', -9.6, -0.6); w('banner', -10.6, 7.4);
  w('cart', 8.4, 12, 0.2); w('cart', 10, 18.5, 0.3); w('cart', -4.4, 16, 2.9); w('crates', -17.6, 8); w('crates', 13, 14.6); w('barrels', -8, 10.6); w('loot_pile', -17, 1.6); w('weapon_rack', 14, -14.6, 0.6);
  // Two cages, empty, and swept.
  w('cage', 21, -1.5); w('cage', 23, 2.8);
  for (const [x, z, y] of [[-5, 28, 0.2], [9, 27, -0.2], [-22, -2, WEST], [27, -6, EAST]] as const) w('barricade', x, z, y);
  // By the road down to it: a wagon that did not make the hill.
  put('cart', 154.5, -214, 1.3); put('crates', 157.8, -211.4); put('signpost', 113, -134.5); put('lamp_post', 137.2, -190);
}
// A table with a cloth on it, by the Old North Road.
put('market', -13.6, -52, facing(-13.6, -52, -4, -40), 0.9); put('banner', -17.4, -49.6); put('crates', -16.8, -54.8);
put('signpost', -8, -31.5); put('signpost', 121, -122.6); put('signpost', -30, -167.6); put('signpost', -160.5, 64.6);

export const VALE_STRUCTURES: readonly Structure[] = list;

// ── Trees and rocks ─────────────────────────────────────────────────────────────

/** Girth and height at scale 1: exactly what the models are built to. The first row is what grows under the others. */
const BASE: Readonly<Record<HomeScatterKind, { r: number; h: number }>> = {
  tree: { r: 0.55, h: 5.5 }, pine: { r: 0.5, h: 6.5 }, deadtree: { r: 0.45, h: 4 }, boulder: { r: 1.2, h: 2.2 }, obsidian: { r: 0.9, h: 3 },
  oak: { r: 1.3, h: 26 }, beech: { r: 0.9, h: 29 }, fir: { r: 0.8, h: 32 }, snag: { r: 0.75, h: 18 }, birch: { r: 0.45, h: 19 }, willow: { r: 1.1, h: 16 }, webtree: { r: 0.8, h: 28 },
};
const YOUNG: ReadonlySet<ScatterKind> = new Set(['tree', 'pine', 'deadtree', 'boulder']);
type Mix = readonly (readonly [HomeScatterKind, number])[];
/** What grows where, as odds that add up to one. */
const MIXES: Readonly<Record<'web' | 'grave' | 'blight' | 'shore' | 'stone' | 'forest' | 'pine' | 'heath' | 'farm' | 'meadow', Mix>> = {
  forest: [['beech', 0.48], ['oak', 0.30], ['birch', 0.10], ['tree', 0.06], ['boulder', 0.06]], pine: [['fir', 0.72], ['pine', 0.08], ['birch', 0.05], ['snag', 0.04], ['boulder', 0.11]],
  heath: [['boulder', 0.46], ['fir', 0.26], ['birch', 0.18], ['snag', 0.06], ['pine', 0.04]], web: [['webtree', 0.66], ['fir', 0.14], ['snag', 0.16], ['deadtree', 0.04]],
  grave: [['snag', 0.56], ['deadtree', 0.16], ['boulder', 0.28]], blight: [['snag', 0.62], ['deadtree', 0.18], ['boulder', 0.20]], shore: [['willow', 0.5], ['birch', 0.25], ['boulder', 0.25]],
  stone: [['boulder', 1]], farm: [['oak', 0.8], ['birch', 0.2]], meadow: [['oak', 0.3], ['beech', 0.26], ['birch', 0.24], ['tree', 0.04], ['boulder', 0.16]],
};
function countryAt(g: ValeGround, lake: number): keyof typeof MIXES {
  if (g.web > 0.45) return 'web';
  if (g.blight > 0.4) return 'blight';
  if (g.grave > 0.4) return 'grave';
  if (g.stone > 0.3) return 'stone';
  if (lake < 1.45) return 'shore';
  if (g.farm > 0.5) return 'farm';
  const best = Math.max(g.forest, g.pine, g.heath);
  return best < 0.3 ? 'meadow' : best === g.forest ? 'forest' : best === g.pine ? 'pine' : 'heath';
}
/** Places where something happens, and nothing may grow: centre and radius. Filled in by whoever puts people and things there. */
const CLEARINGS: { x: number; z: number; r: number }[] = [{ x: 116, z: 188, r: 13 }, { x: 172, z: 68, r: 26 }, { x: -176, z: 56, r: 11 }, { x: -180, z: -56, r: 10 }, { x: 196, z: -152, r: 9 }, { x: 288, z: 140, r: 16 }, { x: -222, z: -168, r: 19 }, { x: 14, z: -98, r: 23 },
  { x: -8, z: 259, r: 22 }, { x: -254, z: 148, r: 16 }, { x: 240, z: 196, r: 17 }, { x: 270, z: 102, r: 11 }, { x: -94, z: -52, r: 24 }, { x: 198, z: -92, r: 17 }, { x: -204, z: -251, r: 14 }, { x: 152, z: -258, r: 24 }, { x: -14, z: -50, r: 8 }];

let scattered: ScatterProp[] | null = null;
/** Trees at most. */
const MOST = 3400;
export function valeScatter(): readonly ScatterProp[] {
  if (scattered) return scattered;
  const r = mulberry32(77031), out: ScatterProp[] = [], b = VALE_BOUNDS, CELL = 7;
  const near = new Map<number, ScatterProp[]>(), key = (x: number, z: number) => Math.floor((x + 400) / CELL) * 1000 + Math.floor((z + 400) / CELL);
  // Old trees keep their distance from each other; young ones stand wherever two bodies still pass between.
  const crowded = (x: number, z: number, young: boolean) => { for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (near.get(key(x + i * CELL, z + k * CELL))?.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (young || YOUNG.has(o.kind) ? 4.5 : 6.6) ** 2)) return true; return false; };
  // Planted by hand, before the wind had its turn: Dilys Cobb's five.
  for (const [i, [x, z]] of HUSBANDS.entries()) { const s = 0.44 + (i % 3) * 0.05, base = BASE.birch; out.push({ kind: 'birch', x, z, r: base.r * s, h: base.h * s, s, yaw: i * 1.3, seed: 7000 + i }); }
  const solid = list.map((s) => { const f = FOOTPRINTS[s.kind]; return { x: s.x, z: s.z, r: (f.k === 'circle' ? f.r : f.k === 'none' ? (s.kind === 'field' ? 5.5 : s.kind === 'dock' ? 5 : 2) : Math.hypot(f.hx, f.hz)) * s.s }; });
  for (let i = 0; i < 60_000 && out.length < MOST; i++) {
    const x = b.minX + 3 + r() * (b.maxX - b.minX - 6), z = b.minZ + 3 + r() * (b.maxZ - b.minZ - 6), roll = r(), size = r();
    let pick = r();
    const way = valeRoadDistance(x, z), lake = lakeAt(x, z);
    if (way < 2.4 || lake < 1.04 || quarryDistance(x, z) < QUARRY.rim + 4 || keepDistance(x, z) < 2 || townDistance(x, z) < 6) continue;
    const g = valeGround(x, z);
    // Woods stand dense, the moor and the meadows in clumps, fields and graves almost bare. A road through a wood keeps a verge.
    const clump = 0.5 + 0.5 * Math.sin(x * 0.047 + 2.2) * Math.cos(z * 0.043 - 0.7);
    const density = Math.max(0.12 + 0.2 * clump * clump, g.forest, g.pine * 0.95, g.web * 0.92, g.heath * (0.16 + 0.3 * clump * clump)) * (1 - 0.8 * g.farm) * (1 - 0.72 * g.grave) * (1 - 0.6 * g.blight) * (1 - 0.7 * g.stone) * (0.35 + 0.65 * Math.min(1, way / 7));
    if (roll > density) continue;
    const mix = MIXES[countryAt(g, lake)];
    let kind = mix[mix.length - 1]![0];
    for (const [k, odds] of mix) { if (pick < odds) { kind = k; break; } pick -= odds; }
    // Young trees carry their leaves where the camera flies. They only grow where nobody fights: on slopes, and along the edge of the world.
    const steep = valeSlope(x, z);
    if ((kind === 'tree' || kind === 'pine') && steep < 0.55 && Math.min(x - b.minX, b.maxX - x, z - b.minZ, b.maxZ - z) > 30) continue;
    if (crowded(x, z, YOUNG.has(kind)) || CLEARINGS.some((c) => Math.hypot(c.x - x, c.z - z) < c.r) || solid.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + BASE[kind].r + 1.2) || steep > (kind === 'boulder' ? 0.75 : 1)) continue;
    const s = YOUNG.has(kind) ? 0.8 + size * 0.5 : 0.92 + size * 0.36, base = BASE[kind];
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
