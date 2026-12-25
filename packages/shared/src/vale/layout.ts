import { cos, hypot, sin, sq } from '../exact.ts';
import { GROWTH } from '../continent/growth.ts';
import { FOOTPRINTS, structureColliders, type HomeScatterKind, type ScatterKind, type ScatterProp, type Structure } from '../frontier/layout.ts';
import { mulberry32 } from '../rng.ts';
import type { Collider } from '../world.ts';
import { VALE_OPEN, VALE_PLANTED, VALE_STRUCTURES } from './built.ts';
import { valeGround, type ValeGround } from './ground.ts';
import { valeLand, valeSlope } from './relief.ts';
import { valeDecks } from './decks.ts';
import { besideSmall, hasYielded, inToft, valeSmall, valeVillages } from './dress.ts';
import { clearOf, lonePieces, reachOf } from '../sense/clear.ts';
import { roomColliders, roomOf } from './rooms.ts';
import { CROWN, openViews } from './views.ts';
import { brookAt } from './brook.ts';
import { AREAS, DEEP, LAKE, QUARRY, VALE_BOUNDS, VALE_ROADS, galleryDistance, keepDistance, lakeAt, quarryDistance, townDistance, valeRoadDistance, type AreaId } from './terrain.ts';

/** What grows in Briarvale between the things people have put there (built.ts), and what one bumps into. */
export { HUSBANDS, LIME, VALE_STRUCTURES } from './built.ts';
export { MAGE_STAIR, OAK_STAIR, RED_STAIR, STAIR, valeDecks } from './decks.ts';
export { MAGE, onFloor, roomOf, within, type Room } from './rooms.ts';

// ── Trees and rocks ─────────────────────────────────────────────────────────────

