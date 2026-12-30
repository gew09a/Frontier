/**
 * The second world: a war for one land after the other, node by node (docs/FRONTLINE.md). What its makers share. Data and pure functions only; nothing of the old world reads this.
 * Which lands and nodes there are is data (lands/). Code never names one: it asks the plan (theatre.ts).
 */
import type { PowerList } from './gear/power.ts';
import type { PlaceKind, Ready } from './places/types.ts';
import type { Nature } from './wild/types.ts';
export type LandId = string;
/** `<land>.<n>`, for ever: it stands in saved games. The name one reads is data. */
export type NodeId = `${string}.${number}`;
export const nodeId = (land: LandId, n: number): NodeId => `${land}.${n}`;
export const landOf = (id: NodeId): LandId => id.slice(0, id.lastIndexOf('.'));
/** Its number within its land. */
export const numberOf = (id: NodeId): number => Number(id.slice(id.lastIndexOf('.') + 1));
export type Good = 'timber' | 'iron' | 'hides' | 'stone' | 'herbs' | 'grain' | 'salt' | 'horn';
/** A spot on the ground, metres, and which way it looks (0 is south, as everywhere). */
export interface Spot { x: number; z: number; yaw: number }

export type PlotKind = 'palisade' | 'barracks' | 'workshop' | 'shrine' | 'board';
/** Fixed ground for one building of a node: `w` along its front, `d` deep. */
export interface PlotDef extends Spot { kind: PlotKind; w: number; d: number }
export interface NodeDef {
  id: NodeId; name: string; /** One line that somebody says about it. */ blurb: string;
  /** Middle and reach: everything of the node lies within. */ x: number; z: number; r: number;
  /** What its layout and its people's names are drawn from: once it has been played, never another word. */ seed: string;
  /** How deep in its land, from where we come into it: 1 near, 2 middle, 3 far, 4 the land's main place. 0 only where the portal stands. */ ring: 0 | 1 | 2 | 3 | 4;
  good: Good;
  /** What stood there before us (places/), and who commands there (foes.ts); left out: a village, or the town in the last ring, and somebody without a name. */ place?: PlaceKind; lord?: string; /** Of whoever holds it, where the list of its kind would say something else (gear/power.ts). */ power?: number;
  banner: Spot; captain: Spot; /** Outer camps, each cleared by itself. */ camps: readonly (Spot & { r: number })[];
  /** Where wagons are loaded and unloaded: 24 by 16 m, level, beside the road. */ yard: Spot;
  plots: readonly PlotDef[]; /** Its level ground: lobes that run into each other, metres from its middle (east, south, radius). As much as its size wants (size.ts). */ ground?: readonly (readonly [dx: number, dz: number, r: number])[];
  /** What one knows it by from the next node. */ landmark: Spot & { kind: string };
}
/** A road between two nodes, from yard to yard. Wagons follow it point by point. Its ends may lie in two lands: then it is a gate. */
export interface WayDef { a: NodeId; b: NodeId; /** An old road of stone slabs. */ paved?: boolean; points: readonly (readonly [x: number, z: number])[] }
/**
 * A picket: a few tents beside a road between two places, about 25 in a land. No place of its own: nobody builds there, and it belongs to the place it is `near`, out of which
 * it is manned again. Whoever has it has the road. A land that does not say where they are gets them laid along its ways (pickets.ts).
 */
export interface PicketDef extends Spot { /** `p_<n>`, for ever, as with a node. */ id: string; near: NodeId; /** The two ends of its road; left out: the road nearest to it. */ way?: readonly [NodeId, NodeId]; r: number }
/**
 * Where the border between two countries, or the middle of a long one, is open: from rock to rock, 170 to 410 m. Beside it nobody gets on but by one of a few hard ways over the crest,
 * or by the sea. Where they dig in (line/). `way`: the two ends of the road that goes through; without one it is a river's valley.
 */
