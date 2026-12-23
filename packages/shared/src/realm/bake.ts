import type { RegionId } from '../continent/api.ts';
import { contHeight, contRoadDistance } from '../continent/index.ts';
import type { PersonId } from '../vale/people.ts';
import { bookOf } from './books.ts';
import type { RegionContent } from './author.ts';
import { sitesOf, surveyOf, landKey } from './ground.ts';
import type { Door, HubPlan } from './hubs.ts';
import type { Outline } from './outline.ts';
import type { Place, RegionPlan } from './plan.ts';

/**
 * Putting a region on the land takes a second or two, and neither a server tick nor a picture has that long.
 * So it is done once by scripts/realm/bake.ts and written down. A page of paper is only believed while land
 * and author still say what they said then; otherwise the plan is worked out on the spot, and comes out the same.
 */

/** One more whenever plan.ts, hubs.ts, camps.ts or ground.ts put things elsewhere than before. */
const PLAN_VERSION = 2;

export interface BakedPlan {
  region: RegionId; key: string;
  places: readonly { id: string; outline: Outline; hub: (Omit<HubPlan, 'doors'> & { doors: readonly (readonly [string, Door])[] }) | null }[];
  people: readonly (readonly [PersonId, Door])[];
  rest: Omit<RegionPlan, 'region' | 'book' | 'places' | 'people'>;
}

/** Millimetres are enough for anybody, and half the length. */
const short = (_key: string, v: unknown): unknown => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);
export const written = (b: BakedPlan): string => JSON.stringify(b, short);

export function packPlan(p: RegionPlan): BakedPlan {
  const { region, book: _book, places, people, ...rest } = p;
  return { region, key: planKey(region), places: [...places].map(([id, { outline, hub }]) => ({ id, outline, hub: hub && { ...hub, doors: [...hub.doors] } })), people: [...people], rest };
}
export function unpackPlan(b: BakedPlan, book: RegionContent): RegionPlan {
  const places = new Map<string, Place>(b.places.map(({ id, outline, hub }) => [id, { row: book.places[id]!, outline, hub: hub && { ...hub, doors: new Map(hub.doors) } }]));
  return { region: b.region, book, places, people: new Map(b.people), ...b.rest };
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
  const book = bookOf(region), survey = surveyOf(region), ground: number[] = [];
  if (survey) for (let i = 0; i <= 20; i++) for (let k = 0; k <= 20; k++) { const x = survey.minX + ((survey.maxX - survey.minX) * i) / 20, z = survey.minZ + ((survey.maxZ - survey.minZ) * k) / 20; ground.push(Math.round(contHeight(x, z) * 100), Math.round(Math.min(99, contRoadDistance(x, z)) * 10)); }
  const levels = book && Object.values(book.enemies).map((e) => [e.id, e.level]);
  const key = digest(JSON.stringify([PLAN_VERSION, sitesOf(region), ground, levels, book?.draft], (k, v: unknown) => (WORDS.has(k) ? undefined : v)));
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
