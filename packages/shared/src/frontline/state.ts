import { FRESH_DICE } from './dice.ts';
import type { Armoury } from './gear/armoury.ts';
import type { Gifts } from './halls/gifts.ts';
import type { LineState } from './line/types.ts';
import { copyOutposts, type OutpostsWar } from './outposts/state.ts';
import { linksOf } from './paths.ts';
import type { Answer } from './places/answer.ts';
import { freshQuarters } from './places/quarters.ts';
import { copySiege, type Siege } from './places/streets.ts';
import type { Ready } from './places/types.ts';
import type { Will } from './master/types.ts';
import { streetsOf } from './places/streets.ts';
import { homeOf, placeSize } from './theatre.ts';
import { WAR } from './tuning.ts';
import { PLACE_SIZE } from './size.ts';
import { landOf, type Convoy, type FrontPlan, type LandId, type LandState, type NodeDef, type NodeId, type NodeState, type WarState } from './types.ts';

/** What the rules keep in mind on top of what everybody shares (types.ts). All of it is plain JSON and is saved as it is. */
export interface CampState { /** Heads left, and how many there are when it is whole. */ men: number; full: number; /** A quarter has an officer, and does not break before he has fallen; left out: none, or he is down. */ officer?: true; /** Last time one of them fell. */ hitAt: number }
/** A banner is fought over: ours that has just been planted (`taking`), or ours that they come for (`keeping`). */
export interface Contest {
  why: 'taking' | 'keeping'; planted: boolean;
  /** Which wave it is, from 1; 0 before the first. How many there are, how many are left of all that have come, and when the next comes. */
  wave: number; of: number; left: number; nextAt: number;
  /** 1: the banner stands firm. 0: it is down. */ hold: number;
  /** Of ours: how many had come for it. */ came?: number;
  /** Where they come from. */ from: readonly NodeId[]; /** Not from a node, but out of this place of the wild (incidents/). */ by?: string; /** Announced hours ago (master/): it is fought out whether anybody of ours is on or not. */ night?: true;
}
/** Wagons being loaded for a node, at the nearest one of ours. */
export interface Loading { from: NodeId; /** 0 to 1. */ done: number; ms: number; /** Goods people have handed in, and what of it they have brought on top of what hands can do. */ given: number; own?: number; /** On their way or unpacking. */ convoy: number | null; unpackAt: number | null }
/** Ours before a place of theirs, down the road from the place its wagons come from (war/before.ts): goods for it are brought by hand and by wagon, hands build it, and workshops send it rams and ladders. */
export interface SiegeCamp { from: NodeId; /** Goods brought, and what it takes. */ given: number; need: number; /** 0 to 1. */ built: number; /** Rams and ladders that stand there; those that are on the road; and how far the next one is. */ engines: number; rolling: number; making: number; wagonAt: number }
/** A picket (pickets.ts): theirs, ours, or burnt and nobody's. */
export interface PicketWar {
  by: 'them' | 'ours' | 'none'; since: number; /** Theirs: how many stand there, and when the last one fell. */ men: number; hitAt: number; /** Ours: who holds it. */ guard: number; /** They have come for it. */ fight?: { left: number; came: number; hold: number; from: NodeId };
}
export interface NodeWar extends NodeState {
  ready: Ready; /** Since when it is as awake as that; the party that marches there to wake it further. */ readyAt: number; column: number | null; /** Of a land's main place: what they send against us (places/answer.ts); null: nothing yet. */ answer: Answer | null;
  camps: CampState[]; /** Those within, quarter by quarter (places/quarters.ts), where there are no streets. */ quarters: CampState[]; /** When the next squad spreads out again, and last time one of ours was about: as long as he is what has fallen stays down. */ fillAt: number; aboutAt: number; /** From when on the next column may set out for it. */ sentAt: number;
  /** Behind the lines (deep/men.ts): of its men so many are out after people of ours, and so many have fallen there and are not replaced yet; left out: none. */ hunts?: { away: number; fallen: number };
  /** Our camp before it. */ before?: SiegeCamp; /** What each of us has done for it since we came: men, and goods. Never leaves the server but to himself. */ shares?: Record<string, readonly [men: number, goods: number]>;
  /** Of a town of theirs: how far we have come through its streets (places/streets.ts); left out: the war has not come there. */ siege?: Siege; contest: Contest | null; loading: Loading | null;
  /** Since when it has been ours, or theirs; last time anything happened there. */ ownSince: number; stirredAt: number;
  /** Next wagon out of its stores; since when there has been nothing in them. */ supplyAt: number; hungry?: number;
  /** Spare gear people have handed in for its soldiers (gear/armoury.ts); left out: none. */ armoury?: Armoury;
  /** When the ward in its gate was spoken down last (ward.ts). */ wardDown?: number;
  /** Since when no enemy has been next door; null: one is. */ calmSince: number | null;
}
export interface Ambush { /** Metres along the present way. */ at: number; men: number; from: NodeId; /** They have come out. */ out: boolean }
export interface ConvoyWar extends Convoy {
  ours: boolean; /** The way it is on, by its place in the plan, and how long that is. */ way: number; length: number;
  guard: number; ambush: Ambush | null; /** 1: the wagon is lost. */ hurt: number;
  /** Theirs: whether they come to fight, or only to their own people. */ hostile: boolean;
  /** It goes no further than so many metres along its last road: to our camp before a place, or to a picket. */ stopAt?: number; picket?: string; /** Rams and ladders on it. */ engines?: number;
  /** Sent by the game master (master/): who leads them, by his enemy id; and that they do not wait outside until somebody has come. */ lead?: string; night?: true;
}
export interface War extends WarState {
  pickets: Record<string, PicketWar>;
  nodes: Record<NodeId, NodeWar>; convoys: ConvoyWar[];
  dice: number; ids: number;
  /** Places of ours that something comes at from behind (incidents/): the war is next door to them, whatever lies round them. Not saved: whoever knows of it says so again. */ behind?: readonly NodeId[];
  /** What the halls that stand give to whom (halls/). Not saved either. */ gifts?: Gifts;
  /** The defensive line (line/): what has happened to it. */ line?: LineState; /** The new front instead of it, and of the pickets (outposts/): camps that move. */ front?: OutpostsWar;
  /** What the game master has them want (master/), until when. Not saved either. */ will?: Will;
  /** How many are on, and since when there is anybody at all, or nobody. */ online: number; onlineSince: number;
}

