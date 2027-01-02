import { atan2 } from '../../exact.ts';
import { contRoadDistance } from '../../continent/index.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import { beyondBox, touch, type Box } from '../../realm/boxes.ts';
import { depthAt, unevenness } from '../../realm/ground.ts';
import { HOME_COUNT } from '../refuge/homes.ts';
import type { Load } from '../refuge/arrivals.ts';
import { inside } from '../../war/layoutGround.ts';
import type { FrontExtra } from './types.ts';
import { path, trampled } from './lived.ts';
import { by, far, round, spot, type Desk, type Pt, type Ring, type When } from './desk.ts';

/**
 * Round the portal, where a whole people is putting itself up that has fled from the end of its world: houses in every state between four stones and a roof, tents half up
 * with somebody at the ropes, the kitchen everybody eats at, a bell, a board where one looks for one's own, beasts in a pen made of doors, and in heaps by the way what
 * somebody would not leave behind. Laid out last, on ground that is left: nothing here stands in a way, before anybody one has to talk to, or where it stood in rows.
 * Who works at it is only there to be seen (`extras`): each browser puts them there for itself (client render/frontline/refuge/).
 */
type At = Pt & { yaw: number };
/** Ground a thing wants with whoever is busy at it: half as wide, how far to the front and to the back. */
type Room = readonly [half: number, front: number, back: number];
const ROOM = { house: [4.5, 4.7, 2.9], half: [2.7, 5.0, 3.3], tent: [2.4, 2.7, 2.7], kitchen: [4.0, 7.2, 2.7], names: [2.3, 3.2, 1.1], saw: [2.4, 2.4, 2.4], saved: [1.7, 1.9, 1.5], bell: [1.6, 1.4, 1.0], pen: [3.7, 3.4, 3.0] } as const satisfies Record<string, Room>;
/** What holds the portal open comes down here, and the stones its chains hang from lie here (client portalKit.ts): from its middle to the right, ahead, and metres round it. One does not bump into them, but nobody puts a tent there or walks through them. */
const FEET: readonly (readonly [number, number, number])[] = [[-14.5, 7.5, 1.1], [15.5, 8.5, 1.1], [-16, -8.5, 1.1], [13, -7.5, 1.1], [18.5, -3.5, 1.1], [-11.5, -4, 1.1], [-21, 3.5, 1.7], [22, 4.5, 1.7], [-17.5, 13, 1.7], [19, -12, 1.7]];
export const portalFeet = (p: At): { x: number; z: number; r: number }[] => FEET.map(([x, z, r]) => ({ ...by(p, x, z), r }));
/** So near the light itself nobody walks who has just come out of it: neither back through it nor round behind it. */
export const inTheLight = (p: At, x: number, z: number): boolean => { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.yaw), n = Math.sin(p.yaw); return Math.abs(dx * c - dz * n) < 9 && Math.abs(dx * n + dz * c) < 1.6; };
export const beforeLight = (p: At, x: number, z: number): number => (x - p.x) * Math.sin(p.yaw) + (z - p.z) * Math.cos(p.yaw);
const ours: When = (v) => v.ours && v.growth >= 1;

