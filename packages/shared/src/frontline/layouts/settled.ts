import { atan2 } from '../../exact.ts';
import { contRoadDistance } from '../../continent/index.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import { beyondBox, sizeOf, touch, type Box } from '../../realm/boxes.ts';
import { depthAt, unevenness } from '../../realm/ground.ts';
import { inside } from '../../war/layoutGround.ts';
import { path, trampled } from './lived.ts';
import { by, far, round, type Desk, type Pt, type Ring, type When } from './desk.ts';

/**
 * What a place of ours becomes between its fixed buildings: with a palisade a few houses along the way from the gate to the banner, with stone a street,
 * narrow fronts side by side, because whoever lives inside a wall pays for it by the foot; a well, stalls, wood under a roof, paving where carts turn.
 * Comes last and takes what room is left. Nothing here stands in a road, between a gate and the banner, or where somebody has his post.
 */
const from = (g: number): When => (v) => v.ours && v.growth >= g, only = (g: number): When => (v) => v.ours && v.growth === g;
/** With a palisade, and with stone: the same ground. `null`: nothing yet. */
const FRONTS: readonly (readonly [timber: StructureKind | null, stone: StructureKind])[] = [['cottage', 'cottage'], [null, 'gable_house'], ['worksite', 'gable_house'], ['cottage', 'cottage'], [null, 'gable_house'], [null, 'townhouse'], ['cottage', 'cottage'], [null, 'gable_house'], [null, 'gable_house'], [null, 'townhouse']];
/** Things that are put down together: [kind, right, ahead, yaw, size]. Ahead is the middle of the place. */
type Heap = readonly (readonly [kind: StructureKind, right: number, ahead: number, yaw?: number, size?: number])[];
const LANDED: readonly Heap[] = [
  [['crates', -1.2, 0, 0.2, 1.1], ['chest_stack', 0.9, -0.5, 0.1, 0.75], ['sack_heap', 0.2, 1.2, 1]], [['cart', -0.6, 0, 0.5], ['barrels', 1.6, 0.4], ['crates', 1.2, -1.4, 0.7, 0.85]], [['weapon_rack', 0, -0.4], ['training_dummy', -1.9, 0.8], ['training_dummy', 1.9, 1]],
  [['log_pile', 0, -0.6, 0.1], ['chop_block', -1.4, 0.9], ['hand_cart', 1.9, 0.3, 0.6]], [['free_shelter', 0, -0.4, 0.05, 1.05], ['sack_heap', 1.9, 0.9], ['barrels', -2.1, 0.8, 0, 0.8]], [['bench', -0.9, 0.7, 2.6], ['bench', 0.9, 0.7, -2.6], ['war_table', 0, -0.9, 0, 0.9]], [['cord_wood', 0, -0.4], ['sack_heap', -1.8, 0.8, 0, 0.9], ['crates', 1.9, 0.6, 0.4, 0.8]],
];
/** Who had no time to look for a better spot. */
const CAMPED: readonly Heap[] = [[['tent', -2, 0, 0.12], ['tent', 1.9, 0.3, -0.15, 1.05], ['sack_heap', 0, 2.1, 1]], [['front_wagon', -1.7, 0, 0.06], ['front_wagon', 1.7, 0.4, -0.05], ['crates', 0, 3.4, 0.4, 0.8]], [['free_shelter', 0, 0, 0.05, 1.25], ['bench', 0.2, 2.1, 0.1], ['barrels', -2.9, 0.6]], [['tent', 0, 0, 0.3, 1.1], ['hand_cart', 2.9, 0.8, 0.8], ['chest_stack', -3.2, 0.2, 1.4, 0.75]]];
/** What fell off, was put down for a moment, or could be carried no further. */
const DROPPED: readonly Heap[] = [
  [['cart', 0, 0, 0.7], ['crates', 2.5, 1.2, 0.9, 0.9], ['sack_heap', -2.4, 1, 0.4]], [['chest_stack', 0, 0, 0.3, 0.8], ['bench', 0.3, 1.7, 0.2], ['barrels', 2, -0.4, 0, 0.85]], [['hand_cart', 0, 0, 1.9], ['sack_heap', 1.5, 0.5]], [['front_wagon', 0, 0, 0.4], ['trough', 2.3, 0.8, 1.5], ['barrels', -2.2, -0.6]],
  [['stone_sled', 0, 0, 0.5], ['cut_stones', 2.6, 0.3, 0, 0.8]], [['crates', 0, 0, 1.2, 1.1], ['crates', 1.8, 0.7, 0.3, 0.8], ['basket_heap', -1.9, 0.4]], [['cart', 0, 0, 2.4], ['log_pile', 2.7, 0.2, 1.3]], [['gravestone', -0.5, 0, 0.1], ['gravestone', 0.6, 0.2, -0.1], ['grave_light', 1.6, 0.3]],
];
const SQUARE: readonly Heap[] = [[['well', 0, 0], ['trough', 0, 1.9]], [['market', 0, 0], ['produce', 0.3, 1.9], ['crates', -2.3, -0.4, 0.3, 0.8]], [['market', 0, 0, 0.05], ['barrels', 2.3, 0.2, 0, 0.9]], [['bread_oven', 0, 0], ['cord_wood', 2.7, -0.3, 1.5, 0.8]], [['stocks', 0, 0], ['notice_board', 1.9, -0.6, -0.2]]];