/** Girth and height at scale 1: exactly what the models are built to. The first row is what grows under the others. */
const BASE: Readonly<Record<HomeScatterKind, { r: number; h: number }>> = {
  tree: { r: 0.55, h: 5.5 }, pine: { r: 0.5, h: 6.5 }, deadtree: { r: 0.45, h: 4 }, boulder: { r: 1.2, h: 2.2 }, obsidian: { r: 0.9, h: 3 },
  oak: { r: 1.3, h: 26 }, beech: { r: 0.9, h: 29 }, fir: { r: 0.8, h: 32 }, snag: { r: 0.75, h: 18 }, birch: { r: 0.45, h: 19 }, willow: { r: 1.1, h: 16 }, webtree: { r: 0.8, h: 28 },
};
/** The rest came from the continent, one seed at a time. */
const girth = (k: ScatterKind): { r: number; h: number } => (k in BASE ? BASE[k as HomeScatterKind] : GROWTH[k as keyof typeof GROWTH]);
const YOUNG: ReadonlySet<ScatterKind> = new Set(['tree', 'pine', 'deadtree', 'boulder', 'stump', 'log', 'tor', 'menhir']);
/** Leaves from the shoulder up. */
const HANGING: ReadonlySet<ScatterKind> = new Set(['rowan', 'willow', 'spruce', 'larch', 'birch']);
/** Rock and dead wood: what lies about, and can be walked round. */
const LOW: ReadonlySet<ScatterKind> = new Set(['boulder', 'stump', 'log', 'tor', 'menhir']);
type Mix = readonly (readonly [ScatterKind, number])[];
/** What grows where, as odds that add up to one. */
const MIXES: Readonly<Record<'web' | 'grave' | 'blight' | 'shore' | 'stone' | 'forest' | 'pine' | 'heath' | 'farm' | 'meadow', Mix>> = {
  forest: [['beech', 0.37], ['oak', 0.23], ['chestnut', 0.11], ['mossoak', 0.09], ['birch', 0.08], ['tree', 0.04], ['log', 0.03], ['stump', 0.02], ['boulder', 0.03]],
  pine: [['fir', 0.46], ['spruce', 0.19], ['larch', 0.12], ['pine', 0.05], ['birch', 0.04], ['snag', 0.03], ['stump', 0.02], ['log', 0.025], ['tor', 0.005], ['boulder', 0.06]],
  heath: [['boulder', 0.2], ['tor', 0.05], ['menhir', 0.04], ['fir', 0.2], ['rowan', 0.2], ['birch', 0.18], ['snag', 0.08], ['pine', 0.05]], web: [['webtree', 0.62], ['fir', 0.12], ['snag', 0.14], ['deadtree', 0.03], ['log', 0.05], ['stump', 0.04]],
  grave: [['snag', 0.46], ['deadtree', 0.2], ['tor', 0.04], ['menhir', 0.06], ['stump', 0.06], ['boulder', 0.18]], blight: [['snag', 0.42], ['burnttree', 0.22], ['deadtree', 0.18], ['tor', 0.04], ['boulder', 0.14]], shore: [['willow', 0.48], ['birch', 0.22], ['log', 0.1], ['boulder', 0.2]],
  stone: [['boulder', 0.92], ['tor', 0.08]], farm: [['poplar', 0.55], ['oak', 0.25], ['fieldelm', 0.2]], meadow: [['oak', 0.2], ['fieldelm', 0.18], ['chestnut', 0.16], ['poplar', 0.12], ['beech', 0.08], ['birch', 0.12], ['log', 0.03], ['stump', 0.03], ['boulder', 0.08]],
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

/** Round these nothing large grows up to the wall: light has to fall in at a window. */
const HOMELY: ReadonlySet<string> = new Set(['cottage', 'longhouse', 'storehouse', 'barn', 'windmill', 'lodge', 'stables', 'warehouse', 'watch_house', 'harbour_house', 'chapel', 'stilt_house', 'garden', 'burnt_house', 'burnt_barn', 'host_tent', 'host_pavilion', 'host_hall', 'host_beacon', 'host_tower', 'worksite', 'crane', 'broken_tower', 'round_tower', 'watchtower']);
/** 0 in a thicket, 1 in a hall: every sixty paces the wood opens, and closes again. Nothing in a wood is evenly spread but a plantation. */
const hallAt = (x: number, z: number): number => { const a = sin(x * 0.052 + 1.9 * sin(z * 0.031 + 0.4)) * cos(z * 0.049 - 1.6 * sin(x * 0.027 - 1.1)), b = sin(x * 0.021 - z * 0.017 + 2.6); const v = Math.max(0, Math.min(1, (a * 0.72 + b * 0.42 + 0.12) / 0.62)); return v * v * (3 - 2 * v); };
let scattered: ScatterProp[] | null = null;
/** Trees at most. */
const MOST = 3400;
export function valeScatter(): readonly ScatterProp[] {
  if (!scattered) for (const job = scatterSteps(); !job.next().done;);
  return scattered!;
}
/** The same in small pieces: ninety thousand throws take a second and more, and the browser throws them while somebody is typing his password. */
export function* scatterSteps(): Generator<void, void, void> {
  if (scattered) return;
  const r = mulberry32(77031), out: ScatterProp[] = [], b = VALE_BOUNDS, CELL = 7;
  const near = new Map<number, ScatterProp[]>(), key = (x: number, z: number) => Math.floor((x + 400) / CELL) * 1000 + Math.floor((z + 400) / CELL);
  // Old trees keep their distance from each other; young ones stand wherever two bodies still pass between.
  const crowded = (x: number, z: number, young: boolean, wide: number) => { for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) if (near.get(key(x + i * CELL, z + k * CELL))?.some((o) => sq(o.x - x) + sq(o.z - z) < sq(young || YOUNG.has(o.kind) ? 4.5 : wide))) return true; return false; };
  // What somebody planted stood there before the wind had its turn: Dilys Cobb's rows, and the Old Oak, which planted itself.
  for (const [i, p] of VALE_PLANTED.entries()) { const base = girth(p.kind); out.push({ kind: p.kind, x: p.x, z: p.z, r: base.r * p.s, h: base.h * p.s, s: p.s, yaw: i * 1.3, seed: 7000 + i }); }
<<<<<<< HEAD
  const solid = VALE_STRUCTURES.map((s) => { const f = FOOTPRINTS[s.kind], q = reachOf(s.kind); return { x: s.x, z: s.z, r: Math.max(((q[1] - q[0]) * 0.45), (q[3] - q[2]) * 0.45, f.k === 'circle' ? f.r : f.k === 'none' ? (s.kind === 'field' ? 5.5 : s.kind === 'dock' ? 5 : 2) : Math.hypot(f.hx, f.hz)) * s.s + (HOMELY.has(s.kind) ? 3.6 : 0) }; });
  const stands = (x: number, z: number, room: number): boolean => { for (const s of solid) { const q = s.r + room, dx = s.x - x, dz = s.z - z; if (dx < q && dx > -q && dz < q && dz > -q && Math.hypot(dx, dz) < q) return true; } return false; };
=======
  const solid = VALE_STRUCTURES.map((s) => { const f = FOOTPRINTS[s.kind], q = reachOf(s.kind); return { x: s.x, z: s.z, r: Math.max(((q[1] - q[0]) * 0.45), (q[3] - q[2]) * 0.45, f.k === 'circle' ? f.r : f.k === 'none' ? (s.kind === 'field' ? 5.5 : s.kind === 'dock' ? 5 : 2) : hypot(f.hx, f.hz)) * s.s + (HOMELY.has(s.kind) ? 3.6 : 0) }; });
>>>>>>> big
  for (let i = 0; i < 90_000 && out.length < MOST; i++) {
    if (i % 600 === 599) yield;
    // Every throw takes the same number of dice, whether something grows there or not: who moves a house changes what grows round it and nothing else.
    const x = b.minX + 3 + r() * (b.maxX - b.minX - 6), z = b.minZ + 3 + r() * (b.maxZ - b.minZ - 6), roll = r(), size = r(), yaw = r() * Math.PI * 2, seed = Math.floor(r() * 1e9);
    let pick = r();
    const way = valeRoadDistance(x, z), lake = lakeAt(x, z);
    if (way < 2.4 || lake < 1.04 || brookAt(x, z).d < 4.6 || quarryDistance(x, z) < QUARRY.rim + 4 || galleryDistance(x, z) < 5 || keepDistance(x, z) < 2 || townDistance(x, z) < 6) continue;
    const g = valeGround(x, z);
    // Woods stand dense, the moor and the meadows in clumps, fields and graves almost bare. A road through a wood keeps a verge.
    const clump = 0.5 + 0.5 * sin(x * 0.047 + 2.2) * cos(z * 0.043 - 0.7), hall = hallAt(x, z);
    const density = Math.max(0.12 + 0.2 * clump * clump, g.forest, g.pine * 0.95, g.web * 0.92, g.heath * (0.16 + 0.3 * clump * clump)) * (1 - 0.8 * g.farm) * (1 - 0.72 * g.grave) * (1 - 0.6 * g.blight) * (1 - 0.7 * g.stone) * (0.12 + 0.88 * Math.min(1, Math.max(0, way - 3) / 9)) * (1 - 0.88 * hall);
    if (roll > density) continue;
    const mix = MIXES[countryAt(g, lake)];
    let kind = mix[mix.length - 1]![0];
    for (const [k, odds] of mix) { if (pick < odds) { kind = k; break; } pick -= odds; }
    // Young trees carry their leaves where the camera flies. They only grow where nobody fights: on slopes, and along the edge of the world.
    const steep = valeSlope(x, z);
    if ((kind === 'tree' || kind === 'pine') && steep < 0.55 && Math.min(x - b.minX, b.maxX - x, z - b.minZ, b.maxZ - z) > 30) continue;
    // A castle has the sky behind it, not a wood.
    if (z < -284 && Math.abs(x + 36) < 78 && !LOW.has(kind) && kind !== 'snag' && kind !== 'deadtree') continue;
    // Nor does anything whose branches begin at a rider's height hang over a road: the lens would sit in it.
    if (way < 6.5 && HANGING.has(kind)) continue;
<<<<<<< HEAD
    if (crowded(x, z, YOUNG.has(kind), 6.2 + 6.4 * hall) || VALE_OPEN.some((c) => Math.hypot(c.x - x, c.z - z) < c.r) || stands(x, z, girth(kind).r + 1.2) || steep > (LOW.has(kind) ? 0.62 : 1)) continue;
=======
    if (crowded(x, z, YOUNG.has(kind), 6.2 + 6.4 * hall) || inToft(x, z) || besideSmall(x, z, 0.9) || VALE_OPEN.some((c) => hypot(c.x - x, c.z - z) < c.r) || solid.some((s) => hypot(s.x - x, s.z - z) < s.r + girth(kind).r + 1.2) || steep > (LOW.has(kind) ? 0.62 : 1)) continue;
>>>>>>> big
    const s = kind === 'tor' || kind === 'log' || kind === 'stump' ? 0.55 + size * 0.4 : YOUNG.has(kind) ? 0.8 + size * 0.5 : 0.92 + size * 0.36, base = girth(kind);
    const p: ScatterProp = { kind, x, z, r: base.r * s, h: base.h * s, s, yaw, seed };
    if (!clearOf(kind, s, way)) continue;
    out.push(p);
    const cell = near.get(key(x, z)); if (cell) cell.push(p); else near.set(key(x, z), [p]);
  }
  // Whose crown would grow through a roof or a tower does not stand there.
  const high = VALE_STRUCTURES.flatMap((s) => { const f = FOOTPRINTS[s.kind], q = reachOf(s.kind); return (f.k === 'none' ? 0 : f.h * (f.k === 'circle' ? s.s : 1)) < 4 || /cliff|cut_face|(?<!castle_|stone_)wall|fence/.test(s.kind) ? [] : [{ x: s.x, z: s.z, r: Math.min(q[1] - q[0], q[3] - q[2]) * 0.5 * s.s + 1.8 }]; });
<<<<<<< HEAD
  yield;
  const clear = out.filter((p, i) => i < VALE_PLANTED.length || !high.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < s.r + (CROWN[p.kind]?.[0] ?? 0) * p.h * 1.35));
  yield;
  const open = openViews(clear, VALE_PLANTED.length);
  // Somebody may have been in a hurry and done all of it in the meantime: the trees are the same, but there is one list of them.
  scattered ??= open;
