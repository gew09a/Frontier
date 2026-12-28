/**
 * The second world: a war for a land, node by node (docs/FRONTLINE.md). What its makers share. Data and pure functions only; nothing of the old world reads this.
 * Ids are for ever: `n0` is the portal and its camp, `n8` the stronghold, the names are data.
 */
import type { PlaceKind, Ready } from './places/types.ts';
export type NodeId = `n${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`;
export const NODE_IDS: readonly NodeId[] = ['n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8'];
export type Good = 'timber' | 'iron' | 'hides' | 'stone' | 'herbs' | 'grain' | 'salt' | 'horn';
/** A spot on the ground, metres, and which way it looks (0 is south, as everywhere). */
export interface Spot { x: number; z: number; yaw: number }

export type PlotKind = 'palisade' | 'barracks' | 'workshop' | 'shrine' | 'board';
/** Fixed ground for one building of a node: `w` along its front, `d` deep. */
export interface PlotDef extends Spot { kind: PlotKind; w: number; d: number }
export interface NodeDef {
  id: NodeId; name: string; /** One line that somebody says about it. */ blurb: string;
  /** Middle and reach: everything of the node lies within. */ x: number; z: number; r: number;
  /** Roads from the portal: 0 the portal, 1 near, 2 middle, 3 far, 4 the stronghold. */ ring: 0 | 1 | 2 | 3 | 4;
  good: Good;
  /** What stood there before us (places/), and who commands there (foes.ts); left out: a village, or the town in the last ring, and somebody without a name. */ place?: PlaceKind; lord?: string;
  banner: Spot; captain: Spot; /** Outer camps, each cleared by itself. */ camps: readonly (Spot & { r: number })[];
  /** Where wagons are loaded and unloaded: 24 by 16 m, level, beside the road. */ yard: Spot;
  plots: readonly PlotDef[];
  /** What one knows it by from the next node. */ landmark: Spot & { kind: string };
}
/** A road between two nodes, from yard to yard. Wagons follow it point by point. */
export interface WayDef { a: NodeId; b: NodeId; points: readonly (readonly [x: number, z: number])[] }
/** What lies between the nodes. */
export interface WildDef extends Spot { id: string; kind: 'den' | 'cache' | 'ruin' | 'rift'; near: NodeId; r: number }
export interface FrontPlan { nodes: readonly NodeDef[]; ways: readonly WayDef[]; wilds: readonly WildDef[]; /** Where whoever is new stands. */ start: Spot; portal: Spot }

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
export interface WarState { nodes: Record<NodeId, NodeState>; convoys: Convoy[]; alert: number; /** Troops left to the enemy, by node. */ budget: Partial<Record<NodeId, number>>; now: number; next: number }
