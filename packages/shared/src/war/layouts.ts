import { cos, hypot, sin } from '../exact.ts';
import { biomeAt, contHeight, contRoadDistance } from '../continent/index.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../frontier/layout.ts';
import { beyondBox } from '../realm/boxes.ts';
import { depthAt, type Spot } from '../realm/ground.ts';
import { isLevel, levelSeat } from '../sense/lean.ts';
import { covers, tidy } from '../sense/tidy.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { TIMBER, WOODED, cornersOf, facing, fell, paper, wallRound, type Gate } from './layoutGround.ts';
import { approach, burntFarm, banners, cages, captain, clutter, hearth, near, squad, tents, tread, type HoldPlace, type Sheet } from './layoutParts.ts';
import { stronghold, works } from './layoutBrick.ts';
import { theKiln } from './layoutKiln.ts';
import type { HoldKind, HoldLayout, HoldPerson } from './types.ts';

export type { HoldPlace } from './layoutParts.ts';

/**
 * What stands in a hold and who, on the ground it really has. Pure, and the same on both sides: what one sees is
 * what one bumps into. The Host builds in rows, along a street from the gate to whoever gives the orders. When a
 * hold is free the same place is still there, burnt in part, with other people in it.
 */
/** `look` is a folk look of the character registry. */
export interface HostPerson extends HoldPerson { readonly look: string }
/** What the contract asks for, and a little more for whoever draws it. */
export interface HostLayout extends HoldLayout {
  readonly people: readonly HostPerson[];
  /** Beaten ground, for the painter: how bare it is, 0 to 1. */
  readonly yards: readonly { x: number; z: number; r: number; grade: number }[];
  readonly gates: readonly Gate[];
  /** Before the gate: where a patrol sets out, and whoever has fallen here gets up. */
  readonly door: Spot;
}
// ── A beacon on a hill ──────────────────────────────────────────────────────────
function watch(s: Sheet): void {
  const { p, def } = s, R = Math.max(12, def.r);
  // The fire goes where it is seen from: the highest step within reach.
  let top: Spot = { x: def.x, z: def.z }, best = -Infinity;
  for (let i = 0; i < 60; i++) { const d = R * 0.55 * Math.sqrt(i / 60), a = i * 2.399963, x = def.x + sin(a) * d, z = def.z + cos(a) * d, h = contHeight(x, z) - d * 0.05; if (h > best && depthAt(x, z) < 0.1 && contRoadDistance(x, z) > 5) { best = h; top = { x, z }; } }
  const b = p.set('host_beacon', top.x, top.z, def.yaw), rx = (b.x - def.x) * cos(def.yaw) - (b.z - def.z) * sin(def.yaw), rz = (b.x - def.x) * sin(def.yaw) + (b.z - def.z) * cos(def.yaw);
  hearth(s, rx + 4.6, rz + 4.2); p.put('host_tent', rx - 5.4, rz + 1.2, { yaw: 1.3, slack: 4 }); p.put('log_pile', rx + 0.4, rz - 4.6, { yaw: near(s.rng, 0.3) }); p.put('host_rack', rx - 2.4, rz + 5.6, { yaw: 0.4 }); p.put('host_banner', rx + 1.8, rz + 7.6, { steep: 4 });
  for (const [r, a, y] of [[-5, 9.4, -0.35], [0.4, 10.6, 0], [6, 9, 0.4]] as const) p.put('host_stakes', rx + r, rz + a, { yaw: y, slack: 2.5, steep: 3, road: true });
  // A few trunks against the wind, on the side where nobody comes from.
  const c = cos(def.yaw), z0 = sin(def.yaw); for (const [r, a, y] of [[-6.4, -6.6, Math.PI + 0.5], [-0.8, -8.2, Math.PI], [4.8, -7.4, Math.PI - 0.3]] as const) { const x = b.x + c * r + z0 * a, z = b.z - z0 * r + c * a; if (depthAt(x, z) < 0.5 && contRoadDistance(x, z) > 3) p.set('host_palisade', x, z, def.yaw + y, 0.96); }
  captain(s, rx + 2.4, rz + 2.6, 0); squad(s, 'fire', rx + 6.4, rz + 6.6, ['foot'], 0); squad(s, 'wood', rx - 5.4, rz - 3, ['shot'], 0); squad(s, 'path', rx - 4, rz + 12.5, ['foot', 'hound'], 1, { roam: 4 }); squad(s, 'back', rx + 6, rz - 4, ['shot'], 3);
  s.yards.push({ x: b.x, z: b.z, r: 8, grade: 0.4 }); tread(s, null, 13); fell(p, 14, 34, 9, s.clears); if (s.rng() < 0.3) burntFarm(s, 24, 37);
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
  s.yards.push({ x: def.x, z: def.z, r: R * 0.5, grade: 0.42 }, { ...p.spot(0, R * 0.7), r: R * 0.3, grade: 0.4 }); tread(s, null, R * 1.25); fell(p, R * 0.95, R * 1.9, 10, s.clears); if (rng() < 0.75) burntFarm(s, R * 1.4, R * 1.95);
}

