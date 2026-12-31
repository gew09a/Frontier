import { LANDS } from './lands/index.ts';
import { FRONT_ON } from './outposts/switch.ts';
import { homeOf, theatre } from './theatre.ts';
import type { FrontPlan, NodeDef, WayDef, WildDef } from './types.ts';

/** The lands of the second world as one plan (lands/ says what they are). */
const home = LANDS[0]!.nodes.find((n) => n.ring === 0)!, door = home.landmark, OUT_M = 13;
// Whoever is new stands thirteen metres out of the portal, with his back to it.
const laid = theatre(LANDS, { x: door.x + Math.sin(door.yaw) * OUT_M, z: door.z + Math.cos(door.yaw) * OUT_M, yaw: door.yaw }, { x: door.x, z: door.z, yaw: door.yaw });
/** With the new front there are no pickets: whatever sat beside the roads sits in its outposts (outposts/). */
export const FRONT_PLAN: FrontPlan = FRONT_ON ? { ...laid, pickets: [] } : laid;
export const FRONT_NODES: readonly NodeDef[] = FRONT_PLAN.nodes;
export const FRONT_WAYS: readonly WayDef[] = FRONT_PLAN.ways;
export const FRONT_WILDS: readonly WildDef[] = FRONT_PLAN.wilds;
export const FRONT_HOME: NodeDef = homeOf(FRONT_PLAN);