/** Everybody who stands on it calls it ours. While wagons are loaded for it, it is nobody's yet. */
export const isOurs = (s: Pick<NodeWar, 'phase' | 'contest'>): boolean => s.phase === 'front' || s.phase === 'pacified' || (s.phase === 'contested' && s.contest?.why === 'keeping');
/** How awake a land is, 0 to 100. */
export const alertIn = (w: Pick<War, 'lands'>, id: NodeId): number => w.lands[landOf(id)]!.alert;
export const isWon = (w: Pick<War, 'lands'>, land: LandId): boolean => w.lands[land]!.wonAt !== null;

/** Of those who stand at a place of theirs: in one of its camps outside, and within. */
export const campMen = (d: NodeDef): number => (d.camps.length ? Math.round((placeSize(d).stands * (streetsOf(d) ? WAR.place.streets : WAR.place.outside)) / d.camps.length) : 0);
export const freshPicket = (now: number): PicketWar => ({ by: 'them', since: now, men: PLACE_SIZE.picket.stands, hitAt: 0, guard: 0 });

/** The first morning: the portal is ours, everything else is theirs, and nobody there knows yet what has landed. */
export function newWar(plan: FrontPlan, now: number, seed = 1): War {
  const nodes = {} as Record<NodeId, NodeWar>, budget: War['budget'] = {};
  for (const d of plan.nodes) {
    const { id } = d, ours = d.ring === 0, men = campMen(d);
    nodes[id] = {
      phase: ours ? 'front' : 'enemy', since: now, until: null, weak: 0, captain: 'hidden', alert: 0, garrison: ours ? WAR.garrison.portal : 0, growth: ours ? 1 : 0, goods: ours ? { [d.good]: 10, timber: 8 } : {}, /* What is built there is built of what people bring. */
      plots: ours ? { board: 1, shrine: 1 } : {}, camps: d.camps.map(() => ({ men, full: men, hitAt: now - WAR.place.holds })), quarters: ours ? [] : freshQuarters(d, now - WAR.place.holds), fillAt: now, aboutAt: now - WAR.place.holds, sentAt: now,
      ready: 0, readyAt: now, column: null, answer: null, contest: null, loading: null, ownSince: now, stirredAt: now, supplyAt: now + WAR.supply.least, calmSince: null,
    };
    if (!ours) budget[id] = placeSize(d).stands;
  }
  // The plan has to be a whole one, or nobody ever gets anywhere.
  for (const { id } of plan.nodes) if (linksOf(plan, id).length === 0) throw new Error(`no way leads to ${id}`);
  const lands = Object.fromEntries(plan.lands.map((l): [LandId, LandState] => [l.id, { alert: 0, wonAt: null, mode: 'far', since: now, tendedAt: now, restUntil: now }]));
  lands[landOf(homeOf(plan).id)]!.mode = 'war';
  return { nodes, lands, pickets: Object.fromEntries(plan.pickets.map((p) => [p.id, freshPicket(now)])), convoys: [], budget, now, next: now + 60_000, dice: FRESH_DICE ^ seed, ids: 1, online: 0, onlineSince: now };
}