// ── A gate across the road ──────────────────────────────────────────────────────
/** Which way the road runs here: the direction in which one stays on it. */
function roadAt(x: number, z: number): { yaw: number; on: Spot } | null {
  let on: Spot = { x, z }, d = contRoadDistance(x, z);
  if (d > 40) return null;
  for (let i = 0; i < 90 && d > 0.3; i++) { const a = i * 2.4, k = Math.max(0.6, d * 0.6), X = on.x + sin(a) * k, Z = on.z + cos(a) * k, e = contRoadDistance(X, Z); if (e < d) { d = e; on = { x: X, z: Z }; } }
  let yaw = 0, best = Infinity; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI, c = [6, 12].reduce((s, k) => s + contRoadDistance(on.x + sin(a) * k, on.z + cos(a) * k) + contRoadDistance(on.x - sin(a) * k, on.z - cos(a) * k), 0); if (c < best) { best = c; yaw = a; } }
  return { yaw, on };
}
function toll(s: Sheet): void {
  const { def, rng } = s, road = roadAt(def.x, def.z), at = road ? { x: road.on.x, z: road.on.z, yaw: cos(road.yaw - def.yaw) >= 0 ? road.yaw : road.yaw + Math.PI } : def, p = s.p = paper(at, rng), side = rng() < 0.5 ? -1 : 1;
  p.lane([0, 24], [0, -24], 2.8); p.set('host_gate', at.x, at.z, at.yaw); s.gates.push({ x: at.x, z: at.z, yaw: at.yaw, half: 4.6 });
  // Wings, until the ground does the rest.
  // The first post of a wing stands beside the road and not in it, however the road bends there.
  for (const k of [-1, 1]) for (let i = 0, aside = Math.max(0, ...[-1, 1].map((e) => { const q = p.spot(k * 7.2 + e * 2.8, 0); return 0.7 - contRoadDistance(q.x, q.z); })); i < 4; i++) { const q = p.spot(k * (7.2 + aside + i * 5.6), -i * i * 0.5); if (depthAt(q.x, q.z) > 1 || Math.abs(contHeight(q.x, q.z) - contHeight(at.x, at.z)) > 6 || contRoadDistance(q.x, q.z) < 2) break; p.set('host_palisade', q.x, q.z, at.yaw - k * i * 0.09, 0.96); }
  // The fire first, and room round it: it is what the whole place is fought over.
  hearth(s, -6 * side, -6);
  p.put('host_tollbar', 0, 8.5, { road: true, slack: 0.4, steep: 4 }); p.put('host_tower', 7.4 * side, -4.6, { steep: 3, slack: 3 }); p.put('host_tent', -12.4 * side, -6.4, { yaw: side * 1.5, gap: 2 }); p.put('host_tent', -8.6 * side, -14.6, { yaw: side * 1.45, gap: 2 }); p.put('host_dump', 8.6 * side, -11.5, { yaw: -side * 1.5 }); p.put('host_board', 4 * side, 5.4, { yaw: -side * 0.6, steep: 3, slack: 1.5, road: true }); p.put('host_wagon', 6 * side, 13.6, { yaw: 0.2 }); banners(s, 5.6, 2.4); cages(s, [[10.6 * side, -5]]); if (rng() < 0.6) p.put('host_scaffold', -8 * side, 9, { yaw: 0.3 * side });
  for (const k of [-1, 1]) p.put('host_stakes', k * 5.4, 11.4, { yaw: k * 0.5, slack: 2, steep: 3, road: true });
  captain(s, -3.4 * side, -6, 0); squad(s, 'bar', 3.4, 6.2, ['foot', 'foot'], 0); /* Out of earshot of the captain: whoever takes him on takes him on alone. */ squad(s, 'back', 5 * side, -17.5, ['shot'], 0); squad(s, 'tents', -9 * side, -20.5, ['foot', 'shot'], 1); squad(s, 'road', 0, 20, ['foot', 'hound'], 2, { route: [p.spot(-1.6, 17), p.spot(-1.6, 34)] });
  s.yards.push({ x: at.x, z: at.z, r: 9, grade: 0.45 }); for (const b of p.boxes) s.clears.push({ x: b.x, z: b.z, r: hypot(b.hx, b.hz) + 2 }); s.clears.push({ ...p.spot(-7 * side, -8), r: 9 }, { ...p.spot(8 * side, -8), r: 9 }); fell(p, 16, 34, 7, s.clears); if (rng() < 0.5) burntFarm(s, 27, 42);
}

