import { FRONT_PLAN } from '../plan.ts';
import { depthOf, isSeat } from '../theatre.ts';
import { landOf, type NodeDef, type NodeId } from '../types.ts';
import { isHeld, standOf, type FrontNow } from './view.ts';

/**
 * What people talk about when nobody wants anything of them: how the war stands, read off the land alone, so that both sides of the wire hear the same.
 * `lost`: a place we had begun to build is theirs again. `won`: the main place of the first land is ours. `far`: something further in than the first two
 * places is. `begun`: anything is. The first of these that is true, and that somebody has something to say about (PersonRow.says), is what he says.
 */
export const MOODS = ['lost', 'won', 'far', 'begun'] as const;
export type Mood = (typeof MOODS)[number];
export type Moods = Readonly<Partial<Record<Mood, readonly string[]>>>;

const HOME = FRONT_PLAN.lands[0]!.id, PLACES: readonly NodeDef[] = FRONT_PLAN.nodes.filter((n) => n.ring > 0);
const deepest = (l: readonly NodeDef[]): NodeDef | undefined => l.reduce<NodeDef | undefined>((a, b) => (a && depthOf(FRONT_PLAN, a.id) >= depthOf(FRONT_PLAN, b.id) ? a : b), undefined);
/** We had put something up there. What is left of it stands there burnt until we come back. */
const wasOurs = (v: FrontNow, d: NodeDef): boolean => standOf(v.nodes[d.id]) === 'theirs' && Object.values(v.nodes[d.id].plots).some((p) => p > 0);
/** Which place it is about; undefined: nobody says that just now. */
const ABOUT: Readonly<Record<Mood, (v: FrontNow) => NodeDef | undefined>> = {
  lost: (v) => deepest(PLACES.filter((d) => wasOurs(v, d))),
  won: (v) => PLACES.find((d) => landOf(d.id) === HOME && isSeat(d) && isHeld(v, d.id)),
  far: (v) => deepest(PLACES.filter((d) => (d.ring > 1 || landOf(d.id) !== HOME) && isHeld(v, d.id))),
  begun: (v) => deepest(PLACES.filter((d) => isHeld(v, d.id))),
};
/** What he says of the war, with the name of the place in it. Null: nothing of it concerns him just now. Nobody talks about the place he stands in as if it were elsewhere (`home`). */
export function saysOfWar(says: Moods, v: FrontNow, home: NodeId): readonly string[] | null {
  for (const m of MOODS) {
    const lines = says[m], d = lines && ABOUT[m](v);
    if (d && d.id !== home) return lines.map((l) => l.replaceAll('{place}', d.name.replace(/^The /, 'the ')).replace(/(^|[.!?]\s+)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase()));
  }
  return null;
}
