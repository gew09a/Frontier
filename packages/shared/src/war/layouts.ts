import type { RegionId } from '../continent/api.ts';
import { biomeAt, contHeight, contRoadDistance } from '../continent/index.ts';
import type { EnemyId } from '../data/enemies.ts';
import type { Structure, StructureKind } from '../frontier/layout.ts';
import { depthAt, type Spot } from '../realm/ground.ts';
import { hashString, mulberry32, type Rng } from '../rng.ts';
import { BRICK, TIMBER, WOODED, cornersOf, fell, inside, paper, wallRound, type Gate, type Paper } from './layoutGround.ts';
import { captainFor, hostFor, type HoldKindName, type HostRole } from './people.ts';

/**
 * What stands in a hold and who, on the ground it really has. Pure, and the same on both sides: what one sees is
 * what one bumps into. The Host builds in rows, along a street from the gate to whoever gives the orders. When a
 * hold is free the same place is still there, burnt in part, with other people in it.
 */
export interface HoldPlace { readonly id: string; readonly region: RegionId; readonly kind: HoldKindName; readonly name?: string; readonly x: number; readonly z: number; readonly yaw: number; readonly r: number; readonly level: number; readonly trade?: string }
export interface HoldSpawn {
  /** Stable, unique within the hold. */
  key: string; enemy: EnemyId; x: number; z: number; level: number; roam: number;
  route?: readonly Spot[];
  /** The one that has to be beaten. */
  captain?: true;
}
/** Things with hands on them: the fire that is put out, cages that are opened, stores worth burning. */
export interface HoldThing { key: string; kind: 'fire' | 'cage' | 'stores' | 'chest'; x: number; z: number; yaw: number }
/** `look` is a folk look of the character registry. */
export interface HoldPerson { key: string; role: 'prisoner' | 'guard' | 'warden' | 'merchant'; look: string; x: number; z: number; yaw: number }
export interface HoldLayout {
  structures: readonly Structure[];
  /** Circles in which no tree stands. */
  scatterCleared: readonly { x: number; z: number; r: number }[];
  /** Beaten ground, for the painter: x, z, radius, how bare (0 to 1). */
  yards: readonly { x: number; z: number; r: number; grade: number }[];
  spawns: readonly HoldSpawn[]; things: readonly HoldThing[]; people: readonly HoldPerson[];
  gates: readonly Gate[];
  /** Where whoever has taken it wakes up, and where a patrol sets out from. */
  door: Spot;
}
type Clear = { x: number; z: number; r: number };
interface Sheet { p: Paper; def: HoldPlace; rng: Rng; clears: Clear[]; yards: { x: number; z: number; r: number; grade: number }[]; spawns: (HoldSpawn & { from: number })[]; things: HoldThing[]; gates: Gate[]; prisoners: Spot[] }

