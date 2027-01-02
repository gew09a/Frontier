import { outpostNet, postsRound, type Band, type NodeId, type OutpostDef, type OutpostId, type OutpostsWar, type WireOutpost } from '@frontier/shared/frontline';
import type { EnemyEntity, Entity } from '../../../sim/entities.ts';
import { isHeld } from '../../../sim/ai/scuffle.ts';
import type { CellSpawn } from '../../../sim/regions.ts';
import type { Zone } from '../../../sim/zone.ts';
import type { FrontWar } from '../war/state.ts';

/** The front (shared/src/frontline/outposts) as flesh and timber for whoever is near enough to see it. What nobody is near is a few numbers, and the war keeps them (`War.front`). */
export interface Spot { x: number; z: number }
/** One outpost somebody is near. */
export interface Camp {
  readonly d: OutpostDef; wire: WireOutpost;
  /** What is built there (outposts/yard.ts, `viewKeyOf`); empty: nothing yet. */ built: string;
  /** Who is there, place by place in the order of the yard: a number of his own for everybody who has ever sat there, 0 for nobody. */ men: number[]; /** Which of these numbers commands there, if anybody does (shared mesh/chief.ts). */ chief?: number;
  /** As text: when it changes its cells are asked again. */ life: string;
  /** Those who have just come here on foot, where they are: the next ones to sit down here come from there and not out of the ground. `after`: they have higher numbers than this one. */ come: (Spot & { after: number; until: number })[];
  /** Who has come to take it, by entity id. */ foes: Set<number>;
  /** Something is being put up or pulled down: how much of it stood there when somebody last looked, and until when hammers go. */ was: number; busyUntil: number;
  /** Since when one of us stands there and nobody of theirs is to be seen, though some are counted there. */ bare?: number; /** Of those who have come for it, whoever is nowhere near it: since when, by entity id. */ late?: Map<number, number>;
}
/** Some of them on the road whom somebody can see. */
export interface Column {
  readonly side: 'ours' | 'theirs'; /** By entity id: which of them. */ readonly men: Map<number, number>; /** Their wagon. */ cart: number | null; /** Metres along the whole of their way, as it is shown. */ at: number;
  /** All of their way. */ way: readonly (readonly [number, number])[]; /** Loads on it. */ load: number; /** The site they go to, and what for. */ to: string; /** How often they had turned when it was looked at last. */ turn: number; job: Band['job']; /** They go as one: four abreast, and whoever is struck has all of them beside him (shared push/back.ts). */ body: boolean; /** They come to help a town that is being stormed. */ helps: boolean;
}
export interface Front {
  camps: Map<OutpostId, Camp>; columns: Map<number, Column>; /** The banner of ours that is just going up, 0 to 1. */ raise: Map<OutpostId, number>;
  /** All that has to be said of anybody's outposts, as of the last step; what is not in it is theirs and empty. */ wires: Map<OutpostId, WireOutpost>;
  told: Map<OutpostId, string>; toldBands: Set<number>; toldRoad: string; toldShut: string; toldGathers: string; /** How many places of theirs they had given up when that was last told. */ toldGone: number; bandsAt: number; stepAt: number; /** When the second half of the step is due (part.ts); 0: it is done. */ halfAt: number; rolledAt: number; ids: number;
  /** Of theirs: who is on his way to his place in a yard. */ walking: Set<number>;
}
export interface OutpostSpawn extends CellSpawn { outpost: OutpostId; man: number; stage: 0; /** He commands there. */ chief?: true }
export const outpostSpawn = (s: object | null | undefined): OutpostSpawn | null => (s && 'outpost' in s ? (s as OutpostSpawn) : null);

const fronts = new WeakMap<Zone, Front>();
export const openIn = (zone: Zone): Front => { const f: Front = { camps: new Map(), columns: new Map(), raise: new Map(), wires: new Map(), told: new Map(), toldBands: new Set(), toldRoad: '[]', toldShut: '[]', toldGathers: '[]', toldGone: 0, bandsAt: 0, stepAt: 0, halfAt: 0, rolledAt: zone.now, ids: 0, walking: new Set() }; fronts.set(zone, f); return f; };
export const frontIn = (zone: Zone): Front | undefined => fronts.get(zone);
/** The rules' own state of it. Only where the front moves at all (`FRONT_ON`). */
export const warOf = (f: FrontWar): OutpostsWar => f.war.front!;
export const emptyWire = (id: OutpostId): WireOutpost => ({ id, by: 'theirs', men: 0, lvl: 0 });

const lists = new WeakMap<object, readonly OutpostDef[]>();
export function postsOf(f: FrontWar): readonly OutpostDef[] { const net = outpostNet(f.plan); let l = lists.get(net); if (!l) lists.set(net, l = net.sites.flatMap((s) => (s.post ? [s.post] : []))); return l; }
/** The place that would send its men there: how strong they are and what they wear is known of places. */
export function placeBy(f: FrontWar, d: OutpostDef): NodeId {
  if (d.of) return d.of; let best = f.plan.nodes[0]!, m = Infinity; for (const n of f.plan.nodes) { const q = Math.hypot(n.x - d.x, n.z - d.z); if (n.ring > 0 && q < m) { m = q; best = n; } } return best.id;
}
/** The nearest one to a spot, for whoever wants to know where he is (tests, the game master, /front). */
export function postNear(f: FrontWar, x: number, z: number, ask: (id: OutpostId) => boolean = () => true): OutpostDef | null { let best: OutpostDef | null = null, m = Infinity; for (const d of postsOf(f)) { const q = Math.hypot(d.x - x, d.z - z); if (q < m && ask(d.id)) { m = q; best = d; } } return best; }
export const postsAround = (f: FrontWar, id: NodeId): OutpostId[] => postsRound(f.plan, id).map((p) => p.id);

/** At blows with one of us, or with a soldier. */
export const fights = (e: EnemyEntity): boolean => e.threat.entries.size > 0 || isHeld(e);
export const isUp = (e: Entity | undefined): e is Entity => e !== undefined && e.state !== 'dead';
