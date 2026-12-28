import { hypot } from '../exact.ts';
import { standAlone } from './alone.ts';
import { standBack } from './back.ts';
import type { RegionId } from '../continent/api.ts';
import { contSites, landInstalled, theLand } from '../continent/index.ts';
import type { ScatterKind, Structure, StructureKind } from '../frontier/layout.ts';
import { SPOTS } from '../finds/spots.ts';
import { addAll } from '../lists.ts';
import type { PersonId } from '../vale/people.ts';
import { bookOf } from './books.ts';
import { sizeOf } from './boxes.ts';
import type { RegionContent } from './author.ts';
import { HOLDS } from '../war/defs.ts';
import { landKey, surveyOf } from './ground.ts';
import { PINS, SHAPED, SHUNNED } from './pins.ts';
import type { Door, HubPlan } from './hubs.ts';
import { realmId } from './ids.ts';
import type { Outline } from './outline.ts';
import { isBuilt } from './builtTown.ts';
import { spreads } from './grow.ts';
import type { Clearing, Place, RegionPlan } from './plan.ts';
import { middlesKey } from './wonders.ts';

/**
 * Putting a region on the land takes a second or two, and neither a server tick nor a picture has that long.
 * So it is done once by scripts/realm/bake.ts and written down. A page of paper is only believed while land
 * and author still say what they said then; otherwise the plan is worked out on the spot, and comes out the same.
 */

/** One more whenever plan.ts, hubs.ts, camps.ts, ground.ts, back.ts or sense.ts put things elsewhere than before. */
const PLAN_VERSION = 41;
/** The same for grow.ts, grounds.ts, remains.ts and homestead.ts: it only counts where an author has said what the ground is made of. */
const GROUNDS_VERSION = 24;
/** And for town/: only where a town is laid out by its rules. */
const TOWN_VERSION = 11;

export interface BakedPlan {
  region: RegionId; key: string;
  /** Of what stands in a hub only from where to where it stands in the list of all buildings. */
  places: readonly { id: string; outline: Outline; hub: (Omit<HubPlan, 'doors' | 'structures'> & { doors: readonly (readonly [string, Door])[]; from: number; n: number }) | null }[];
  people: readonly (readonly [PersonId, Door])[];
  /** Thousands of them, so in whole numbers and column by column, which packs best: which of the kinds, x, z, yaw, size (all four in thousandths) and seed. And circles: x, z, radius. */
  kinds: readonly StructureKind[]; built: Columns; clear: Columns; worn: Columns;
  /** Trees: x, z, which of the kinds, size, seed. */
  trees: readonly ScatterKind[]; planted: Columns;
  /** Buildings, by number, without the clearing round them that every other one has. */
  bare: readonly number[];
  rest: Omit<RegionPlan, 'region' | 'book' | 'places' | 'people' | 'structures' | 'clearings' | 'worn' | 'planted'>;
}

/** Millimetres are enough for anybody, and half the length. */
const short = (_key: string, v: unknown): unknown => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);
export const written = (b: BakedPlan): string => JSON.stringify(b, short);

