import * as THREE from 'three';
import { CELL_M, LAND_HALF, WONDER_KINDS, type WonderKind, FOOTPRINTS, PIERS, STANDS, gateSeat, leanAt, leanOf, levelSeat, reachOf, regionAt, waterAt, type Stand, type StructureKind } from '@frontier/shared';
import { STEPPED } from '@frontier/shared/frontline';
import { TOWN_FOOTPRINTS } from '@frontier/shared/town';
import { smoothstep } from '../noise.ts';
import { KIT, structureScale, type KitId } from '../kit/structures.ts';
import { structureFeed, type Built } from './feed.ts';
import { footingOf, styledId } from '../kit/city/index.ts';
import { styleOf } from '../kit/city/culture.ts';
import type { HomesView } from './homes.ts';
import { lieOfThing, type Lie } from '../lie.ts';
import { hasTurned, waitsFor } from '../sight.ts';
import { inReign } from '../../frontline/reignPack.ts';
import { SMALL_WONDERS, isWonder, seenTo, wholeTo } from '../kit/wonders/index.ts';
import { shines } from './lamps.ts';
import type { Models, Thing } from './models.ts';

/**
 * Houses, walls, tents and everything else people put somewhere, standing where the sources say. When
 * a list changes while one looks, new things rise out of the ground one after the other and old ones
 * topple and sink; when one comes from afar everything simply stands there.
 */
/** Gone from view long before the skyline is, and drawn in full only close by. */
const SMALL: ReadonlySet<string> = new Set([...SMALL_WONDERS, 'crook_light', 'topiary', 'rosette_post', 'straw_ewe', 'basket_heap', 'osier_rack', 'grave_light', 'harvest_wagon', 'ogre_table', 'old_stone', 'skull_gate', 'hung_flock', 'coal_sacks', 'stone_sled', 'f_winch', 'drying_sail', 'campfire', 'tent', 'well', 'field', 'market', 'banner', 'statue', 'rubble', 'ruin_wall', 'ember_brazier', 'war_banner', 'bone_totem', 'vhar_post', 'vhar_fence', 'vhar_hide', 'vhar_torch', 'vhar_mask', 'vhar_shackles', 'vhar_streamers', 'vhar_cages', 'vhar_altar', 'cage', 'fountain', 'cart', 'haystack', 'scarecrow', 'fence', 'pelt_rack', 'log_pile', 'dock', 'rowboat', 'fish_rack', 'scaffold', 'ore_cart', 'burrow_hut', 'web_wall', 'bandit_tent', 'barricade', 'loot_pile', 'iron_fence', 'angel_statue', 'thorn_wall', 'hedge', 'lamp_post', 'signpost', 'garden', 'steps', 'low_wall', 'alley_arch', 'yard_gate', 'tree_ring', 'tavern_table', 'boat', 'crane', 'worksite', 'f_wagon', 'f_ribs', 'f_raft', 'f_shrine', 'f_idol', 'f_asking', 'f_mound', 'f_bones', 'f_ribbons', 'f_hive', 'f_carved', 'f_cairn', 'f_bell', 'f_nest', 'f_notice']);
/** Of what a town is made of, what somebody lives in, prays in or drives through. It is as large as any other house and is there as long as one; in its rows a plain model does from the next corner on, and what stands over the roofs keeps its windows further. */
const IN_ROWS: ReadonlyMap<string, number> = new Map(Object.entries(TOWN_FOOTPRINTS).flatMap(([k, f]) => (f.k !== 'none' && f.h > 4.2 && k !== 'market_cross' ? [[k, f.h > 18 ? 46 : 28] as const] : [])));
const TINY: ReadonlySet<string> = new Set([...Object.keys(TOWN_FOOTPRINTS).filter((k) => !IN_ROWS.has(k)), 'training_dummy', 'archery_butt', 'weapon_rack', 'notice_board', 'barrels', 'crates', 'flower_bed', 'candle_cluster', 'cocoon', 'bone_pile', 'gravestone', 'bench', 'f_spill', 'f_cloak', 'f_trapdoor', 'f_strongbox', 'f_dugout', 'f_lookout', 'f_page', 'f_grave', 'f_bottle', 'f_basin', 'f_snare', 'f_herb', 'f_ore', 'f_fruit', 'f_rod', 'f_goat', 'f_dice']);
/** Tall and thin: what it is there for is to be seen from afar. */
/** Houses grown out of roots and branches have five times the shapes of any other, and among trees nobody sees them whole from far off. */
const HEAVY: ReadonlySet<string> = new Set(['tree_house', 'root_house', 'vhar_banner', 'vhar_hanging', 'vhar_tusk', /* And a town wall is long: thirty lengths of it, one like the other. */ 'stone_wall', 'palisade']);
/** Higher than anything round it: one stands far off to see it, and sees all of it. */
const LOOMS: ReadonlySet<string> = new Set(['vhar_temple', 'vhar_temple_cold']), LOOMS_M = 150;
const FLAGS: ReadonlySet<string> = new Set(['f_pennant']), FLAG_M = 420;
/** Seen as a town from the back of a griffon. */
const BIG_M = 1650, PLAIN_M = 1000, SMALL_M = 210, TINY_M = 115;
/**
 * What is only seen from close by is not put down before one comes near: of what a town is made of, four pieces in five. So near, metres, and so far from
 * it again. What shines at night is there from the first, for a light is seen further than its lamp.
 */
