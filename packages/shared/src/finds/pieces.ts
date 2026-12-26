import { atan2, cos, hypot, sin, sq } from '../exact.ts';
import { CELL_M, type RegionId } from '../continent/api.ts';
import { contHeight, contRoadDistance, waterAt } from '../continent/index.ts';
import type { Structure, StructureKind } from '../frontier/layout.ts';
import { dry } from '../realm/ground.ts';
import { sizeOf } from '../realm/boxes.ts';
import { leanAt } from '../sense/lean.ts';
import { STANDS } from '../sense/stand.ts';
import { plateOf } from '../sense/tidy.ts';
import { findsIn, luckOf } from './defs.ts';
import { FIND_KINDS } from './kinds.ts';
import type { FindDef, FindKindId } from './types.ts';

/** What stands at a find, and where one stands to use it. Turned by the find's own front, varied by its own luck, dressed by country. */

/** [kind, metres right, metres forward, turn, size, which of its looks]. */
type Piece = readonly [kind: StructureKind, x: number, z: number, yaw?: number, s?: number, look?: number];
type Rng = () => number;
/** What people there build with, and what lies about. */
type Dress = 'green' | 'wet' | 'wood' | 'salt' | 'gold' | 'high' | 'jungle' | 'sand' | 'snow' | 'gloom' | 'ash';
const DRESS: Readonly<Record<RegionId, Dress>> = { hollowdown: 'green', sallowfen: 'wet', elderwood: 'wood', skerrow: 'salt', dawnreach: 'green', highmarch: 'high', amberveldt: 'gold', jadewater: 'jungle', sunscar: 'sand', frostmere: 'snow', gloamwood: 'gloom', palewaste: 'snow', cinderlands: 'ash', stormcrown: 'high', wyrmspine: 'ash', riven: 'ash' };
const DRESSES: readonly Dress[] = ['green', 'wet', 'wood', 'salt', 'gold', 'high', 'jungle', 'sand', 'snow', 'gloom', 'ash'];
export const dressOf = (region: RegionId): number => DRESSES.indexOf(DRESS[region]);

/** A roof for somebody who lives alone, as it is made there. */
const HUT: Readonly<Record<Dress, readonly Piece[]>> = {
  green: [['tent', -3.6, -2.6, 1], ['log_pile', 3.4, -2.4, 0.4]], wet: [['stilt_hut', -4, -3.4, 0.6], ['net_rack', 3.6, -1.8, -0.4]], wood: [['root_house', -4.6, -4, 0.7], ['glow_post', 2.8, -1.6]], salt: [['rowboat', -3.8, -2, 1.2], ['fish_rack', 3.4, -2.4, -0.3]],
  gold: [['yurt', -4.6, -3.8, 0.8], ['spirit_poles', 3, -1.4]], high: [['hide_hut', -4.2, -3.4, 0.8], ['carved_post', 3, -2.2]], jungle: [['reed_hut', -4.4, -3.4, 0.8], ['crates', 3, -2]], sand: [['awning', -2.6, -2.2, 0.5], ['cistern', 3.4, -2.4]], snow: [['hide_hut', -4.2, -3.2, 0.8], ['pelt_rack', 3.4, -1.8, -0.5]],
  gloom: [['bandit_tent', -4, -3, 0.8], ['lamp_post', 2.8, -1.4]], ash: [['bandit_tent', -4, -3, 0.8], ['barrels', 3, -2]],
};
const near = (r: Rng, a: number, d: number): [number, number] => { const t = a + (r() - 0.5) * 0.9, k = d * (0.85 + r() * 0.4); return [sin(t) * k, cos(t) * k]; };
const pick = <T>(r: Rng, l: readonly T[]): T => l[Math.floor(r() * l.length)]!;