const mm = (v: number): number => Math.round(v * 1000);
/** Equally many numbers each. The first two are how far it is from the one before: neighbours stand close together. */
type Columns = readonly (readonly number[])[];
const columns = (rows: readonly (readonly number[])[], n: number): number[][] => Array.from({ length: n }, (_, c) => rows.map((r, i) => (c === 0 || c === 1 ? r[c]! - (rows[i - 1]?.[c] ?? 0) : r[c]!)));
const rows = (c: Columns): number[][] => { let x = 0, z = 0; return (c[0] ?? []).map((_, i) => c.map((l, k) => (k === 0 ? (x += l[i]!) : k === 1 ? (z += l[i]!) : l[i]!))); };
const circle = (r: readonly number[]): Clearing => ({ x: r[0]! / 1000, z: r[1]! / 1000, r: r[2]! / 1000 }), circled = (c: Clearing): number[] => [mm(c.x), mm(c.z), mm(c.r)];
/** What makes way for a building. plan.ts clears the same. */
const roundIt = (s: Structure): Clearing => { const f = sizeOf(s.kind, s.s); return { x: s.x, z: s.z, r: mm(hypot(f.hx, f.hz) + 2) / 1000 }; };
export function packPlan(p: RegionPlan): BakedPlan {
  const { region, book: _book, places, people, structures, clearings, worn, planted, ...rest } = p, kinds = [...new Set(structures.map((s) => s.kind))], trees = [...new Set(planted.map((t) => t.kind))];
  // Most circles lie round a building, and follow from it well enough: a hand's breadth more or less is nothing to a tree.
  const circles = new Map<string, Clearing[]>(), left = new Set(clearings), bare: number[] = [], at = (o: { x: number; z: number }): string => `${mm(o.x)} ${mm(o.z)}`;
  for (const c of clearings) { const l = circles.get(at(c)); if (l) l.push(c); else circles.set(at(c), [c]); }
  structures.forEach((s, i) => { const c = circles.get(at(s))?.find((o) => left.has(o) && Math.abs(o.r - roundIt(s).r) < 0.25); if (c) left.delete(c); else bare.push(i); });
  return {
    region, key: planKey(region), people: [...people], kinds, rest,
    places: [...places].map(([id, { outline, hub }]) => { if (!hub) return { id, outline, hub }; const { structures: own, doors, ...more } = hub; return { id, outline, hub: { ...more, doors: [...doors], from: Math.max(0, structures.indexOf(own[0]!)), n: own.length } }; }),
    built: columns(structures.map((s) => [mm(s.x), mm(s.z), kinds.indexOf(s.kind), mm(s.yaw), mm(s.s), s.seed]), 6), clear: columns([...left].map(circled), 3), worn: columns(worn.map(circled), 3), trees, planted: columns(planted.map((t) => [mm(t.x), mm(t.z), trees.indexOf(t.kind), mm(t.s), t.seed]), 5), bare,
  };
}
export function unpackPlan(b: BakedPlan, book: RegionContent): RegionPlan {
  const structures: Structure[] = [], clearings: Clearing[] = [], bare = new Set(b.bare);
  for (const [x, z, kind, yaw, s, seed] of rows(b.built)) structures.push({ kind: b.kinds[kind!]!, x: x! / 1000, z: z! / 1000, yaw: yaw! / 1000, s: s! / 1000, seed: seed! });
  structures.forEach((s, i) => { if (!bare.has(i)) clearings.push(roundIt(s)); });
  addAll(clearings, rows(b.clear).map(circle));
  const places = new Map<string, Place>(b.places.map(({ id, outline, hub }) => { if (!hub) return [id, { row: book.places[id]!, outline, hub }]; const { from, n, doors, ...more } = hub; return [id, { row: book.places[id]!, outline, hub: { ...more, doors: new Map(doors), structures: structures.slice(from, from + n) } }]; }));
  const plan: RegionPlan = { region: b.region, book, places, people: new Map(b.people), structures, clearings, worn: rows(b.worn).map(circle), planted: rows(b.planted).map(([x, z, k, s, seed]) => ({ x: x! / 1000, z: z! / 1000, kind: b.trees[k!]!, s: s! / 1000, seed: seed! })), ...b.rest };
  // A browser has nobody in its plans: it hears from the server who stands where.
  return plan.spawns.length && !plan.stood ? { ...plan, spawns: standBack({ ...plan, spawns: standAlone(plan) }), ...(SHAPED.includes(plan.region) ? { stood: true as const } : {}) } : plan;
}
/**
 * What a browser needs of it: what is drawn, what one runs into, and what the map says. Who roams where, where guards
 * stand and what lies about it hears from the server when it comes near. A fifth of the whole, and packed a twelfth.
 */
export function forBrowser(b: BakedPlan): BakedPlan {
  const { tread: _tread, ...rest } = b.rest;
  return {
    ...b,
    places: b.places.map((p) => (p.hub ? { ...p, hub: { ...p.hub, villagers: [], guards: [], gates: [], doors: p.hub.doors.map(([, d], i) => [String(i), { x: d.x, z: d.z, yaw: 0 }] as const) } } : p)),
    rest: { ...rest, spawns: [], things: [], guards: [], villagers: [], chests: [], wakes: [], safe: [], entry: [], complaints: [], ...(b.rest.aloft ? { aloft: [] } : {}) },
  };
}

