import { FRESH_DICE } from './dice.ts';
import type { Armoury } from './gear/armoury.ts';
import type { Gifts } from './halls/gifts.ts';
import type { LineState } from './line/types.ts';
import { linksOf } from './paths.ts';
import type { Answer } from './places/answer.ts';
import { copySiege, type Siege } from './places/streets.ts';
import type { Ready } from './places/types.ts';
import type { Will } from './master/types.ts';
import { homeOf } from './theatre.ts';
import { WAR, moreFor } from './tuning.ts';
import { landOf, type Convoy, type FrontPlan, type LandId, type LandState, type NodeId, type NodeState, type WarState } from './types.ts';

/** What the rules keep in mind on top of what everybody shares (types.ts). All of it is plain JSON and is saved as it is. */
export interface CampState { /** Heads left, and how many there are when it is whole. */ men: number; full: number; /** Last time one of them fell. */ hitAt: number }
/** A banner is fought over: ours that has just been planted (`taking`), or ours that they come for (`keeping`). */
export interface Contest {
  why: 'taking' | 'keeping'; planted: boolean;
  /** Which wave it is, from 1; 0 before the first. How many there are, how many are left of all that have come, and when the next comes. */
  wave: number; of: number; left: number; nextAt: number;
  /** 1: the banner stands firm. 0: it is down. */ hold: number;
  /** Where they come from. */ from: readonly NodeId[]; /** Not from a node, but out of this place of the wild (incidents/). */ by?: string; /** Announced hours ago (master/): it is fought out whether anybody of ours is on or not. */ night?: true;
}
/** Wagons being loaded for a node, at the nearest one of ours. */
export interface Loading { from: NodeId; /** 0 to 1. */ done: number; ms: number; /** Goods people have handed in, and what of it they have brought on top of what hands can do. */ given: number; own?: number; /** On their way or unpacking. */ convoy: number | null; unpackAt: number | null }
export interface NodeWar extends NodeState {
  ready: Ready; /** Since when it is as awake as that; the party that marches there to wake it further. */ readyAt: number; column: number | null; /** Of a land's main place: what they send against us (places/answer.ts); null: nothing yet. */ answer: Answer | null;
  camps: CampState[]; /** Of a town of theirs: how far we have come through its streets (places/streets.ts); left out: the war has not come there. */ siege?: Siege; contest: Contest | null; loading: Loading | null;
  /** Since when it has been ours, or theirs; last time anything happened there. */ ownSince: number; stirredAt: number;
  /** Next wagon with its good. */ supplyAt: number;
  /** Spare gear people have handed in for its soldiers (gear/armoury.ts); left out: none. */ armoury?: Armoury;
  /** When the ward in its gate was spoken down last (ward.ts). */ wardDown?: number;
  /** Since when no enemy has been next door; null: one is. */ calmSince: number | null;
}
export interface Ambush { /** Metres along the present way. */ at: number; men: number; from: NodeId; /** They have come out. */ out: boolean }
export interface ConvoyWar extends Convoy {
  ours: boolean; /** The way it is on, by its place in the plan, and how long that is. */ way: number; length: number;
  guard: number; ambush: Ambush | null; /** 1: the wagon is lost. */ hurt: number;
  /** Theirs: whether they come to fight, or only to their own people. */ hostile: boolean;
  /** Sent by the game master (master/): who leads them, by his enemy id; and that they do not wait outside until somebody has come. */ lead?: string; night?: true;
}
export interface War extends WarState {
  nodes: Record<NodeId, NodeWar>; convoys: ConvoyWar[];
  dice: number; ids: number;
  /** Places of ours that something comes at from behind (incidents/): the war is next door to them, whatever lies round them. Not saved: whoever knows of it says so again. */ behind?: readonly NodeId[];
  /** What the halls that stand give to whom (halls/). Not saved either. */ gifts?: Gifts;
  /** The defensive line (line/): what has happened to it. */ line?: LineState;
  /** What the game master has them want (master/), until when. Not saved either. */ will?: Will;
  /** Attacks rest until then, wherever people are; how many have been on, and since when. */ restUntil: number; online: number; onlineSince: number;
}

/** Everybody who stands on it calls it ours. While wagons are loaded for it, it is nobody's yet. */
export const isOurs = (s: Pick<NodeWar, 'phase' | 'contest'>): boolean => s.phase === 'front' || s.phase === 'pacified' || (s.phase === 'contested' && s.contest?.why === 'keeping');
/** How awake a land is, 0 to 100. */
export const alertIn = (w: Pick<War, 'lands'>, id: NodeId): number => w.lands[landOf(id)]!.alert;
export const isWon = (w: Pick<War, 'lands'>, land: LandId): boolean => w.lands[land]!.wonAt !== null;

export const campMen = (ring: number, tier: number, people: number): number => Math.min(WAR.camp.most, Math.round((WAR.camp.men[ring]! + tier) * moreFor(people, WAR.camp)));

/** The first morning: the portal is ours, everything else is theirs, and nobody there knows yet what has landed. */
export function newWar(plan: FrontPlan, now: number, seed = 1): War {
  const nodes = {} as Record<NodeId, NodeWar>, budget: War['budget'] = {};
  for (const d of plan.nodes) {
    const { id } = d, ours = d.ring === 0;
    nodes[id] = {
      phase: ours ? 'front' : 'enemy', since: now, until: null, weak: 0, captain: 'hidden', alert: 0, garrison: ours ? WAR.garrison.portal : 0, growth: ours ? 1 : 0, goods: ours ? { [d.good]: 20, timber: 15 } : {},
      plots: ours ? { board: 1, shrine: 1 } : {}, camps: d.camps.map(() => ({ men: campMen(d.ring, 0, 1), full: campMen(d.ring, 0, 1), hitAt: now - WAR.camp.fallenFor })),
      ready: 0, readyAt: now, column: null, answer: null, contest: null, loading: null, ownSince: now, stirredAt: now, supplyAt: now + WAR.supply.least, calmSince: null,
    };
    if (!ours) budget[id] = WAR.troops.most[d.ring]!;
  }
  // The plan has to be a whole one, or nobody ever gets anywhere.
  for (const { id } of plan.nodes) if (linksOf(plan, id).length === 0) throw new Error(`no way leads to ${id}`);
  const lands = Object.fromEntries(plan.lands.map((l): [LandId, LandState] => [l.id, { alert: 0, wonAt: null, mode: 'far', since: now, tendedAt: now, columnAt: now }]));
  lands[landOf(homeOf(plan).id)]!.mode = 'war';
  return { nodes, lands, convoys: [], budget, now, next: now + 60_000, dice: FRESH_DICE ^ seed, ids: 1, restUntil: now + WAR.attack.grace[1], online: 0, onlineSince: now };
}

/** A copy that may be written to: rules never touch what they are given. */
export function copyWar(w: War): War {
  const nodes = {} as Record<NodeId, NodeWar>;
  for (const id of Object.keys(w.nodes) as NodeId[]) { const n = w.nodes[id]; nodes[id] = { ...n, goods: { ...n.goods }, plots: { ...n.plots }, camps: n.camps.map((c) => ({ ...c })), contest: n.contest && { ...n.contest }, answer: n.answer && { ...n.answer }, ...(n.siege ? { siege: copySiege(n.siege) } : {}), loading: n.loading && { ...n.loading } }; }
  return { ...w, nodes, lands: Object.fromEntries(Object.entries(w.lands).map(([id, l]) => [id, { ...l }])), convoys: w.convoys.map((c) => ({ ...c, load: { ...c.load }, ambush: c.ambush && { ...c.ambush } })), budget: { ...w.budget } };
}
