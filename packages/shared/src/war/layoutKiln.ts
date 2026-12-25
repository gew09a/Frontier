import { atan2, hypot } from '../exact.ts';
import { contHeight, waterAt } from '../continent/index.ts';
import type { StructureKind } from '../frontier/layout.ts';
import type { EnemyId } from '../data/enemies.ts';
import type { Spot } from '../realm/ground.ts';
import type { Paper } from './layoutGround.ts';
import { cages, clutter, near, squad, tread, wayOf, type Sheet } from './layoutParts.ts';

/**
 * The Kiln. A caldera with a lake of lava at its back and one mouth, to the south-east; everything here is written for that
 * ground, metres right of and before (3270, -3195), looking out through the mouth. Three walls cross the valley from slope
 * to slope: behind the first the army sleeps, behind the second it is made, behind the third, eight metres higher, sits
 * whoever makes it. The lava stream runs through all of them, and nobody crosses it: the far bank is where people are sent to work, and one sees them
 * there, and there is no way over. Everything a player needs stands on the near side.
 */
const lava = (p: Paper, r: number, a: number): boolean => { const q = p.spot(r, a), w = waterAt(q.x, q.z); return w !== null && w.kind === 'lava' && w.depth > 0.15; };
/** A great wall from slope to slope, bent wherever one of the points says so, a gate where `door` is. */
function across(s: Sheet, line: readonly (readonly [number, number])[], door: number): void {
  const { p } = s; let at = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [r0, a0] = line[i]!, [r1, a1] = line[i + 1]!, L = hypot(r1 - r0, a1 - a0), yaw = p.at.yaw + atan2(-(a1 - a0), r1 - r0), here = door >= at && door < at + L, d = door - at, spans: (readonly [number, number])[] = here ? [[0, d - 16.6], [d + 16.6, L]] : [[0, L]];
    if (here) { const r = r0 + ((r1 - r0) * d) / L, a = a0 + ((a1 - a0) * d) / L, q = p.spot(r, a); p.set('kiln_gate', q.x, q.z, yaw); s.gates.push({ x: q.x, z: q.z, yaw, half: 17 }); }
    for (const [from, to] of spans) { const l = to - from; if (l < 2) continue; const n = Math.max(1, Math.ceil(l / 15.4)); for (let k = 0; k < n; k++) { const t = (from + ((k + 0.5) * l) / n) / L, r = r0 + (r1 - r0) * t, a = a0 + (a1 - a0) * t; if (lava(p, r, a) || lava(p, r - 4, a) || lava(p, r + 4, a)) continue; const q = p.spot(r, a); p.set('kiln_wall', q.x, q.z, yaw, Math.max(0.6, Math.min(1.05, (l / n) * 1.05 / 16))); } }
    at += L;
  }
  for (const [r, a] of [line[0]!, line.at(-1)!]) { const q = p.spot(r, a); p.set('kiln_tower', q.x, q.z, p.at.yaw); }
}
type Row = readonly [kind: StructureKind, right: number, ahead: number, yaw?: number, s?: number];
const rows = (s: Sheet, list: readonly Row[]): void => { for (const [k, r, a, yaw = 0, z = 1] of list) if (!lava(s.p, r, a)) s.p.put(k, r, a, { yaw, s: z, slack: 6, steep: k === 'kiln_great' ? 9 : k === 'kiln_stack' ? 7 : 4, gap: 1.6 }); };

