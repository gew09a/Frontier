import { hashString, type ServerMsg } from '@frontier/shared';
import { AWAY, READ_AGAIN, type BookLine } from '@frontier/shared/frontline';
import type { FrontPlan, Good, News, NodeId, NodeLayout, OutpostId, War, WireNode } from '@frontier/shared/frontline';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import type { FrontChange } from '../types.ts';
import type { Zone } from '../../../sim/zone.ts';

/** The war while the server runs: the rules' own state (shared/src/frontline), and who of it is flesh and blood at the moment because somebody can see it. */
export interface FrontWar {
  zone: Zone; plan: FrontPlan; war: War;
  tell(msg: ServerMsg): void; save: ((w: War) => void) | null;
  /** Characters who have given it something in this step, or taken something out of it: they are stored together with it or not at all (together). */ bound: Set<string>;
  /** What other parts want to have saved with it. */ also: (() => Pick<FrontChange, 'trouble' | 'caches' | 'halls' | 'about' | 'council' | 'orders'>)[];
  /** Dev: the war's clock runs so many times as fast. */ fast: number;
  lastAt: number; stepAt: number; saveAt: number; sendAt: number; sweepAt: number;
  sites: Map<NodeId, Site>;
  /** Who of theirs is out for what: at a banner, at a wagon, or on the march. */
  foes: Map<number, Errand>;
  soldiers: Map<number, Soldier>;
  carts: Map<number, Cart>;
  /** Without orders, until nobody sees them go. */ stragglers: Set<number>;
  /** Who marches with whom, by the player's entity id, and when each may blow the horn again, by selfOf: whoever goes and comes back is the same man. */ squads: Map<number, Squad>; hornAt: Map<string, number>;
  gates: Map<NodeId, Gate>;
  /** What is left of lost wagons, by entity id: what is still in it, and for whom. */ wrecks: Map<number, { good: Good; n: number; to: NodeId; until: number }>;
  /** When each player was last told of something far away, by entity id. */ farAt: Map<number, number>;
  /** Whoever works at something goes on by himself until he moves: what he has just finished, by the player's entity id. */ busy: Map<number, number>;
  toldConvoys: string; toldLands: string; toldPickets: Map<string, string>;
  /** Zone time at which somebody last did something for a node or a wagon, by entity id: they get something for it. */
  hands: Map<string, Map<number, number>>;
  /** Nodes to be laid out before anybody gets there, and when the next one is. */ ahead: NodeId[]; aheadAt: number;
  /** The last pages of the book: what is read again (shared/src/frontline/away.ts). */ book: BookLine[]; /** What has happened and is not in the book yet. */ history: { node: NodeId | null; kind: string; text: string }[];
}
/** One node as it stands there. */
export interface Site {
  id: NodeId; wire: WireNode; gist: string;
  /** What is built from it, and under which name; null: nobody has been near yet. */ layout: NodeLayout | null; built: string;
  /** Who of each outer camp is alive, by his number. */ roster: boolean[][]; /** The same of each quarter within. */ quarters: boolean[][]; /** The same of each stage of a town (streets.ts). */ streets: boolean[][];
  /** What lives there, as text: when it changes the cells round it are asked again. */ life: string;
}
export type Errand = { t: 'banner'; node: NodeId } | /** He has come for a picket of ours. */ { t: 'picket'; picket: string } | /** He has come for an outpost of ours; he is on the road with others of his (outposts/). */ { t: 'outpost'; id: OutpostId } | { t: 'band'; band: number } | /** He has come to help a place of theirs that is being stormed, and is there (outposts/bands.ts). */ { t: 'helper'; node: NodeId } | /** He has had enough and runs there: to the next stage of his town, in which he counts, or away for good (streets.ts). */ { t: 'flee'; node: NodeId; stage: 0 | 1 | 2 | null; to: { x: number; z: number }; /** Since when he runs. */ since: number; /** Where he was when somebody last looked, and when that was: whoever has not got on since tries another way. */ was?: { x: number; z: number; at: number; tries: number } } | /** For a stage of his town that we have just taken. */ { t: 'push'; node: NodeId } | { t: 'raid'; convoy: number } | { t: 'march'; convoy: number } | /** Out of a gate, at whoever speaks before it. `gripped`: he has picked one; `idle`: since when nobody has been there to fight, `back`: on his way in again. */ { t: 'gate'; node: NodeId; gripped?: true; idle?: number; back?: true } | /** For home, with so much of a robbed wagon on his back, that was meant for another place. */ { t: 'loot'; node: NodeId; for: NodeId; good: Good; n: number; /** He carries nothing, and is counted as home already. */ home?: true; /** He has not broken off the fight yet to run with it. */ fresh?: true };
/** What hangs in a gate of theirs, by entity ids: the ward, the circle before it. `inside`: where they come out. */
export interface Gate { ward: number; circle: number; x: number; z: number; inside: { x: number; z: number }; spokenAt: number | null; nextAt: number; sallies: number }
export interface Soldier {
  /** Where he belongs, and which way he looks there; those with a wagon walk beside it. */
  post: { x: number; z: number; yaw: number }; route: readonly { x: number; z: number }[] | null; leg: number; rest: number;
  node: NodeId | null; convoy: number | null; aside: number; behind: number;
  /** Marches with this player, by entity id (horn.ts). */ squad: number | null; /** Holds this picket. */ picket?: string; /** Sits at this outpost, in this place of it; or goes along the road with these (outposts/). */ outpost?: OutpostId; man?: number; band?: number; /** Somebody who is walked somewhere (jobs/): he fights as they do, and goes where his post goes. */ job?: string;
  /** So much better than the camp's own is what he wears: health and blows alike. */ strong: number;
  /** He is speaking (ward.ts), and fights nobody who does not hold him. */ speaks?: boolean;
  /** Behind our own line (outposts/ours): his number for good; how high up he stands; what he does there; which way is out, and whether he has a bow. */ no?: number; up?: number | undefined; doing?: 'sit' | 'hammer' | null; cover?: { yaw: number; /** Metres to the works. */ in: number; bow?: true };
  /** Off for a while: to where it was called from, or to mend something. */ errand?: { for: 'alarm' | 'mends'; until: number; back?: Soldier['post'] }; /** Whom he is pulling back, how far already, and when that one stands again. */ help?: { id: number; gone: number; at: number };
  foe: number | null; lookAt: number; strikeAt: number; side: number;
  /** 0 to 1, and until when he lies there. */ hurt: number; downUntil: number;
}
/** Some of a garrison who march with somebody. */
export interface Squad {
  from: NodeId; of: number; men: Set<number>; until: number; home: boolean;
  /** Where he has been, a few steps apart, the oldest first: they go where he went, and before that along the road. `gone`: so many have been dropped at the beginning. */ trail: { x: number; z: number }[]; gone: number;
  /** He is down, or gone, since. */ aloneAt: number | null; told: string;
}
/** A convoy somebody can see. */
export interface Cart { wagons: number[]; guards: number[]; men: Set<number>; /** Metres along the way as it is shown: smoother than the rules, which count in seconds. */ at: number; /** When one of the guards says something again, and how much has been said. */ talk?: { at: number; n: number } }