// ── A fort ──────────────────────────────────────────────────────────────────────
function fort(s: Sheet): void {
  const { p, def, rng } = s, R = Math.max(27, Math.min(42, def.r)), flip = rng() < 0.5 ? -1 : 1, line = cornersOf(p, R), gates = wallRound(p, TIMBER, line); s.gates.push(...gates); p.yard = line;
  const g = gates[0]!, gx = (g.x - def.x) * cos(def.yaw) - (g.z - def.z) * sin(def.yaw), gz = (g.x - def.x) * sin(def.yaw) + (g.z - def.z) * cos(def.yaw);
  p.lane([gx, gz + 16], [0, -R * 0.3], 2.8); p.lane([-R * 0.6, 0], [R * 0.6, 0], 1.7);
  hearth(s, 0.4, -R * 0.34); p.put('host_pavilion', 0, -R * 0.62, { slack: 5, steep: 3.4 });
  // Rows on one side, work on the other.
  tents(s, [-6.4 * flip, -12.4 * flip, -18 * flip], [R * 0.36, R * 0.16, -R * 0.2], flip * (Math.PI / 2)); tents(s, [6.6 * flip], [-R * 0.36], -flip * (Math.PI / 2));
  p.put('host_forge', 10.6 * flip, R * 0.2, { yaw: -flip * (Math.PI / 2), slack: 5, steep: 2.8 }); p.put('host_slag', 16.4 * flip, R * 0.34, { slack: 4 }); p.put('host_dump', 8.6 * flip, -R * 0.12, { yaw: -flip * 1.5 }); p.put('host_dump', 14 * flip, -R * 0.2, { yaw: 0.2 }); p.put('host_engine', 14.6 * flip, -R * 0.42, { yaw: flip * 0.4, slack: 5, steep: 3 }); p.put('host_wagon', 6 * flip, R * 0.5, { yaw: 0.15 }); p.put('host_rack', -3.9 * flip, -R * 0.1, { yaw: flip * 1.5, slack: 2 }); p.put('host_rack', -3.9 * flip, R * 0.26, { yaw: flip * 1.5, slack: 2 });
  p.put('host_beacon', -R * 0.42 * flip, -R * 0.56, { slack: 7, steep: 4 }); cages(s, [[9 * flip, -R * 0.62], [12.6 * flip, -R * 0.66], [-7 * flip, -R * 0.66]]);
  clutter(s, ['host_tent', 'host_pots', 'log_pile', 'crates', 'barrels', 'host_rack', 'host_wagon'], 9, R, 7.5); approach(s, gx, gz, 30, 12);
  // Outside: what one is meant to see first.
  for (const k of [-1, 1]) { p.put('host_banner', gx + k * 5.8, gz + 2.4, { slack: 1.5, steep: 4, road: true, out: true }); p.put('host_stakes', gx + k * 9, gz + 6.5, { yaw: k * 0.35, slack: 3, steep: 3, road: true, out: true }); p.put('host_stakes', gx + k * 15, gz + 3.5, { yaw: k * 0.55, slack: 3, steep: 3, road: true, out: true }); }
  p.put('host_scaffold', gx - 8.6 * flip, gz + 12, { yaw: 0.25 * flip, slack: 4, out: true }); p.put('host_board', gx + 4.4 * flip, gz + 9.6, { yaw: -0.4 * flip, steep: 3, out: true });
  captain(s, 2.2, -R * 0.46); squad(s, 'guard', -2.6, -R * 0.44, ['foot'], 0, { roam: 1 }); squad(s, 'gate', gx + 3.6, gz + 5.6, ['foot', 'foot'], 0, { roam: 1.4, out: true }); squad(s, 'inside', gx - 3.4, gz - 6.5, ['foot', 'shot'], 0); squad(s, 'rows', -9.4 * flip, R * 0.26, ['foot', 'shot'], 0); squad(s, 'forge', 6.8 * flip, R * 0.24, ['heavy'], 0); squad(s, 'stores', 11 * flip, -R * 0.04, ['shot', 'fire'], 0); squad(s, 'cages', 10.6 * flip, -R * 0.52, ['foot', 'hound'], 1); squad(s, 'corner', -R * 0.46 * flip, -R * 0.34, ['fire', 'foot'], 1);
  squad(s, 'round', 0, 0, ['foot', 'hound'], 2, { route: [p.spot(gx, gz - 8), p.spot(0, -R * 0.1), p.spot(-R * 0.4 * flip, 0)] }); squad(s, 'outside', gx + 12, gz + 13, ['foot', 'shot'], 2, { roam: 5, out: true }); squad(s, 'heavy', -4.6 * flip, -R * 0.2, ['heavy'], 3); squad(s, 'late', 17 * flip, 1, ['foot', 'fire'], 3);
  s.yards.push({ x: def.x, z: def.z, r: R * 0.72, grade: 0.46 }, { ...p.spot(gx, gz + 6), r: 8, grade: 0.44 }); tread(s, line, R); fell(p, R * 1.1, R * 2.1, 16, s.clears); burntFarm(s, R * 1.4, R * 2); if (rng() < 0.5) burntFarm(s, R * 1.45, R * 2.1);
}