const near = (rng: Rng, k: number): number => (rng() - 0.5) * 2 * k;
/** People who stand together. `from`: the strength at which they are there. */
function squad(s: Sheet, key: string, right: number, ahead: number, who: readonly HostRole[], from = 0, o: { roam?: number; route?: readonly Spot[]; up?: number; out?: boolean } = {}): void {
  const mid = s.p.stand(right, ahead, 7, o.out); if (!mid) return;
  who.forEach((role, i) => {
    const a = (i / who.length) * Math.PI * 2 + s.rng() * 1.2, d = who.length === 1 ? 0 : 1.5 + s.rng() * 0.7, x = mid.x + Math.sin(a) * d, z = mid.z + Math.cos(a) * d;
    s.spawns.push({ key: `${key}.${i}`, enemy: hostFor(role, s.def.level, s.rng), x, z, level: s.def.level + (o.up ?? 0), roam: o.route ? 0 : o.roam ?? 2.2, from, ...(o.route ? { route: o.route.map((q) => ({ x: q.x + Math.sin(a) * d, z: q.z + Math.cos(a) * d })) } : {}) });
  });
}
function captain(s: Sheet, right: number, ahead: number, up = 1): void {
  const at = s.p.stand(right, ahead, 6) ?? s.p.spot(right, ahead), d = s.def, luck = (hashString(`${d.id}:captain`) % 9973) / 9973;
  s.spawns.push({ key: 'captain', enemy: captainFor(d.kind, d.region, d.level, luck), x: at.x, z: at.z, level: Math.min(50, d.level + up), roam: 1.2, from: 0, captain: true });
}
function hearth(s: Sheet, right: number, ahead: number): void {
  const h = s.p.put('host_hearth', right, ahead, { slack: 6, steep: 3, gap: 1.6 }) ?? s.p.set('host_hearth', s.def.x, s.def.z, s.def.yaw);
  s.things.push({ key: 'fire', kind: 'fire', x: h.x, z: h.z, yaw: h.yaw });
}
function cages(s: Sheet, list: readonly (readonly [number, number])[]): void {
  list.forEach(([r, a], i) => { const c = s.p.put('host_cage', r, a, { yaw: near(s.rng, 0.5), slack: 4 }); if (!c) return; s.things.push({ key: `cage.${i}`, kind: 'cage', x: c.x, z: c.z, yaw: c.yaw }); s.prisoners.push({ x: c.x, z: c.z }); });
}
const tents = (s: Sheet, rows: readonly number[], places: readonly number[], turn: number): void => { for (const r of rows) for (const a of places) s.p.put('host_tent', r + near(s.rng, 0.35), a + near(s.rng, 0.4), { yaw: turn + near(s.rng, 0.07), slack: 2.4 }); };
const banners = (s: Sheet, half: number, ahead: number): void => { for (const k of [-1, 1]) s.p.put('host_banner', half * k, ahead, { slack: 1.6, steep: 4, road: true, gap: 0.3 }); };
/** Everything a wall goes round is trodden bare; so is the way in. */
function tread(s: Sheet, line: readonly Spot[] | null, r: number): void {
  const step = 9;
  for (let x = -r * 1.3; x <= r * 1.3; x += step) for (let z = -r * 1.3; z <= r * 1.3; z += step) { const X = s.def.x + x, Z = s.def.z + z; if (line ? inside(line, X, Z) : Math.hypot(x, z) < r * 0.62) s.clears.push({ x: X, z: Z, r: 7 }); }
  for (const b of s.p.boxes) s.clears.push({ x: b.x, z: b.z, r: Math.hypot(b.hx, b.hz) + 1.4 });
}

// ── A beacon on a hill ──────────────────────────────────────────────────────────
function watch(s: Sheet): void {
  const { p, def } = s, R = Math.max(12, def.r);
  // The fire goes where it is seen from: the highest step within reach.
  let top: Spot = { x: def.x, z: def.z }, best = -Infinity;
  for (let i = 0; i < 60; i++) { const d = R * 0.55 * Math.sqrt(i / 60), a = i * 2.399963, x = def.x + Math.sin(a) * d, z = def.z + Math.cos(a) * d, h = contHeight(x, z) - d * 0.05; if (h > best && depthAt(x, z) < 0.1 && contRoadDistance(x, z) > 5) { best = h; top = { x, z }; } }
  const b = p.set('host_beacon', top.x, top.z, def.yaw), rx = (b.x - def.x) * Math.cos(def.yaw) - (b.z - def.z) * Math.sin(def.yaw), rz = (b.x - def.x) * Math.sin(def.yaw) + (b.z - def.z) * Math.cos(def.yaw);
  hearth(s, rx + 4.6, rz + 4.2); p.put('host_tent', rx - 5.4, rz + 1.2, { yaw: 1.3, slack: 4 }); p.put('log_pile', rx + 0.4, rz - 4.6, { yaw: near(s.rng, 0.3) }); p.put('host_rack', rx - 2.4, rz + 5.6, { yaw: 0.4 }); p.put('host_banner', rx + 1.8, rz + 7.6, { steep: 4 });
  for (const [r, a, y] of [[-5, 9.4, -0.35], [0.4, 10.6, 0], [6, 9, 0.4]] as const) p.put('host_stakes', rx + r, rz + a, { yaw: y, slack: 2.5, steep: 3, road: true });
  // A few trunks against the wind, on the side where nobody comes from.
  const c = Math.cos(def.yaw), z0 = Math.sin(def.yaw); for (const [r, a, y] of [[-6.4, -6.6, Math.PI + 0.5], [-0.8, -8.2, Math.PI], [4.8, -7.4, Math.PI - 0.3]] as const) { const x = b.x + c * r + z0 * a, z = b.z - z0 * r + c * a; if (depthAt(x, z) < 0.5 && contRoadDistance(x, z) > 3) p.set('host_palisade', x, z, def.yaw + y, 0.96); }
  captain(s, rx + 2.4, rz + 2.6, 0); squad(s, 'fire', rx + 6.4, rz + 6.6, ['foot'], 0); squad(s, 'wood', rx - 5.4, rz - 3, ['shot'], 0); squad(s, 'path', rx - 4, rz + 12.5, ['foot', 'hound'], 1, { roam: 4 }); squad(s, 'back', rx + 6, rz - 4, ['shot'], 3);
  s.yards.push({ x: b.x, z: b.z, r: 8, grade: 0.4 }); tread(s, null, 13); fell(p, 14, 34, 9, s.clears);
}