type Build = (r: Rng, d: Dress, f: FindDef) => readonly Piece[];
const cooking: Piece = ['campfire', 0, 0];
const BUILD: Readonly<Record<FindKindId, Build>> = {
  wagon: (r) => [['f_wagon', 0, 0, 0.3 + r() * 0.5], ['f_pennant', -2.6, 1.4], ['f_spill', 2.4, 1.2, r() * 6], ...(r() < 0.6 ? [['crates', 2.8, -2.2, r() * 6] as Piece] : []), ...(r() < 0.5 ? [['barrels', -2.6, -2.6] as Piece] : [])],
  wreck: (r) => [['f_ribs', 0, 0, r() * 6], ['f_spill', 2.6, 2.4, r() * 6], ...(r() < 0.6 ? [['barrels', -3.2, 2] as Piece] : [['crates', 3.4, -1.4] as Piece]), ['f_pennant', -2.8, -2.6]],
  courier: (r) => [['f_cloak', 0, 0, r() * 6], pick(r, [['f_page', 1.6, -1.2, 0.4], ['rubble', -2, -1.4, r() * 6], ['log_pile', -2.2, -1.6, r() * 6]] as const)],
  hollow: (r) => [['f_strongbox', 0, 0, r() * 6], ...(r() < 0.5 ? [['bone_pile', 1.8, -1, r() * 6] as Piece] : [['rubble', 2.2, -1.2, r() * 6] as Piece]), ...(r() < 0.5 ? [['log_pile', -2.2, -1.4, r() * 6] as Piece] : [['f_cairn', -2.4, -1.6, r() * 6, 0.8] as Piece])],
  cellar: (r) => [['ruin_house', -1.6, -5.4, 0.1 + r() * 0.4], ['f_trapdoor', 0, 0, r() * 0.6], ['fence', 5.6, 1.5, 1.4], ['fence', 5.2, -2.8, 1.7], ...(r() < 0.5 ? [['scarecrow', 4, 5] as Piece] : [['haystack', -5.4, 2.6] as Piece]), ['rubble', 3.4, -4.4, r() * 6]],
  cache: (r) => [['f_dugout', 0, 0, r() * 6], ['f_pennant', -1.3, -0.7]],
  perch: (r) => [['f_cairn', -1.4, -0.9, r() * 6], ['f_lookout', 0.4, 0, 0], ['f_pennant', -1.6, 0.8]],
  raft: () => [['f_raft', 0, 0, 0]],
  bones: (r) => [['f_bones', 0, 0, r() * 6]],
  page: () => [['f_page', 0, 0, 0]],
  stone: (r, d) => [['f_carved', 0, 0, 0, 0.9 + r() * 0.25, DRESSES.indexOf(d)], ...(r() < 0.4 ? [['f_cairn', 2, -1, r() * 6, 0.6] as Piece] : [])],
  grave: (r, d) => [['f_grave', 0, 0, 0, 1, DRESSES.indexOf(d)], ...(r() < 0.5 ? [['flower_bed', 0, 1.1, 0, 0.6] as Piece] : [])],
  chart: (r) => [['f_bottle', 0, 0, r() * 6]],
  notice: () => [['f_notice', 0, 0, 0]],
  shrine: (r, d) => [['f_shrine', 0, 0, 0, 1, DRESSES.indexOf(d)], ...(d === 'snow' || d === 'ash' || d === 'sand' ? [['f_cairn', 1.9, -0.6, r() * 6, 0.7] as Piece] : [['flower_bed', -1.5, 0.5, 0.3, 0.8] as Piece, ['flower_bed', 1.5, 0.6, -0.3, 0.8] as Piece]), ['candle_cluster', 0.9, 0.9, r() * 6]],
  spring: (r) => [['f_basin', 0, 0, r() * 6], ['f_cairn', -2, -1.2, r() * 6, 0.7]],
  ribbons: () => [['f_ribbons', 0, 0, 0]],
  view: (r) => [['f_cairn', 0, 0, r() * 6], ['f_pennant', 0.5, -0.7], ...(r() < 0.5 ? [['bench', -1.8, 1.4, 0.5] as Piece] : [])],
  hermit: (r, d) => [cooking, ...HUT[d], ...(r() < 0.5 ? [['barrels', 2.2, 2.6] as Piece] : [['crates', -2.4, 2.8] as Piece])],
  tinker: (r) => [cooking, ['cart', -3.4, -1.8, 0.9], ['tent', 3.4, -3, -0.8], ['crates', -1.6, -3.2, r() * 6], ['f_pennant', -3.8, 1.2]],
  deserter: (r) => [['campfire', 0, 0], ['tent', -2.8, -2.4, 0.9], ...(r() < 0.5 ? [['log_pile', 2.8, -1.6, 0.4] as Piece] : [['rubble', 2.8, -2, r() * 6] as Piece])],
  dicer: () => [['f_dice', 0, 0, 0], ['lamp_post', -1.8, -1.2], ['barrels', 2, -1.6], ['awning', 0, -0.4, 0]],
  drover: (r) => [['cart', 0, 0, Math.PI / 2 + r() * 0.3], ['crates', 2.8, -1.4, r() * 6], ['f_pennant', -2.4, -1.4]],
  runaway: (r) => [['rubble', -1.6, -1.6, r() * 6, 1.3], ['log_pile', 1.6, -1.6, 0.3], ['f_spill', 1.4, 0.8, r() * 6]],
  // The arm looks out over the drop, so the front is on this side of it.
  rope: (r) => [['f_winch', 0, 0, 0], ['f_pennant', -2.2, 0.2], ...(r() < 0.5 ? [['barrels', 2.4, 0.4] as Piece] : [['crates', 2.5, 0.3, r() * 6] as Piece])],
  idol: (r, d) => [['f_idol', 0, 0, 0, 1, DRESSES.indexOf(d)], ['ember_brazier', -2.4, 0.8, 0, 0.7], ['ember_brazier', 2.4, 0.8, 0, 0.7], ...(r() < 0.5 ? [['rubble', -3, -1.8, r() * 6] as Piece] : [])],
  well: (r) => [['well', 0, 0, r() * 6], ['rubble', 2.8, -1.2, r() * 6], ['f_spill', -2.2, 1.6, r() * 6]],
  riddle: (r, d) => [['f_asking', 0, -0.6, 0, 1, DRESSES.indexOf(d)], ['f_carved', -3.2, 0.4, 0.4, 0.55, DRESSES.indexOf(d)], ['f_carved', 3.2, 0.4, -0.4, 0.6, DRESSES.indexOf(d)], ['candle_cluster', 1, 0.9]],
  bell: (r) => [['f_bell', 0, 0, 0], ['barricade', -3.4, 1.6, 0.5], ['barricade', 3.4, 1.8, -0.4], ['campfire', 1.8, -2.4], ['war_banner', -1.7, -0.9], ...(r() < 0.5 ? [['weapon_rack', -2.6, -2, 0.5] as Piece] : [])],
  snare: () => [['f_snare', 0, 0, 0]],
  quarrel: () => [['f_goat', 0, 0.8, 1.2], ['fence', -3.6, -2, 0.2], ['fence', 0.4, -2.4, 0], ['campfire', 4, -1.6]],
  mired: (r) => [['cart', 0, 0, Math.PI / 2, 1.1], ['crates', -2.6, -1.8, r() * 6], ['barrels', 2.8, -1.8], ['f_pennant', -2.6, 1]],
  hunt: () => [cooking, ['pelt_rack', -3.2, -2, 0.6], ['tent', 3, -2.8, -0.7]],
  // The place itself is all there is to it, but for the one thing one puts one's hand on.
  heart: (_r, d, f) => [[f.text.thing ?? 'f_carved', 0, 0, 0, 1, DRESSES.indexOf(d)]],
  beast: (r) => [['f_bones', ...near(r, 1, 3.4), r() * 6, 0.6], ...(r() < 0.6 ? [['bone_pile', ...near(r, 4, 3.2), r() * 6] as Piece] : [])],
  den: (r) => [['loot_pile', 0, 0, r() * 6], ['bone_pile', ...near(r, 1.4, 3.4), r() * 6], ['bone_pile', ...near(r, 4.4, 3), r() * 6], ['rubble', ...near(r, 3, 4), r() * 6, 1.4]],
  bait: (r) => [['f_strongbox', 0, 0, 0, 1.15], ['cart', -2.6, -1.8, 0.8 + r()], ['f_spill', 2, -0.6, r() * 6], ['f_pennant', -3.6, 1]],
  mound: (r, d) => [['f_mound', 0, -1.6, 0, 1, DRESSES.indexOf(d)], ['f_carved', -3.2, 1.2, 0.3, 0.5, DRESSES.indexOf(d)], ['candle_cluster', 1.4, 1.6], ...(r() < 0.5 ? [['bone_pile', 3.2, 0.8, r() * 6] as Piece] : [])],
  eyrie: () => [['f_nest', 0, 0, 0]],
  captive: (r) => [['cage', 0, -0.4, 0], ['campfire', 3.6, 1.8], ['war_banner', -2.8, -1.6], ['crates', 3.4, -2.2, r() * 6], ['tent', -4.6, 1.8, 1.2]],
  herb: (r, _d, f) => [0, 1, 2, 3].map((i): Piece => ['f_herb', i === 0 ? 0 : sin(i * 2.2 + f.n) * (0.9 + r() * 0.8), i === 0 ? 0 : cos(i * 2.2 + f.n) * (0.9 + r() * 0.8), r() * 6, 0.8 + r() * 0.5, (dressOf(f.region) * 2 + (f.n % 2)) % 6]),
  ore: (r, _d, f) => [['f_ore', 0, 0, r() * 6, 1, (dressOf(f.region) + (f.n % 2) * 3) % 6], ...(r() < 0.6 ? [['f_ore', 1.8, -1, r() * 6, 0.6, (dressOf(f.region) + (f.n % 2) * 3) % 6] as Piece] : [])],
  fishing: () => [['f_rod', 0, 0, 0]],
  bees: () => [['f_hive', 0, 0, 0]],
  fruit: (r, _d, f) => [['f_fruit', 0, 0, r() * 6, 1, dressOf(f.region) % 5], ...(r() < 0.6 ? [['f_fruit', 1.9, -0.9, r() * 6, 0.75, dressOf(f.region) % 5] as Piece] : [])],
};

