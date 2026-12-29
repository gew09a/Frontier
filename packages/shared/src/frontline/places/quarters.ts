import { cos, hypot, sin } from '../../exact.ts';
import type { CampState } from '../state.ts';
import { PLACE_SIZE } from '../size.ts';
import { WAR } from '../tuning.ts';
import type { NodeDef } from '../types.ts';
import { streetsOf } from './streets.ts';
import { placeOf, type PlaceKind } from './types.ts';

/**
 * A place of theirs from within, quarter by quarter: the lobes of its level ground (`NodeDef.ground`), the one farthest from the middle first and the middle, where
 * whoever commands has his seat, last. In each stand squads of the size its group is made for, and in some of them an officer who is a fight of his own. Towns
 * and war camps have streets instead (streets.ts). A land needs no line for this: more ground is more quarters.
 */
export interface Quarter { readonly key: string; /** In a sentence, behind "the". */ readonly name: string; readonly x: number; readonly z: number; readonly r: number; readonly men: number; readonly officer: boolean }
/** Quarters at most, and how many of them have an officer: the last ones. */
const MOST: Readonly<Record<PlaceKind, number>> = { post: 3, works: 4, village: 4, warcamp: 5, town: 6 }, OFFICERS: Readonly<Record<PlaceKind, number>> = { post: 1, works: 2, village: 2, warcamp: 3, town: 3 };
/** The middle has so much more of them than each of the others. */
const MIDDLE = 1.35;
const NAMES: readonly string[] = ['near yard', 'low yard', 'far yard', 'long yard', 'upper yard', 'back yard'];
const made = new WeakMap<NodeDef, readonly Quarter[]>();
/** Without a drawn ground: as if there were three lobes round the middle. */
const plain = (d: NodeDef): readonly (readonly [number, number, number])[] => [[0, 0, d.r * 0.3], ...[0.6, 2.7, 4.8].map((a) => [sin(a) * d.r * 0.32, cos(a) * d.r * 0.32, d.r * 0.24] as const)];
export function quartersOf(d: NodeDef): readonly Quarter[] {
  if (d.ring === 0 || streetsOf(d)) return []; const had = made.get(d); if (had) return had;
  const kind = placeOf(d), size = PLACE_SIZE[kind], ground = d.ground ?? plain(d), sides = ground.slice(1, MOST[kind]).sort((a, b) => hypot(b[0], b[1]) - hypot(a[0], a[1])), all = [...sides, ground[0]!], within = Math.round(size.stands * (1 - (d.camps.length ? WAR.place.outside : 0))), share = within / (sides.length + MIDDLE);
  const out = all.map(([dx, dz, r], i): Quarter => { const last = i === all.length - 1; return { key: `q${i}`, name: last ? 'middle' : NAMES[i % NAMES.length]!, x: d.x + dx * (last ? 1 : 1.12), z: d.z + dz * (last ? 1 : 1.12), r: Math.min(r, last ? 40 : 34), men: Math.round(share * (last ? MIDDLE : 1)), officer: i >= all.length - OFFICERS[kind] }; });
  made.set(d, out); return out;
}
export const freshQuarters = (d: NodeDef, hitAt: number): CampState[] => quartersOf(d).map((q) => ({ men: q.men, full: q.men, hitAt, ...(q.officer ? { officer: true as const } : {}) }));