=======
  // Fruit trees in the crofts have been planted by somebody, wherever the wind had its turn.
  return scattered = [...openViews(out.filter((p, i) => i < VALE_PLANTED.length || !high.some((s) => hypot(s.x - p.x, s.z - p.z) < s.r + (CROWN[p.kind]?.[0] ?? 0) * p.h * 1.35)), VALE_PLANTED.length), ...valeVillages().flatMap((v) => v.town.trees)];
>>>>>>> big
}

/**
 * Too deep to wade: circles inside the lake's outline. Low, so arrows and spells cross the water. Round the docks they are
 * small and close together and begin a hand's breadth from the boards: one walks out over deep water, but not off into it.
 */
function deepWater(): Collider[] {
  const out: Collider[] = [], away = (x: number, z: number): number => valeDecks().reduce((m, d) => Math.min(m, d.away(x, z)), 99);
  const sink = (x: number, z: number, sizes: readonly number[], room: number): void => {
    // A circle stays inside the deep part when its whole rim does.
    for (const r of sizes) {
      if (r + 0.3 > room || ![0, 1, 2, 3, 4, 5, 6, 7].every((k) => lakeAt(x + sin(k * 0.785) * r, z + cos(k * 0.785) * r) < DEEP)) continue;
      out.push({ k: 'circle', x, z, r, h: 0.2, tag: 'deepwater' });
      return;
    }
  };
  for (let x = LAKE.x - LAKE.rx - 8; x <= LAKE.x + LAKE.rx + 8; x += 6) for (let z = LAKE.z - LAKE.rz - 8; z <= LAKE.z + LAKE.rz + 8; z += 6) {
    const room = away(x, z); sink(x, z, [7, 5, 3.4], room);
    if (room < 12) for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { const px = x - 2.4 + i * 1.2, pz = z - 2.4 + k * 1.2; sink(px, pz, [1.6, 1, 0.6], away(px, pz)); }
  }
  return out;
}

