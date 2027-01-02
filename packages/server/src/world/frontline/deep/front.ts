import { cutOff, nearAt, whose, footWay, idsOf, isBesieged, isKey, siteNo, letsGo, menAt, nodeOf, outpostNet, outpostOf, placeBefore, siteName, wholeAt, type NodeId, type OutpostId, type Pt, type SiteId } from '@frontier/shared/frontline';
import type { EnemyEntity } from '../../../sim/entities.ts';
import { frontIn, outpostSpawn, postsOf } from '../outposts/state.ts';
import { leavesPlace } from '../outposts/yards.ts';
import { act } from '../war/run.ts';
import type { FrontWar } from '../war/state.ts';

/**
 * All that "behind the lines" has to know of the front, and the only file that asks for it. The places answer, and where the front moves (FRONT, outposts/) every outpost of theirs with
 * somebody in it as well: whoever runs for help runs to the nearest, and a few men come out of there and are missing there. The old pickets are not asked: they go away.
 */
/** Where somebody who runs for help is safe, and whose men come out then. */
export interface Post extends Pt { readonly id: string; readonly name: string; readonly place: NodeId }

/** A spot of theirs where nobody of ours belongs. */
export const behind = (f: FrontWar, x: number, z: number): boolean => nearAt(x, z) === null && cutOff(f.plan, f.war, x, z);
/** Behind their line, and that is also all of the land beyond the coast's border. What one loses out there goes by this (trip.ts), and nobody wakes up here. */
export const beyond = (f: FrontWar, x: number, z: number): boolean => cutOff(f.plan, f.war, x, z);
/** On ground of ours. */
export const onOurs = (f: FrontWar, x: number, z: number): boolean => whose(f.plan, f.war, x, z) === 'ours';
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
  for (const d of f.war.front ? postsOf(f) : []) if (Math.hypot(d.x - x, d.z - z) >= OWN_M && holds(f, d.id) >= 1) add({ id: d.id, name: siteName(f.plan, d.id), x: d.x, z: d.z, place: placeBefore(f.plan, d) });
  return out.sort((a, b) => a.d - b.d).map((q) => q.p);
}
/** Nearer than this it is his own fire, and there is nobody there who could help. */
const OWN_M = 60, /** So many stay when some go out from there. */ STAY = 2, /** And in a camp, which has others to look after. */ CAMP_STAYS = 5;
/** So many of theirs sit at an outpost. */
const holds = (f: FrontWar, id: OutpostId): number => { const w = f.war.front?.posts[id]; return w?.by === 'theirs' ? w.men : 0; };
const isPost = (id: SiteId): id is OutpostId => !id.includes('.');
/** The outposts round a spot that can send some out, the nearest first: for a few of us that is enough. */
export const postsWithMen = (f: FrontWar, x: number, z: number, most: number): OutpostId[] => (f.war.front ? postsOf(f) : []).filter((d) => Math.hypot(d.x - x, d.z - z) < most && menOf(f, d.id).spare >= 3).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).map((d) => d.id);
/** How many live at a place, and how many of them it lets go just now (shared frontline/deep/men.ts); nobody leaves a place that is attacked. The one source of men there is: `takeMen` and `giveBack` go with it. */
export function menOf(f: FrontWar, id: SiteId): { all: number; spare: number } {
  if (isPost(id)) { const men = holds(f, id); return { all: men, spare: f.war.front!.posts[id]!.fight ? 0 : Math.max(0, Math.floor(men) - (isKey(outpostNet(f.plan), siteNo(outpostNet(f.plan), id)) ? CAMP_STAYS : STAY)) }; }
  const all = theirs(f, id) ? menAt(f.war, id) : 0; return { all, spare: all === 0 || isBesieged(f.war.nodes[id], f.war.now) ? 0 : letsGo(f.war.nodes[id], wholeAt(f.plan, id), all) };
}
/** Their places, the nearest first. */
export const placesNear = (f: FrontWar, x: number, z: number): NodeId[] => idsOf(f.plan).filter((id) => theirs(f, id)).sort((a, b) => { const p = nodeOf(f.plan, a), q = nodeOf(f.plan, b); return Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z); });
export const placeAt = (f: FrontWar, id: SiteId): Pt & { name: string } => { if (isPost(id)) { const d = outpostOf(outpostNet(f.plan), id)!; return { x: d.x, z: d.z, name: siteName(f.plan, id) }; } const n = nodeOf(f.plan, id); return { x: n.banner.x, z: n.banner.z, name: n.name }; };
/** The alarm has been raised there: it wakes, and looks out from now on. */
export function wake(f: FrontWar, id: NodeId): void { act(f, { t: 'bell', node: id }); }
/** So many set out from there, and are missing; so many of them are back. */
export function takeMen(f: FrontWar, id: SiteId, men: number): void { act(f, isPost(id) ? { t: 'front', d: { t: 'lend', id, n: men } } : { t: 'sent', node: id, men }); }
export function giveBack(f: FrontWar, id: SiteId, men: number, fell: number): void { if (men + fell > 0) act(f, isPost(id) ? { t: 'front', d: { t: 'back', id, n: men, fell } } : { t: 'back', node: id, men, fell }); }
/** The server has come up again, and whoever was out when it went down is out for nobody: they are at home. */
export function allHome(f: FrontWar): void { for (const id of idsOf(f.plan)) { const away = f.war.nodes[id].hunts?.away ?? 0; if (away > 0) giveBack(f, id, away, 0); } for (const [id, w] of Object.entries(f.war.front?.posts ?? {})) if (w.lent) giveBack(f, id as OutpostId, w.lent, 0); }
/** One of those who sit in the ring round us: everybody knows where the front is, so nobody there runs to tell. Or everyone who tries his hand at one of their small posts would have six more on him. */
export const inRing = (f: FrontWar, e: EnemyEntity): boolean => { const q = outpostSpawn(e.slot?.spawn); return q !== null && frontIn(f.zone)?.wires.get(q.outpost)?.front === true; };
/** He has run away from his fire for good, and is missing there like one who has fallen. Otherwise nobody is left to be seen, and still nobody can raise a banner over it. */
export function leftPost(f: FrontWar, e: EnemyEntity): void { const q = outpostSpawn(e.slot?.spawn); if (!q) return; leavesPlace(f, q.outpost, q.man); act(f, { t: 'front', d: { t: 'fell', id: q.outpost, n: 1 } }); }
/** Metres to where feet have trodden everything down round a fire of theirs or ours; below nothing one stands on it. */
const YARD_M = 7.5, CAMP_YARD_M = 15;
export function trodden(f: FrontWar, x: number, z: number): number {
  let m = Infinity; for (const d of f.war.front ? postsOf(f) : []) { const far = Math.hypot(d.x - x, d.z - z); if (far > m + CAMP_YARD_M) continue; const w = f.war.front!.posts[d.id]; if (w && (w.men >= 1 || w.built >= 1)) m = Math.min(m, far - (isKey(outpostNet(f.plan), siteNo(outpostNet(f.plan), d.id)) ? CAMP_YARD_M : YARD_M)); } return m;
}
/** How somebody walks from one spot to another over there. */
export const wayTo = (a: Pt, b: Pt): Pt[] | null => footWay(a, b);