/** What somebody or something is there for, for F. */
export type Role = { job: 'banner' | 'soldier' | 'folk' | 'stores' | 'wagon' | 'shrine' | 'board' | 'yard' | 'barracks' | 'plot' | 'wreck' | 'street' | /** A burnt picket; our siege camp, or the ground for it. */ 'picket' | 'siege'; node: NodeId; key: string; convoy?: number };
const roles = new WeakMap<NpcEntity, Role>();
export const roleOf = (e: NpcEntity): Role | undefined => roles.get(e);
export const giveRole = (e: NpcEntity, r: Role): NpcEntity => { roles.set(e, r); return e; };

/** What has happened, for whoever wants to act on it besides the war. */
export const ON_NEWS: ((f: FrontWar, news: readonly News[]) => void)[] = [];

const wars = new WeakMap<Zone, FrontWar>();
export const warIn = (zone: Zone): FrontWar | undefined => wars.get(zone);
export const setWar = (zone: Zone, f: FrontWar): void => { wars.set(zone, f); };

/** Into the book: what whoever comes back tomorrow can read. Where nothing is saved it is kept at hand all the same. */
export function note(f: FrontWar, l: { node: NodeId | null; kind: string; text: string }): void {
  if (READ_AGAIN.includes(l.kind)) { f.book.push({ ...l, at: Date.now() }); if (f.book.length > AWAY.keep * 1.25) f.book.splice(0, f.book.length - AWAY.keep); }
  if (f.save) f.history.push(l);
}
/** The same man, whether he has been away in between or not. (As whoIs of the parties, which nothing here may load: they are asked for by the step itself, and it would begin before its parts are there.) */
export const selfOf = (p: Pick<PlayerEntity, 'characterId' | 'id'>): string => p.characterId ?? `#${p.id}`;
export const luckOf = (key: string): number => (hashString(key) % 1000) / 1000;
/** Metres from somewhere to the nearest player who is up. */
export function nearestTo(zone: Zone, x: number, z: number): number { let d = Infinity; for (const p of zone.players.values()) d = Math.min(d, Math.hypot(p.move.x - x, p.move.z - z)); return d; }
/** Something has passed between these and the war, now: goods for a place, gear for its soldiers, what lay in a cache. It is written down in this very step (run.ts), for both. */
export function together(f: FrontWar, who: Iterable<Pick<PlayerEntity, 'characterId'>>): void { for (const p of who) if (p.characterId !== null) f.bound.add(p.characterId); f.saveAt = Math.min(f.saveAt, f.zone.now); }
export function lendHand(f: FrontWar, key: string, who: Iterable<{ id: number }>): void { let m = f.hands.get(key); if (!m) f.hands.set(key, m = new Map()); for (const p of who) m.set(p.id, f.zone.now); }