export function theKiln(s: Sheet): void {
  const { p, def } = s, W = Math.PI / 2, lord = (id: string, r: number, a: number, level: number, role: 'captain' | 'guard'): void => { const q = p.stand(r, a, 6) ?? p.spot(r, a); s.spawns.push({ key: role === 'captain' ? 'captain' : id, enemy: `host:${id}` as EnemyId, x: q.x, z: q.z, level, roam: 1, from: 0, role }); };
  // ── The three walls ──
  across(s, [[-178, 214], [-92, 206], [104, 208], [134, 196]], 178); across(s, [[-140, 98], [-96, 92], [72, 90], [106, 82]], 164); across(s, [[-124, -8], [-70, -14], [66, -14], [96, -20]], 134);
  p.lane([10, 330], [14, 208], 6); p.lane([14, 208], [25, 90], 5); p.lane([25, 90], [16, -14], 5); p.lane([16, -14], [2, -62], 6); p.lane([-90, 128], [78, 128], 3); p.lane([-88, 38], [58, 38], 3);
  // ── Behind the third: the seat, and what warms it ──
  { const q = p.spot(0, -94); p.set('kiln_seat', q.x, q.z, def.yaw); }
  rows(s, [['kiln_great', -74, -66], ['kiln_great', 58, -78], ['kiln_stack', -96, -34], ['kiln_stack', -102, -86], ['kiln_stack', 84, -56], ['host_hall', -48, -36, 0.5], ['host_hall', 46, -36, -0.5], ['host_banner', -14, -30], ['host_banner', 30, -30], ['host_banner', -16, -56], ['host_banner', 20, -56], ['host_pots', -28, -54], ['host_pots', 34, -58], ['host_slag', -44, -74], ['host_slag', 32, -74]]);
  const h = p.put('host_hearth', 2, -52, { slack: 5, steep: 5 }) ?? p.set('host_hearth', p.spot(2, -52).x, p.spot(2, -52).z, def.yaw); s.things.push({ key: 'fire', kind: 'fire', x: h.x, z: h.z, yaw: h.yaw });
  // ── Behind the second: where it is all made ──
  rows(s, [['kiln_great', -82, 44], ['kiln_great', 58, 18], ['kiln_great', 66, 62, 0, 0.8], ['kiln_stack', -104, 12], ['kiln_stack', -112, 66], ['kiln_stack', 88, 40], ['host_forge', -8, 66, W], ['host_forge', -8, 52, W], ['host_forge', 38, 70, -W], ['host_forge', 40, 4, -W], ['host_forge', -6, 14, W], ['host_kiln', -62, 74], ['host_kiln', -74, 78], ['host_kiln', -86, 74], ['host_kiln', -60, 14], ['host_kiln', -72, 8], ['host_slag', -58, 58], ['host_slag', -54, 30], ['host_slag', 34, 52], ['host_slag', 0, 34], ['host_crane', -64, 28], ['host_crane', 42, 34], ['host_crane', -2, 78], ['host_pit', -82, 18], ['host_pit', -70, 60], ['host_barracks', 36, 24, -W], ['host_dump', 8, 44], ['host_dump', 6, 26], ['host_wagon', 12, 58, 0.1], ['host_wagon', 10, 70, 0.1], ['host_pots', 12, 8], ['host_pots', 30, 40], ['host_board', 20, 78, Math.PI], ['host_scaffold', 36, 82, -0.3], ['host_engine', -56, 44, 0.6]]);
  cages(s, [[48, 78], [52, 82], [30, 84], [6, 84]]); rows(s, [['host_cage', -88, 32], ['host_cage', -92, 27], ['host_cage', -96, 32], ['host_cage', -92, 38], ['host_cage', -56, 66], ['host_cage', -52, 70]]);
  // ── Behind the first: the army, in rows ──
  rows(s, [['kiln_stack', -140, 150], ['kiln_stack', 96, 150], ['kiln_great', 74, 118, 0, 0.72], ['kiln_great', -112, 128, 0, 0.72], ...[178, 164, 150].flatMap((a): Row[] => [['host_barracks', 44, a, -W], ['host_barracks', -66, a, W]]), ...[186, 172, 158, 144].flatMap((a): Row[] => [['host_tent', 28, a, -W], ['host_tent', 34.5, a, -W], ['host_tent', -84, a, W], ['host_tent', -91, a, W]]), ['host_engine', 56, 134, 0.4], ['host_engine', 48, 112, 0.2], ['host_engine', 38, 104, -0.1], ['host_engine', -72, 112, 0.3], ['host_engine', -62, 118, 0.2], ['host_engine', -84, 108, -0.2], ['host_wagon', 26, 118, 0.2], ['host_wagon', 32, 122, 0.4], ['host_dump', -14, 168], ['host_dump', -12, 152], ['host_dump', 0, 116], ['host_rack', 22, 178, -W], ['host_rack', 22, 152, -W], ['host_forge', -12, 104, W], ['host_scaffold', 0, 186, W], ['host_scaffold', -2, 142, W], ['host_pavilion', -74, 134, 0.6], ['host_pavilion', 60, 150, -0.8], ['host_beacon', 78, 176], ['host_beacon', -130, 178]]);
  // ── And before it. The Foundry Yard has a watch post of its own right of the stream; it was there first. ──
  rows(s, [...[-1, 1].flatMap((k): Row[] => [['host_banner', 11 + k * 10, 252], ['host_banner', 10 + k * 10, 268], ['host_banner', 10 + k * 10, 286], ['crow_tree', 12 + k * 26, 238], ['crow_tree', 11 + k * 22, 262], ['host_stakes', 12 + k * 24, 226, k * 0.3], ['host_stakes', 12 + k * 31, 224, k * 0.2], ['host_scaffold', 12 + k * 17, 256, -k * 1.2], ['host_scaffold', 11 + k * 17, 276, -k * 1.2]]), ['host_tower', -8, 296, 0], ['host_tower', 28, 296, 0], ['host_board', 18, 258, 0.3]]);
  clutter(s, ['host_pots', 'host_slag', 'log_pile', 'crates', 'barrels', 'host_wagon', 'host_rack'], 0, 10, 10);
  // ── Who is at home. Everybody. ──
  lord('potter', 2, -40, 50, 'captain'); lord('right_hand', 18, -2, 49, 'guard'); lord('left_hand', 25, 78, 48, 'guard');
  const at = (key: string, r: number, a: number, who: Parameters<typeof squad>[4], from = 0, up = 0, roam = 2.2): void => squad(s, key, r + near(s.rng, 1), a + near(s.rng, 1), who, from, { roam, up });
  at('seat.a', -22, -44, ['heavy'], 0, 0, 1); at('seat.b', 28, -46, ['heavy'], 0, 0, 1); at('seat.c', -14, -34, ['fire', 'foot']); at('seat.d', 44, -56, ['fire', 'foot']); at('seat.e', 40, -26, ['heavy'], 2); at('seat.f', 74, -44, ['heavy'], 2); at('door3.a', 30, 2, ['foot', 'foot']); at('door3.b', 4, 4, ['foot', 'shot']);
  for (const [k, r, a, who, from] of [['make.a', 2, 60, ['heavy'], 0], ['make.b', 30, 62, ['foot', 'fire'], 0], ['make.c', 28, 14, ['foot', 'shot'], 0], ['make.d', -6, 26, ['heavy'], 0], ['make.h', 46, 44, ['fire', 'fire'], 0], ['make.j', 40, 82, ['heavy'], 1], ['make.k', 8, 34, ['foot', 'hound'], 2], ['make.m', 12, 76, ['foot', 'shot'], 0], ['make.n', 52, 52, ['heavy'], 2], ['make.o', 2, 48, ['fire', 'foot'], 1], ['make.p', 34, 32, ['foot', 'foot'], 1], ['make.q', 22, 44, ['heavy'], 3]] as const) at(k, r, a, who, from, -1);
  for (const [k, r, a, who, from] of [['camp.a', 18, 196, ['foot', 'foot'], 0], ['camp.b', 4, 192, ['foot', 'shot'], 0], ['camp.c', 24, 166, ['foot', 'shot'], 0], ['camp.d', 36, 150, ['foot', 'fire'], 0], ['camp.e', 4, 158, ['heavy'], 0], ['camp.f', 6, 134, ['foot', 'foot'], 0], ['camp.g', 42, 126, ['heavy'], 0], ['camp.h', 24, 108, ['foot', 'shot'], 0], ['camp.i', 58, 164, ['foot', 'hound'], 1], ['camp.o', 10, 112, ['heavy'], 1], ['camp.p', 44, 186, ['foot', 'shot'], 2], ] as const) at(k, r, a, who, from, -2);
  at('out.a', 20, 224, ['foot', 'foot'], 0, -3, 1.4); at('out.b', 27, 238, ['foot', 'shot'], 0, -3, 1.4); at('out.c', 12, 252, ['heavy'], 0, -3); at('out.d', -4, 280, ['foot', 'hound'], 1, -3, 4); at('out.e', 28, 278, ['foot', 'shot'], 1, -3, 4);
  squad(s, 'road.a', 0, 0, ['foot', 'foot'], 1, { up: -2, route: wayOf(s, [[13, 190], [22, 108]]) }); squad(s, 'road.b', 0, 0, ['foot', 'hound'], 1, { up: -1, route: wayOf(s, [[24, 70], [18, 10]]) }); squad(s, 'road.c', 0, 0, ['foot', 'shot'], 2, { up: -2, route: wayOf(s, [[4, 128], [58, 130]]) }); squad(s, 'road.d', 0, 0, ['heavy'], 3, { up: -3, route: wayOf(s, [[12, 232], [10, 300]]) });
  s.hands = wayOf(s, [[-86, 14], [-76, 22], [-66, 56], [-62, 32], [44, 30], [38, 38], [-80, 34], [-58, 40], [-90, 20], [-70, 14]]);
  const heads: Spot[] = []; for (let r = -100; r <= 70; r += 22) for (const a of [-50, 20, 60, 120, 160, 190]) heads.push(p.spot(r, a)); for (const q of heads) if (Math.abs(contHeight(q.x, q.z) - contHeight(def.x, def.z)) < 14) s.yards.push({ ...q, r: 14, grade: 0.55 }); for (const a of [220, 240, 260, 280, 300]) s.yards.push({ ...p.spot(11, a), r: 9, grade: 0.55 });
  tread(s, null, 1);
  // Nothing grows in here, and what had fallen from the slopes was built with. The slopes themselves stay as they are.
  for (let a = -56; a <= 214; a += 15) for (let r = -120; r <= 92; r += 15) { const q = p.spot(r, a); if (Math.abs(contHeight(q.x, q.z) - contHeight(def.x, def.z)) < 17) s.clears.push({ ...q, r: 12 }); }
  for (let a = 222; a <= 312; a += 12) s.clears.push({ ...p.spot(11, a), r: 13 });
}