// ── A camp by the road ──────────────────────────────────────────────────────────
function camp(s: Sheet): void {
  const { p, def, rng } = s, R = Math.max(20, Math.min(34, def.r)), flip = rng() < 0.5 ? -1 : 1;
  p.lane([0, R], [0, -R * 0.42], 2.4); p.lane([-R * 0.62 * flip, -R * 0.12], [R * 0.5 * flip, -R * 0.12], 1.5);
  hearth(s, 0.6, -R * 0.5); p.put('host_pavilion', 0, -R * 0.78, { slack: 4 }); cages(s, [[R * 0.44 * flip, -R * 0.52], [R * 0.6 * flip, -R * 0.4], ...(rng() < 0.6 ? [[R * 0.5 * flip, -R * 0.72] as const] : [])]);
  // Rows on one side; or both sides of the street, long and thin; or an angle round an open yard.
  const plan = Math.floor(rng() * 3);
  if (plan === 0) { tents(s, [-6.2 * flip, -11.6 * flip], [-R * 0.4, R * 0.1, R * 0.4], flip * (Math.PI / 2)); tents(s, [6.4 * flip], [R * 0.36], -flip * (Math.PI / 2)); }
  else if (plan === 1) { tents(s, [-6.2 * flip], [-R * 0.5, -R * 0.24, R * 0.14, R * 0.42, R * 0.7], flip * (Math.PI / 2)); tents(s, [6.2 * flip], [R * 0.36, R * 0.92], -flip * (Math.PI / 2)); }
  else { tents(s, [-R * 0.62 * flip], [-R * 0.3, R * 0.06, R * 0.38], flip * (Math.PI / 2)); for (const x of [-0.36, -0.12]) p.put('host_tent', x * R * flip, R * 0.72, { yaw: Math.PI + near(rng, 0.1), slack: 2.4 }); }
  p.put('host_dump', 8.4 * flip, 0.4, { yaw: -flip * 0.2 }); p.put('host_wagon', 6.2 * flip, R * 0.62, { yaw: 0.5 * flip }); p.put('host_rack', -3.6 * flip, -R * 0.02, { yaw: flip * 1.5, slack: 2 }); p.put('host_board', 3.7 * flip, R * 0.8, { yaw: -0.3 * flip, steep: 3 });
  banners(s, 3.5, R * 0.9); if (rng() < 0.55) p.put('host_scaffold', -7.4 * flip, R * 0.86, { yaw: 0.2 * flip });
  // Half a wall: they began on the side they are afraid of.
  for (const [i, x] of [-0.72, -0.44, -0.16, 0.12, 0.4, 0.68].entries()) { const q = p.spot(x * R, -R * 1.02 + Math.abs(x) * R * 0.22), y = def.yaw + Math.PI + x * -0.5; if (depthAt(q.x, q.z) < 0.6 && contRoadDistance(q.x, q.z) > 3 && (i < 4 || rng() < 0.5)) p.set('host_palisade', q.x, q.z, y, 0.94); }
  for (const x of [-0.85, -0.52, 0.52, 0.85]) p.put('host_stakes', x * R, R * (1.02 - Math.abs(x) * 0.2), { yaw: x * 0.7, slack: 2.4, steep: 3, road: true });
  captain(s, 1.6, -R * 0.6); squad(s, 'gate', 2.6, R * 0.92, ['foot', 'foot'], 0); squad(s, 'rows', -4 * flip, R * 0.28, ['foot', 'shot'], 0); squad(s, 'stores', 9.5 * flip, 4.5, ['shot'], 0, { roam: 3 }); squad(s, 'cages', R * 0.5 * flip, -R * 0.3, ['foot', 'hound'], 1); squad(s, 'fire', -4.6, -R * 0.42, ['foot', 'fire'], 2); squad(s, 'late', -R * 0.62 * flip, -R * 0.2, ['heavy'], 3);
  s.yards.push({ x: def.x, z: def.z, r: R * 0.5, grade: 0.42 }, { ...p.spot(0, R * 0.7), r: R * 0.3, grade: 0.4 }); tread(s, null, R * 1.25); fell(p, R * 0.95, R * 1.9, 10, s.clears);
}

