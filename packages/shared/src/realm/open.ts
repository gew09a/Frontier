import { cos, hypot, sin, sq } from '../exact.ts';
import { CELL_M, type RegionId } from '../continent/api.ts';
import { contRoadDistance, contSlope, regionAt } from '../continent/index.ts';
import { ENEMIES, type EnemyId } from '../data/enemies.ts';
import { findsNear } from '../finds/defs.ts';
import { FIND_KINDS } from '../finds/kinds.ts';
import { hashString } from '../rng.ts';
import { holdOn } from '../war/defs.ts';
import { afoot } from './aloft.ts';
import { oneOf } from './alone.ts';
import type { Pack } from './author.ts';
import { BOOKS } from './books.ts';
import { levelAt, luck, placeIn, settledIn, wayIn } from './cell.ts';
import { LANE_CLEAR_M, laneDistance } from './lanes.ts';
import { OFF_ROAD_M, baseOf } from './entry.ts';
import { dry, fits, type Spot } from './ground.ts';
import { toHold } from './held.ts';
import { TOWN_QUIET_M, standOff, toRoad } from './quiet.ts';
import { cellOf, planOf, type Place, type RealmSpawn, type RegionPlan } from './plan.ts';

/**
 * Who lives where nobody has put anybody. The packs an author has thought of stand where the dice have thrown them
 * (cell.ts), and between two of them one could run for half a minute. This is the second layer: an even grid over the
 * whole continent, and at every spot of it that has nobody near there is somebody after all, taken from what lives in
 * that country and in the places round about. Beside the roads they are of the sort that lets people pass.
 */

/** Camps of this layer are numbered from here; those of the first count from 100 000 on. */
export const OPEN_CAMPS = 1_200_000_000;
/** Metres between two spots of the grid, and how far each may lie off its place. */
const STEP = 38, SHIFT = 5;
/** Where a spot is no good, it is looked for round about, this far. */
const ASIDE = [0, 7, 7, 7, 12, 12, 12, 12, 16, 16, 16, 16] as const;
/** From others of this layer, and from those who were there before. */
const APART = 19, CLEAR = 21;
/** Metres from the edge of a road: nearer than the first nobody stands, nearer than the second nobody attacks. */
const VERGE = 6, BESIDE = 27;
/** Round people one talks to, waystones, hubs, the dead who wake up, and the ground of the Host. */
const PEACE = 25;
/** So far a place's animals go astray. */
const STRAY = 230;

/** Whoever eats grass, mud or what has died already: they mind their own business until somebody makes it theirs. */
const PEACEFUL: ReadonlySet<string> = new Set(['stag', 'elder_stag', 'ram', 'boar', 'frog_giant', 'beetle', 'moth_giant', 'crab_giant', 'boat_crab', 'carrion_bird', 'giant_ape', 'treant', 'mammoth', 'stone_elemental']);
export const grazes = (id: EnemyId): boolean => PEACEFUL.has(bodyOf(id));
/** Sure of foot, or they have wings: these are met on slopes where nobody else would lie down. */
const CLIMBS: ReadonlySet<string> = new Set(['ram', 'stag', 'elder_stag', 'carrion_bird', 'harpy', 'roc', 'moth_giant', 'stone_elemental', 'storm_elemental', 'snow_wolf', 'quillmane', 'drake', 'beetle', 'sprite_swarm']);
/** Level enough for a camp; and the most somebody can still walk up. */
const LEVEL = 0.62, STEEP = 0.98;
/** These go on two legs and have a reason to be where their author put them: they do not stray. */
const AT_HOME: ReadonlySet<string> = new Set(['cutthroat', 'poacher', 'rusk', 'skirmisher', 'cultist', 'brute', 'champion', 'cult_blade', 'cult_thrall', 'cult_voice', 'clan_raider', 'clan_seer', 'pirate_cutlass', 'pirate_gunner', 'pirate_captain', 'nomad_blade', 'nomad_archer', 'nomad_seer', 'veldt_lancer', 'veldt_archer', 'veldt_singer', 'rime_hunter', 'rime_caller', 'lizard_hunter', 'lizard_shaman', 'umbral_cultist', 'fusetosser', 'hedge_strawman', 'hedge_slinger', 'hedge_reeve', 'embalmed', 'embalmed_priest', 'tomb_guardian', 'bone_mage', 'fen_hag', 'hollow_choir']);
const bodyOf = (id: EnemyId): string => ENEMIES[id].body ?? id;
const ordinary = (p: Pack): boolean => p.who.every((id) => ENEMIES[id] && ENEMIES[id].rank === 'normal');

interface Node extends Spot { steep: boolean; region: RegionId; plan: RegionPlan; area: Place | null; road: number }
const nodes = new Map<number, Node | null>();
const nodeKey = (gx: number, gz: number): number => (gx + 4096) * 8192 + gz + 4096;
let nodesFor: unknown = null;

