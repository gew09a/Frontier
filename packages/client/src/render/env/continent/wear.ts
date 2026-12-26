import { BOOKS, FOOTPRINTS, planOf, roll, wornIn, type Land, type ScatterProp, type StructureKind } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';

/**
 * What everything that stands on the land has done to the ground round about: where people have trodden it bare, what has fallen off
 * a wall, where fires have blackened it, and where wind has laid down what it carries. Nobody places any of it: it follows from what
 * stands there, of whatever source. Plain numbers for a picture (wearNear.ts); the helper thread does it.
 *
 * All four are slopes and no shapes: high at the thing, falling off over metres. Where the edge of it runs is for the shader's noise
 * to say, so no two sides of anything look alike and nothing lies on the ground as a disc.
 */
export const WEAR_N = 512, WEAR_CELL = 0.75, WEAR_M = WEAR_N * WEAR_CELL;
/** Five numbers to a thing: which of the kinds it is, where, how it is turned, how large. */
export const PER_THING = 5;
export interface WearOut { /** Trodden, rubble, soot, drift. */ readonly px: Uint8Array }
export interface WearOrder { x0: number; z0: number; kinds: readonly string[]; things: Float32Array }
type Ground = Pick<Land, 'road' | 'water'>;
type TreesOf = (cx: number, cz: number) => readonly ScatterProp[];

