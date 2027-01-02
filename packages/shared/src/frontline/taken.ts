import { hypot } from '../exact.ts';
import { contSites } from '../continent/index.ts';
import { LAID_EXITS } from './laid.ts';
import { HALLS } from './halls/list.ts';
import { HAUNTS } from './haunts/list.ts';
import type { FrontPlan } from './types.ts';
import { theDelves } from './wild/delves.ts';

/**
 * Ground on which somebody or something is already: a haunt, a den, a ruin, a war gate, a cache, the door of a hall, a gate out of the zone, and the mouth of a cave, which lies some steps
 * from the spot the cave has in the plan. Whoever puts something out in the country by rule (line/rounds.ts, wild/ground.ts) asks here first.
 */
let mouths: { of: unknown; list: readonly { x: number; z: number }[] } | null = null;
function theMouths(): readonly { x: number; z: number }[] { if (mouths?.of !== contSites()) mouths = { of: contSites(), list: theDelves().flatMap((d) => d.plan.mouths.map((m) => ({ x: m.x, z: m.z }))) }; return mouths.list; }
/** Metres of level ground before the door of a hall, and before a cave. */
const DOOR_M = 26, MOUTH_M = 12, GATE_M = 24;
/** Where no outpost may lie although nothing stands there on the first morning: our scouts, and where our siege camps come (tales/people.ts, war/yards.ts put them in here). */
export const KEPT_FREE: ((plan: FrontPlan) => readonly { readonly x: number; readonly z: number; readonly r: number }[])[] = [];
/** The sawmill, the iron diggings and the burial ground lay here until 2 January and have moved out of our line. The outposts have been laid round them: so that a front that is under way finds its net again, none comes to lie there. */
const ONCE = [{ x: 186, z: -760, r: 62 }, { x: -262, z: -1108, r: 56 }, { x: -462, z: -988, r: 56 }] as const;
export const wasTaken = (x: number, z: number, room = 0): boolean => ONCE.some((o) => hypot(o.x - x, o.z - z) < o.r + room);
export function isTaken(plan: FrontPlan, x: number, z: number, room = 0): boolean {
  const near = (o: { readonly x: number; readonly z: number }, r: number): boolean => { const d = r + room; return Math.abs(o.x - x) < d && Math.abs(o.z - z) < d && hypot(o.x - x, o.z - z) < d; };
  return plan.wilds.some((w) => near(w, w.r)) || HAUNTS.some((h) => near(h, h.r)) || HALLS.some((h) => near(h.at, DOOR_M)) || LAID_EXITS.some((e) => near(e, GATE_M)) || theMouths().some((m) => near(m, MOUTH_M));
}
