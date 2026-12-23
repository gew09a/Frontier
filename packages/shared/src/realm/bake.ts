import type { RegionId } from '../continent/api.ts';
import { contSites, theLand } from '../continent/index.ts';
import type { Structure, StructureKind } from '../frontier/layout.ts';
import type { PersonId } from '../vale/people.ts';
import { bookOf } from './books.ts';
import { sizeOf } from './boxes.ts';
import type { RegionContent } from './author.ts';
import { landKey } from './ground.ts';
import type { Door, HubPlan } from './hubs.ts';
import type { Outline } from './outline.ts';
import type { Clearing, Place, RegionPlan } from './plan.ts';

/**
 * Putting a region on the land takes a second or two, and neither a server tick nor a picture has that long.
 * So it is done once by scripts/realm/bake.ts and written down. A page of paper is only believed while land
 * and author still say what they said then; otherwise the plan is worked out on the spot, and comes out the same.
 */

/** One more whenever plan.ts, hubs.ts, camps.ts or ground.ts put things elsewhere than before. */
const PLAN_VERSION = 7;

export interface BakedPlan {
  region: RegionId; key: string;
  /** Of what stands in a hub only from where to where it stands in the list of all buildings. */
  places: readonly { id: string; outline: Outline; hub: (Omit<HubPlan, 'doors' | 'structures'> & { doors: readonly (readonly [string, Door])[]; from: number; n: number }) | null }[];
  people: readonly (readonly [PersonId, Door])[];
  /** Thousands of them, so in whole numbers: which of the kinds, x, z, yaw, size (all four in thousandths) and seed. And circles: x, z, radius. */
  kinds: readonly StructureKind[]; built: readonly number[]; clear: readonly number[];
  /** Buildings, by number, without the clearing round them that every other one has. */
  bare: readonly number[];
  rest: Omit<RegionPlan, 'region' | 'book' | 'places' | 'people' | 'structures' | 'clearings'>;
}

/** Millimetres are enough for anybody, and half the length. */
const short = (_key: string, v: unknown): unknown => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);
export const written = (b: BakedPlan): string => JSON.stringify(b, short);

const mm = (v: number): number => Math.round(v * 1000);
/** What makes way for a building. plan.ts clears the same. */
const roundIt = (s: Structure): Clearing => { const f = sizeOf(s.kind, s.s); return { x: s.x, z: s.z, r: mm(Math.hypot(f.hx, f.hz) + 2) / 1000 }; };
export function packPlan(p: RegionPlan): BakedPlan {
  const { region, book: _book, places, people, structures, clearings, ...rest } = p, kinds = [...new Set(structures.map((s) => s.kind))];
  // Most circles lie round a building, and follow from it well enough: a hand's breadth more or less is nothing to a tree.
  const circles = new Map<string, Clearing[]>(), left = new Set(clearings), bare: number[] = [], at = (o: { x: number; z: number }): string => `${mm(o.x)} ${mm(o.z)}`;
  for (const c of clearings) { const l = circles.get(at(c)); if (l) l.push(c); else circles.set(at(c), [c]); }
  structures.forEach((s, i) => { const c = circles.get(at(s))?.find((o) => left.has(o) && Math.abs(o.r - roundIt(s).r) < 0.25); if (c) left.delete(c); else bare.push(i); });
  return {
    region, key: planKey(region), people: [...people], kinds, rest,
    places: [...places].map(([id, { outline, hub }]) => { if (!hub) return { id, outline, hub }; const { structures: own, doors, ...more } = hub; return { id, outline, hub: { ...more, doors: [...doors], from: Math.max(0, structures.indexOf(own[0]!)), n: own.length } }; }),
    built: structures.flatMap((s) => [kinds.indexOf(s.kind), mm(s.x), mm(s.z), mm(s.yaw), mm(s.s), s.seed]), clear: [...left].flatMap((c) => [mm(c.x), mm(c.z), mm(c.r)]), bare,
  };
}
export function unpackPlan(b: BakedPlan, book: RegionContent): RegionPlan {
  const structures: Structure[] = [], clearings: Clearing[] = [], { built: v, clear: c } = b, bare = new Set(b.bare);
  for (let i = 0; i < v.length; i += 6) structures.push({ kind: b.kinds[v[i]!]!, x: v[i + 1]! / 1000, z: v[i + 2]! / 1000, yaw: v[i + 3]! / 1000, s: v[i + 4]! / 1000, seed: v[i + 5]! });
  structures.forEach((s, i) => { if (!bare.has(i)) clearings.push(roundIt(s)); });
  for (let i = 0; i < c.length; i += 3) clearings.push({ x: c[i]! / 1000, z: c[i + 1]! / 1000, r: c[i + 2]! / 1000 });
  const places = new Map<string, Place>(b.places.map(({ id, outline, hub }) => { if (!hub) return [id, { row: book.places[id]!, outline, hub }]; const { from, n, doors, ...more } = hub; return [id, { row: book.places[id]!, outline, hub: { ...more, doors: new Map(doors), structures: structures.slice(from, from + n) } }]; }));
  return { region: b.region, book, places, people: new Map(b.people), structures, clearings, ...b.rest };
}
/**
 * What a browser needs of it: what is drawn, what one runs into, and what the map says. Who roams where, where guards
 * stand and what lies about it hears from the server when it comes near. A fifth of the whole, and packed a twelfth.
 */