// ── A gate across the road ──────────────────────────────────────────────────────
/** Which way the road runs here: the direction in which one stays on it. */
function roadAt(x: number, z: number): { yaw: number; on: Spot } | null {
  let on: Spot = { x, z }, d = contRoadDistance(x, z);
  if (d > 40) return null;
  for (let i = 0; i < 90 && d > 0.3; i++) { const a = i * 2.4, k = Math.max(0.6, d * 0.6), X = on.x + Math.sin(a) * k, Z = on.z + Math.cos(a) * k, e = contRoadDistance(X, Z); if (e < d) { d = e; on = { x: X, z: Z }; } }
  let yaw = 0, best = Infinity; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI, c = [6, 12].reduce((s, k) => s + contRoadDistance(on.x + Math.sin(a) * k, on.z + Math.cos(a) * k) + contRoadDistance(on.x - Math.sin(a) * k, on.z - Math.cos(a) * k), 0); if (c < best) { best = c; yaw = a; } }
  return { yaw, on };
}
function toll(s: Sheet): void {
  const { def, rng } = s, road = roadAt(def.x, def.z), at = road ? { x: road.on.x, z: road.on.z, yaw: Math.cos(road.yaw - def.yaw) >= 0 ? road.yaw : road.yaw + Math.PI } : def, p = s.p = paper(at, rng), side = rng() < 0.5 ? -1 : 1;
  p.lane([0, 24], [0, -24], 2.8); p.set('host_gate', at.x, at.z, at.yaw); s.gates.push({ x: at.x, z: at.z, yaw: at.yaw, half: 4.6 });
  // Wings, until the ground does the rest.
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const q = p.spot(k * (7.2 + i * 5.6), -i * i * 0.5); if (depthAt(q.x, q.z) > 1 || Math.abs(contHeight(q.x, q.z) - contHeight(at.x, at.z)) > 6 || contRoadDistance(q.x, q.z) < 2) break; p.set('host_palisade', q.x, q.z, at.yaw - k * i * 0.09, 0.96); }
  p.put('host_tollbar', 0, 8.5, { road: true, slack: 0.4, steep: 4 }); p.put('host_tower', 7.4 * side, -4.6, { steep: 3, slack: 3 }); p.put('host_tent', -8.4 * side, -8, { yaw: side * 1.5 }); p.put('host_tent', -8.6 * side, -14.2, { yaw: side * 1.45 }); p.put('host_dump', 8.6 * side, -11.5, { yaw: -side * 1.5 }); hearth(s, -5.2 * side, -3.4); p.put('host_board', 4 * side, 5.4, { yaw: -side * 0.6, steep: 3, slack: 1.5, road: true }); p.put('host_wagon', 6 * side, 13.6, { yaw: 0.2 }); banners(s, 5.6, 2.4); cages(s, [[10.6 * side, -5]]); if (rng() < 0.6) p.put('host_scaffold', -8 * side, 9, { yaw: 0.3 * side });
  for (const k of [-1, 1]) p.put('host_stakes', k * 5.4, 11.4, { yaw: k * 0.5, slack: 2, steep: 3, road: true });
  captain(s, -3.4 * side, -6, 0); squad(s, 'bar', 3.4, 6.2, ['foot', 'foot'], 0); squad(s, 'back', 4 * side, -9.5, ['shot'], 0); squad(s, 'tents', -9 * side, -18.5, ['foot', 'shot'], 1); squad(s, 'road', 0, 20, ['foot', 'hound'], 2, { route: [p.spot(-1.6, 17), p.spot(-1.6, 34)] });
  s.yards.push({ x: at.x, z: at.z, r: 9, grade: 0.45 }); for (const b of p.boxes) s.clears.push({ x: b.x, z: b.z, r: Math.hypot(b.hx, b.hz) + 2 }); s.clears.push({ ...p.spot(-7 * side, -8), r: 9 }, { ...p.spot(8 * side, -8), r: 9 }); fell(p, 16, 34, 7, s.clears);
}