interface Trace {
  /** A worn place before its front: how far out, how far to either side of the door, how bare. */ front?: readonly [out: number, side: number, much: number];
  /** Worn all round it, so many metres beyond its edge. */ round?: readonly [reach: number, much: number];
  /** A way through it: so many metres to either side. */ through?: number;
  /** People go from here to the next road or track. */ leads?: true;
  /** One sits, eats and sleeps round it. */ fire?: true;
  /** It belongs to a fire, if there is one near. */ camp?: true;
  rubble?: readonly [reach: number, much: number];
  soot?: readonly [reach: number, much: number];
  /** High and broad enough for the wind to lay something down behind it. */ lee?: number;
}
/** By their names, later lines over earlier ones: a kind nobody has thought of here leaves no trace, and one that is called a house has a door. */
const TRACES: readonly (readonly [RegExp, Trace])[] = [
  [/house|cottage|lodge|inn$|^inn|store|smithy|chapel|hall|armory|barn|byre|hut$|yurt|keep|minster|tower$/, { front: [2.6, 1.5, 1], leads: true, lee: 0.8 }],
  [/^(barn|byre|stables|tithe_barn|pig_sty|hen_house)$/, { front: [4.4, 2.8, 0.95], leads: true, lee: 0.8 }],
  [/tent|hide_hut|free_shelter|carpet_roof/, { front: [2.6, 1.3, 1], round: [0.7, 0.55], camp: true, lee: 0.5 }],
  [/^(campfire|watch_kettle|host_hearth|host_hearth_out|ember_brazier|clamp|drawn_clamp)$/, { fire: true, soot: [1.3, 1] }],
  [/^(well|pump|trough|cistern|spring_head|fountain)$/, { round: [1.8, 0.95], leads: true }],
  [/^(market|awning|produce|tithe_desk|worksite|cider_press|sluice|war_table|notice_board|host_board|ferry_post)$/, { front: [2.4, 1.6, 0.9], round: [0.7, 0.6] }],
  [/^(bench|stone_bench|tavern_table|long_table|ogre_table|spoon_table)$/, { front: [1.3, 1.1, 0.85], round: [0.35, 0.5], camp: true }],
  [/^(crates|barrels|loot_pile|log_pile|cord_wood|chop_block|grind_stone|anvil_block|weapon_rack|host_rack|tool_rack|pelt_rack|fish_rack|net_rack|cage|host_cage|sack_heap|chest_stack|coal_sacks|cart|hand_cart|ore_cart|stone_sled|harvest_wagon|wagon_house|pay_wagon|cage_wagon|host_wagon|barricade)$/, { round: [0.75, 0.62], camp: true }],
  [/^(training_dummy|archery_butt|horse_line|dug_pit|haystack|basket_heap|osier_rack|scaffold|host_scaffold|crane|tread_crane|shear_legs|mill_wheel|resin_still|barrel_stack)$/, { round: [1.3, 0.85], camp: true }],
  [/_gate$|_arch$|^gate|^barrow_door$|^mine_entrance$|^temple_stair$|^tomb_steps$|^crypt$|^burrow_hut$|^stair_tower$|^bee_bole$/, { through: 4.5, front: [3, 1.5, 0.9], leads: true }],
  // Whoever holds a gate stands before it all day, and carts wait there.
  [/^host_(tollbar|gate|gatehouse)|^(spike|palisade|stone|castle|obsidian|kiln)_gate$/, { through: 7, front: [5.5, 2.4, 1], leads: true }],
  [/^host_(banner|post|stakes|rack|cage|board|wagon|engine|crane|pots|dump|scaffold|beacon|pit|tower)|^spike_wall$|^watchtower$|^war_banner$/, { round: [1.4, 0.8], camp: true }],
  [/^(signpost|waystone|altar_stone|abbey_tomb|statue|angel_statue|abbey_saint|f_shrine|market_cross|banner|war_banner|bone_totem|stone_shepherd|ear_stone|aunt_stone|root_throne|throne_ruin)$/, { front: [1.7, 1.1, 0.75], round: [0.4, 0.45] }],
  [/^gravestone$/, { front: [1.6, 0.5, 0.6] }],
  [/^(old_stone|rune_stone|menhir)$/, { front: [2, 1.3, 0.8], round: [0.7, 0.6] }],
  [/^(ruin_wall|abbey_wall|temple_wall|tomb_wall|wall_broken|host_wall_broken|frozen_wall|abbey_front|kiln_wall)$/, { rubble: [2.5, 1], lee: 1 }],
  [/^(ruin_house|broken_tower|frozen_tower|burnt_frame|chimney_stack|sunk_house|throne_ruin|colossus_head|host_bastion_cold)$/, { rubble: [3.4, 1], lee: 0.9 }],
  [/^(rubble|abbey_pillar|abbey_arch|tomb_column|serpent_pillar|obelisk|fallen_bell|f_cairn|cut_stones|cut_face|name_wall|door_wall|temple_face)$/, { rubble: [2.1, 0.9] }],
  [/^(old_stone|rune_stone|tor_stack|abbey_tomb|low_wall|fold_wall|crib_wall)$/, { rubble: [1.1, 0.5] }],
  [/^(low_wall|fold_wall|crib_wall|stone_wall|palisade|spike_wall|host_palisade|obsidian_wall|castle_wall|quay_wall|high_hedge|hedge|fruit_wall|wind_hurdle|thorn_wall|snow_wall|peat_bank)$/, { lee: 0.75 }],
  [/^(burnt_|host_.*_burnt|host_slag|host_pots|host_dump|host_kiln|kiln_|lava_forge|host_forge|char_ring|coal_sacks)/, { soot: [3.6, 1], lee: 0.7 }],
  [/^(burnt_house|burnt_barn|burnt_frame)$/, { rubble: [2.8, 0.9], front: [2.6, 1.4, 0.7], soot: [6.5, 1] }],
  [/^smithy$/, { soot: [0.9, 0.55] }],
];
const NONE: Trace = {}, known = new Map<string, Trace>();
export function traceOf(kind: string): Trace {
  let t = known.get(kind); if (t) return t;
  t = NONE; for (const [r, more] of TRACES) if (r.test(kind)) t = { ...t, ...more };
  known.set(kind, t); return t;
}
/** From where the wind comes that has laid down whatever lies there: everywhere the same, a little north of west. */
export const WIND = { x: 0.86, z: 0.51 } as const;
const WIND_X = WIND.x, WIND_Z = WIND.z;
/** How far from its door or its fire anybody looks for a road, and a tent for its fire. */
const ROAD_M = 44, CAMP_M = 14;
/** So near two rounds of one step more are asked. */
const STEP_M = 2.5;

interface Thing { t: Trace; x: number; z: number; /** Its front looks this way. */ sx: number; sz: number; hx: number; hz: number; dice: number; town: boolean }
const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v), smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

let towns: { x: number; z: number; r: number }[] | null = null;
/** In towns out of the builder every door has its street already. */
function inTown(x: number, z: number): boolean {
  towns ??= BOOKS.flatMap((b) => [...(planOf(b.id)?.places.values() ?? [])].flatMap((p) => (p.hub?.town ? [{ x: p.hub.square.x, z: p.hub.square.z, r: p.hub.r }] : [])));
  return towns.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < t.r * t.r);
}