export function forBrowser(b: BakedPlan): BakedPlan {
  return {
    ...b,
    places: b.places.map((p) => (p.hub ? { ...p, hub: { ...p.hub, villagers: [], guards: [], gates: [], doors: p.hub.doors.map(([, d], i) => [String(i), { x: d.x, z: d.z, yaw: 0 }] as const) } } : p)),
    rest: { ...b.rest, spawns: [], things: [], guards: [], villagers: [], chests: [], wakes: [], safe: [], complaints: [] },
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
const WORDS: ReadonlySet<string> = new Set(['tales', 'tasks', 'vendors', 'goods', 'spoils', 'abilities', 'enemies', 'title', 'blurb', 'lines', 'after', 'verb', 'doing']);
const keys = new Map<RegionId, string>();
let keysFor: unknown = null;
export function planKey(region: RegionId): string {
  if (keysFor !== landKey()) { keys.clear(); keysFor = landKey(); }
  const known = keys.get(region);
  if (known) return known;
  // The land says itself which one it is. Asking it for heights would lay down half a country, only to find out that nothing has changed.
  const book = bookOf(region), land = theLand(), ground = land.hash ?? land.roads.map((r) => [r.points.length, r.points[0], r.points.at(-1)]);
  const levels = book && Object.values(book.enemies).map((e) => [e.id, e.level]);
  const key = digest(JSON.stringify([PLAN_VERSION, contSites().filter((s) => s.region === region), ground, levels, book?.draft], (k, v: unknown) => (WORDS.has(k) ? undefined : v)));
  keys.set(region, key);
  return key;
}

// ── What has been brought along ─────────────────────────────────────────────────

const brought = new Map<RegionId, BakedPlan>();
/** Plans from files. Whether they are true is seen when they are needed. */
export function bringPlans(list: readonly BakedPlan[]): void { for (const b of list) brought.set(b.region, b); }
/** The one for this region, if there is one and it still holds. */
export function broughtPlan(book: RegionContent): RegionPlan | null {
  const b = brought.get(book.id);
  return b && b.key === planKey(book.id) ? unpackPlan(b, book) : null;
}
/** Regions without a plan that holds: somebody forgot to run scripts/realm/bake.ts. */
export const unbaked = (books: readonly RegionContent[]): RegionId[] => books.filter((b) => brought.get(b.id)?.key !== planKey(b.id)).map((b) => b.id);