// ── What is left of it, and who has it now ──────────────────────────────────────
/** What each thing becomes: [what, how often], else what comes after; null is gone. */
const AFTER: Readonly<Partial<Record<StructureKind, readonly [StructureKind | null, number, StructureKind | null]>>> = {
  host_palisade: ['host_palisade', 0.55, 'host_palisade_burnt'], host_gate: ['host_gate_burnt', 1, null], host_tower: ['host_tower', 0.4, 'host_tower_burnt'], host_beacon: ['host_beacon_cold', 1, null], host_tent: ['host_tent_burnt', 0.62, 'free_shelter'], host_pavilion: ['free_shelter', 1, null], host_banner: ['free_banner', 0.75, null],
  host_hearth: ['host_hearth_out', 1, null], host_cage: ['host_cage_open', 1, null], host_scaffold: [null, 1, null], host_engine: ['host_engine_burnt', 1, null], host_stakes: ['host_stakes', 0.45, null], host_dump: ['host_dump', 0.4, 'crates'], host_board: ['host_board', 0.2, null], host_rack: ['weapon_rack', 0.6, null], host_tollbar: [null, 1, null],
  host_wall: ['host_wall', 0.6, 'host_wall_broken'], host_gatehouse: ['host_gatehouse_free', 1, null], host_bastion: ['host_bastion_cold', 1, null], host_kiln: ['host_kiln_cold', 1, null], host_hall: ['host_hall_burnt', 1, null], host_barracks: ['host_barracks', 0.5, 'ruin_house'],
};
/** Just taken back: nobody has had time to mend it. */
const PATCHED: Readonly<Partial<Record<StructureKind, readonly [StructureKind, number]>>> = { host_palisade: ['host_palisade_burnt', 0.24], host_tower: ['host_tower_burnt', 0.35], host_tent: ['host_tent_burnt', 0.5], host_wall: ['host_wall_broken', 0.2], host_engine: ['host_engine_burnt', 0.7] };
const FOLK = ['folk_farmer', 'folk_miner', 'folk_warden', 'folk_trapper', 'folk_huntress', 'folk_farmwife', 'folk_smith'] as const;

