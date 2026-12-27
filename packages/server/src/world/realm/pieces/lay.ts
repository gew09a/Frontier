import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { CELL_M, contSlope, planKey, planOf, realmCell, waterAt, type RegionId } from '@frontier/shared';
import type { P } from './road.ts';

/**
 * Where people are met is said by the way they are met on: between these two, about so far along. The rest is worked out here, so that it still holds
 * when a place has moved: clear of the towns, of one another and of what bites, on dry ground that is not a slope. Somebody with a name who is now here
 * and now there counts at every one of his haunts: two metres from one of them nobody was ever told about the next tide, one time in three.
 * That takes seconds for every country, so scripts/realm/bake.ts writes it down beside the plan, and the world reads it when it starts.
 */
export interface Wish { id: string; r: number; from(): P; to(): P; /** So far along the way, 0 to 1. */ k: number }
/** Something else that happens at a place of its own, and is not moved for anybody. */
export interface Stands { readonly at: P; readonly r: number }

/** From one to the next there is this much air; so far from the middle of a town, in its own radii; and nothing bites within this. */
const AIR_M = 6, TOWN_R = 1.55, BITES_M = 24, STEEP = 0.45;
/** Along the way first, a tenth at a time, and then further and further beside it. */
const ALONG = Array.from({ length: 19 }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.05), ASIDE = [0, 24, -24, 48, -48, 80, -80, 120, -120, 165, -165, 210, -210] as const;

const gap = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
/** How far inside that it is to the nearest of those who live out here on their own and attack: the open country has more of them than the camps, and three of one's own small size are enough to spoil a talk. */
function strays({ x, z }: P): number {
  let most = 0;
  for (let i = Math.floor((x - BITES_M) / CELL_M); i <= Math.floor((x + BITES_M) / CELL_M); i++) for (let k = Math.floor((z - BITES_M) / CELL_M); k <= Math.floor((z + BITES_M) / CELL_M); k++) for (const s of realmCell(i, k).spawns) if (!s.mild) most = Math.max(most, BITES_M - gap(s, { x, z }));
  return most;
}
/** To the centimetre, so that what has been read is what would be worked out. */
const cm = (v: number): number => Math.round(v * 100) / 100;
/** Raise it when the same ways and the same land give other spots: whoever changes how lay.ts chooses, or who lives in the open country. */
const LAID_VERSION = 1;
const DIR = new URL('../../../../../shared/assets/realm/spots/', import.meta.url);
/** Where the spots of a region are written down. `key`: for which plan, which ways and what else stands there. */
interface Laid { readonly region: RegionId; readonly key: string; readonly spots: Readonly<Record<string, readonly [number, number]>> }
export interface Lay { readonly region: RegionId; readonly file: URL; key(): string; /** What the file says still holds. */ holds(): boolean; /** Worked out anew, whatever the file says. */ fresh(): Laid }
const LAYS: Lay[] = [];
/** One for every region whose people are met on its ways. Loading pieces/index.ts is all it takes. */
export const lays = (): readonly Lay[] => LAYS;
const readLaid = (file: URL): Laid | null => { try { return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) as Laid : null; } catch { return null; } };

/** `stands`: what is there already. The first of the wishes chooses first. `wary`: whoever lives in the open country between the camps counts as well. */
export function lay(region: RegionId, wishes: readonly Wish[], stands: () => readonly Stands[], wary = false): (id: string) => P {
  let laid: ReadonlyMap<string, P> | null = null;
  const file = new URL(`${region}.json`, DIR), key = (): string => createHash('sha1').update(JSON.stringify([LAID_VERSION, planKey(region), wary, wishes.map((w) => { const a = w.from(), b = w.to(); return [w.id, w.r, w.k, cm(a.x), cm(a.z), cm(b.x), cm(b.z)]; }), stands().map((s) => [cm(s.at.x), cm(s.at.z), s.r])])).digest('hex').slice(0, 16);
  const kept = (): ReadonlyMap<string, P> | null => { const l = readLaid(file); return l && l.key === key() ? new Map(Object.entries(l.spots).map(([id, [x, z]]) => [id, { x, z }])) : null; };
  const work = (): ReadonlyMap<string, P> => {
    const plan = planOf(region)!, towns = [...plan.places.values()].flatMap((p) => (p.hub ? [p.hub.square] : [])), beasts = plan.spawns.filter((s) => !s.mild).flatMap((s): readonly P[] => [s, ...(s.haunts ?? [])]), out = new Map<string, P>(), taken: Stands[] = stands().map((s) => ({ at: s.at, r: s.r }));
    for (const w of wishes) {
      const a = w.from(), b = w.to(), l = gap(a, b) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l; const seen: { p: P; bad: number }[] = []; let best: P = { x: a.x + dx * l * w.k, z: a.z + dz * l * w.k }, least = Infinity;
      for (const side of ASIDE) for (const o of ALONG) {
        const k = w.k + o; if (k < 0.05 || k > 0.95) continue;
        const p = { x: a.x + dx * l * k - dz * side, z: a.z + dz * l * k + dx * side }, off = Math.abs(o) * l + Math.abs(side) * 1.4;
        if (off >= least && !wary) continue;
        // Too near is worse than out of the way, and a wolf is worse than a slope.
        const crowd = taken.reduce((n, t) => n + Math.max(0, t.r + w.r + AIR_M - gap(t.at, p)), 0) + towns.reduce((n, t) => n + Math.max(0, w.r * TOWN_R - gap(t, p)), 0), bites = beasts.reduce((n, s) => Math.max(n, BITES_M - gap(s, p)), 0), wet = [0, 9, -9].some((d) => !!waterAt(p.x + d, p.z) || !!waterAt(p.x, p.z + d)) ? 400 : contSlope(p.x, p.z) > STEEP ? 150 : 0;
        const bad = off + crowd * 20 + bites * 6 + wet; if (wary) seen.push({ p, bad }); else if (bad < least) { least = bad; best = p; }
      }
      // Asking who lives there is the dearest question: the best spots first, and no further than it can still help.
      for (const { p, bad } of seen.sort((a, b) => a.bad - b.bad)) { if (bad >= least) break; const all = bad + strays(p) * 6; if (all < least) { least = all; best = p; } }
      best = { x: cm(best.x), z: cm(best.z) }; out.set(w.id, best); taken.push({ at: best, r: w.r });
    }
    return out;
  };
  LAYS.push({ region, file, key, holds: () => kept() !== null, fresh: () => ({ region, key: key(), spots: Object.fromEntries([...work()].map(([id, p]) => [id, [p.x, p.z] as const])) }) });
  return (id) => (laid ??= kept() ?? work()).get(id)!;
}