export function* wearOf(land: Ground, trees: TreesOf, o: WearOrder, out: WearOut): Steps<WearOut> {
  const { px } = out, { x0, z0 } = o, x1 = x0 + WEAR_M, z1 = z0 + WEAR_M, all: Thing[] = [];
  px.fill(0);
  /** More of it where there is some already, and never more than all. */
  const lay = (i: number, v: number): void => { const had = px[i]!; px[i] = had + (255 - had) * v; };
  /** An uneven place, longer one way than the other: its rim swings out and in with every look round it. */
  const place = (c: number, x: number, z: number, sx: number, sz: number, across: number, along: number, v: number, dice: number): void => {
    const far = Math.max(across, along) * 1.6, i0 = Math.max(0, Math.floor((x - far - x0) / WEAR_CELL)), i1 = Math.min(WEAR_N - 1, Math.ceil((x + far - x0) / WEAR_CELL)), j0 = Math.max(0, Math.floor((z - far - z0) / WEAR_CELL)), j1 = Math.min(WEAR_N - 1, Math.ceil((z + far - z0) / WEAR_CELL)), s = dice * 6.283;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = x0 + (i + 0.5) * WEAR_CELL - x, dz = z0 + (j + 0.5) * WEAR_CELL - z, u = (dx * sz - dz * sx) / across, w = (dx * sx + dz * sz) / along, d2 = u * u + w * w; if (d2 > 2.5) continue;
      const a = Math.atan2(u, w), k = v * (1 - smooth(0.38, 1.16, Math.sqrt(d2) / (1 + 0.24 * Math.sin(2 * a + s) + 0.17 * Math.sin(3 * a - s * 1.7) + 0.09 * Math.sin(5 * a + s * 2.3)))); if (k > 0.004) lay((j * WEAR_N + i) * 4 + c, k);
    }
  };
  const stroke = (c: number, ax: number, az: number, bx: number, bz: number, half: number, va: number, vb: number): void => {
    const far = half * 1.35, dx = bx - ax, dz = bz - az, len = dx * dx + dz * dz || 1e-6, i0 = Math.max(0, Math.floor((Math.min(ax, bx) - far - x0) / WEAR_CELL)), i1 = Math.min(WEAR_N - 1, Math.ceil((Math.max(ax, bx) + far - x0) / WEAR_CELL)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - far - z0) / WEAR_CELL)), j1 = Math.min(WEAR_N - 1, Math.ceil((Math.max(az, bz) + far - z0) / WEAR_CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = x0 + (i + 0.5) * WEAR_CELL - ax, z = z0 + (j + 0.5) * WEAR_CELL - az, t = clamp((x * dx + z * dz) / len), ex = x - dx * t, ez = z - dz * t, k = (va + (vb - va) * t) * (1 - smooth(0.4, 1.35, Math.sqrt(ex * ex + ez * ez) / half)), q = (j * WEAR_N + i) * 4 + c;
      // Along one way the pieces overlap at their joints: there the larger counts, not both.
      if (k * 255 > px[q]!) px[q] = k * 255;
    }
  };

  for (let i = 0; i + PER_THING <= o.things.length; i += PER_THING) {
    const kind = o.kinds[o.things[i]!]!, t = traceOf(kind); if (t === NONE) continue;
    const x = o.things[i + 1]!, z = o.things[i + 2]!, yaw = o.things[i + 3]!, s = o.things[i + 4]!, f = FOOTPRINTS[kind as StructureKind];
    const [hx, hz] = !f || f.k === 'none' ? [0.7, 0.7] : f.k === 'circle' ? [f.r * s, f.r * s] : [f.hx * s, f.hz * s];
    all.push({ t, x, z, sx: Math.sin(yaw), sz: Math.cos(yaw), hx, hz, dice: roll(Math.round(x * 4), Math.round(z * 4), 311), town: inTown(x, z) });
  }
  yield 0.05;

  // ── Who stands in the way of a path ──
  const GRID = 8, solid = new Map<number, { x: number; z: number; r: number }[]>(), key = (x: number, z: number): number => Math.floor((x - x0 + 64) / GRID) * 256 + Math.floor((z - z0 + 64) / GRID);
  const block = (x: number, z: number, r: number): void => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = key(x + i * GRID, z + j * GRID), l = solid.get(k); if (l) l.push({ x, z, r }); else solid.set(k, [{ x, z, r }]); } };
  for (let i = 0; i + PER_THING <= o.things.length; i += PER_THING) {
    const f = FOOTPRINTS[o.kinds[o.things[i]!]! as StructureKind], x = o.things[i + 1]!, z = o.things[i + 2]!, yaw = o.things[i + 3]!, s = o.things[i + 4]!; if (!f || (f.k !== 'circle' && f.k !== 'box')) continue;
    if (f.k === 'circle') { if (f.r * s > 0.3) block(x, z, f.r * s); continue; }
    // A long thing is a row of round ones.
    const long = Math.max(f.hx, f.hz) * s, short = Math.min(f.hx, f.hz) * s, n = Math.max(1, Math.round(long / Math.max(short, 0.8))), ex = f.hx >= f.hz ? Math.cos(yaw) : Math.sin(yaw), ez = f.hx >= f.hz ? -Math.sin(yaw) : Math.cos(yaw);
    for (let k = 0; k < n; k++) { const m = ((k + 0.5) / n * 2 - 1) * long; block(x + ex * m, z + ez * m, Math.max(short, 0.4)); }
  }
  const per = 64, c0 = Math.floor(x0 / per), c1 = Math.floor(x1 / per), r0 = Math.floor(z0 / per), r1 = Math.floor(z1 / per);
  for (let j = r0; j <= r1; j++) { for (let i = c0; i <= c1; i++) for (const p of trees(i, j)) {
    if (p.x < x0 - 6 || p.x > x1 + 6 || p.z < z0 - 6 || p.z > z1 + 6) continue;
    block(p.x, p.z, p.r + 0.2);
    // Whatever drifts gathers behind a boulder as well as behind a wall.
    if (p.r > 1 && p.h < p.r * 5) place(3, p.x + WIND_X * p.r, p.z + WIND_Z * p.r, WIND_X, WIND_Z, p.r * 1.1, p.r * 1.3 + 0.6, 0.7, roll(p.seed & 65535, 5, 312));
  } yield 0.05 + (0.2 * (j - r0)) / (r1 - r0 + 1); }
  const free = (ax: number, az: number, bx: number, bz: number): boolean => {
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 1.6));
    for (let k = 1; k < n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; for (const q of solid.get(key(x, z)) ?? []) if ((q.x - x) ** 2 + (q.z - z) ** 2 < (q.r + 0.35) ** 2 && (k > 2 || d < 4)) return false; }
    return true;
  };
  /** From here to there as somebody walks who has walked it a hundred times: not quite straight, and round what stands in his way. */
  const path = (ax: number, az: number, bx: number, bz: number, half: number, much: number, dice: number): void => {
    const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz); if (d < 0.8) return;
    const ox = -dz / d, oz = dx / d, own = (dice - 0.5) * 0.24 * Math.min(d, 24);
    for (const by of [own, -own, own + 0.22 * d, own - 0.22 * d, own + 0.42 * d, own - 0.42 * d]) {
      const n = Math.max(2, Math.round(d / 3)), at = (k: number): [number, number] => { const t = k / n, b = Math.sin(t * Math.PI) * by + Math.sin(t * 9 + dice * 6) * 0.35 * Math.sin(t * Math.PI); return [ax + dx * t + ox * b, az + dz * t + oz * b]; };
      let ok = true; for (let k = 0; k < n && ok; k++) ok = free(...at(k), ...at(k + 1)); if (!ok) continue;
      // Fainter halfway: some turn off, and some go round by the dry side.
      const v = (k: number): number => much * (1 - 0.3 * Math.sin((k / n) * Math.PI));
      for (let k = 0; k < n; k++) stroke(0, ...at(k), ...at(k + 1), half * (0.85 + 0.3 * roll(k, Math.round(dice * 9999), 313)), v(k), v(k + 1));
      return;
    }
  };
  const beaten = (x: number, z: number): boolean => land.road(x, z) < 0.3 || wornIn(Math.floor(x / per), Math.floor(z / per)).some((w) => (w.x - x) ** 2 + (w.z - z) ** 2 < w.r * w.r * 0.6);
  /** The nearest road or track, sooner before the door than behind the house. */
  const goal = (q: Thing): [number, number] | null => {
    const a0 = Math.atan2(q.sx, q.sz);
    for (let d = 1; d <= ROAD_M; d += STEP_M) for (let k = 0; k < 16; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.3927, m = d * (1 - 0.018 * k), x = q.x + q.sx * (q.hz + 1) + Math.sin(a) * m, z = q.z + q.sz * (q.hz + 1) + Math.cos(a) * m; if (beaten(x, z)) return [x, z]; }
    return null;
  };

  // ── What everything does to the ground ──
  const fires = all.filter((q) => q.t.fire), led = new Map<Thing, Thing>();
  for (const [n, q] of all.entries()) {
    const { t, x, z, sx, sz, hx, hz, dice } = q, much = q.town ? 0.6 : 1;
    if (t.front) { const [d, side, v] = t.front; place(0, x + sx * (hz + d * 0.36), z + sz * (hz + d * 0.36), sx, sz, side * 1.25, d, v * much, dice); }
    if (t.round) place(0, x, z, sx, sz, hx + t.round[0], hz + t.round[0], t.round[1] * much, dice);
    if (t.through) stroke(0, x - sx * t.through, z - sz * t.through, x + sx * t.through, z + sz * t.through, 1.7, 0.95 * much, 0.95 * much);
    if (t.fire) { place(0, x, z, sx, sz, hx + 2.6, hz + 2.1, 1, dice); place(0, x + (dice - 0.5) * 4, z + (((dice * 7.3) % 1) - 0.5) * 4, sx, sz, hx + 1.9, hz + 2.8, 0.8, 1 - dice); }
    // Further out the grass is only trodden down, and gives up in single spots.
    if (!q.town && (t.fire || t.front || t.round)) place(0, x + sx * hz * 0.6, z + sz * hz * 0.6, sx, sz, t.fire ? 7.5 : hx + 2.6, t.fire ? 6 : hz + 3.4, t.fire ? 0.40 : 0.26, 1 - dice);
    if (t.rubble) place(1, x, z, sx, sz, hx + t.rubble[0] * 1.9, hz + t.rubble[0] * 1.9, 0.3 * t.rubble[1], 1 - dice);
    if (t.soot) place(2, x + WIND_X * 0.5 * t.soot[0], z + WIND_Z * 0.5 * t.soot[0], sx, sz, hx + t.soot[0], hz + t.soot[0], t.soot[1], dice);
    if (t.rubble) {
      const [r, v] = t.rubble, side = dice < 0.5 ? 1 : -1;
      // It has come down to one side more than to the other.
      if (hx > hz * 1.8) { stroke(1, x - sz * hx * 0.95 + sx * side * r * 0.45, z + sx * hx * 0.95 + sz * side * r * 0.45, x + sz * hx * 0.95 + sx * side * r * 0.45, z - sx * hx * 0.95 + sz * side * r * 0.45, hz + r * 0.8, v * (0.45 + 0.55 * dice), v); place(1, x + sx * side * r * 0.8 + sz * (dice - 0.5) * hx, z + sz * side * r * 0.8 - sx * (dice - 0.5) * hx, sx, sz, r * 0.9, r * 1.1, v * 0.7, dice); }
      else place(1, x + sx * side * r * 0.2, z + sz * side * r * 0.2, sx, sz, hx + r, hz + r, v, dice);
    }
    if (t.lee) {
      // As broad as the wind sees it, and as long as it is high, about.
      const across = Math.abs(WIND_X * sx + WIND_Z * sz) * hx + Math.abs(WIND_X * sz - WIND_Z * sx) * hz, deep = Math.abs(WIND_X * sz - WIND_Z * sx) * hx + Math.abs(WIND_X * sx + WIND_Z * sz) * hz;
      if (across > 0.6) place(3, x + WIND_X * (deep + 0.7), z + WIND_Z * (deep + 0.7), WIND_X, WIND_Z, across * 1.05 + 0.5, 1.7 + 0.8 * dice, t.lee, dice);
    }
    if (t.camp && !q.town) { let best: Thing | null = null, near = CAMP_M ** 2; for (const f of fires) { const d = (f.x - x) ** 2 + (f.z - z) ** 2; if (d < near) { near = d; best = f; } } if (best) { path(x + sx * (hz + 0.7), z + sz * (hz + 0.7), best.x, best.z, 1.25, 0.95, dice); led.set(q, best); } }
    if (n % 24 === 23) yield 0.25 + (0.35 * n) / all.length;
  }
  // ── And where they all go from there ──
  const gone: { x: number; z: number }[] = [];
  for (const [n, q] of all.entries()) {
    if (q.town || !(q.t.leads || q.t.fire) || q.x < x0 - ROAD_M || q.x > x1 + ROAD_M || q.z < z0 - ROAD_M || q.z > z1 + ROAD_M) continue;
    // Of two that stand side by side one has a way of its own, and the other goes over to him.
    const mate = gone.find((g) => (g.x - q.x) ** 2 + (g.z - q.z) ** 2 < 100), from: [number, number] = [q.x + q.sx * (q.t.fire ? 0 : q.hz + 0.6), q.z + q.sz * (q.t.fire ? 0 : q.hz + 0.6)], to = mate ? null : goal(q);
    if (mate) path(...from, mate.x, mate.z, 0.8, 0.72, q.dice); else if (to) path(...from, ...to, 1.0, 0.86, q.dice);
    gone.push({ x: from[0], z: from[1] }); if (n % 6 === 5) yield 0.6 + (0.38 * n) / all.length;
  }
  return out;
}
export const newWear = (): WearOut => ({ px: new Uint8Array(WEAR_N * WEAR_N * 4) });
