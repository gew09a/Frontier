import { cos, sin } from '../exact.ts';
import { contRoadDistance } from '../continent/index.ts';
import type { StructureKind } from '../frontier/layout.ts';
import { depthAt, type Spot } from '../realm/ground.ts';
import { BRICK, cornersOf, fell, wallRound } from './layoutGround.ts';
import { approach, burntFarm, banners, cages, captain, clutter, hearth, level, near, squad, tents, tread, wayOf, type Sheet } from './layoutParts.ts';

/** Works and strongholds: where the Host does not mean to leave again. */

// ── Works ───────────────────────────────────────────────────────────────────────
type Piece = readonly [kind: StructureKind, right: number, ahead: number, yaw?: number, s?: number];
/** What stands in the middle of the noise, by trade. Metres right of and before the working yard. */
const TRADES: Readonly<Record<string, readonly Piece[]>> = {
  timber: [['host_crane', 0, 0], ['log_pile', -5, 2.4, 0.2], ['log_pile', -5.2, -0.4, 0.1], ['log_pile', 5, 2, 1.4], ['log_pile', 5.4, -2.4, 1.5], ['scaffold', 0.4, -5.6], ['host_wagon', 7, 6, 0.4], ['host_stakes', -8.6, 4.6, 1.2]],
  quarry: [['host_pit', 0, 0, 0, 1.2], ['host_crane', 5.4, 1.6, -0.8], ['cliff', -8, -6, 0.4, 0.8], ['scaffold', -4.6, -7, 0.4], ['ore_cart', 1.4, 6.6, 0.3], ['ore_cart', -5.6, 4.8, 1.4], ['rubble', 7.4, -4, 1], ['rubble', -8.4, 1, 2], ['host_wagon', 8.4, 7, 0.4]],
  mine: [['mine_entrance', 0, -7.5], ['ore_cart', 1.6, -2, 0.1], ['ore_cart', 1.8, 2.4, 0.2], ['host_slag', -6.4, -4], ['scaffold', 6.4, -5, -0.5], ['host_forge', -7, 4.6, 1.5], ['rubble', 5, 2, 1], ['host_wagon', 7, 6, 0.4], ['host_crane', 5.6, -1.4, 0.4]],
  tannery: [['host_pit', 0, 0, 0, 0.9], ['pelt_rack', -5.4, 2, 1.5], ['pelt_rack', -5.4, -1, 1.5], ['pelt_rack', -5.4, -4, 1.5], ['pelt_rack', 5.2, 3, -1.4], ['host_barracks', 0, -8.6, 0, 0.85], ['host_pots', 5, -1.6], ['host_pots', 5.6, -4.4], ['bone_pile', 3, 5.6], ['host_wagon', 8, 6, 0.3]],
  salt: [['host_pit', -3, 0, 0.1, 0.9], ['host_pit', 5.4, -1, 0.1, 0.9], ['host_kiln', -0.6, -9, 0, 0.7], ['host_pots', 9, 4], ['host_dump', -8, 5, 1.5], ['host_rack', 3, 6], ['host_wagon', 9.4, 7, 0.4], ['log_pile', 5, -7, 0.3]],
  peat: [['host_pit', 0, 0, 0, 1.2], ['haystack', -6, 3], ['haystack', -6.6, -0.6], ['haystack', -5.4, -4], ['host_wagon', 6.4, 3, 0.4], ['host_kiln', 5.6, -7.6, 0, 0.7], ['log_pile', 7, -1.6, 1.4]],
  ash: [['host_kiln', -5.4, -5, 0.2, 0.9], ['host_kiln', 3.4, -6.6, -0.1], ['host_slag', 7.6, -1.4], ['host_slag', -7, 2.4], ['host_pots', 2.4, 1.6], ['host_dump', 6.4, 4.4, 0.2], ['host_wagon', -4, 6, 0.6], ['host_forge', -11, -1, 1.4]],
  fishery: [['fish_rack', -5, 2, 0.1], ['fish_rack', -5, -1, 0.1], ['fish_rack', -5.2, -4, 0.1], ['fish_rack', 5, 3, 0.2], ['host_kiln', 5.2, -6, 0, 0.6], ['host_pots', 1, 3], ['host_dump', 8, 1, 1.5], ['rowboat', -9, 4, 0.8], ['host_wagon', 2, 7.4, 1.2]],
  resin: [['host_kiln', 0, -6, 0, 0.8], ['host_pots', -4, 0], ['host_pots', -5.6, -2.6], ['host_pots', 3.6, -0.6], ['log_pile', 6.6, -3, 1.4], ['log_pile', 6.6, 0.4, 1.5], ['host_wagon', 6, 5, 0.4], ['host_dump', -7, 4, 0.3]],
  bone: [['host_pit', 0, 0, 0, 1.1], ['bone_pile', -4.6, 3], ['bone_pile', 5, 2], ['bone_pile', -5.6, -2], ['host_kiln', 4.4, -7.4, 0, 0.85], ['host_crane', -5, -5.4, 0.5], ['host_wagon', 7, 5.6, 0.4], ['host_pots', 7.6, -2]],
};
export function works(s: Sheet): void {
  const { p, def, rng } = s, R = Math.max(26, Math.min(36, def.r)), flip = rng() < 0.5 ? -1 : 1;
  // The yard where the work is lies to one side, on the most level ground there is; the street ends there.
  let yard: Spot & { r: number; a: number } | null = null; for (const [r, a] of [[R * 0.34 * flip, -R * 0.16], [R * 0.2 * flip, -R * 0.3], [-R * 0.3 * flip, -R * 0.2], [0, -R * 0.34], [R * 0.42 * flip, R * 0.1]] as const) { const q = p.spot(r, a); if (level(q.x, q.z, 9)) { yard = { ...q, r, a }; break; } }
  const y = yard ?? { ...p.spot(0, -R * 0.2), r: 0, a: -R * 0.2 }, side = y.r > 0.1 ? 1 : -1;
  p.lane([-side * 3, R], [-side * 3, -R * 0.3], 2.4);
  for (const [k, r, a, yaw = 0, z = 1] of TRADES[def.trade ?? 'ash'] ?? TRADES.ash!) p.put(k, y.r + r * side, y.a + a, { yaw: yaw * side, s: z, slack: 4.5, steep: k === 'cliff' || k === 'mine_entrance' ? 5 : 2.6 });
  // Those who work sleep in cages; those who watch them, in tents.
  cages(s, [[-side * R * 0.42, -R * 0.5], [-side * R * 0.54, -R * 0.36], [-side * R * 0.36, -R * 0.66]]); tents(s, [-side * R * 0.42], [R * 0.02, R * 0.24, R * 0.46], side * (Math.PI / 2)); hearth(s, -side * 3.6, -R * 0.46);
  p.put('host_pavilion', -side * R * 0.12, -R * 0.78, { slack: 5, steep: 3.4 }); p.put('host_tower', side * R * 0.62, R * 0.5, { steep: 3.4, slack: 6 }); p.put('host_board', -side * 6, R * 0.86, { yaw: side * 0.3, steep: 3 }); p.put('host_rack', -side * 6.6, R * 0.62, { yaw: side * 1.4 }); banners(s, 4.6, R * 0.94);
  for (const x of [-0.86, -0.5, 0.5, 0.86]) p.put('host_stakes', x * R, R * (1.04 - Math.abs(x) * 0.2), { yaw: x * 0.7, slack: 2.4, steep: 3, road: true });
  for (const [i, x] of [-0.8, -0.5, -0.2, 0.1, 0.4, 0.7].entries()) { const q = p.spot(x * R, -R * 1.04 + Math.abs(x) * R * 0.24); if (i !== 3 && depthAt(q.x, q.z) < 0.6 && contRoadDistance(q.x, q.z) > 3) p.set('host_palisade', q.x, q.z, def.yaw + Math.PI - x * 0.5, 0.94); }
  captain(s, -side * 1.6, -R * 0.36, 0); squad(s, 'gate', -side * 3 + 2.8, R * 0.95, ['foot', 'foot'], 0); squad(s, 'yard', y.r, y.a + 5, ['foot', 'heavy'], 0, { roam: 3 }); squad(s, 'tents', -side * R * 0.28, R * 0.28, ['shot', 'foot'], 0); squad(s, 'edge', y.r + side * 8, y.a - 4, ['shot'], 1, { roam: 3 }); squad(s, 'cages', -side * R * 0.34, -R * 0.5, ['foot', 'hound'], 1); squad(s, 'round', 0, 0, ['foot', 'hound'], 2, { route: wayOf(s, [[-side * 3, R * 0.7], [-side * 3, -R * 0.1], [y.r - side * 4, y.a + 3]]) }); squad(s, 'late', side * R * 0.5, R * 0.36, ['fire', 'foot'], 3);
  s.yards.push({ x: y.x, z: y.z, r: 11, grade: 0.5 }, { ...p.spot(-side * 3, R * 0.4), r: R * 0.34, grade: 0.42 }); s.hands = [p.stand(y.r - 3, y.a + 3), p.stand(y.r + 3.4, y.a + 1.6), p.stand(y.r + 1, y.a - 3.4), p.stand(y.r - 4, y.a - 2.4)].filter((q): q is Spot => q !== null);
  tread(s, null, R * 1.2); fell(p, R * 0.95, R * (def.trade === 'timber' ? 2.3 : 1.7), def.trade === 'timber' ? 26 : 9, s.clears); if (s.rng() < 0.4) burntFarm(s, R * 1.4, R * 2);
}

