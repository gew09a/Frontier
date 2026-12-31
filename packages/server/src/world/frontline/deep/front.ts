import { cutOff, footWay, idsOf, isBesieged, letsGo, menAt, nodeOf, wholeAt, type NodeId, type Pt } from '@frontier/shared/frontline';
import { act } from '../war/run.ts';
import type { FrontWar } from '../war/state.ts';

/**
 * All that "behind the lines" has to know of the front, and the only file that asks for it. Today the places answer, and the line between them. The net of small
 * posts answers the same questions (shared frontline/outposts/ask.ts): `cutOffAt` for `behind`, `nextSite` for `postsNear`, `menOf` for `menOf`. When the war
 * carries it these few bodies change, and nothing else of the prototype. The old pickets are not asked: they go away.
 */
/** Where somebody who runs for help is safe, and whose men come out then. */
export interface Post extends Pt { readonly id: string; readonly name: string; readonly place: NodeId }

/** A spot of theirs where nobody of ours belongs. */
export const behind = (f: FrontWar, x: number, z: number): boolean => cutOff(f.plan, f.war, x, z);
/** In one of their places, or at its walls: there everybody hears it when somebody shouts, and the place has its own bell. */
export const atPlace = (f: FrontWar, x: number, z: number): boolean => f.plan.nodes.some((n) => f.war.nodes[n.id].phase === 'enemy' && (Math.hypot(n.x - x, n.z - z) < n.r + 20 || n.camps.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 24)));
const theirs = (f: FrontWar, id: NodeId): boolean => f.war.nodes[id].phase === 'enemy';
/** The posts one can run to from here, the nearest first, by the crow; none nearer than `least`. */
export function postsNear(f: FrontWar, x: number, z: number, most: number, least = 0): Post[] {
  const out: { p: Post; d: number }[] = [], add = (p: Post): void => { const d = Math.hypot(p.x - x, p.z - z); if (d <= most && d >= least) out.push({ p, d }); };
  for (const id of idsOf(f.plan)) {
    if (!theirs(f, id)) continue; const n = nodeOf(f.plan, id), camps = n.camps.filter((_, i) => (f.war.nodes[id].camps[i]?.men ?? 0) >= 2), c = [...camps].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    add({ id, name: n.name, x: c?.x ?? n.x, z: c?.z ?? n.z, place: id });
  }
  return out.sort((a, b) => a.d - b.d).map((q) => q.p);
}
/** How many live at a place, and how many of them it lets go just now (shared frontline/deep/men.ts); nobody leaves a place that is attacked. The one source of men there is: `takeMen` and `giveBack` go with it. */
export function menOf(f: FrontWar, id: NodeId): { all: number; spare: number } {
  const all = theirs(f, id) ? menAt(f.war, id) : 0; return { all, spare: all === 0 || isBesieged(f.war.nodes[id], f.war.now) ? 0 : letsGo(f.war.nodes[id], wholeAt(f.plan, id), all) };
}
/** Their places, the nearest first. */
export const placesNear = (f: FrontWar, x: number, z: number): NodeId[] => idsOf(f.plan).filter((id) => theirs(f, id)).sort((a, b) => { const p = nodeOf(f.plan, a), q = nodeOf(f.plan, b); return Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z); });
export const placeAt = (f: FrontWar, id: NodeId): Pt & { name: string } => { const n = nodeOf(f.plan, id); return { x: n.banner.x, z: n.banner.z, name: n.name }; };
/** The alarm has been raised there: it wakes, and looks out from now on. */
export function wake(f: FrontWar, id: NodeId): void { act(f, { t: 'bell', node: id }); }
/** So many set out from there, and are missing; so many of them are back. */
export function takeMen(f: FrontWar, id: NodeId, men: number): void { act(f, { t: 'sent', node: id, men }); }
export function giveBack(f: FrontWar, id: NodeId, men: number, fell: number): void { if (men + fell > 0) act(f, { t: 'back', node: id, men, fell }); }
/** The server has come up again, and whoever was out when it went down is out for nobody: they are at home. */
export function allHome(f: FrontWar): void { for (const id of idsOf(f.plan)) { const away = f.war.nodes[id].hunts?.away ?? 0; if (away > 0) giveBack(f, id, away, 0); } }
/** How somebody walks from one spot to another over there. */
export const wayTo = (a: Pt, b: Pt): Pt[] | null => footWay(a, b);