// ── A fort ──────────────────────────────────────────────────────────────────────
function fort(s: Sheet): void {
  const { p, def, rng } = s, R = Math.max(27, Math.min(42, def.r)), flip = rng() < 0.5 ? -1 : 1, line = cornersOf(p, R), gates = wallRound(p, TIMBER, line); s.gates.push(...gates); p.yard = line;
  const g = gates[0]!, gx = (g.x - def.x) * Math.cos(def.yaw) - (g.z - def.z) * Math.sin(def.yaw), gz = (g.x - def.x) * Math.sin(def.yaw) + (g.z - def.z) * Math.cos(def.yaw);
  p.lane([gx, gz + 16], [0, -R * 0.3], 2.8); p.lane([-R * 0.6, 0], [R * 0.6, 0], 1.7);
  hearth(s, 0.4, -R * 0.34); p.put('host_pavilion', 0, -R * 0.62, { slack: 5, steep: 3.4 });
  // Rows on one side, work on the other.
  tents(s, [-6.4 * flip, -12.4 * flip, -18 * flip], [R * 0.36, R * 0.16, -R * 0.2], flip * (Math.PI / 2)); tents(s, [6.6 * flip], [-R * 0.36], -flip * (Math.PI / 2));
  p.put('host_forge', 10.6 * flip, R * 0.2, { yaw: -flip * (Math.PI / 2), slack: 5, steep: 2.8 }); p.put('host_slag', 16.4 * flip, R * 0.34, { slack: 4 }); p.put('host_dump', 8.6 * flip, -R * 0.12, { yaw: -flip * 1.5 }); p.put('host_dump', 14 * flip, -R * 0.2, { yaw: 0.2 }); p.put('host_engine', 14.6 * flip, -R * 0.42, { yaw: flip * 0.4, slack: 5, steep: 3 }); p.put('host_wagon', 6 * flip, R * 0.5, { yaw: 0.15 }); p.put('host_rack', -3.9 * flip, -R * 0.1, { yaw: flip * 1.5, slack: 2 }); p.put('host_rack', -3.9 * flip, R * 0.26, { yaw: flip * 1.5, slack: 2 });
  p.put('host_beacon', -R * 0.42 * flip, -R * 0.56, { slack: 7, steep: 4 }); cages(s, [[9 * flip, -R * 0.62], [12.6 * flip, -R * 0.66], [-7 * flip, -R * 0.66]]);
  // Outside: what one is meant to see first.
  for (const k of [-1, 1]) { p.put('host_banner', gx + k * 5.8, gz + 2.4, { slack: 1.5, steep: 4, road: true, out: true }); p.put('host_stakes', gx + k * 9, gz + 6.5, { yaw: k * 0.35, slack: 3, steep: 3, road: true, out: true }); p.put('host_stakes', gx + k * 15, gz + 3.5, { yaw: k * 0.55, slack: 3, steep: 3, road: true, out: true }); }
  p.put('host_scaffold', gx - 8.6 * flip, gz + 12, { yaw: 0.25 * flip, slack: 4, out: true }); p.put('host_board', gx + 4.4 * flip, gz + 9.6, { yaw: -0.4 * flip, steep: 3, out: true });
  captain(s, 2.2, -R * 0.46); squad(s, 'guard', -2.6, -R * 0.44, ['foot'], 0, { roam: 1 }); squad(s, 'gate', gx + 3.6, gz + 5.6, ['foot', 'foot'], 0, { roam: 1.4, out: true }); squad(s, 'inside', gx - 3.4, gz - 6.5, ['foot', 'shot'], 0); squad(s, 'rows', -9.4 * flip, R * 0.26, ['foot', 'foot', 'shot'], 0); squad(s, 'forge', 6.8 * flip, R * 0.24, ['heavy'], 0); squad(s, 'stores', 11 * flip, -R * 0.04, ['shot', 'fire'], 0); squad(s, 'cages', 10.6 * flip, -R * 0.52, ['foot', 'hound'], 1); squad(s, 'corner', -R * 0.46 * flip, -R * 0.34, ['fire', 'foot'], 1);
  squad(s, 'round', 0, 0, ['foot', 'hound'], 2, { route: [p.spot(gx, gz - 8), p.spot(0, -R * 0.1), p.spot(-R * 0.4 * flip, 0)] }); squad(s, 'outside', gx + 12, gz + 13, ['foot', 'shot'], 2, { roam: 5, out: true }); squad(s, 'heavy', -4.6 * flip, -R * 0.2, ['heavy'], 3); squad(s, 'late', 17 * flip, 1, ['foot', 'fire'], 3);
  s.yards.push({ x: def.x, z: def.z, r: R * 0.72, grade: 0.46 }, { ...p.spot(gx, gz + 6), r: 8, grade: 0.44 }); tread(s, line, R); fell(p, R * 1.1, R * 2.1, 16, s.clears);
}

