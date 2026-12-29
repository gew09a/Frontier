import { layPickets } from './pickets.ts';
import { placeOf } from './places/types.ts';
import { PLACE_SIZE, type SizeOf } from './size.ts';
import { landOf, type FrontPlan, type LandDef, type LandId, type NodeDef, type NodeId, type Spot } from './types.ts';

/** Many lands as one plan, and whatever one may ask of it. Nobody else needs to know how many there are, or which. */
export function theatre(lands: readonly LandDef[], start: Spot, portal: Spot): FrontPlan {
  return { lands, start, portal, nodes: lands.flatMap((l) => l.nodes), ways: [...lands.flatMap((l) => l.ways), ...lands.flatMap((l) => l.gates)], wilds: lands.flatMap((l) => l.wilds), pickets: lands.flatMap((l) => l.pickets ?? layPickets(l, lands)) };
}
interface Table { nodes: Map<NodeId, NodeDef>; lands: Map<LandId, LandDef>; ids: readonly NodeId[]; steps: Map<LandId, number>; ahead: Map<LandId, LandDef[]> }
const tables = new WeakMap<FrontPlan, Table>();
function tableOf(plan: FrontPlan): Table {
  const known = tables.get(plan); if (known) return known;
  const lands = new Map(plan.lands.map((l) => [l.id, l])), home = plan.nodes.find((n) => n.ring === 0), steps = new Map<LandId, number>(home ? [[landOf(home.id), 0]] : []), next = (id: LandId): LandId[] => plan.lands.flatMap((l) => l.gates).flatMap((g) => { const a = landOf(g.a), b = landOf(g.b); return a === id ? [b] : b === id ? [a] : []; });
  for (const [id, n] of steps) for (const o of next(id)) if (!steps.has(o)) steps.set(o, n + 1);
  const t: Table = {
    nodes: new Map(plan.nodes.map((n) => [n.id, n])), lands, ids: plan.nodes.map((n) => n.id), steps,
    ahead: new Map(plan.lands.map((l) => [l.id, [...new Set(next(l.id))].filter((o) => steps.get(o)! > steps.get(l.id)!).map((o) => lands.get(o)!)])),
  };
  tables.set(plan, t);
  return t;
}
/** Of every node there is, land after land. */
export const idsOf = (plan: FrontPlan): readonly NodeId[] => tableOf(plan).ids;
export const nodeOf = (plan: FrontPlan, id: NodeId): NodeDef => tableOf(plan).nodes.get(id)!;
export const isNode = (plan: FrontPlan, id: string): id is NodeId => tableOf(plan).nodes.has(id as NodeId);
export const landDef = (plan: FrontPlan, id: LandId): LandDef => tableOf(plan).lands.get(id)!;
export const landAt = (plan: FrontPlan, node: NodeId): LandDef => landDef(plan, landOf(node));
/** Lands in the way: 0 the one with the portal, 1 those behind its gates, and so on. */
export const stepOf = (plan: FrontPlan, land: LandId): number => tableOf(plan).steps.get(land) ?? Infinity;
/** Those behind its gates, further from the portal than itself: from there comes whoever is sent after us. */
export const aheadOf = (plan: FrontPlan, land: LandId): readonly LandDef[] => tableOf(plan).ahead.get(land)!;
/** How deep in their country a node lies, over all lands: the deeper sends to the nearer. */
export const depthOf = (plan: FrontPlan, id: NodeId): number => stepOf(plan, landOf(id)) * 4 + nodeOf(plan, id).ring;
/** Where the portal stands. */
export const homeOf = (plan: FrontPlan): NodeDef => plan.nodes.find((n) => n.ring === 0)!;
/** How large a place is, in numbers that never change (size.ts). */
export const placeSize = (n: Pick<NodeDef, 'place' | 'ring'>): SizeOf => PLACE_SIZE[placeOf(n)];
/** How far its level ground reaches from its middle, metres: houses and walls lie within. */
export const roomOf = (n: Pick<NodeDef, 'ground'>): number => (n.ground ?? [[0, 0, 74] as const]).reduce((m, [x, z, r]) => Math.max(m, Math.sqrt(x * x + z * z) + r), 0);
/** The main place of a land: with it the land falls. */
export const isSeat = (n: Pick<NodeDef, 'ring'>): boolean => n.ring === 4;