/** Circles nobody of this layer stands in, of all countries together (a border keeps nobody from being attacked), by the squares they reach into. */
interface Circle extends Spot { r: number }
let calm: Map<number, Circle[]> | null = null;
function calmMap(): Map<number, Circle[]> {
  if (calm) return calm;
  calm = new Map();
  const put = (c: Circle): void => { for (let i = cellOf(c.x - c.r); i <= cellOf(c.x + c.r); i++) for (let k = cellOf(c.z - c.r); k <= cellOf(c.z + c.r); k++) { const q = nodeKey(i, k), l = calm!.get(q); if (l) l.push(c); else calm!.set(q, [c]); } };
  for (const b of BOOKS) {
    const plan = planOf(b.id)!;
    for (const s of plan.safe) put({ x: s.x, z: s.z, r: s.town ? Math.max(s.r + TOWN_QUIET_M - 7, (s.fields ?? 0) + 4) : s.r + PEACE - 8 });
    for (const p of [...plan.people.values(), ...plan.wakes]) put({ x: p.x, z: p.z, r: PEACE });
  }
  return calm;
}
const peaceful = (x: number, z: number): boolean => (calmMap().get(nodeKey(cellOf(x), cellOf(z))) ?? []).some((c) => sq(c.x - x) + sq(c.z - z) < c.r * c.r);
function stands(x: number, z: number, steep: boolean): Node | null {
  const region = regionAt(x, z), plan = region && planOf(region), road = Math.min(contRoadDistance(x, z), plan ? laneDistance(plan.lanes, x, z) - LANE_CLEAR_M + VERGE : Infinity);
  if (!plan || road < VERGE || !dry(x, z) || !afoot(plan.tread, x, z) || contSlope(x, z, 3) > (steep ? STEEP : LEVEL) || (!steep && contSlope(x, z, 5) > 0.9) || peaceful(x, z) || holdOn(x, z, PEACE)) return null;
  for (const f of findsNear(x, z, PEACE)) { const k = FIND_KINDS[f.kind], d = hypot(f.x - x, f.z - z); if (d < (k.calm || k.guards || f.kind === 'beast' ? PEACE : 9)) return null; }
  return { x, z, steep, region: region!, plan, area: placeIn(plan, x, z), road };
}
/** The spot of the grid, or the nearest one that will do. Says nothing yet about who is there already. */
function nodeAt(gx: number, gz: number): Node | null {
  const key = nodeKey(gx, gz), known = nodes.get(key);
  if (known !== undefined) return known;
  const x = (gx + 0.5) * STEP + (luck(gx, gz, 11) - 0.5) * 2 * SHIFT, z = (gz + 0.5) * STEP + (luck(gx, gz, 12) - 0.5) * 2 * SHIFT, turn = luck(gx, gz, 13) * Math.PI * 2;
  let node: Node | null = null;
  // Level ground first; where there is none, a ledge for somebody who does not mind.
  for (const steep of [false, true]) for (let i = 0; i < ASIDE.length && !node; i++) { const a = turn + i * 2.399; node = stands(x + sin(a) * ASIDE[i]!, z + cos(a) * ASIDE[i]!, steep); }
  if (nodes.size > 12_000) nodes.clear();
  nodes.set(key, node);
  return node;
}
/** Somebody of the first layer is at home here. */
function taken(n: Spot): boolean {
  for (let i = cellOf(n.x - CLEAR); i <= cellOf(n.x + CLEAR); i++) for (let k = cellOf(n.z - CLEAR); k <= cellOf(n.z + CLEAR); k++) for (const s of settledIn(i, k)) if (sq(s.x - n.x) + sq(s.z - n.z) < CLEAR * CLEAR) return true;
  return false;
}

/** Somebody who attacks stands so near that both would come at once (ONE_FIGHT in cell.ts). */
function fightNear(n: Spot): boolean {
  for (let i = cellOf(n.x - 26); i <= cellOf(n.x + 26); i++) for (let k = cellOf(n.z - 26); k <= cellOf(n.z + 26); k++) for (const s of settledIn(i, k)) if (!s.mild && sq(s.x - n.x) + sq(s.z - n.z) < 26 * 26) return true;
  return false;
}

/** What may be met at this spot: of the open country, and strays out of the places near by. */
function whoFor(n: Node, level: number): readonly Pack[] {
  const right = (p: Pack): boolean => ordinary(p) && (!p.want || fits(p.want, n.x, n.z) > 0.3) && p.who.every((id) => ENEMIES[id].level <= level + 1);
  if (n.area && n.area.row.packs.length > 0) { const own = n.area.row.packs.filter((p) => ordinary(p) && (!p.want || fits(p.want, n.x, n.z) > 0.3)); if (own.length > 0) return own; }
  const out = n.plan.book.wild.packs.filter(right);
  for (const a of n.plan.places.values()) {
    if (a === n.area || a.hub || hypot(a.outline.x - n.x, a.outline.z - n.z) > a.outline.r + STRAY) continue;
    for (const p of a.row.packs) if (p.who.every((id) => !AT_HOME.has(bodyOf(id))) && right(p)) out.push({ ...p, share: p.share * 0.7 });
  }
  return out.length > 0 ? out : n.plan.book.wild.packs.filter(ordinary);
}

