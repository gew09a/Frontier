import { cos, hypot, sin } from '../exact.ts';
import { CONTINENT_BOUNDS, contHeight, contRoadDistance, contSites, regionAt, waterAt, type Site } from '../continent/index.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { cultureOf } from './cultures.ts';
import { awayFrom } from './influence.ts';
import type { Stage } from './stages.ts';

/**
 * Where a place can be. The land suggests some forty spots, and something may begin there by itself. Anywhere
 * else it takes somebody with a charter, a purse and ground that will hold a house.
 */

/** What a charter costs, in copper, and what it brings along: enough to put up tents at once. */
export const CHARTER_COST = 6_000;
export const CHARTER_POINTS = 90;
/** Whoever founded a place may claim it before anybody else, for so many days, and for nothing. */
export const FOUNDER_DAYS = 14;
/** A settlement keeps this far from any other, in metres of easy going. */
export const FOUND_APART = 560;
/** Metres from what the land has put down already. */
const ROOM: Readonly<Partial<Record<Site['kind'], number>>> = { capital: 760, town: 520, village: 380, harbour: 380, camp: 150, dungeon: 190, gate: 170, ruin: 110, landmark: 90, waystone: 60, bridge: 45 };

export type FoundProblem = 'edge' | 'water' | 'steep' | 'rough' | 'road' | 'place' | 'settlement';
export interface FoundAnswer { ok: boolean; problem?: FoundProblem; text: string }
const no = (problem: FoundProblem, text: string): FoundAnswer => ({ ok: false, problem, text });

const RINGS = [8, 16, 26, 38, 50] as const;
/** May somebody plant a charter here? Both sides ask the same question, so the button never lies. */
export function canFound(x: number, z: number, others: Iterable<{ id: string; x: number; z: number; stage: Stage; name: string }>): FoundAnswer {
  const b = CONTINENT_BOUNDS;
  if (x < b.minX + 260 || x > b.maxX - 260 || z < b.minZ + 260 || z > b.maxZ - 260 || regionAt(x, z) === null) return no('edge', 'Nobody would come out here.');
  for (const o of others) if (o.stage > 0 && hypot(o.x - x, o.z - z) < FOUND_APART * 1.6 && awayFrom({ id: '~', x, z }, o) < FOUND_APART) return no('settlement', `Too close to ${o.name}. People would only move from one to the other.`);
  for (const s of contSites()) { const room = ROOM[s.kind]; if (room !== undefined && hypot(s.x - x, s.z - z) < room) return no('place', 'This ground belongs to somebody, or to something.'); }
  if (waterAt(x, z)) return no('water', 'You are standing in it.');
  if (contRoadDistance(x, z) < 2) return no('road', 'Not on the road. Beside it.');
  const h = contHeight(x, z);
  let good = 0, all = 0;
  for (const r of RINGS) for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2 + r, px = x + sin(a) * r, pz = z + cos(a) * r, q = contHeight(px, pz), wet = waterAt(px, pz) !== null;
    // The green has to be level; behind it a street can climb.
    if (r <= 16 && (wet || Math.abs(q - h) > 2.6)) return wet ? no('water', 'Too close to the water. Give the cellars a chance.') : no('steep', 'Too steep. The well would be at an angle.');
    const steep = Math.abs(contHeight(px + 2, pz) - contHeight(px - 2, pz)) / 4 + Math.abs(contHeight(px, pz + 2) - contHeight(px, pz - 2)) / 4;
    all++;
    if (!wet && steep < 0.4 && Math.abs(q - h) < 4 + r * 0.32) good++;
  }
  return good / all < 0.6 ? no('rough', 'There is room for a tent here, but not for a street.') : { ok: true, text: 'This will do.' };
}

/** The spots the land itself suggests. */
export const foundingSites = (): readonly Site[] => contSites().filter((s) => s.kind === 'founding');

/** What a place is called until somebody thinks of something better. The same every time, and no two alike. */
export function nameFor(id: string, region: Site['region'], taken: ReadonlySet<string>): string {
  const { heads, tails } = cultureOf(region), rng = mulberry32(hashString(`${id}:name`));
  for (let i = 0; i < 200; i++) {
    const head = heads[Math.floor(rng() * heads.length)]!, tail = tails[Math.floor(rng() * tails.length)]!;
    // "Tarnn", "Wickk": nobody would keep that up.
    if (!tail.startsWith("'") && head.at(-1) === tail[0]) continue;
    const name = tail.startsWith("'") ? (head.endsWith('s') ? `${head}'${tail.slice(2)}` : head + tail) : head + tail;
    if (!taken.has(name.toLowerCase())) return name;
  }
  return `New ${heads[0]}`;
}
