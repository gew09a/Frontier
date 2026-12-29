import type { NodeId } from '../types.ts';

/**
 * The game master of the war (docs/FRONTLINE.md): looks at sums and places, proposes one of seven orders, and nothing happens before a person has said
 * yes. What an order may do is written in rules.ts of this folder; what it does is done by the war's own rules, out of the enemy's own troops.
 */
export type BountyFor = 'hold' | 'escort' | 'camp' | 'trouble';
export interface Bounty { for: BountyFor; pieces: number; hours: number }
export type Order =
  /** Whoever commands at `from` has set his mind on `at`. */ | { type: 'aim'; from: NodeId; at: NodeId; hours: number }
  /** Somebody with a name, and men out of the place he sets out from. */ | { type: 'lieutenant'; who: string; from: NodeId; to: NodeId; men: number }
  /** More robbers on every road to and from this place. */ | { type: 'raid'; node: NodeId; hours: number }
  /** A war gate, at a place of the wild where one can be raised. */ | { type: 'rift'; place: string }
  /** For what we have taken: many at once. */ | { type: 'siege'; from: NodeId; to: NodeId; men: number }
  /** The only one that can take a place while nobody is on. Everybody hears of it at least four hours before. */ | { type: 'night'; from: NodeId; to: NodeId; men: number; inHours: number }
  /** What people say, and perhaps what somebody pays for. */ | { type: 'rumour'; node: NodeId; text: string; bounty: Bounty | null };
export type OrderType = Order['type'];
export type OrderStatus = 'waiting' | 'approved' | 'rejected' | 'running' | 'done' | 'failed' | 'stale';
export interface OrderRecord {
  id: string; /** World time in ms since 1970. */ at: number; by: 'rules' | 'hand'; /** One line somebody can say yes or no to. */ why: string; order: Order; status: OrderStatus;
  /** What the person said, and when. */ note: string | null; decidedAt: number | null;
  /** By the war's clock: when it begins, when it is over. */ dueAt: number | null; until: number | null;
  /** What it has become: a party on the road, a trouble. */ convoy: number | null; trouble: number | null;
  /** What came of it, in one line. */ outcome: string | null;
  /** Which characters have had its bounty. Kept with it, so that nobody has it twice; neither the desk nor the master is told. */ paid?: readonly string[];
}
/** What people have done, hour by hour of the war's clock; sums only, and nobody's name. */
export interface Hour { hour: number; /** Minutes people have played, and where. */ minutes: number; at: Partial<Record<NodeId, number>>; /** Most at once. */ most: number; deaths: number; kills: number; taken: number; lost: number; held: number; sent: number; robbed: number }
export interface Council { orders: OrderRecord[]; hours: Hour[]; /** By the war's clock: when the master looks at things next by himself. */ nextAt: number; /** When the last night attack was, or will be. */ nightAt: number | null }
/** What an order would do to the war besides what it does at once. */
export interface Will { aims: readonly { from: NodeId; at: NodeId; until: number }[]; raids: readonly { node: NodeId; until: number }[] }

/** What the master sees: JSON, sums and places. No names, no accounts, no chat. */
export interface WarSnapshot {
  version: 1; takenAt: string;
  people: { online: number; /** In the last 3, 24 and 48 hours of the war's clock. */ minutes: { h3: number; h24: number; h48: number }; most24: number; deathsPerHour: number; kills24: number };
  lands: { id: string; name: string; mode: string; alert: number; ours: number; of: number; won: boolean }[];
  nodes: { id: NodeId; name: string; land: string; ring: number; phase: string; /** Roads to the nearest place of the other side. */ far: number; growth: number; garrison: number; goods: number; troops: number; ready: number; next: NodeId[]; minutes24: number; /** Hours since it changed hands. */ since: number }[];
  week: { taken: number; lost: number; held: number; wagons: number; robbed: number };
  road: { ours: number; theirs: number };
  trouble: { kind: string; near: NodeId; stage: number; alone: number }[];
  running: { type: OrderType; at: NodeId | null; hoursLeft: number | null }[];
  history: { type: OrderType; status: OrderStatus; hoursAgo: number; outcome: string | null; note: string | null }[];
}
/** For everybody on the page: what is announced, and what is paid for. */
export interface WireWarning { node: NodeId; kind: 'night' | 'bounty'; text: string; /** ms until it begins, or is over. */ ms: number }
export type CouncilServerMsg = { t: 'council'; list: WireWarning[] };
/** An order as the owner's desk shows it: what it says, what speaks against it now, and where it is. */
export interface CouncilRow extends OrderRecord { said: string; objections: string[]; place: string | null }
/** Everything on the desk of this world. What there is to choose from: who could send how many, places of ours, grounds for a war gate, names. */
export interface CouncilView {
  snapshot: WarSnapshot; orders: CouncilRow[];
  means: { id: NodeId; name: string; can: number }[]; ours: { id: NodeId; name: string }[]; grounds: { id: string; near: string }[]; lieutenants: { id: string; name: string }[];
}