/** Metres before the middle where the one one talks to stands, or where a hand has to reach. */
const STAND: Readonly<Partial<Record<FindKindId, readonly [x: number, z: number]>>> = { hermit: [0.3, 1.8], tinker: [-0.6, 1.8], deserter: [0.4, 1.7], dicer: [0, -1.1], drover: [-1.8, 1.4], runaway: [0, 0], quarrel: [-1.9, 1], mired: [-1.9, 1.5], hunt: [0.6, 1.8], captive: [0, 1.6], riddle: [0, 1.2] };
/** Others who are there: metres right and forward of the middle. */
export const COMPANY: Readonly<Partial<Record<FindKindId, readonly (readonly [x: number, z: number, look: string])[]>>> = { quarrel: [[1.9, 1.2, 'folk_farmer']], hunt: [[-1.7, 1.4, 'folk_trapper']], captive: [[0, -0.4, 'folk_farmer']] };
/** Turned by the front of the find: from its own metres to those of the land. */
export function outOf(f: Pick<FindDef, 'x' | 'z' | 'yaw'>, x: number, z: number): { x: number; z: number } { const c = cos(f.yaw), s = sin(f.yaw); return { x: f.x + x * c + z * s, z: f.z - x * s + z * c }; }
export const standOf = (f: FindDef): { x: number; z: number } => { const [x, z] = STAND[f.kind] ?? [0, 0]; return outOf(f, x, z); };