// ── Strongholds ─────────────────────────────────────────────────────────────────
/** Where a line across the yard meets the wall, on paper. */
function across(s: Sheet, line: readonly Spot[], ahead: number): readonly [number, number] | null {
  const { at } = s.p, c = cos(at.yaw), n = sin(at.yaw), on = line.map((q) => ({ r: (q.x - at.x) * c - (q.z - at.z) * n, a: (q.x - at.x) * n + (q.z - at.z) * c })), hits: number[] = [];
  on.forEach((a, i) => { const b = on[(i + 1) % on.length]!; if (a.a > ahead !== b.a > ahead) hits.push(a.r + ((ahead - a.a) / (b.a - a.a)) * (b.r - a.r)); });
  return hits.length === 2 ? [Math.min(...hits), Math.max(...hits)] : null;
}
export function stronghold(s: Sheet): void {
  const { p, def, rng } = s, R = Math.max(46, Math.min(74, def.r * 0.94)), k = R / 70, flip = rng() < 0.5 ? -1 : 1, line = cornersOf(p, R), gates = wallRound(p, BRICK, line); s.gates.push(...gates); p.yard = line;
  const g = gates[0]!, c = cos(def.yaw), n = sin(def.yaw), gx = (g.x - def.x) * c - (g.z - def.z) * n, gz = (g.x - def.x) * n + (g.z - def.z) * c;
  // The second wall: whoever has come through the first has shown what he can do.
  const mid = -R * 0.16, cut = across(s, line, mid), ix = cut ? Math.max(cut[0] + 9, Math.min(cut[1] - 9, gx * 0.4 + near(rng, 5))) : 0;
  if (cut) {
    p.set('host_gatehouse', p.spot(ix, mid).x, p.spot(ix, mid).z, def.yaw); s.gates.push({ ...p.spot(ix, mid), yaw: def.yaw, half: 6.6 });
    for (const [a, b] of [[cut[0], ix - 6.4], [ix + 6.4, cut[1]]] as const) { const L = b - a, m = Math.max(1, Math.ceil(L / 5.8)); if (L > 1.5) for (let i = 0; i < m; i++) { const q = p.spot(a + ((i + 0.5) * L) / m, mid); if (depthAt(q.x, q.z) < 1.1) p.set('host_wall', q.x, q.z, def.yaw, Math.max(0.6, Math.min(1, (L / m) * 1.04 / 6))); } }
  }
  p.lane([gx, gz + 18], [ix, mid], 3.2); p.lane([ix, mid], [0, -R * 0.62], 3.2); p.lane([-R * 0.6, R * 0.3], [R * 0.6, R * 0.3], 2);
  // Above: the hall across the end of the street, the fire before it, the private kiln beside it.
  p.put('host_hall', 0, -R * 0.82, { slack: 6, steep: 6 }); hearth(s, 1, -R * 0.46); p.put('host_kiln', 17 * flip * k + 3 * flip, -R * 0.62, { slack: 7, steep: 4 }); p.put('host_kiln', 25 * flip * k + 3 * flip, -R * 0.5, { slack: 7, steep: 4, s: 0.8 }); p.put('host_pavilion', -18 * flip * k, -R * 0.44, { yaw: flip * 1.2, slack: 6, steep: 4 }); p.put('host_barracks', -20 * flip * k, -R * 0.72, { yaw: flip * 1.4, slack: 7, steep: 4 }); cages(s, [[10 * flip, -R * 0.36], [14 * flip, -R * 0.34], [-9 * flip, -R * 0.3]]); banners(s, 5, -R * 0.52); banners(s, 6.6, -R * 0.36); p.put('host_pots', 12 * flip * k, -R * 0.48); p.put('host_beacon', -R * 0.4 * flip, -R * 0.9, { slack: 9, steep: 5 });
  // Below: beds on one side, noise on the other.
  for (const a of [0.62, 0.42, 0.02]) p.put('host_barracks', -R * 0.42 * flip, R * a, { yaw: flip * (Math.PI / 2) + near(rng, 0.05), slack: 6, steep: 4 }); tents(s, [-10 * flip, -15.4 * flip], [R * 0.6, R * 0.48], flip * (Math.PI / 2)); tents(s, [-9.6 * flip], [R * 0.14, R * 0.02], flip * (Math.PI / 2));
  p.put('host_forge', 16 * flip, R * 0.46, { yaw: -flip * 1.5, slack: 6, steep: 4 }); p.put('host_forge', 16 * flip, R * 0.1, { yaw: -flip * 1.5, slack: 6, steep: 4 }); p.put('host_kiln', 30 * flip * k, R * 0.36, { slack: 7, steep: 4 }); p.put('host_slag', 25 * flip * k, R * 0.56, { slack: 5 }); p.put('host_slag', 28 * flip * k, R * 0.08, { slack: 5 }); p.put('host_crane', 24 * flip * k, R * 0.22, { slack: 6, steep: 3 }); p.put('host_dump', 9.6 * flip, R * 0.62, { yaw: 0.2 }); p.put('host_dump', 13.6 * flip, R * 0.7, { yaw: -0.1 }); p.put('host_pots', 9.4 * flip, R * 0.36); p.put('host_wagon', 8.4 * flip, R * 0.2, { yaw: 0.2 }); p.put('host_wagon', 8.8 * flip, R * 0.0, { yaw: 0.1 }); p.put('host_engine', 24 * flip * k, R * 0.72, { yaw: 0.2 * flip, slack: 6, steep: 3.4 }); p.put('host_engine', -26 * flip * k, R * 0.78, { yaw: -0.2 * flip, slack: 6, steep: 3.4 }); p.put('host_scaffold', -7.6 * flip, R * 0.32, { yaw: flip * 1.5 }); p.put('host_rack', -5.6 * flip, R * 0.5, { yaw: flip * 1.5 }); p.put('host_rack', -5.6 * flip, R * 0.08, { yaw: flip * 1.5 });
  // Outside the gate.
  for (const q of [-1, 1]) { p.put('host_banner', gx + q * 8.2, gz + 3.4, { slack: 2, steep: 5, road: true, out: true }); p.put('host_banner', gx + q * 5.6, gz + (q === flip ? 27 : 14), { slack: 2, steep: 5, road: true, out: true }); for (const [r, a, y] of [[11, 9, 0.25], [17, 6.5, 0.4], [23, 4, 0.5]] as const) p.put('host_stakes', gx + q * r, gz + a, { yaw: q * y, slack: 3, steep: 4, road: true, out: true }); p.put('crow_tree', gx + q * (13 + near(rng, 2)), gz + 18, { slack: 6, steep: 4, out: true }); }
  p.put('host_board', gx + 4.8 * flip, gz + 11, { yaw: -0.4 * flip, steep: 4, out: true }); p.put('host_scaffold', gx - 10 * flip, gz + 16, { yaw: 0.3 * flip, slack: 5, steep: 3, out: true });
  clutter(s, ['host_barracks', 'host_tent', 'host_tent', 'host_pots', 'host_pots', 'host_dump', 'host_slag', 'log_pile', 'host_wagon', 'host_pit', 'crates', 'barrels', 'host_rack'], 26, R, 11); approach(s, gx, gz, 46, 17);
  // ── Who is at home ──
  captain(s, 0.6, -R * 0.58, 0); squad(s, 'left', -4.4, -R * 0.5, ['heavy'], 0, { roam: 0.8 }); squad(s, 'right', 5.4, -R * 0.52, ['heavy'], 0, { roam: 0.8 });
  squad(s, 'gate.a', gx + 4.4, gz + 7, ['foot', 'foot'], 0, { roam: 1.4, out: true }); squad(s, 'gate.b', gx - 5, gz + 11, ['foot', 'shot'], 0, { roam: 1.6, out: true }); squad(s, 'in.a', gx + 3.6, gz - 8, ['foot', 'shot'], 0); squad(s, 'in.c', gx - 12, gz - 9, ['shot'], 0); squad(s, 'in.b', gx - 5.4, gz - 11, ['heavy'], 0); squad(s, 'beds.a', -13 * flip, R * 0.36, ['foot', 'shot'], 0); squad(s, 'beds.b', -24 * flip * k, R * 0.24, ['foot', 'fire'], 0); squad(s, 'forge.a', 10.4 * flip, R * 0.48, ['heavy', 'foot'], 0); squad(s, 'forge.b', 20 * flip * k, R * 0.18, ['fire', 'foot'], 0); squad(s, 'kiln', 24 * flip * k, R * 0.42, ['fire', 'fire'], 0); squad(s, 'door', ix + 3.4, mid + 6.4, ['foot', 'foot'], 0, { roam: 1.4 }); squad(s, 'door.b', ix - 4, mid + 8, ['heavy'], 0); squad(s, 'upper.a', -12 * flip * k, -R * 0.34, ['foot', 'shot'], 0); squad(s, 'upper.b', 13 * flip * k, -R * 0.4, ['fire', 'foot'], 0);
  squad(s, 'street', 0, 0, ['foot', 'hound'], 1, { route: wayOf(s, [[gx, gz - 9], [ix, mid + 9]]) }); squad(s, 'cross', 0, 0, ['foot', 'foot'], 1, { route: wayOf(s, [[-R * 0.36, R * 0.28], [R * 0.36, R * 0.28]]) }); squad(s, 'corner', -28 * flip * k, R * 0.6, ['foot', 'shot'], 1); squad(s, 'stores', 14 * flip, R * 0.64, ['foot', 'hound'], 1); squad(s, 'cages', 11 * flip, -R * 0.3, ['foot', 'hound'], 1); squad(s, 'engine', 22 * flip * k, R * 0.62, ['shot', 'foot'], 2); squad(s, 'outside', gx + 18, gz + 15, ['foot', 'hound'], 2, { roam: 5, out: true }); squad(s, 'outside.b', gx - 20, gz + 13, ['foot', 'foot'], 2, { roam: 5, out: true }); squad(s, 'spare', -8 * flip, R * 0.12, ['heavy', 'fire'], 3); squad(s, 'hall', -14 * flip * k, -R * 0.6, ['foot', 'fire'], 3); squad(s, 'late', 8 * flip, -R * 0.62, ['heavy'], 3);
  s.yards.push({ ...p.spot(0, R * 0.3), r: R * 0.44, grade: 0.5 }, { ...p.spot(0, -R * 0.46), r: R * 0.32, grade: 0.56 }, { ...p.spot(gx, gz + 8), r: 12, grade: 0.48 }); s.hands = wayOf(s, [[20 * flip * k, R * 0.52], [12 * flip, R * 0.24], [22 * flip * k, R * 0.3]]);
  tread(s, line, R); fell(p, R * 1.1, R * 1.75, 26, s.clears); for (let i = 0; i < 3; i++) burntFarm(s, R * 1.3, R * 1.95);
}