const CLOSE_M = 520, AGAIN_M = 160;
/** At night the lamp of a street is seen from so far (lamps.ts). */
const LIGHTS_M = 1500;
/** Cells from the middle of the land to beyond its shores, neighbors and all. Further out nobody builds, and a cell's number would be that of another. */
const EDGE = Math.min(128, LAND_HALF / CELL_M + 10);
const onlyNear = (b: Built): boolean => (TINY.has(b.kind) || SMALL.has(b.kind)) && !FLAGS.has(b.kind) && !shines(isWonder(b.kind) ? b.kind : b.look ?? b.kind);

interface Standing { b: Built; t: Thing }
interface Cell { cx: number; cz: number; things: Map<string, Standing>; /** The small things, too. */ whole: boolean; /** Put up from the plan alone; there is more to it (feed.ts). */ rough: boolean; /** How near it was when it was asked for: who is not seen from there has been left out. */ asked: number }
interface Anim { t: Thing; k: number; dur: number; up: boolean; dusted: boolean; w: number; h: number; tilt: number }

export interface BuiltView {
  /** `wide`: so many times further out than usual large things are seen (detail.ts). */
  look(eye: THREE.Vector3, wide?: number): void;
  /** True while something is still to be asked for. */
  work(until: number): boolean;
  /** Whether anybody still has to be asked about ground nearer than this. */
  wants(within: number): boolean;
  /** Rising and falling. Call every frame. */
  update(dt: number): void;
  /** What smokes, and what shines at night. */
  readonly standing: ReadonlySet<Thing>;
  /** Those of them that shine or smoke: one in ten. */
  readonly bright: ReadonlySet<Thing>;
  /** Changes whenever something was put up or taken away. */
  readonly version: number;
  onDust: ((x: number, y: number, z: number, size: number) => void) | null;
  /** Trees around here have to be looked at again. */
  onClear: ((cx: number, cz: number) => void) | null;
  /** The ground people have beaten has changed. */
  onYards: (() => void) | null;
  /** May something grow here, for all anybody has built since we came? */
  /** Another town has been laid out: whatever stands of it only from the plan gets the rest. */
  complete(): void;
  free(x: number, z: number, r: number): boolean;
  dispose(): void;
}
const keyOf = (cx: number, cz: number): number => (cx + 128) * 256 + cz + 128;
/** Overshoots by about 12% and settles. */
const pop = (x: number): number => { const y = x - 1; return 1 + 2.9 * y * y * y + 1.9 * y * y; };
const nameOf = (b: Built): string => `${b.look ?? b.kind}:${b.seed}:${b.x.toFixed(2)}:${b.z.toFixed(2)}`;