let standing: Structure[] | null = null;
/** Everything that was laid out and whatever has grown round the houses since (dress.ts), less the pieces of walls and fences that would have to climb a bank, because nobody builds them there; and less whatever is left of a row when it is a single piece, which fences nothing. */
export const valeStanding = (): readonly Structure[] => {
  if (standing) return standing;
  const list = VALE_STRUCTURES.filter((s) => {
    if (hasYielded(s)) return false;
    const f = FOOTPRINTS[s.kind]; if (f.k !== 'box' || !/wall|fence|hedge/.test(s.kind) || s.kind === 'castle_wall') return true;
    const hx = f.hx * s.s, dx = cos(s.yaw) * hx, dz = sin(s.yaw) * hx;
    return Math.abs(valeLand(s.x + dx, s.z - dz) - valeLand(s.x - dx, s.z + dz)) < hx * 0.96;
  }), alone = new Set(lonePieces(list));
  return standing = [...list.filter((s) => !alone.has(s)), ...valeSmall()];
};

let colliders: Collider[] | null = null;
export const valeColliders = (): Collider[] => (colliders ??= [
  ...valeScatter().map((p): Collider => ({ k: 'circle', x: p.x, z: p.z, r: p.r, h: p.h, tag: p.kind })), ...structureColliders(valeStanding().filter((s) => !roomOf(s))), ...VALE_STRUCTURES.flatMap((s) => { const r = roomOf(s); return r ? roomColliders(s, r) : []; }), ...deepWater(),
]);

/** Middle of an area, for whoever wants to put something there. */
export const centreOf = (id: AreaId): { x: number; z: number } => ({ x: AREAS[id].x, z: AREAS[id].z });
export const VALE_ROAD_ENDS = VALE_ROADS.map((r) => r.points.at(-1)!);