export interface NarrowDef { /** Its name, for ever. */ id: string; a: { readonly x: number; readonly z: number }; b: { readonly x: number; readonly z: number }; way?: readonly [NodeId, NodeId]; /** The countries on its two sides. */ between: readonly [string, string] }
/** What lies between the nodes. A `cave` is a mouth in the rock, and looks out of it; on `rift` ground the enemy raises his gates. */
export interface WildDef extends Spot { id: string; kind: 'den' | 'cache' | 'ruin' | 'rift' | 'cave'; near: NodeId; r: number; /** Of a cave: what sort it is, where that is not simply what the country over it is. */ cave?: Nature }
/** What stands by a road from before the war, halfway between two nodes. `kind`: of the building kit. */
export interface WaysideDef { a: NodeId; b: NodeId; kind: string; s?: number }
/** A piece of a land with a light, a ground and growth of its own. Its id stands in land.json and in people's stores: never use one again for something else. */
export interface CountryDef { id: string; name: string; /** Of whatever lives there without belonging to anybody: 85 to 100 by the portal, 170 in the last corner (gear/power.ts). */ power?: readonly [least: number, most: number]; /** The same as strength, where nobody has written its power down. */ levels?: readonly [number, number]; blurb: string }
/** One land: a map and a list (lands/). */
export interface LandDef {
  id: LandId; name: string; /** One line that somebody says about it. */ blurb: string;
  /** Whose land it is: what one calls them. */ people: string;
  /** Power of theirs by what they hold, near the way in and at the far end; what is left out is as in the first land (gear/power.ts). */ power?: PowerList; /** The same by ring, as strength, where there is no such list. */ levels?: readonly [number, number, number, number, number]; /** How ready they are when nobody has woken them yet, as a tier of alert. */ least?: 0 | 1 | 2 | 3;
  countries: readonly CountryDef[];
  nodes: readonly NodeDef[]; /** Between its own nodes. */ ways: readonly WayDef[]; wilds: readonly WildDef[]; wayside: readonly WaysideDef[];
  /** Ways out of it: `a` is a node of this land, `b` one of another. Told once, by the land that lies nearer to the portal. */ gates: readonly WayDef[];
  /** Left out: laid along its ways by rule. */ pickets?: readonly PicketDef[];
  /** Where it can be shut. */ narrows?: readonly NarrowDef[];
}
/** The theatre: every land there is, in the order in which one comes to them, and all of their nodes, ways (with the gates), wilds and pickets in one list each. Made by `theatre`. */
export interface FrontPlan { lands: readonly LandDef[]; nodes: readonly NodeDef[]; ways: readonly WayDef[]; wilds: readonly WildDef[]; pickets: readonly PicketDef[]; /** Where whoever is new stands. */ start: Spot; portal: Spot }

export type Phase = 'enemy' | 'contested' | 'staging' | 'front' | 'pacified';
/** Of friendly ground: tents, a palisade, stone. 0 where there is nothing yet. */
export type Growth = 0 | 1 | 2 | 3;
export interface NodeState {
  phase: Phase; /** World time in ms at which this phase began, and at which it ends by itself, if it does. */ since: number; until: number | null;
  /** 0 to 1: how much of the camps' strength is gone, while the enemy has it. */ weak: number; captain: 'hidden' | 'out' | 'dead';
  /** 0 to 100. */ alert: number; /** Soldiers of whoever has it. */ garrison: number;
  /** While it is theirs: how awake it is (places/alarm.ts). Left out: asleep. */ ready?: Ready;
  growth: Growth; goods: Partial<Record<Good, number>>; /** 0 to 1 built. */ plots: Partial<Record<PlotKind, number>>;
}
export type ConvoyKind = 'pioneers' | 'supply' | 'raiders' | 'warband' | 'siege';
/** Whoever marches along ways: ours and theirs. */
export interface Convoy { id: number; kind: ConvoyKind; from: NodeId; to: NodeId; /** Nodes still to come, the next first. */ via: readonly NodeId[]; /** Metres along the present way. */ at: number; mps: number; count: number; load: Partial<Record<Good, number>>; halted: boolean }
/** `far`: the war has not come there yet, and nobody of ours stands next to it. `war`: the front runs in it or along its edge. `rest`: all of it is ours, and so is whatever lies next to it. */
export type LandMode = 'far' | 'war' | 'rest';
/** What concerns one land as a whole. */
export interface LandState {
  /** 0 to 100: how much they have understood there. */ alert: number; /** Since when its main place is ours. */ wonAt: number | null;
  mode: LandMode; /** Since when it has been so. */ since: number;
  /** When it was last reckoned: lands without a front are looked at once a minute. */ tendedAt: number; /** Until when nobody of theirs sets out to take something back (WAR.press). */ restUntil: number;
}
export interface WarState { nodes: Record<NodeId, NodeState>; lands: Record<LandId, LandState>; convoys: Convoy[]; /** Men of theirs who belong to a place and are alive, by node (size.ts). */ budget: Partial<Record<NodeId, number>>; now: number; next: number }