export function refuge(s: Desk, ring: Ring): void {
  const n = s.node, p = n.landmark, b = n.banner, stones = portalFeet(p); s.boxes.push(...stones.map((q): Box => ({ x: q.x, z: q.z, yaw: p.yaw, hx: q.r + 0.3, hz: q.r + 0.3 })));
  const to = atan2(b.x - p.x, b.z - p.z), L = far(p, b), o: At = { x: p.x, z: p.z, yaw: to };
  /** So many metres to the right of whoever comes out of the portal and goes to the banner, so many ahead of him. */
  const at = (right: number, ahead: number): Pt => by(o, right, ahead);
  const feet: Pt[] = [...s.posts.flatMap(({ it }) => [it, ...(it.route ?? [])]), ...s.people.flatMap(({ it }) => [it, ...(it.to ? [it.to] : [])]), ...s.things.map(({ it }) => it)];
  const lines: readonly (readonly [Pt, Pt, number])[] = [[by(p, 0, 2), by(b, 0, 0), 2.7], [b, n.yard, 1.6], ...ring.gates.map((g) => [g, b, 1.7] as const), ...n.plots.map((q) => [by(q, 0, q.d / 2 + 1), b, 1.1] as const)];
  const open = (q: Box, gap: number): boolean => {
    if (s.boxes.some((c) => touch(c, q, gap)) || feet.some((f) => beyondBox(q, f.x, f.z) < 0.9)) return false;
    for (const [f, t, w] of lines) { const l = far(f, t); for (let k = 0; k <= 1; k += 1.2 / Math.max(4, l)) if (beyondBox(q, f.x + (t.x - f.x) * k, f.z + (t.z - f.z) * k) < w) return false; }
    for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) { const c = by(q, x * q.hx, z * q.hz); if (contRoadDistance(c.x, c.z) < 1 || depthAt(c.x, c.z) > 0.1) return false; }
    return unevenness(q.x, q.z, Math.max(q.hx, q.hz)) < 1.1 + Math.max(q.hx, q.hz) * 0.42;
  };
  /** The nearest free ground to where one would like to have it, turned as one would like, or a little more; it is kept. */
  const place = (want: Pt, yaw: number, [half, front, back]: Room, within = 15, gap = 0.4, /** All of it behind the wall. */ behind = true): At | null => {
    for (let i = 0; i < 150; i++) { const q = round(want, i * 2.399963, within * Math.sqrt(i / 150)), turn = yaw + s.dice(-0.32, 0.32), c = by({ ...q, yaw: turn }, 0, (front - back) / 2), box: Box = { ...c, yaw: turn, hx: half, hz: (front + back) / 2 }; if (!open(box, gap) || (behind && [-1, 1].some((a) => [-1, 1].some((b) => { const e = by(box, a * box.hx, b * box.hz); return !inside(ring.line, e.x, e.z); })))) continue; s.boxes.push(box); return { ...q, yaw: turn }; }
    return null;
  };
  const put = (kind: StructureKind, q: At, look: number, looks: number, when: When = ours, size = 1): void => { const it = s.set(kind, q, q.yaw, when, size); it.seed = it.seed - (it.seed % looks) + (look % looks); };
  /** Mud, and nothing that grows. */
  const worn = (q: Pt, r: number, when: When = ours): void => { trampled(s, q, r, [o, b], 0.38, when); s.clears.push({ it: { x: q.x, z: q.z, r: r + 0.6 }, when }); };
  const extra = (rank: number, key: string, look: string, q: Pt, yaw: number, doing: FrontExtra['doing'], more: Partial<Pick<FrontExtra, 'way' | 'load' | 'two' | 'runs' | 'size'>> = {}, when: When = ours): void => { s.extras.push({ it: { key, rank, look, ...spot(q, yaw), doing, ...more }, when }); };
  const facing = (q: Pt, t: Pt): number => atan2(t.x - q.x, t.z - q.z), sides: Pt[] = [];

  // ── What everybody needs ──
  s.part('refuge:kitchen'); const kitchen = place(at(17, 24), to + 3.9, ROOM.kitchen);
  if (kitchen) {
    put('refuge_kitchen', kitchen, 0, 1); worn(by(kitchen, 0, 2.5), 4.6); sides.push(by(kitchen, 0, 5));
    extra(1, 'cook', 'folk_innkeeper', by(kitchen, -1.0, 0.35), kitchen.yaw + Math.PI, 'sweep'); extra(4, 'ladle', 'folk_farmwife', by(kitchen, 1.0, 0.85), kitchen.yaw, 'talk');
    ([['folk_farmer', 0.95, 2.45], ['folk_farmwife', 1.35, 3.35], ['folk_child', 0.75, 3.9], ['pilgrim', 1.7, 4.6], ['folk_fisher', 1.1, 5.55]] as const).forEach(([look, x, z], i) => extra([2, 3, 9, 13, 20][i]!, `queue.${i}`, look, by(kitchen, x, z), kitchen.yaw + Math.PI + s.dice(-0.35, 0.35), i % 2 ? 'stand' : 'talk'));
    extra(16, 'eats.0', 'villager', by(kitchen, -2.7, 3.0), kitchen.yaw + 0.9, 'sit');
  }
  s.part('refuge:names'); const board = place(at(-8.5, 19), to + 2.2, ROOM.names, 17); if (board) { put('refuge_names', board, 0, 1); worn(by(board, 0, 1.6), 2.6); sides.push(by(board, 0, 2.6)); extra(5, 'reads.0', 'pilgrim_wife', by(board, -0.7, 1.5), board.yaw + Math.PI, 'stand'); }
  s.part('refuge:bell'); const bell = place(at(9, 33), to + 3.6, ROOM.bell, 20); if (bell) { put('refuge_bell', bell, 0, 1); worn(bell, 1.9); }

  // ── Houses going up ──
  const wanted: readonly (readonly [number, number, number])[] = [[25, 5, 4.2], [35, 16, 3.3], [-34, 21, 1.7], [-21, 12, 1.8], [38, 0, 4.7], [-24, 42, 0.8]], homes: { q: At; i: number }[] = [];
  s.part('refuge:homes'); for (let i = 0; i < HOME_COUNT; i++) {
    const [r, a, yaw] = wanted[i]!, q = place(at(r, a), to + yaw, ROOM.house, 26); if (!q) continue; const begun: When = (v) => v.ours && (v.homes[i] ?? 0) > 0, busy: When = (v) => v.ours && (v.homes[i] ?? 0) > 0 && v.homes[i]! < 4;
    homes.push({ q, i }); sides.push(by(q, 0, 3.6)); worn(by(q, 0, 0.4), 4.2, begun); put('refuge_house_1', q, i, 3, (v) => { const k = v.ours ? v.homes[i] ?? 0 : 0; return k === 0 ? false : k === 4 ? 'refuge_house_4' : k === 3 ? 'refuge_house_3' : k === 2 ? 'refuge_house_2' : true; });
    extra([1, 2, 7, 11, 15, 19][i]!, `home.${i}.0`, ['folk_miner', 'villager', 'folk_carter', 'folk_smith', 'folk_farmer', 'folk_miner'][i]!, by(q, i % 2 ? -1.9 : 1.9, 2.95), q.yaw + Math.PI + s.dice(-0.2, 0.2), 'hammer', {}, busy);
    if (i < 3) extra(8 + i * 3, `home.${i}.1`, ['folk_carter', 'folk_trapper', 'villager'][i]!, by(q, -0.3 + i * 0.4, 4.05), q.yaw + 2.7, i === 1 ? 'hammer' : 'talk', {}, busy);
  }
  s.part('refuge:saw'); const saw = place(at(30, -6), to + 1, ROOM.saw, 15);
  if (saw) {
    put('refuge_saw', saw, 0, 1); worn(saw, 3.2); sides.push(by(saw, -1, 2.4)); extra(3, 'saw.a', 'folk_farmer', by(saw, 0.45, 1.35), saw.yaw + Math.PI, 'saw'); extra(3, 'saw.b', 'folk_miner', by(saw, 0.45, -1.35), saw.yaw, 'saw');
    // What is sawn goes to whoever builds.
    const h = homes[0]?.q; if (h) extra(6, 'beam', 'folk_carter', by(saw, 2.9, 1.2), saw.yaw, 'stand', { way: [by(saw, 2.9, 1.2), by(h, 2.2, 4.9), by(homes[1]?.q ?? h, 0.5, 5.2)], load: 'beam', two: true });
  }
  // The first yards of a wall, where it will run: whoever builds the palisade for all of them finds them there.
  s.part('refuge:wall'); { const g = at(16, 12), first = [...ring.pieces].sort((x, y) => far(x, g) - far(y, g)).slice(0, 3).sort((x, y) => x.rank - y.rank); first.forEach((q, i) => put('refuge_wall', { x: q.x, z: q.z, yaw: q.yaw }, i === 1 ? 1 : 0, 2, (v) => v.ours && v.wall === 0 && v.plots.palisade === 0 && v.growth < 3)); }

  // ── Whoever has no more than canvas ──
  s.part('refuge:tents'); [[21, -9, 4.4], [-31, 34, 1.2]].forEach(([r, a, yaw], i) => { const q = place(at(r!, a!), to + yaw!, ROOM.half, 28); if (!q) return; put('refuge_half_tent', q, i, 2); worn(by(q, 0, 0.6), 3.4); sides.push(by(q, 0, 4.6)); extra(2 + i * 4, `ropes.${i}.0`, i ? 'folk_fisher' : 'pilgrim', by(q, -0.62, 3.95), q.yaw + Math.PI - 0.08, 'haul'); extra(2 + i * 5, `ropes.${i}.1`, i ? 'folk_farmwife' : 'villager', by(q, 0.62, 4.3), q.yaw + Math.PI + 0.08, 'haul'); });
  const spread: readonly (readonly [number, number, number])[] = [[28, 26, 3.6], [33, 28, 4.4], [27, 31, 2.9], [41, 9, 4.4], [-24, 20, 1.4], [-27, 25, 2.1], [15, -12, 5.2], [44, 20, 3.9], [36, 6, 4.0], [46, 12, 3.4], [47, -3, 4.6], [31, 22, 3.1], [-30, 7, 1.0], [-36, 14, 1.9], [-41, 27, 0.6], [-36, 40, 1.3], [27, -20, 5.4], [52, 18, 3.7], [-29, 48, 0.4], [40, 28, 2.7]]; spread.forEach(([r, a, yaw], i) => { const q = place(at(r, a), to + yaw, ROOM.tent, i < 8 ? 14 : 24, 0.2); if (!q) return; put('refuge_tent', q, i, 4, (v) => v.ours && (i < 16 || v.growth >= 2)); worn(by(q, 0, 1.4), 2.3); sides.push(by(q, 0, 3)); });
  s.part('refuge:pen'); const pen = place(at(40, -14), to + 4.3, ROOM.pen, 26) ?? place(at(50, -22), to + 4.3, ROOM.pen, 30, 0.4, false);
  if (pen) { put('refuge_pen', pen, 0, 1); worn(pen, 3.7); sides.push(by(pen, 0, 3.8)); ([['march_cow', -1.4, -0.4, 14], ['goat', 0.9, 0.7, 10], ['goat', 1.7, -0.9, 18]] as const).forEach(([look, x, z, rank], i) => extra(rank, `pen.${i}`, look, by(pen, x, z), pen.yaw + 0.8 + i * 2.1, 'graze')); }

  // ── What they would not leave behind ──
  s.part('refuge:saved'); const heaps: At[] = []; [[7.5, 9, 4.6], [-6.5, 11, 1.4], [8, 18, 4.3], [-7.5, 28, 1.7], [13, 2, 5.0], [27, 19, 3.9], [-13, 6, 1.2], [12.5, 38, 4], [5, 27, 4.5], [-5, 36, 1.3], [5, 15.5, 4.4], [-5, 20, 1.6]].forEach(([r, a, yaw], i) => { const q = place(at(r!, a!), to + yaw!, ROOM.saved, 15, 0.25); if (!q) return; heaps.push(q); put('refuge_saved', q, i, 4, (v) => v.ours && (v.growth < 3 || i < 3)); worn(q, 2.7); });
  if (heaps[0]) extra(4, 'sits.0', 'elder', by(heaps[0], 0.2, 1.75), heaps[0].yaw + s.dice(-0.4, 0.4), 'sit'); if (heaps[2]) extra(12, 'sits.1', 'pilgrim_wife', by(heaps[2], -0.3, 1.8), heaps[2].yaw + 0.3, 'sit');
  // Some have got no further than here yet.
  ([[0, 'pilgrim_wife', 1.5, 0.9, -1.1, 11], [3, 'pilgrim_porter', -0.5, 1.85, 0.1, 8], [3, 'folk_farmwife', 0.75, 1.9, -0.3, 10], [8, 'villager', 0.1, 1.9, 0.2, 9], [8, 'folk_child', 1.2, 1.5, -0.5, 15], [9, 'elder', -0.2, 1.8, 0.2, 12], [10, 'pilgrim', 0.2, 1.8, 0.1, 6], [11, 'folk_farmwife', -0.4, 1.8, 0.2, 10]] as const).forEach(([k, look, x, z, turn, rank], i) => { const h = heaps[k]; if (h) extra(rank, `waits.${i}`, look, by(h, x, z), h.yaw + turn, i === 2 ? 'talk' : 'sit'); });
  if (heaps[1] && heaps[2]) { const play = [by(heaps[1], 1.9, 2.4), by(heaps[2], -1.8, 2.5), at(3, 24), ...(heaps[3] ? [by(heaps[3], 1.6, 2.3)] : [])]; for (const i of [0, 1]) extra(5 + i * 9, `runs.${i}`, 'folk_child', play[i]!, 0, 'play', { way: i ? [...play.slice(1), play[0]!] : play, runs: true, size: i ? 0.9 : 1 }); }
  // Water, sacks, wood: from the wagons to the kettles, all day long.
  const haul = (rank: number, key: string, look: string, load: Load, a: Pt | undefined, c: Pt | undefined): void => { if (a && c) extra(rank, key, look, a, facing(a, c), 'stand', { way: [a, c], load }); };
  haul(7, 'carry.0', 'pilgrim_porter', 'sack', by(n.yard, -9, 3.5), kitchen ? by(kitchen, -3.3, 1.9) : undefined); haul(13, 'carry.1', 'folk_farmwife', 'basket', heaps[4] ?? at(12, 4), kitchen ? by(kitchen, 3.1, 3.2) : undefined);
  // Where every foot falls the ground has gone soft: boards are laid over it, wherever somebody had some, and never one after the other.
  s.part('refuge:boards'); for (let i = 0; i < 15; i++) { const q0 = by({ ...by(p, 0, 7), yaw: to }, s.dice(-2.3, 2.3) * (i % 3 ? 1 : 0.4), 2 + i * (L - 12) / 15 + s.dice(-0.8, 0.8)), q = { ...q0, yaw: to + s.dice(-0.35, 0.35) + (i % 5 === 3 ? 1.4 : 0) }; if (contRoadDistance(q.x, q.z) > 0.8 && !s.boxes.some((c) => /* The way itself is kept free too, and this lies in it. */ Math.abs(c.hz - L / 2) > 0.01 && c.hx < 11 && beyondBox(c, q.x, q.z) < 0.6)) s.set('duckboard', q, q.yaw, ours, s.dice(0.8, 1.05)); }
  // Whoever has come through himself last week, and waves on those who come today.
  s.part('refuge:way'); const usher = by(p, 4.8, 8.4); extra(0, 'usher', 'folk_reeve', usher, facing(usher, by(p, 0, 3)), 'stand');

  // ── Trodden by feet and by no plan ──
  s.part('refuge:paths'); const solid = s.boxes.filter((q) => far(q, o) < 90); for (const [i, t] of sides.entries()) { const k = Math.max(0.1, Math.min(0.92, ((t.x - p.x) * (b.x - p.x) + (t.z - p.z) * (b.z - p.z)) / (L * L))), way = { x: p.x + (b.x - p.x) * k, z: p.z + (b.z - p.z) * k }, next = sides.filter((q, j) => j < i && far(q, t) < 16).sort((x, y) => far(x, t) - far(y, t))[0]; path(s, t, next ?? way, solid, 1.15, ours, 0.37); }
}
