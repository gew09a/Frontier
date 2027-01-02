import type { LandId, NodeId } from '../types.ts';
import type { WallWar } from './ours/rules.ts';
import type { Net, OutpostId, Side, SiteId } from './types.ts';

/** One outpost in the war. Plain JSON. */
export interface OutpostWar {
  /** Whose it is; null: nobody's, or only held. */ by: Side | null; /** Since when. */ at: number;
  men: number; /** So many of them are out after somebody behind their line (deep/), and come back if they can. */ lent?: number; /** 0 to 4: how far it has grown (tuning.ts, `Stage`). */ built: number; /** Loads of timber and canvas that lie there and are not built in yet, or not yet on a wagon. */ stuff: number;
  /** Since when it has been at the front, and since when it is behind it. */ front?: number; rear?: number; /** What stood there and has been taken down, or is just coming down: how far it had grown, and when somebody last pulled at it. */ trace?: { was: number; at: number };
  /** What still stands there of whoever had it before: his tents do not vanish when the banner changes, whoever has it now clears them away. */ ruin?: { of: Side; built: number };
  /** Of theirs (mesh/): since when it is a camp; since when it is cut off, and how many were left when they gave up; since when nobody backs it. */ /** Whoever commanded there has fallen, and nobody has come to take his place (mesh/chief.ts). */ fallen?: true; camp?: number; cut?: number; gives?: number; dry?: number;
  /** Of ours (ours/): which way it looks, in sixteenths of a turn; the strong point it belongs to, itself if it is one; and since when that one is lost. */ face?: number; under?: OutpostId; lostAt?: number;
  /** How much has happened here lately: they send more, and build higher. */ heat: number;
  /** Of theirs: its men have left to push back, and nobody is sent there until then. */ short?: number;
  /** When we took it last: what has been taken lately, and lies together, is a push (push/). */ won?: number;
  /** Last time somebody fell here. */ hitAt?: number; /** Since when nobody is there, or there are more than are needed. */ idle?: number;
  /**
   * Taken, and not yet anybody's: whoever `by` is has thrown out the others and stands there. It is theirs only when men of theirs have come on foot from their own ground and it is joined
   * to that (held.ts); if he leaves before, it goes back to `was`. `alone`: since when nobody of them has been there; `nextAt`: when the others send the next ones to take it back; `came`: the men who are to join it to their own ground are there.
   */
  held?: { by: Side; was: Side | null; at: number; alone?: number; nextAt: number; came?: true; /** When men last set out to join it. */ sentAt?: number; /** How often the others have come for it so far. */ tries?: number };
  /** The others have come for it. */ fight?: { left: number; came: number; from: SiteId; at: number };
}
/** Some of them on the way from one site to the next, on foot. */
export interface Band {
  id: number; side: Side; /** To stay there; to join one that is held to their own ground; to take one of the others'; with a wagon, to stay; home. */ job: 'man' | 'join' | 'take' | 'haul' | 'home' | /** Along the line, from one strong point to the next and back. */ 'round'; /** How often they have turned: each time their way is another one. */ turn?: number; /** Of theirs who come for one of ours: a few out of a small node; a camp that wants one back; a town that strikes out; a column to a town that is shut in; whoever is cut off and has come to his end. */ why?: 'push' | 'retake' | 'sally' | 'relief' | 'last' | /** What a camp or a town has gathered against a push of ours. */ 'back' | /** To a town that is being stormed (mesh/help.ts); their job is `home`. */ 'help'; /** Loads on their wagon, or on their backs. */ load: number; men: number; /** How many set out, and from where. */ came: number; home: SiteId; /** When somebody of ours was last at blows with them on the road. */ metAt?: number;
  /** The last site they passed, those to come, and metres on the way to the next. */ from: SiteId; via: SiteId[]; at: number;
}
/** Where we are pushing, as they see it (push/see.ts): never written into, a new list takes its place. Plain JSON. */
export interface Push {
  readonly id: number; /** Since when. */ readonly since: number; /** The middle of what has been taken, and the one of it that is furthest out. */ readonly x: number; readonly z: number; readonly tip: OutpostId;
  /** How much has been taken lately, and how many of us are there, evened out; how seriously they take it: 0 to about 1.3. */ readonly mass: number; readonly people: number; readonly force: number;
  /** How many of us go together, the largest number at one spot, evened out as well. */ readonly knot: number;
  /** What it threatens: camps and spots worth one, the next first; and the town behind them. */ readonly ahead: readonly OutpostId[]; readonly town: NodeId | null;
  /** When they mean to push back next; and who gathers for it just now (push/back.ts). */ readonly nextAt?: number; readonly party?: Party; /** How many have left so far. */ readonly rounds?: number;
}
/** So many of theirs gather at a camp or a place of theirs, to go for one of ours, until then. */
export interface Party { readonly at: SiteId; readonly aim: OutpostId; readonly men: number; readonly since: number; readonly until: number; /** We have heard of it; since when enough of them are there. */ readonly told?: true; readonly ready?: number }
/** A place of theirs whose ground we are taking. `cut`: since when it is shut in; it goes on counting for a while after the ring has been broken open (`open`), with everything as it stood. */
export interface TownWar { cut?: number; open?: number; /** When it strikes out next. */ sallyAt: number; /** Of ours right round what it still has, as long as it was shut in; who gathers against that (mesh/ring.ts), how many have left so far; how many of us have been about lately, and when somebody last looked. */ ring?: OutpostId[]; blow?: Party & { readonly turned?: true }; blows?: number; us?: number; sawAt?: number }
export interface OutpostsWar {
  /** Of the net it belongs to: on another land it begins anew. */ key: string;
  posts: Record<OutpostId, OutpostWar>; bands: Band[]; ids: number;
  /** Loads of timber and canvas in each place, whoever has it. */ stock: Record<NodeId, number>;
  /** When they look round again who is needed where, and when the next attack may set out; and where one of the larger ones has been sent lately, so that nobody else comes there until then. */ lookAt: number; pressAt: number; struck?: readonly { readonly at: SiteId; readonly until: number }[]; /** Which of the two sides has looked last: they take turns; and which of the four rounds of it was the last (step.ts). */ turn: Side; phase?: number; /** When somebody last looked at who is shut in. */ shutAt?: number; /** Of a place of theirs: when somebody last set out to help it against a storm. */ helped?: Record<NodeId, number>;
  /** Our own line, stretch by stretch (ours/ring.ts says what they are called), and who waits at the portal to go there. Left out: not begun. */ line?: Record<string, WallWar>; reserve?: number; /** So many of ours have fallen and nobody has taken their places yet. */ fell?: number;
  /** Places of theirs, and jobs they come for, to which our line has come: nobody of theirs is there any more, and nobody comes back (haunts/theirs.ts says when, and what they are called). */ gone?: readonly string[];
  /** Where we are pushing just now. Left out: nowhere. */ pushes?: readonly Push[]; /** When somebody last looked. */ sawAt?: number;
  /** Of each place of theirs: how much it has left in store, 1 to 0 (pace.ts, `starve`). Left out: all of it. */ food?: Record<NodeId, number>; /** Of each place of theirs: how many lie ready round it for the front (war.ts). Left out: as many as there can be. */ field?: Record<NodeId, number>;
  /** Of theirs (mesh/): ms on which somebody has played since the campaign began; men on their way to a gate of the zone, by zone; when the next few leave a small node, and the next patrol a camp; of a place: since when it is shut in, and when it strikes out next, and when the next one sends a column. */
  age?: number; due?: Record<LandId, number>; pushAt?: number; roundAt?: number; towns?: Record<NodeId, TownWar>; /** Of those who were on their way to help a place against a storm: who has been stopped there lately (mesh/help.ts). */ stopped?: Record<NodeId, readonly { readonly at: number; readonly men: number }[]>;
  /** How many were ours in every hour of the last day (pace.ts). */ tide?: { day: number[]; at: number }; /** How many of us have been on, evened out. */ crowd?: number;
}
/** A copy that may be written to. */
export function copyOutposts(o: OutpostsWar): OutpostsWar {
  const posts: Record<OutpostId, OutpostWar> = {}; for (const id in o.posts) { const p = { ...o.posts[id as OutpostId]! }; if (p.fight) p.fight = { ...p.fight }; if (p.held) p.held = { ...p.held }; if (p.trace) p.trace = { ...p.trace }; if (p.ruin) p.ruin = { ...p.ruin }; posts[id as OutpostId] = p; }
  return { ...o, posts, stock: { ...o.stock }, ...(o.line ? { line: Object.fromEntries(Object.entries(o.line).map(([k, w]) => [k, { ...w }])) } : {}), ...(o.tide ? { tide: { ...o.tide, day: [...o.tide.day] } } : {}), ...(o.food ? { food: { ...o.food } } : {}), ...(o.field ? { field: { ...o.field } } : {}), ...(o.helped ? { helped: { ...o.helped } } : {}), ...(o.stopped ? { stopped: { ...o.stopped } } : {}), ...(o.due ? { due: { ...o.due } } : {}), ...(o.towns ? { towns: Object.fromEntries(Object.entries(o.towns).map(([k, t]) => [k, { ...t }])) } : {}), bands: o.bands.map((b) => ({ ...b, via: [...b.via] })) };
}
/** What the front has to know of the places: whose each is (null: fought over), how many live there, how many of them can be spared, and somebody who comes or goes. */
export interface Places { side(id: NodeId): Side | null; /** Our banner has just gone up there, or is about to, and they want it back. */ contested?(id: NodeId): boolean; men(id: NodeId): number; /** `urgent`: we have broken in on its ground, and its reserve may go. */ spare(id: NodeId, urgent?: boolean): number; move(id: NodeId, n: number): void; /** Places in whose ground our men can stay (pace.ts, `reachOf`); left out: everywhere. */ reach?(): ReadonlySet<NodeId>; /** Of a place of theirs: how many are missing there. */ lack?(id: NodeId): number; /** So many lie ready round it, and so many of these are called away for its own help; and so many of us are storming it just now. */ ready?(id: NodeId): number; /** And so many it has when nobody is missing, as it is fed. */ whole?(id: NodeId): number; /** For so many more there is room in what is left of it. */ room?(id: NodeId): number; call?(id: NodeId, n: number): void; /** So much time has passed for those who were hurt there. */ mend?(id: NodeId, ms: number): void; stormed?(id: NodeId): number; /** How many of us are at a place or right round it. */ about?(id: NodeId): number }
export const sideOf = (net: Net, o: OutpostsWar, p: Pick<Places, 'side'>, site: number): Side | null => { const s = net.sites[site]!; return s.post ? (o.posts[s.post.id]?.by ?? null) : p.side(s.id as NodeId); };
export const warAt = (net: Net, o: OutpostsWar, site: number): OutpostWar | null => { const p = net.sites[site]!.post; return p ? o.posts[p.id] ?? null : null; };