// ── What is left of it, and who has it now ──────────────────────────────────────
/** What each thing becomes: [what, how often], else what comes after; null is gone. */
const AFTER: Readonly<Partial<Record<StructureKind, readonly [StructureKind | null, number, StructureKind | null]>>> = {
  host_palisade: ['host_palisade', 0.55, 'host_palisade_burnt'], host_gate: ['host_gate_burnt', 1, null], host_tower: ['host_tower', 0.4, 'host_tower_burnt'], host_beacon: ['host_beacon_cold', 1, null], host_tent: ['host_tent_burnt', 0.62, 'free_shelter'], host_pavilion: ['free_shelter', 1, null], host_banner: ['free_banner', 0.75, null],
  host_hearth: ['host_hearth_out', 1, null], host_cage: ['host_cage_open', 1, null], host_scaffold: [null, 1, null], host_engine: ['host_engine_burnt', 1, null], host_stakes: ['host_stakes', 0.45, null], host_dump: ['host_dump', 0.4, 'crates'], host_board: ['host_board', 0.2, null], host_rack: ['weapon_rack', 0.6, null], host_tollbar: [null, 1, null],
  host_wall: ['host_wall', 0.6, 'host_wall_broken'], host_kiln: ['host_kiln_cold', 1, null], host_hall: ['host_hall_burnt', 1, null], host_barracks: ['host_barracks', 0.5, 'ruin_house'],
};
/** Just taken back: nobody has had time to mend it. */
const PATCHED: Readonly<Partial<Record<StructureKind, readonly [StructureKind, number]>>> = { host_palisade: ['host_palisade_burnt', 0.24], host_tower: ['host_tower_burnt', 0.35], host_tent: ['host_tent_burnt', 0.5], host_wall: ['host_wall_broken', 0.2], host_engine: ['host_engine_burnt', 0.7] };
const FOLK = ['folk_farmer', 'folk_miner', 'folk_warden', 'folk_trapper', 'folk_huntress', 'folk_farmwife', 'folk_smith'] as const;