/** Everybody of this layer whose place lies in this cell. */
export function openIn(cx: number, cz: number, land: unknown): RealmSpawn[] {
  if (nodesFor !== land) { nodes.clear(); calm = null; nodesFor = land; }
  const out: RealmSpawn[] = [], x0 = cx * CELL_M, z0 = cz * CELL_M, far = SHIFT + 16;
  for (let gx = Math.floor((x0 - far) / STEP); gx <= Math.floor((x0 + CELL_M + far) / STEP); gx++) for (let gz = Math.floor((z0 - far) / STEP); gz <= Math.floor((z0 + CELL_M + far) / STEP); gz++) {
    const n = nodeAt(gx, gz);
    if (!n || cellOf(n.x) !== cx || cellOf(n.z) !== cz || taken(n)) continue;
    const mine = luck(gx, gz, 14);
    let crowded = false;
    for (let i = -2; i <= 2 && !crowded; i++) for (let k = -2; k <= 2 && !crowded; k++) { if (i === 0 && k === 0) continue; const o = nodeAt(gx + i, gz + k); crowded = o !== null && hypot(o.x - n.x, o.z - n.z) < APART && luck(gx + i, gz + k, 14) > mine && !taken(o); }
    if (crowded) continue;
    out.push(...settle(n, gx, gz));
  }
  return out;
}

function settle(n: Node, gx: number, gz: number): RealmSpawn[] {
  const { cap, d: way, shut } = wayIn(n.plan, n.x, n.z), at = Math.min(cap, levelAt(n.plan, n.area, n.x, n.z, luck(gx, gz, 15))), beside = n.road < BESIDE || way < OFF_ROAD_M || (n.area !== null && n.area.row.packs.length === 0);
  if (shut) return [];
  let from = whoFor(n, at);
  // By the way in only those who are at home there from the first level on.
  if (cap < Infinity) { const weak = from.filter((p) => baseOf(p.who) <= cap); from = weak.length > 0 ? weak : n.plan.book.wild.packs.filter((p) => ordinary(p) && baseOf(p.who) <= cap); }
  // By the road stand those who let people pass, if the country has any; and in the open there are more of them than of the others.
  if (n.steep) { const sure = [...from, ...n.plan.book.wild.packs.filter((p) => ordinary(p) && baseOf(p.who) <= cap)].filter((p) => CLIMBS.has(bodyOf(p.who[0]!))); if (sure.length === 0) return []; from = sure; }
  const kind = from.filter((p) => grazes(p.who[0]!));
  if (kind.length > 0 && (beside || (n.area === null && luck(gx, gz, 20) < 0.4))) from = kind;
  let roll = luck(gx, gz, 16) * from.reduce((s, p) => s + p.share, 0);
  const pack = from.find((p) => (roll -= p.share) <= 0) ?? from[0];
  if (!pack) return [];
  const first = pack.who[0]!, calm = grazes(first), mild = beside || n.steep || calm || luck(gx, gz, 17) < 0.8 || fightNear(n) || Math.min(toRoad(n.plan.lanes, n.x, n.z), toHold(n.plan, n.x, n.z)) < standOff(pack.who.slice(0, 3), at, pack.roam ?? 5);
  // A herd of one kind, in which nobody minds the neighbour; everybody else stands alone (cell.ts).
  const who = calm && mild && !n.steep ? Array.from({ length: 1 + Math.floor(luck(gx, gz, 18) * 2.7) }, () => first) : mild ? [first] : oneOf(pack.who, luck(gx, gz, 21));
  const level = Math.max(at, ...who.map((id) => ENEMIES[id].level)), turn = luck(gx, gz, 19) * Math.PI * 2, wide = who.length === 1 ? 0 : mild ? 2.6 + who.length * 0.5 : 1.7 + who.length * 0.25;
  const camp = OPEN_CAMPS + (hashString(`open ${gx} ${gz}`) % 800_000_000);
  return who.map((enemy, i): RealmSpawn => {
    // Closer together where the ground falls away or the water begins, and at the worst shoulder to shoulder.
    const a = turn + (i / who.length) * Math.PI * 2, firm = (r: number): boolean => { const x = n.x + sin(a) * r, z = n.z + cos(a) * r; return dry(x, z) && contSlope(x, z, 3) <= 0.8 && afoot(n.plan.tread, x, z); }, d = [wide, wide * 0.6, wide * 0.35].find(firm) ?? (dry(n.x + sin(a) * 0.5, n.z + cos(a) * 0.5) ? Math.min(wide, 0.5) : 0);
    return { enemy, x: n.x + sin(a) * d, z: n.z + cos(a) * d, level, roam: pack.roam ?? (mild ? 6 : 5), camp, area: n.area?.row.id ?? null, ...(mild ? { mild: true } : {}) };
  });
}