/** A copy that may be written to: rules never touch what they are given. */
export function copyWar(w: War): War {
  const nodes = {} as Record<NodeId, NodeWar>;
<<<<<<< HEAD
  for (const id of Object.keys(w.nodes) as NodeId[]) { const n = w.nodes[id]; nodes[id] = { ...n, goods: { ...n.goods }, plots: { ...n.plots }, camps: n.camps.map((c) => ({ ...c })), quarters: n.quarters.map((c) => ({ ...c })), ...(n.before ? { before: { ...n.before } } : {}), ...(n.hunts ? { hunts: { ...n.hunts } } : {}), ...(n.shares ? { shares: { ...n.shares } } : {}), contest: n.contest && { ...n.contest }, answer: n.answer && { ...n.answer }, ...(n.siege ? { siege: copySiege(n.siege) } : {}), loading: n.loading && { ...n.loading } }; }
  return { ...w, nodes, lands: Object.fromEntries(Object.entries(w.lands).map(([id, l]) => [id, { ...l }])), pickets: Object.fromEntries(Object.entries(w.pickets).map(([id, p]) => [id, { ...p, ...(p.fight ? { fight: { ...p.fight } } : {}) }])), convoys: w.convoys.map((c) => ({ ...c, load: { ...c.load }, ambush: c.ambush && { ...c.ambush } })), budget: { ...w.budget } };
=======
  for (const id of Object.keys(w.nodes) as NodeId[]) { const n = w.nodes[id]; nodes[id] = { ...n, goods: { ...n.goods }, plots: { ...n.plots }, camps: n.camps.map((c) => ({ ...c })), quarters: n.quarters.map((c) => ({ ...c })), ...(n.before ? { before: { ...n.before } } : {}), ...(n.shares ? { shares: { ...n.shares } } : {}), contest: n.contest && { ...n.contest }, answer: n.answer && { ...n.answer }, ...(n.siege ? { siege: copySiege(n.siege) } : {}), loading: n.loading && { ...n.loading } }; }
  return { ...w, ...(w.front ? { front: copyOutposts(w.front) } : {}), nodes, lands: Object.fromEntries(Object.entries(w.lands).map(([id, l]) => [id, { ...l }])), pickets: Object.fromEntries(Object.entries(w.pickets).map(([id, p]) => [id, { ...p, ...(p.fight ? { fight: { ...p.fight } } : {}) }])), convoys: w.convoys.map((c) => ({ ...c, load: { ...c.load }, ambush: c.ambush && { ...c.ambush } })), budget: { ...w.budget } };
>>>>>>> 867d1fabe
}
