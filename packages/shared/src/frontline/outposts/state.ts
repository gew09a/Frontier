import { hypot } from '../../exact.ts';
import { hashString } from '../../rng.ts';
import { placeOf } from '../places/types.ts';
import { homeOf } from '../theatre.ts';
import type { FrontPlan, NodeDef, NodeId } from '../types.ts';
import { netOf } from './net.ts';
import { BEGIN, PRESS, STUFF } from './tuning.ts';
import type { Net, OutpostId, Side, SiteId } from './types.ts';

/** One outpost in the war. Plain JSON. */
export interface OutpostWar {
  /** Whose it is; null: nobody's, or only held. */ by: Side | null; /** Since when. */ at: number;
  men: number; /** 0 to 4: how far it has grown (tuning.ts, `Stage`). */ built: number; /** Loads of timber and canvas that lie there and are not built in yet, or not yet on a wagon. */ stuff: number;
  /** Since when it has been at the front, and since when it is behind it. */ front?: number; rear?: number; /** What stood there and has been taken down, or is just coming down: how far it had grown, and when somebody last pulled at it. */ trace?: { was: number; at: number };
  /** How much has happened here lately: they send more, and build higher. */ heat: number;
  /** Last time somebody fell here. */ hitAt?: number; /** Since when nobody is there, or there are more than are needed. */ idle?: number;
  /**
   * Taken, and not yet anybody's: whoever `by` is has thrown out the others and stands there. It is theirs only when men of theirs have come on foot from their own ground and it is joined
   * to that (held.ts); if he leaves before, it goes back to `was`. `alone`: since when nobody of them has been there; `nextAt`: when the others send the next ones to take it back; `came`: the men who are to join it to their own ground are there.
   */
  held?: { by: Side; was: Side | null; at: number; alone?: number; nextAt: number; came?: true; /** When men last set out to join it. */ sentAt?: number };
  /** The others have come for it. */ fight?: { left: number; came: number; from: SiteId; at: number };
}
/** Some of them on the way from one site to the next, on foot. */
export interface Band {
  id: number; side: Side; /** To stay there; to join one that is held to their own ground; to take one of the others'; with a wagon, to stay; home. */ job: 'man' | 'join' | 'take' | 'haul' | 'home'; /** Loads on their wagon, or on their backs. */ load: number; men: number; /** How many set out, and from where. */ came: number; home: SiteId;
  /** The last site they passed, those to come, and metres on the way to the next. */ from: SiteId; via: SiteId[]; at: number;
}
export interface OutpostsWar {
  /** Of the net it belongs to: on another land it begins anew. */ key: string;
  posts: Record<OutpostId, OutpostWar>; bands: Band[]; ids: number;
  /** Loads of timber and canvas in each place, whoever has it. */ stock: Record<NodeId, number>;
  /** When they look round again who is needed where, and when the next attack may set out. */ lookAt: number; pressAt: number; /** Which of the two sides has looked last: they take turns. */ turn: Side;
}
/** Round the portal it is ours from the first morning on, and they never come so far. */
export const isHomely = (plan: FrontPlan, net: Net, site: number): boolean => { const home = homeOf(plan), s = net.sites[site]!; return s.id === home.id || (s.post !== null && hypot(s.x - home.x, s.z - home.z) < BEGIN.quiet); };
/** Whether this one is one of the gaps of the first days: never on a road, there somebody always sits. */
export const isGap = (net: Net, site: number): boolean => { const p = net.sites[site]!.post; return p !== null && !p.road && (p.lie === 'open' || p.lie === 'wood' || hashString(`gap ${p.id}`) % 100 < BEGIN.gaps); };
export const stuffKind = (n: NodeDef): keyof typeof STUFF.holds => (n.ring === 0 ? 'home' : placeOf(n));
/** Ours round the portal and round every place that is ours, all the rest theirs; nobody there yet (step.ts, `beginOutposts`). */
export function newOutposts(plan: FrontPlan, p: Pick<Places, 'side'>, now: number): OutpostsWar {
  const net = netOf(plan), posts: Record<OutpostId, OutpostWar> = {};
  net.sites.forEach((s, i) => { if (s.post) posts[s.post.id] = { by: isHomely(plan, net, i) || (s.post.of !== null && s.post.of !== homeOf(plan).id && p.side(s.post.of) === 'ours') ? 'ours' : 'theirs', at: now, men: 0, built: 0, stuff: 0, heat: 0 }; });
  return { key: net.key, posts, stock: Object.fromEntries(plan.nodes.map((n) => [n.id, STUFF.holds[stuffKind(n)]])), bands: [], ids: 1, lookAt: now, pressAt: now + PRESS.welcome, turn: 'ours' };
}
/** A copy that may be written to. */
export function copyOutposts(o: OutpostsWar): OutpostsWar {
  const posts: Record<OutpostId, OutpostWar> = {}; for (const id in o.posts) { const p = o.posts[id as OutpostId]!; posts[id as OutpostId] = { ...p, ...(p.fight ? { fight: { ...p.fight } } : {}), ...(p.held ? { held: { ...p.held } } : {}), ...(p.trace ? { trace: { ...p.trace } } : {}) }; }
  return { ...o, posts, stock: { ...o.stock }, bands: o.bands.map((b) => ({ ...b, via: [...b.via] })) };
}
/** What the front has to know of the places: whose each is (null: fought over), how many live there, how many of them can be spared, and somebody who comes or goes. */
export interface Places { side(id: NodeId): Side | null; men(id: NodeId): number; spare(id: NodeId): number; move(id: NodeId, n: number): void }
export const sideOf = (net: Net, o: OutpostsWar, p: Pick<Places, 'side'>, site: number): Side | null => { const s = net.sites[site]!; return s.post ? (o.posts[s.post.id]?.by ?? null) : p.side(s.id as NodeId); };
export const warAt = (net: Net, o: OutpostsWar, site: number): OutpostWar | null => { const p = net.sites[site]!.post; return p ? o.posts[p.id] ?? null : null; };