const PLANS: Readonly<Partial<Record<HoldKindName, (s: Sheet) => void>>> = { watch, camp, toll, fort };
export const LAID_OUT: readonly HoldKindName[] = ['watch', 'camp', 'toll', 'fort'];

const kept = new Map<string, HoldLayout>();
/** Forget everything: another land has been put in place. */
export const forgetLayouts = (): void => kept.clear();
export function holdLayout(def: HoldPlace, owner: 'host' | 'free', strength: number): HoldLayout {
  const key = `${def.id}|${owner}|${strength}|${Math.round(def.x)}|${Math.round(def.z)}`, known = kept.get(key);
  if (known) return known;
  const rng = mulberry32(hashString(`hold:${def.id}`)), s: Sheet = { p: paper(def, rng), def, rng, clears: [], yards: [], spawns: [], things: [], gates: [], prisoners: [] };
  (PLANS[def.kind] ?? (def.kind === 'works' ? camp : fort))(s);
  // Nothing after this line may touch `rng`: the place is the same whoever has it.
  const luck = mulberry32(hashString(`after:${def.id}`)), free = owner === 'free', structures: Structure[] = [];
  for (const q of s.p.out) {
    const l = luck();
    if (free) { const a = AFTER[q.kind]; const to = a ? (l < a[1] ? a[0] : a[2]) : q.kind; if (to) structures.push(to === q.kind ? q : { ...q, kind: to, s: 1 }); }
    else { const a = strength < 1 ? PATCHED[q.kind] : undefined; structures.push(a && l < a[1] ? { ...q, kind: a[0], s: 1 } : q); }
  }
  const people: HoldPerson[] = [], look = (): string => FOLK[Math.floor(luck() * FOLK.length)]!, fire = s.things.find((t) => t.kind === 'fire') ?? { x: def.x, z: def.z, yaw: def.yaw };
  if (free) {
    const n = def.kind === 'watch' ? 2 : def.kind === 'fort' ? 5 : def.kind === 'stronghold' ? 8 : 3;
    structures.push({ kind: 'campfire', x: fire.x + Math.sin(def.yaw + 0.8) * 3, z: fire.z + Math.cos(def.yaw + 0.8) * 3, yaw: 0, s: 1, seed: 7 });
    for (let i = 0; i < n; i++) { const a = def.yaw + 0.8 + (i - (n - 1) / 2) * 0.75, x = fire.x + Math.sin(def.yaw + 0.8) * 3 + Math.sin(a) * 2.7, z = fire.z + Math.cos(def.yaw + 0.8) * 3 + Math.cos(a) * 2.7; if (depthAt(x, z) < 0.5) people.push({ key: `folk.${i}`, role: i === 0 ? 'warden' : 'guard', look: i === 0 ? 'folk_corporal' : look(), x, z, yaw: a + Math.PI }); }
    if ((def.kind === 'fort' || def.kind === 'camp' || def.kind === 'stronghold') && luck() < 0.6) people.push({ key: 'peddler', role: 'merchant', look: 'folk_peddler', x: fire.x - Math.sin(def.yaw) * 4, z: fire.z - Math.cos(def.yaw) * 4, yaw: def.yaw });
  } else s.prisoners.forEach((q, i) => people.push({ key: `caged.${i}`, role: 'prisoner', look: look(), x: q.x, z: q.z, yaw: def.yaw + i }));
  const g = s.gates[0], out: HoldLayout = {
    structures, scatterCleared: s.clears, yards: s.yards, gates: s.gates, people, things: free ? [] : s.things, spawns: free ? [] : s.spawns.filter((q) => q.from <= strength).map(({ from: _, ...q }) => q),
    door: g ? { x: g.x + Math.sin(g.yaw) * 6, z: g.z + Math.cos(g.yaw) * 6 } : s.p.stand(0, def.r * 0.9, 9) ?? { x: def.x, z: def.z },
  };
  if (kept.size > 90) kept.delete(kept.keys().next().value!);
  kept.set(key, out);
  return out;
}
/** Wood, or no wood: decides whether there is anything to cut. */
export const wooded = (x: number, z: number): boolean => WOODED.has(biomeAt(x, z));
