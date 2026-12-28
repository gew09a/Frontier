import { cos, sin } from '../exact.ts';
import type { Structure, StructureKind } from '../frontier/layout.ts';
import { VALE_STRUCTURES } from '../vale/built.ts';
import { roomOf } from '../vale/rooms.ts';
import type { TradeId } from './types.ts';

/** Where a trade can be worked: the anvil in the middle of a smithy, the bench in the armourer's, a loom, a workbench. The houses were there before. In Briarvale only anvil and bench: weaving and woodwork are taught there, and worked from Hollowdown on. */
export interface Station { id: string; zone: 'briarvale' | 'continent'; trade: TradeId; name: string; /** On the key prompt. */ verb: string; x: number; z: number; yaw: number; /** The second world: only the plainer stuff can be worked here (frontline/gear/materials.ts, BENCH_NEEDS). */ plain?: true }
/** One stands this near while one works, metres from its middle. */
export const WORK_REACH = 3.2;
/** And this near before one is asked in: from here the hammer lands on the iron. */
export const WORK_NEAR = 2;

interface Workshop {
  trade: TradeId; name: string; verb: string;
  /** Metres from the middle of the house, front +z, as in vale/rooms.ts. */ at: readonly [x: number, z: number];
  /** Of the looks a house can have, the one that has this in it: `[2, 0]` is the first of two. Kept together with vale/rooms.ts. */ look?: readonly [of: number, which: number];
  /** Not in Briarvale. */ abroad?: true;
}
const KIND: Readonly<Partial<Record<StructureKind, readonly Workshop[]>>> = {
  smithy: [{ trade: 'smith', name: 'Anvil', verb: 'Work at the anvil', at: [0, 0] }],
  armory: [{ trade: 'leatherworker', name: 'Bench', verb: 'Work at the bench', at: [0, 0] }],
  townhouse: [{ trade: 'weaver', name: 'Loom', verb: 'Work at the loom', at: [-1.95, 1], look: [3, 0], abroad: true }],
  longhouse: [{ trade: 'woodwright', name: 'Workbench', verb: 'Work at the workbench', at: [3.3, 1.75], look: [2, 0], abroad: true }],
  // No town of the continent has a weaver's front room or a long hall one can walk into, but every country has storehouses: a loom on one side, a workbench on the other.
  storehouse: [{ trade: 'weaver', name: 'Loom', verb: 'Work at the loom', at: [-2.6, 1.15], abroad: true }, { trade: 'woodwright', name: 'Workbench', verb: 'Work at the workbench', at: [2.55, 0.9], abroad: true }],
};
/** The workshops behind this door, if there are any and the door is open. `id`: how theirs begin; the first has it to itself. */
export function stationsIn(s: Structure, zone: Station['zone'], id = `${zone}:${s.kind}`): Station[] {
  if (!KIND[s.kind] || !roomOf(s)) return [];
  const c = cos(s.yaw), n = sin(s.yaw);
  return KIND[s.kind]!.filter((w) => !(w.abroad && zone === 'briarvale') && (!w.look || s.seed % w.look[0] === w.look[1])).map((w, i): Station => { const [u, v] = w.at; return { id: i === 0 ? id : `${id}_${w.trade}`, zone, trade: w.trade, name: w.name, verb: w.verb, x: s.x + u * s.s * c + v * n, z: s.z - u * s.s * n + v * c, yaw: s.yaw }; });
}

let vale: readonly Station[] | null = null;
/** In Briarvale, of each kind of house the first that was built: in Larkwell. */
export const valeStations = (): readonly Station[] => (vale ??= VALE_STRUCTURES.flatMap((s) => stationsIn(s, 'briarvale')).filter((s, i, all) => all.findIndex((o) => o.id === s.id) === i));