/** How far those reach that nobody can bump into: half their width and half their length. */
const REACH: Readonly<Partial<Record<StructureKind, number>>> = { f_spill: 0.9, f_cloak: 0.9, f_trapdoor: 0.8, f_dugout: 1, f_herb: 0.35, f_goat: 0.6, f_bones: 2.2, campfire: 0.7, bone_pile: 0.8, flower_bed: 1, /* a pole, whatever hangs on it */ war_banner: 0.3 };
export interface Seat { y: number; /** Rise per metre along its own x and z. */ lean: number; tilt: number }
/**
 * How it sits on the ground (sense/stand.ts): a cart or somebody's coat is turned with the hill as one piece, so that no side
 * hangs in the air and none is buried. Null: level, and on a base of its own.
 */
/** Half its width and half its length, as it lies there: also for what nobody can bump into. */
export function spanOf(s: Structure): { hx: number; hz: number } { const r = REACH[s.kind], b = r ? { hx: r * s.s, hz: r * s.s } : sizeOf(s.kind, s.s); return { hx: Math.max(0.3, b.hx), hz: Math.max(0.3, b.hz) }; }
export function seatOf(s: Structure): Seat | null {
  if (s.kind === 'f_raft') return { y: (waterAt(s.x, s.z)?.level ?? contHeight(s.x, s.z)) + 0.02, lean: 0, tilt: 0 };
  // The rod leans out over the bank, as far as the bank falls away.
  if (s.kind === 'f_rod') return { y: contHeight(s.x, s.z), lean: 0, tilt: Math.max(-0.6, Math.min(0.1, contHeight(s.x + sin(s.yaw) * 0.8, s.z + cos(s.yaw) * 0.8) - contHeight(s.x, s.z)) / 0.8) };
  // A mound is earth, heaped over whatever the ground does there: it goes along as beds do.
  const how = STANDS[s.kind]; if (how === 'level' || how === 'grown' || s.kind === 'f_mound') return null;
  // Steeper than people would set anything down: finds lie where they fell, and the hills here are what they are.
  const { hx, hz } = spanOf(s), c = cos(s.yaw), n = sin(s.yaw), l = leanAt(s.x, s.z, s.yaw, -hx, hx, -hz, hz, 0.9, contHeight, 0.29);
  // Down until no corner hangs, but not so far that the hill comes over another one.
  let over = -Infinity; for (const [u, v] of [[hx, hz], [-hx, hz], [hx, -hz], [-hx, -hz], [0, 0]] as const) over = Math.max(over, contHeight(s.x + u * c + v * n, s.z - u * n + v * c) - u * l.right - v * l.front);
  return { y: Math.max(l.y, over - LOOSE + 0.03) - 0.02, lean: l.right, tilt: l.front };
}
/** How far its corners are off the ground, or below nought in it. */
function offGround(s: Structure): readonly number[] {
  const seat = seatOf(s);
  if (!seat || s.kind === 'f_raft' || s.kind === 'f_rod') return [0];
  const { hx, hz } = spanOf(s), c = cos(s.yaw), n = sin(s.yaw);
  return [[hx, hz], [-hx, hz], [hx, -hz], [-hx, -hz], [0, 0]].map(([x, z]) => seat.y + seat.lean * x! + seat.tilt * z! - contHeight(s.x + x! * c + z! * n, s.z - x! * n + z! * c));
}
/** The worst of them. */
export const misfitOf = (s: Structure): number => Math.max(...offGround(s).map(Math.abs));
/** More than this, and it hangs in the air for all to see. */
export const LOOSE = 0.36, /** And what may as well stay away does so when there is more air than this under it. */ AIR = 0.24;
/** The ground here takes what the find is about; what else belongs to it stays away where it does not. */
export const sitsWell = (f: FindDef): boolean => f.kind === 'raft' || f.kind === 'fishing' || misfitOf(piecesAt(f)[0]!) <= LOOSE;