/** How large it is, for whoever has to seat it: from the middle to its edge, and its height. */
export const sizeOfBuilt = (b: Built): { w: number; h: number } => { const f = FOOTPRINTS[b.kind as StructureKind]; return !f || f.k === 'none' ? { w: 2.5, h: 1 } : { w: (f.k === 'circle' ? f.r : Math.max(f.hx, f.hz)) * b.s, h: f.h }; };
/** A house whose door is shut stands at most so high over the ground before its door, on a footing, and the hill comes up behind it. */
const SILL_M = 0.3;
/** Less than this of a footing is not worth drawing. */
export const FOOT_M = 0.12;
/** What floats or stands on posts takes its height from the water: how far over it its own zero is. */
/** Wood that has lain in the wet for a winter has sunk in a finger's breadth. */
const SINKS: ReadonlySet<string> = new Set(['log_pile', 'cord_wood', 'duckboard', 'felled', 'cut_stones', 'host_dump']), SINK_M = 0.04;
const AFLOAT: Readonly<Partial<Record<StructureKind, number>>> = { dock: 0.35, jetty: 0.35, boardwalk: 0.35, stilt_house: -0.55, stilt_hut: -0.55, rowboat: -0.3, boat: -0.3, spring_head: -0.06 };
export interface Seat extends Stand { /** Metres of footing to be seen under it. */ readonly foot: number; /** A small thing goes along with the ground by itself (lie.ts): `right` and `front` say how, for whoever measures. */ readonly lie?: Lie }
/**
 * How it stands on the land, which nobody has levelled for it, by the one table there is (shared/sense/stand.ts): rows and beds follow
 * the ground, what somebody has set down is turned with it, a house has a footing, and everything else is upright on a base of its own.
 */
export function seatOfBuilt(b: Built, height: (x: number, z: number) => number): Seat {
  const kind = b.kind as StructureKind, how = STANDS[kind];
  // A lantern on its crook is no thing of any plan: a pole, and upright.
  if (!(kind in STANDS) && b.y === undefined) return { y: height(b.x, b.z) + (b.lift ?? 0), right: 0, front: 0, foot: 0 };
  if (b.y !== undefined) return { y: b.y, right: b.lean ?? 0, front: b.tilt ?? 0, foot: 0, ...(how === 'lies' ? { stiff: true } : {}) };
  // One walks up on it, and what feet stand on is reckoned from the ground in its middle.
  if (kind in STEPPED) return { y: height(b.x, b.z) + (b.lift ?? 0), right: 0, front: 0, foot: 0 };
  const lift = b.lift ?? 0, up = AFLOAT[kind] ?? (isWonder(kind) ? (WONDER_KINDS[kind] as WonderKind).float : undefined);
  if (up !== undefined) { const r = reachOf(kind); let level = -Infinity; for (const v of [0, r[3] * 0.8, r[2] * 0.8]) { const w = waterAt(b.x + Math.sin(b.yaw) * v, b.z + Math.cos(b.yaw) * v); if (w) level = Math.max(level, w.level); } if (level > height(b.x, b.z) - 1.2 && level > -Infinity) return { y: level + up + lift, right: 0, front: 0, foot: 0 }; }
  const small = lieOfThing(height, kind, b.x, b.z, b.s);
  if (small) { const c = Math.cos(b.yaw), n = Math.sin(b.yaw); return { y: small.y + lift, right: small.gx * c - small.gz * n, front: small.gx * n + small.gz * c, foot: 0, lie: small }; }
  if (how !== 'level') { const l = kind === 'field' ? leanAt(b.x, b.z, b.yaw, -4 * b.s, 4 * b.s, -3.4 * b.s, 3.4 * b.s, 0.55, height) : leanOf(b, height); return { ...l, y: l.y + lift - (SINKS.has(kind) ? SINK_M : 0), foot: 0 }; }
  if (footingOf(kind) < 0) return { y: levelSeat(b, height).y + lift, right: 0, front: 0, foot: 0 };
  if (PIERS.has(kind)) { const g = gateSeat(kind, b.x, b.z, b.yaw, height); return { y: g.y + lift, right: 0, front: 0, foot: g.foot }; }
  const c = Math.cos(b.yaw), n = Math.sin(b.yaw), box = FOOTPRINTS[kind]?.k === 'box' ? 1 : b.s, r = reachOf(kind), u0 = r[0] * b.s * 0.88, u1 = r[1] * b.s * 0.88, v0 = r[2] * box * 0.88, v1 = r[3] * box * 0.88, at = (u: number, v: number): number => height(b.x + u * c + v * n, b.z - u * n + v * c);
  let low = Infinity, high = -Infinity; for (const u of [u0, 0, u1]) for (const v of [v0, 0, v1]) { const y = at(u, v); low = Math.min(low, y); high = Math.max(high, y); }
  // The Host's halls have wide doors and stand on whatever hill there is: the ground is asked across the whole of the door, and right before the wall.
  const solid = FOOTPRINTS[kind], front = solid?.k === 'box' ? solid.hz : v1;
  const door = !kind.startsWith('host_') ? at(0, v1 + 0.6) : Math.max(...[-1.2, 0, 1.2].flatMap((u) => [at(u, v1 + 0.6), at(u, front + 0.4)])), y = Math.max(door, Math.min(high, door + SILL_M)) + 0.03;
  return { y: y + lift, right: 0, front: 0, foot: Math.max(0, y - low) };
}

