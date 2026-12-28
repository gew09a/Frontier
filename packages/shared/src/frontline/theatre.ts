import { landOf, type FrontPlan, type LandDef, type LandId, type NodeDef, type NodeId, type Spot } from './types.ts';

/** Many lands as one plan, and whatever one may ask of it. Nobody else needs to know how many there are, or which. */
export function theatre(lands: readonly LandDef[], start: Spot, portal: Spot): FrontPlan {
  return { lands, start, portal, nodes: lands.flatMap((l) => l.nodes), ways: [...lands.flatMap((l) => l.ways), ...lands.flatMap((l) => l.gates)], wilds: lands.flatMap((l) => l.wilds) };
}
interface Table { nodes: Map<NodeId, NodeDef>; lands: Map<LandId, LandDef>; ids: readonly NodeId[] }
const tables = new WeakMap<FrontPlan, Table>();
function tableOf(plan: FrontPlan): Table {
  let t = tables.get(plan);
  if (!t) tables.set(plan, t = { nodes: new Map(plan.nodes.map((n) => [n.id, n])), lands: new Map(plan.lands.map((l) => [l.id, l])), ids: plan.nodes.map((n) => n.id) });
  return t;
}
/** Of every node there is, land after land. */
export const idsOf = (plan: FrontPlan): readonly NodeId[] => tableOf(plan).ids;
export const nodeOf = (plan: FrontPlan, id: NodeId): NodeDef => tableOf(plan).nodes.get(id)!;
export const isNode = (plan: FrontPlan, id: string): id is NodeId => tableOf(plan).nodes.has(id as NodeId);
export const landDef = (plan: FrontPlan, id: LandId): LandDef => tableOf(plan).lands.get(id)!;
export const landAt = (plan: FrontPlan, node: NodeId): LandDef => landDef(plan, landOf(node));
/** Where the portal stands. */
export const homeOf = (plan: FrontPlan): NodeDef => plan.nodes.find((n) => n.ring === 0)!;
/** The main place of a land: with it the land falls. */
export const isSeat = (n: Pick<NodeDef, 'ring'>): boolean => n.ring === 4;