const known = new WeakMap<FindDef, readonly Structure[]>(), POLES: ReadonlySet<StructureKind> = new Set(['f_pennant', 'war_banner']);
/** Small things may lie on a slope, but what belongs to a find must not hang over the water or half a storey above it. */
const DROP = 2.2;
export function piecesAt(f: FindDef): readonly Structure[] {
  let list = known.get(f);
  if (list) return list;
  const r = luckOf(f, 'pieces'), h = contHeight(f.x, f.z), wet = f.kind === 'raft' || f.kind === 'fishing';
  list = BUILD[f.kind](r, DRESS[f.region], f).flatMap(([kind, x, z, yaw = 0, s = 1, look], i): Structure[] => {
    const at = outOf(f, x, z), seed = look ?? Math.floor(r() * 1e9);
    if (kind === 'f_raft' || kind === 'rowboat') { const b = afloat({ kind, x: at.x, z: at.z, yaw: f.yaw + yaw, s, seed }, i > 0 ? 14 : 4); return b ? [b] : i > 0 ? [] : [{ kind, x: at.x, z: at.z, yaw: f.yaw + yaw, s, seed }]; }
    // Whoever is told to look for a pole finds one: where the road is in its place, it stands on another side.
    if (i > 0 && POLES.has(kind)) { const d = hypot(x, z), a0 = atan2(x, z); for (const [t, k] of [[0, 1], [0.7, 1], [-0.7, 1], [1.4, 1], [-1.4, 1], [2.2, 1], [-2.2, 1], [3.1, 1], [0.7, 1.6], [-0.7, 1.6], [2.2, 1.6], [-2.2, 1.6]] as const) { const q = outOf(f, sin(a0 + t) * d * k, cos(a0 + t) * d * k); if (dry(q.x, q.z) && contRoadDistance(q.x, q.z) >= 0.8 && Math.abs(contHeight(q.x, q.z) - h) <= DROP) return [{ kind, x: q.x, z: q.z, yaw: f.yaw + yaw, s, seed }]; } }
    if (i > 0 && !wet && (!dry(at.x, at.z) || Math.abs(contHeight(at.x, at.z) - h) > DROP || contRoadDistance(at.x, at.z) < 1.4)) return [];
    const piece: Structure = { kind, x: at.x, z: at.z, yaw: f.yaw + yaw, s, seed };
    return i > 0 && !wet && (misfitOf(piece) > LOOSE || Math.max(...offGround(piece)) > AIR) ? [] : [kind === 'f_bones' ? clearOfRoad(piece) : piece];
  });
  known.set(f, list);
  return list;
}
/** What floats lies in the water with its whole length: turned, or pushed off, until it does. */
function afloat(s: Structure, far: number): Structure | null {
  const p = plateOf(s), hold = (x: number, z: number, yaw: number): boolean => { const c = cos(yaw), n = sin(yaw); return [-1, 0, 1].every((u) => [-1, -0.5, 0, 0.5, 1].every((v) => { const w = waterAt(x + u * p.hx * c + v * p.hz * n, z - u * p.hx * n + v * p.hz * c); return w !== null && w.kind !== 'lava' && w.depth > (u || v ? 0.05 : 0.2); })); };
  for (let d = 0; d <= far; d += 0.8) for (let k = 0; k < Math.max(1, d * 4); k++) { const a = (k / Math.max(1, d * 4)) * Math.PI * 2, x = s.x + sin(a) * d, z = s.z + cos(a) * d; for (const t of [0, 0.8, 1.6, 2.4]) if (hold(x, z, s.yaw + t)) return { ...s, x, z, yaw: s.yaw + t }; }
  return null;
}
/** Long bones lie along a road and not across it, and beside it. */
function clearOfRoad(s: Structure): Structure {
  if (contRoadDistance(s.x, s.z) > 6) return s; const free = (t: Structure): number => { const p = plateOf(t); return Math.min(...[-1, 0, 1].flatMap((u) => [-1, 0, 1].map((v) => contRoadDistance(p.cx + u * p.hx * p.c + v * p.hz * p.n, p.cz - u * p.hx * p.n + v * p.hz * p.c)))); };
  const x = contRoadDistance(s.x + 0.4, s.z) - contRoadDistance(s.x - 0.4, s.z), z = contRoadDistance(s.x, s.z + 0.4) - contRoadDistance(s.x, s.z - 0.4), l = hypot(x, z) || 1;
  return [0, 0.7, 1.4, 2.1].flatMap((d) => Array.from({ length: 12 }, (_, i) => ({ ...s, x: s.x + (x / l) * d, z: s.z + (z / l) * d, yaw: s.yaw + i * 0.5236 }))).reduce((best, t) => (free(best) < 0.6 && free(t) > free(best) ? t : best));
}
/** How far from the middle no tree may stand. */
export const clearingOf = (f: FindDef): number => Math.max(1.6, ...BUILD[f.kind](luckOf(f, 'pieces'), DRESS[f.region], f).map(([kind, x, z, , s = 1]) => { const b = sizeOf(kind, s); return Math.min(9, hypot(x, z) + hypot(b.hx, b.hz) * 0.7 + 0.8); }), FIND_KINDS[f.kind].room > 4 ? 4.5 : 0);

