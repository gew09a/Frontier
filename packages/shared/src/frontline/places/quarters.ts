import { cos, sin } from '../../exact.ts';
import type { CampState } from '../state.ts';
import { PLACE_SIZE } from '../size.ts';
import { WAR } from '../tuning.ts';
import type { NodeDef } from '../types.ts';
import { QUARTERS, THEMES, lobesOf, type Lobe } from './grounds.ts';
import { streetsOf } from './streets.ts';
import { placeOf } from './types.ts';

/**
 * A place of theirs from within, quarter by quarter: the lobes of its level ground (grounds.ts), the one farthest from the middle first and the middle, where
 * whoever commands has his seat, last. In each stand squads of the size its group is made for, and in some of them an officer who is a fight of his own. Towns
 * and war camps have streets instead (streets.ts). A land needs no line for this: more ground is more quarters.
 */
export interface Quarter { readonly key: string; /** In a sentence, behind "the". */ readonly name: string; readonly x: number; readonly z: number; readonly r: number; readonly men: number; readonly officer: boolean }
/** The middle has so much more of them than each of the others. */
const MIDDLE = 1.35;
const made = new WeakMap<NodeDef, readonly Quarter[]>();
/** Without a drawn ground: as if there were three lobes round the middle. */
const plain = (d: NodeDef): readonly Lobe[] => [...[0.6, 2.7, 4.8].map((a, i): Lobe => ({ x: d.x + sin(a) * d.r * 0.32, z: d.z + cos(a) * d.r * 0.32, r: d.r * 0.24, theme: QUARTERS[placeOf(d)].themes[i % QUARTERS[placeOf(d)].themes.length]!, last: false, stage: 0 })), { x: d.x, z: d.z, r: d.r * 0.3, theme: 'middle', last: true, stage: 2 }];
/** What people call it: two of a kind are the far one, which one meets first, and the near one. */
const named = (all: readonly Lobe[], i: number): string => { const { theme } = all[i]!, { name } = THEMES[theme]; return all.filter((o) => o.theme === theme).length < 2 ? name : `${all.findIndex((o) => o.theme === theme) === i ? 'outer' : 'inner'} ${name}`; };
export function quartersOf(d: NodeDef): readonly Quarter[] {
  if (d.ring === 0 || streetsOf(d)) return []; const had = made.get(d); if (had) return had;
  const kind = placeOf(d), size = PLACE_SIZE[kind], drawn = lobesOf(d), all = drawn.length ? drawn : plain(d), within = Math.round(size.stands * (1 - (d.camps.length ? WAR.place.outside : 0))), share = within / (all.length - 1 + MIDDLE);
  const out = all.map((o, i): Quarter => ({ key: `q${i}`, name: named(all, i), x: o.x, z: o.z, r: Math.min(o.r, o.last ? 40 : 34), men: Math.round(share * (o.last ? MIDDLE : 1)), officer: i >= all.length - QUARTERS[kind].officers }));
  made.set(d, out); return out;
}
export const freshQuarters = (d: NodeDef, hitAt: number): CampState[] => quartersOf(d).map((q) => ({ men: q.men, full: q.men, hitAt, ...(q.officer ? { officer: true as const } : {}) }));