export function createBuiltView(models: Models, height: (x: number, z: number) => number, homes: HomesView | null = null): BuiltView {
  const cells = new Map<number, Cell>(), queue: number[] = [], anims: Anim[] = [], standing = new Set<Thing>(), bright = new Set<Thing>(), scale = { x: 1, y: 1, z: 1 }, at = new THREE.Vector3(1e9, 0, 0);
  /** What a house on a slope stands on. */
  const feet = new Map<Thing, Thing>(), off = (t: Thing): void => { const f = feet.get(t); if (f) { models.remove(f); feet.delete(t); } };
  /** Cells that were put up from the plan alone. */
  const owing = new Set<Cell>(), due: Cell[] = []; let again = false;
  let version = 0, trodden = structureFeed.trodden, reach = 0;
  const near = (c: Cell): number => { const dx = (c.cx + 0.5) * CELL_M - at.x, dz = (c.cz + 0.5) * CELL_M - at.z; return Math.sqrt(dx * dx + dz * dz); };

  const stand = (t: Thing): void => { standing.add(t); if (t.plume || shines(t.kind, t.variant)) bright.add(t); version++; }, fall = (t: Thing): void => { standing.delete(t); bright.delete(t); version++; };
  const put = (b: Built): Thing => {
    const lot = b.look ? null : inReign(b.kind, b.seed), kind = (lot?.look ?? b.look ?? b.kind) as KitId, { h } = sizeOfBuilt(b);
    structureScale(b, scale);
    const [lod, hide] = FLAGS.has(b.kind) ? [70, FLAG_M] : TINY.has(b.kind) ? [28, TINY_M] : SMALL.has(b.kind) ? [40, SMALL_M] : [IN_ROWS.get(b.kind) ?? wholeTo(b.kind) ?? (LOOMS.has(b.kind) ? LOOMS_M : HEAVY.has(b.kind) ? 44 : 70), seenTo(b.kind, b.s) ?? (h > 8 ? BIG_M : PLAIN_M)];
    const own = homes?.put(b, lod, hide);
    if (own) { stand(own); return own; }
    const seat = seatOfBuilt(b, height), t = models.add(kind, (lot?.seed ?? b.seed) % KIT[kind].variants, b.x, seat.y, b.z, b.yaw, scale.x, scale.y, scale.z, lod, hide, 1, seat.lie ?? null);
    if (!seat.lie && (seat.right || seat.front)) { t.lean = seat.right; t.tilt = seat.front; t.stiff = seat.stiff === true; models.pose(t, 1, 1, 0, 0); }
    if (seat.foot > FOOT_M) feet.set(t, models.add(styledId('footing', b.style ?? styleOf(regionAt(b.x, b.z) ?? 'hollowdown')) as KitId, footingOf(b.kind as StructureKind), b.x, seat.y - 0.02, b.z, b.yaw, scale.x, 1, 1, lod, hide));
    stand(t);
    return t;
  };
  const list = (c: Cell): Map<string, Built> => { const out = new Map<string, Built>(); for (const s of structureFeed.all()) if (s.reach === undefined || c.asked < s.reach) for (const b of s.structures(c.cx, c.cz, true)) if (c.whole || !onlyNear(b)) out.set(nameOf(b), b); return out; };

  const refill = (c: Cell, seen: boolean): void => {
    const want = list(c);
    for (const [k, s] of c.things) {
      if (want.has(k)) continue;
      c.things.delete(k); fall(s.t);
      const i = anims.findIndex((a) => a.t === s.t);
      if (i >= 0) anims.splice(i, 1);
      homes?.drop(s.t); off(s.t);
      if (!seen) { models.remove(s.t); continue; }
      const { w, h } = sizeOfBuilt(s.b);
      s.t.quiet = true;
      anims.push({ t: s.t, k: -((s.b.seed % 100) / 160), dur: 0.8 + Math.min(1.5, h * 0.05), up: false, dusted: false, w, h, tilt: ((s.b.seed % 7) - 3) * 0.06 });
    }
    for (const [k, b] of want) {
      const had = c.things.get(k);
      if (had) {
        // Nobody knew the height of the street before its door when it was put up. It stands a hand higher now, and that is no reason to blink.
        if (had.b.y !== b.y || (had.b.lift ?? 0) !== (b.lift ?? 0)) { const quiet = models.hush(true); fall(had.t); homes?.drop(had.t); off(had.t); models.remove(had.t); c.things.set(k, { b, t: put(b) }); models.hush(quiet); }
        continue;
      }
      const t = put(b), { w, h } = sizeOfBuilt(b);
      c.things.set(k, { b, t });
      if (!seen) continue;
      // Shrunk to a point, not just flattened: a footprint-sized decal would lie there until its turn.
      models.pose(t, 0.001, 0.0001, 0, 0); t.quiet = true;
      anims.push({ t, k: -(0.2 + (b.seed % 100) / 90), dur: 0.6 + Math.min(1.4, h * 0.05), up: true, dusted: false, w, h, tilt: 0 });
    }
  };
  const drop = (c: Cell): void => { for (const s of c.things.values()) { fall(s.t); homes?.drop(s.t); off(s.t); models.remove(s.t); const i = anims.findIndex((a) => a.t === s.t); if (i >= 0) anims.splice(i, 1); } c.things.clear(); cells.delete(keyOf(c.cx, c.cz)); owing.delete(c); version++; };

  /** The last in the queue is the next one. */
  const turned = { fx: 0, fz: -1 }, when = new Map<number, number>(), order = (): void => { when.clear(); for (const k of queue) when.set(k, waitsFor((Math.floor(k / 256) - 127.5) * CELL_M - at.x, ((k % 256) - 127.5) * CELL_M - at.z)); queue.sort((a, b) => when.get(b)! - when.get(a)!); };
  /** Somebody was left out of it because he is only seen from nearer, and now one is that near. */
  const missing = (c: Cell): boolean => { const d = near(c); for (const s of structureFeed.all()) if (s.reach !== undefined && c.asked >= s.reach && d < s.reach) return true; return false; };
  /** Put up everything of a cell that is known now. */
  const set = (c: Cell): void => { const d = near(c); c.asked = Math.min(c.asked, d); c.whole ||= d < CLOSE_M; c.rough = structureFeed.rough(c.cx, c.cz); if (c.rough) owing.add(c); else owing.delete(c); refill(c, false); };

  const stop = structureFeed.watch((change) => {
    if (!change) { for (const c of cells.values()) refill(c, false); self.onYards?.(); return; }
    const c = cells.get(keyOf(change.cx, change.cz));
    if (!c) return;
    refill(c, near(c) < 700);
    self.onClear?.(c.cx, c.cz); self.onYards?.();
  });

  const self: BuiltView = {
    standing, bright, onDust: null, onClear: null, onYards: null,
    get version() { return version; },
    free(x, z, r) {
      const cx = Math.floor(x / CELL_M), cz = Math.floor(z / CELL_M);
      for (const s of structureFeed.all()) if (s.clears) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const c of s.clears(cx + i, cz + j)) if ((c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + r) ** 2) return false;
      return true;
    },
    complete() { again = true; },
    look(eye, wide = 1) {
      if (wide === reach && (eye.x - at.x) ** 2 + (eye.z - at.z) ** 2 < (CELL_M / 2) ** 2) return;
      at.copy(eye); reach = wide;
      const r = Math.ceil((BIG_M * wide + 50) / CELL_M), cx = Math.floor(eye.x / CELL_M), cz = Math.floor(eye.z / CELL_M);
      for (const c of [...cells.values()]) if ((c.cx - cx) ** 2 + (c.cz - cz) ** 2 > (r + 2) ** 2) drop(c);
      queue.length = 0;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r && Math.abs(cx + i) < EDGE && Math.abs(cz + j) < EDGE) { const k = keyOf(cx + i, cz + j), c = cells.get(k); if (!c || (!c.whole && near(c) < CLOSE_M) || missing(c)) queue.push(k); }
      for (const c of cells.values()) if (c.whole && near(c) > CLOSE_M + AGAIN_M) { c.whole = false; refill(c, false); }
      order();
      again = owing.size > 0;
    },
    // The nearest is asked for first, and stands last in the queue.
    wants(within) { const k = queue[queue.length - 1]; if (k !== undefined && Math.sqrt(far(k, Math.floor(at.x / CELL_M), Math.floor(at.z / CELL_M))) * CELL_M < within) return true; for (const c of owing) if (near(c) < within) return true; return false; },
    work(until) {
      const late = (): boolean => performance.now() > until;
      if (queue.length > 1 && hasTurned(turned)) order();
      while (queue.length) {
        const k = queue.pop()!, c: Cell = cells.get(k) ?? { cx: Math.floor(k / 256) - 128, cz: (k % 256) - 128, things: new Map(), whole: false, rough: false, asked: Infinity };
        cells.set(k, c); set(c); if (late()) return queue.length > 0;
      }
      // Whatever stood from the plan alone gets the rest as soon as its town is there, what is nearest first; by night one sees lamps from far off.
      if (again) { again = false; due.length = 0; for (const c of owing) if (near(c) < LIGHTS_M && !structureFeed.rough(c.cx, c.cz)) due.push(c); due.sort((a, b) => near(b) - near(a)); }
      while (due.length) { const c = due.pop()!; if (!owing.has(c)) continue; set(c); if (late()) return true; }
      if (trodden !== structureFeed.trodden) { trodden = structureFeed.trodden; self.onYards?.(); }
      return false;
    },
    update(dt) {
      let live = 0;
      for (const a of anims) {
        a.k += dt / (a.k < 0 ? 1 : a.dur);
        if (a.k >= 0 && !a.dusted) { a.dusted = true; for (let k = 0, n = Math.min(6, 2 + Math.floor(a.w * 1.2)); k < n; k++) { const q = (k / n) * 6.283 + a.t.yaw; self.onDust?.(a.t.x + Math.sin(q) * a.w * 0.8, a.t.y + 0.3, a.t.z + Math.cos(q) * a.w * 0.8, 0.42 + a.w * 0.13); } }
        if (a.k >= 1) { if (a.up) { models.pose(a.t, 1, 1, 0, 0); a.t.quiet = false; } else models.remove(a.t); version++; continue; }
        if (a.k > 0) { if (a.up) models.pose(a.t, pop(a.k), 0.9 + 0.1 * smoothstep(0, 0.6, a.k), 0, 0); else { const k = a.k * a.k; models.pose(a.t, 1 - 0.25 * k, 1 + 0.06 * k, k * (a.h * a.t.sy * 0.95 + 1.5), a.tilt * k * 2); } }
        anims[live++] = a;
      }
      anims.length = live;
    },
    dispose() { stop(); for (const c of [...cells.values()]) drop(c); queue.length = anims.length = 0; },
  };
  return self;
}
const far = (k: number, cx: number, cz: number): number => (Math.floor(k / 256) - 128 - cx) ** 2 + ((k % 256) - 128 - cz) ** 2;