const PLANS: Readonly<Partial<Record<HoldKind, (s: Sheet) => void>>> = { watch, camp, toll, fort, works, stronghold, kiln: theKiln };
export const LAID_OUT: readonly HoldKind[] = ['watch', 'camp', 'toll', 'works', 'fort', 'stronghold', 'kiln'];

const kept = new Map<string, HostLayout>();
/** Forget everything: another land has been put in place. */
export const forgetLayouts = (): void => kept.clear();
export function holdLayout(place: HoldPlace, owner: 'host' | 'free', strength: number): HostLayout {
  const key = `${place.id}|${owner}|${strength}|${Math.round(place.x)}|${Math.round(place.z)}`, known = kept.get(key);
  if (known) return known;
  const def: HoldPlace = place.kind === 'toll' || place.kind === 'kiln' ? place : { ...place, yaw: facing(place.x, place.z, place.yaw, place.r) };
  const rng = mulberry32(hashString(`hold:${def.id}`)), s: Sheet = { p: paper(def, rng), def, rng, clears: [], yards: [], spawns: [], things: [], gates: [], prisoners: [], hands: [] };
  (PLANS[def.kind] ?? stronghold)(s);
  // Nothing after this line may touch `rng`: the place is the same whoever has it.
  const luck = mulberry32(hashString(`after:${def.id}`)), free = owner === 'free', structures: Structure[] = [];
  for (const q of orderly(s)) {
    const l = luck();
    if (free) { const a = AFTER[q.kind]; const to = a ? (l < a[1] ? a[0] : a[2]) : q.kind; if (to) structures.push(to === q.kind ? (q.kind === 'host_wall' && q.seed % 8 === 0 ? { ...q, seed: q.seed + 3 } : q) : { ...q, kind: to, s: to === 'host_gatehouse_free' || to === 'host_bastion_cold' ? q.s : 1 }); }
    else { const a = strength < 1 ? PATCHED[q.kind] : undefined; structures.push(a && l < a[1] ? { ...q, kind: a[0], s: 1 } : q); }
  }
  const people: HostPerson[] = [], look = (): string => FOLK[Math.floor(luck() * FOLK.length)]!, fire = s.things.find((t) => t.kind === 'fire') ?? { x: def.x, z: def.z, yaw: def.yaw };
  if (free) {
    const n = def.kind === 'watch' ? 2 : def.kind === 'fort' ? 5 : def.kind === 'stronghold' ? 8 : 3;
    // The locals sit where there is room: not under a burnt tower, not in the gateway.
    const room = (t: number): number => { const x = fire.x + sin(t) * 3, z = fire.z + cos(t) * 3; let k = depthAt(x, z) > 0.3 ? 0 : Math.min(6, contRoadDistance(x, z) + 1.5); for (const q of structures) { const f = FOOTPRINTS[q.kind]; if (f.k === 'none' || q.kind === 'host_hearth_out') continue; k = Math.min(k, hypot(q.x - x, q.z - z) - (f.k === 'circle' ? f.r : Math.max(f.hx, f.hz))); } return k; };
    const turn = [0.8, -0.8, 1.9, -1.9, 0, 2.7, -2.7, 3.14].map((t) => def.yaw + t).reduce((best, t) => (room(t) > room(best) + 0.4 ? t : best)), cx = fire.x + sin(turn) * 3, cz = fire.z + cos(turn) * 3;
    structures.push({ kind: 'campfire', x: cx, z: cz, yaw: 0, s: 1, seed: 7 });
    for (let i = 0; i < n; i++) { const a = turn + (i - (n - 1) / 2) * 0.75, x = cx + sin(a) * 2.7, z = cz + cos(a) * 2.7; if (depthAt(x, z) < 0.5) people.push({ key: `folk.${i}`, kind: i === 0 ? 'local' : 'armed', look: i === 0 ? 'folk_corporal' : look(), x, z, yaw: a + Math.PI }); }
    if ((def.kind === 'fort' || def.kind === 'camp' || def.kind === 'stronghold') && luck() < 0.6) people.push({ key: 'peddler', kind: 'merchant', look: 'folk_peddler', x: fire.x - sin(def.yaw) * 4, z: fire.z - cos(def.yaw) * 4, yaw: def.yaw });
  } else {
    s.prisoners.forEach((q, i) => people.push({ key: `caged.${i}`, kind: 'prisoner', look: look(), x: q.x, z: q.z, yaw: def.yaw + i }));
    s.hands.forEach((q, i) => people.push({ key: `hand.${i}`, kind: 'worker', look: look(), x: q.x, z: q.z, yaw: luck() * 6 }));
  }
  const g = s.gates[0], out: HostLayout = {
    structures, scatterCleared: s.clears, yards: s.yards, gates: s.gates, people, things: free ? [] : s.things, spawns: free ? [] : s.spawns.filter((q) => q.from <= strength).map(({ from: _, ...q }) => q),
    door: g ? { x: g.x + sin(g.yaw) * 6, z: g.z + cos(g.yaw) * 6 } : s.p.stand(0, def.r * 0.9, 9) ?? { x: def.x, z: def.z },
  };
  if (kept.size > 90) kept.delete(kept.keys().next().value!);
  kept.set(key, out);
  return out;
}
/** What nobody has nailed down in a hold: it steps out of the road and out of what it was thrown against (sense/tidy.ts). Walls, towers, gates and halls stay. */
const LOOSE = /^(felled|haystack|log_pile|crates|barrels|host_(pots|dump|wagon|rack|tent|stakes|pavilion|scaffold|slag|crane|cage|kiln|barracks|forge|pit)|bone_pile|gravestone|cart|rubble|ore_cart|pelt_rack|fish_rack|weapon_rack|barricade|scaffold|burnt_house|burnt_barn|fence|scarecrow)$/;
function orderly(s: Sheet): Structure[] {
  const feet = [...s.spawns, ...s.things, ...s.prisoners, ...s.hands];
  return tidy(s.p.out, { others: [], road: contRoadDistance, stays: (q) => !LOOSE.test(q.kind), room: (q) => depthAt(q.x, q.z) < 0.4 && !feet.some((f) => Math.abs(f.x - q.x) < 9 && Math.abs(f.z - q.z) < 9 && covers(q, f.x, f.z, 0.6)) && !s.p.lanes.some((l) => beyondBox(l, q.x, q.z) < 0.4),
    // Somebody sits in the cages, so they stay with him.
    bears: (q) => !isLevel(q.kind) || q.kind === 'host_cage' || levelSeat(q, contHeight).fall <= 0.75 });
}
/** Wood, or no wood: decides whether there is anything to cut. */
export const wooded = (x: number, z: number): boolean => WOODED.has(biomeAt(x, z));