export interface FindCell { structures: readonly Structure[]; clearings: readonly { x: number; z: number; r: number }[] }
const NOTHING: FindCell = { structures: [], clearings: [] }, kept = new Map<number, FindCell>();
/** What finds add to one cell of the land: pieces whose middle lies in it, and circles that reach into it where nothing grows. */
export function findCell(cx: number, cz: number): FindCell {
  const key = (cx + 4096) * 8192 + cz + 4096, old = kept.get(key);
  if (old) return old;
  const structures: Structure[] = [], clearings: { x: number; z: number; r: number }[] = [];
  for (let i = cx - 1; i <= cx + 1; i++) for (let k = cz - 1; k <= cz + 1; k++) for (const f of findsIn(i, k)) {
    for (const s of piecesAt(f)) if (Math.floor(s.x / CELL_M) === cx && Math.floor(s.z / CELL_M) === cz) structures.push(s);
    const r = clearingOf(f), x = Math.max(cx * CELL_M, Math.min((cx + 1) * CELL_M, f.x)), z = Math.max(cz * CELL_M, Math.min((cz + 1) * CELL_M, f.z));
    if (sq(x - f.x) + sq(z - f.z) < sq(r + 4)) clearings.push({ x: f.x, z: f.z, r });
  }
  const out = structures.length || clearings.length ? { structures, clearings } : NOTHING;
  if (kept.size > 4000) kept.clear();
  kept.set(key, out);
  return out;
}
/** Height of what one stands on to use it: finds in the water float. */
export const levelOf = (f: FindDef): number => waterAt(f.x, f.z)?.level ?? contHeight(f.x, f.z);