// ── Is it still true ────────────────────────────────────────────────────────────

/** Two sums side by side: 64 bits are enough to tell every version of a region from every other. */
function digest(text: string): string {
  let a = 0x811c9dc5, b = 0x1b873593;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 15; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
/** What an author can change without moving anything: what is said, what is paid, what is sold. */
const WORDS: ReadonlySet<string> = new Set(['tales', 'tasks', 'vendors', 'goods', 'spoils', 'abilities', 'enemies', 'title', 'blurb', 'lines', 'after', 'verb', 'doing', 'below']);
const keys = new Map<RegionId, string>();
let keysFor: unknown = null;
/**
 * Nothing is built beside a find or in a hold of the Host, so a plan is out of date when one of them has moved, in this country or just over
 * its border: scripts/settle.ts lets them take turns until all agree. And what is pinned stands where it is pinned.
 */
const NEAR_M = 300;
function guestsKey(region: RegionId): unknown[] {
  const s = surveyOf(region), near = (x: number, z: number): boolean => s !== undefined && x > s.minX - NEAR_M && x < s.maxX + NEAR_M && z > s.minZ - NEAR_M && z < s.maxZ + NEAR_M;
  return [Object.values(SPOTS).map((l) => l!.flatMap((r) => (r[0] === 'heart' || !near(r[2], r[3]) ? [] : [r[2], r[3]]))), HOLDS.filter((h) => near(h.x, h.z)).map((h) => [h.x, h.z, h.r, h.yaw]), landInstalled() ? PINS[region] : 0, SHAPED.includes(region) ? /* what holds only in these: one more when it changes */ [11, SHUNNED[region] ?? 0] : false];
}
/** Numbers to a millionth: a cosine in a draft comes out one digit further back in the browser than on the server, and the plan was refused there and worked out anew, seconds long. */
export function planKey(region: RegionId): string {
  if (keysFor !== landKey()) { keys.clear(); keysFor = landKey(); }
  const known = keys.get(region);
  if (known) return known;
  // The land says itself which one it is. Asking it for heights would lay down half a country, only to find out that nothing has changed.
  const book = bookOf(region), land = theLand(), ground = land.hash ?? land.roads.map((r) => [r.points.length, r.points[0], r.points.at(-1)]);
  const below = new Set<string>(Object.keys(book?.draft.below?.enemies ?? {}).map((n) => realmId(region, n))), levels = book && Object.values(book.enemies).filter((e) => !below.has(e.id)).map((e) => [e.id, e.level]);
  const key = digest(JSON.stringify([PLAN_VERSION, guestsKey(region), contSites().filter((s) => s.region === region), ground, levels, book?.draft, ...(book && spreads(book) ? [GROUNDS_VERSION] : []), ...(book ? middlesKey(book) : []), ...(book && Object.values(book.draft.hubs).some(isBuilt) ? [TOWN_VERSION] : [])], (k, v: unknown) => (WORDS.has(k) ? undefined : typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v)));
  keys.set(region, key);
  return key;
}

// ── What has been brought along ─────────────────────────────────────────────────

const brought = new Map<RegionId, BakedPlan>();
/** Plans from files. Whether they are true is seen when they are needed. */
export function bringPlans(list: readonly BakedPlan[]): void { for (const b of list) brought.set(b.region, b); }
/** Everybody has got his plan out of them (planOf): what the files said takes ten megabytes, and nobody asks again as long as the land is this one. */
export const forgetBroughtPlans = (): void => { brought.clear(); };
/** The one for this region, if there is one and it still holds. */
export function broughtPlan(book: RegionContent): RegionPlan | null {
  const b = brought.get(book.id);
  return b && b.key === planKey(book.id) ? unpackPlan(b, book) : null;
}
/** Regions without a plan that holds: somebody forgot to run scripts/realm/bake.ts. */
export const unbaked = (books: readonly RegionContent[]): RegionId[] => books.filter((b) => brought.get(b.id)?.key !== planKey(b.id)).map((b) => b.id);