export function settled(s: Desk, ring: Ring, first: boolean): void {
  const n = s.node, b = n.banner, homes: { o: Pt & { yaw: number }; door: Pt; hz: number; g: 2 | 3 }[] = [];
  const feet: Pt[] = [...s.posts.flatMap(({ it }) => [it, ...(it.route ?? [])]), ...s.people.flatMap(({ it }) => [it, ...(it.to ? [it.to] : [])]), ...s.things.map(({ it }) => it)], line = [...ring.gates.map((g): readonly [Pt, Pt] => [g, b]), [b, n.yard] as const];
  /** Nobody's way: neither from a gate to the banner nor from the banner to the wagons. */
  const crosses = (q: Box): boolean => line.some(([p, o]) => { const L = far(p, o); for (let t = 0; t <= 1; t += 1.2 / Math.max(4, L)) if (beyondBox(q, p.x + (o.x - p.x) * t, p.z + (o.z - p.z) * t) < 1.3) return true; return false; });
  const free = (q: Box, gap: number, road: number): boolean => { const big = Math.max(q.hx, q.hz); if (s.boxes.some((o) => touch(o, q, gap)) || feet.some((p) => beyondBox(q, p.x, p.z) < 0.8) || crosses(q)) return false; for (const a of [-1, 0, 1]) for (const c of [-1, 0, 1]) { const p = by(q, a * q.hx, c * q.hz); if (contRoadDistance(p.x, p.z) < road || depthAt(p.x, p.z) > 0.1 || !inside(ring.line, p.x, p.z)) return false; } return unevenness(q.x, q.z, big) < 0.9 + big * 0.4; };
  const lay = (heap: Heap, o: Pt & { yaw: number }, when: When): void => { for (const [kind, r, a, y = 0, size = 1] of heap) { const p = by(o, r, a), f = sizeOf(kind, size), q: Box = { ...p, yaw: o.yaw + y, ...f }; if (free(q, 0.15, 0.8)) { s.set(kind, p, o.yaw + y, when, size); s.boxes.push(q); } } };

  // ── The street: fronts to the road or to the open middle, the next house beside the last one ──
  if (!first) {
    /** Which way the way is, from here. */
    const down = (p: Pt): number => { const near = contRoadDistance(p.x, p.z) < 14, h = 0.8, dx = near ? contRoadDistance(p.x + h, p.z) - contRoadDistance(p.x - h, p.z) : p.x - b.x, dz = near ? contRoadDistance(p.x, p.z + h) - contRoadDistance(p.x, p.z - h) : p.z - b.z; return atan2(-dx, -dz); };
    s.part('street'); const seeds: Pt[] = []; for (let i = 0; i < 260; i++) seeds.push(round(ring.mid, i * 2.399963, 3 + 44 * Math.sqrt(i / 260)));
    seeds.sort((p, q) => far(p, b) - far(q, b)); const next: Pt[] = []; let at = 0;
    for (let i = 0; i < seeds.length + 40 && at < FRONTS.length; i++) {
      const p = next.shift() ?? seeds[i]; if (!p) break; const [timber, stone] = FRONTS[at]!, f = sizeOf(stone), yaw = down(p); if (far(p, b) < 11 + f.hz) continue;
      const q: Box = { x: p.x, z: p.z, yaw, ...f }; if (!free(q, 0.3, 0.9)) continue; const front = by(q, 0, f.hz + 1.1); if (s.boxes.some((o) => beyondBox(o, front.x, front.z) < 0.2)) continue;
      s.boxes.push(q); s.set(stone, p, yaw, (v) => (v.ours && v.growth >= 3 ? true : v.ours && v.growth === 2 && timber !== null ? timber : false)); homes.push({ o: { x: p.x, z: p.z, yaw }, door: front, hz: f.hz, g: timber ? 2 : 3 }); at++;
      const wide = sizeOf(FRONTS[at % FRONTS.length]![1]).hx + f.hx + 0.36; for (const e of [-1, 1]) next.push(by(q, e * wide, 0));
    }
    // Behind them what stands behind houses.
    s.part('backs'); homes.forEach((h, i) => { const o = { ...by(h.o, 0, -h.hz - 1.5), yaw: h.o.yaw + Math.PI }; lay([[['shed', 'pig_sty', 'hen_house', 'cord_wood', 'dung_heap'] as const, ['veg_bed', 'rain_barrel', 'cord_wood', 'compost', 'log_pile'] as const][i % 2]!].map((l) => [l[i % l.length]!, s.dice(-0.8, 0.8), 0, 0, 1] as const), o, from(h.g)); });
    s.part('lanes'); const solid = homes.map(({ o, hz }): Box => ({ x: o.x, z: o.z, yaw: o.yaw, hx: 2.6, hz })); homes.forEach((h) => { const c = [b, n.yard, ...ring.gates], to = c.reduce((m, q) => (far(q, h.door) < far(m, h.door) ? q : m), b as Pt); path(s, h.door, to, solid, 1.3, from(h.g)); s.yards.push({ it: { x: h.door.x, z: h.door.z, r: 2, grade: 0.36 }, when: from(h.g) }); });
  }

  // ── The middle ──
  s.part('square'); const ways = ring.gates.slice(0, 4), stone: When = from(3); trampled(s, b, first ? 13 : 9.5, [...ways, n.yard], 0.72, stone); for (const g of ways) path(s, b, g, [], 1.9, stone, 0.7); path(s, b, n.yard, [], 1.8, stone, 0.7); for (const p of n.plots) path(s, by(p, 0, p.d / 2 - 0.6), b, [], 1.3, stone, 0.62);
  // Before anything else there was the way from the hole in the air to the first dry spot: a whole people with everything it had, in one night and in the rain.
  if (first) {
    const p = n.landmark, L = far(p, b), a = atan2(b.x - p.x, b.z - p.z), always: When = () => true; trampled(s, b, 13, [...ways, n.yard, p], 0.4, from(1)); trampled(s, by(p, 0, 4), 15, [b, ...n.plots, n.yard, by(p, 9, 3), by(p, -9, 3)], 0.4, always);
    for (const o of [-3.4, 0, 3.2]) path(s, by({ ...p, yaw: a }, o, 6), by({ ...b, yaw: a }, o * 1.3, -4), [], 2.5, always, 0.4); for (const q of [n.captain, n.yard, ...n.plots.slice(0, 2)]) path(s, by({ ...p, yaw: a }, 0, 9), q, [], 1.6, always, 0.38);
    s.part('dropped'); let k = 0; for (let i = 0; i < 44 && k < 11; i++) { const e = i % 2 ? 1 : -1, t = 7 + ((i * 0.382) % 1) * (L - 12), o = { ...by({ ...p, yaw: a }, e * (5.4 + s.dice(0, 1) ** 1.4 * 8), t), yaw: a - e * 1.57 + s.dice(-0.6, 0.6) }, had = s.items.length; if (!free({ x: o.x, z: o.z, yaw: o.yaw, hx: 1.5, hz: 1.2 }, 0.5, 1.2)) continue; lay(DROPPED[k % DROPPED.length]!, o, k % 3 ? (v) => v.ours && v.growth < 3 : (v) => v.ours && v.growth === 1); if (s.items.length > had) { k++; s.yards.push({ it: { x: o.x, z: o.z, r: 2.6, grade: 0.38 }, when: always }); } }
    // Somebody stands a lamp there for those who still come.
    for (const t of [0.3, 0.52, 0.76]) for (const e of [-1, 1]) { const q0 = by({ ...p, yaw: a }, e * 5.2 + s.dice(-0.4, 0.4), L * t + e * 1.6), q: Box = { ...q0, yaw: 0, hx: 0.3, hz: 0.3 }; if (free(q, 0.4, 0.9)) { s.set('lamp_post', q0, a + (e > 0 ? -1.57 : 1.57), from(1)); s.boxes.push(q); } }
  }
  // Round it, a few steps back, never one like the next, and closer on one side than on the other.
  const about = (list: readonly Heap[], when: When, a0: number, near: number, most: number): void => { let k = 0; for (let i = 0; i < 40 && k < most; i++) { const a = a0 + i * 0.41 + s.dice(-0.12, 0.12), p = round(b, a, near + s.dice(0, 1) ** 1.5 * 7), yaw = a + Math.PI + s.dice(-0.2, 0.2), had = s.items.length; if (!free({ ...p, yaw, hx: 1.3, hz: 1 }, 0.5, 1.1)) continue; lay(list[k % list.length]!, { ...p, yaw }, when); if (s.items.length > had) k++; } };
  if (first) about(CAMPED.map((h) => h.map((q) => (q[0] === 'tent' ? (['refuge_tent', ...q.slice(1)] as unknown as typeof q) : q))), (v) => v.ours && v.growth >= 1 && v.growth < 3, b.yaw + 1.7, 13.5, 7); about(SQUARE, from(2), b.yaw + 0.9, 10.5, first ? 5 : 3); if (!first) watch(); const early: When = (v) => v.ours && v.growth >= 1 && v.growth < 3; about(LANDED, first ? from(1) : early, b.yaw + 2.4, first ? 11 : 9.8, first ? 9 : 5); if (!first) { about([...DROPPED.slice(1, 4), ...LANDED.slice(3)], only(1), b.yaw + 4, 10.5, 5); about(LANDED.slice(3), only(3), b.yaw - 1.4, 12, 3); }
  /** The first evening: whoever held the banner sits down where he can see it. */
  function watch(): void {
    for (let i = 0; i < 40; i++) {
      const a = b.yaw + 0.6 + i * 2.4, o = round(b, a, 10.5 + i * 0.16), yaw = atan2(b.x - o.x, b.z - o.z), q: Box = { ...o, yaw, hx: 2.7, hz: 2.7 }; if (!free(q, 0.3, 1)) continue; const at = { ...o, yaw }; s.boxes.push(q);
      s.set('campfire', o, 0, from(1)); s.things.push({ it: { key: 'hearth.watch', kind: 'fire', of: 'us', x: o.x, z: o.z, yaw: 0 }, when: from(1) }); for (const k of [-1, 1]) s.set('bench', by(at, k * 2, -0.2), yaw - k * 1.45, from(1)); s.set('log_pile', by(at, 0.2, -2.3), yaw + 0.1, from(1), 0.7);
      (['folk_corporal', 'folk_farmer', 'folk_huntress'] as const).forEach((look, k) => { const p = by(at, [-1.15, 1.2, 0.3][k]!, [0.9, 0.7, 1.75][k]!); s.people.push({ it: { key: `watch.fire.${k}`, look, x: p.x, z: p.z, yaw: atan2(o.x - p.x, o.z - p.z), doing: k === 2 ? 'warm' : 'sit' }, when: from(1) }); });
      s.yards.push({ it: { x: o.x, z: o.z, r: 3.4, grade: 0.38 }, when: from(1) }); return;
    }
  }
  // Light, where people walk after dark: by the gates and about the middle.
  s.part('lamps'); let lit = 0; for (let i = 0; i < 24 && lit < (first ? 5 : 4); i++) { const p = round(b, b.yaw + 0.5 + i * 1.32, 9.2 + (i % 3) * 1.3), q: Box = { ...p, yaw: 0, hx: 0.3, hz: 0.3 }; if (free(q, 0.7, 0.9)) { s.set('lamp_post', p, atan2(b.x - p.x, b.z - p.z), from(first ? 1 : 2)); s.boxes.push(q); lit++; } }
}
