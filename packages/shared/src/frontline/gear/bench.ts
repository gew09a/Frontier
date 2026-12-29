import type { Structure } from '../../frontier/layout.ts';
import { standing } from '../install.ts';
import { FRONT_PLAN } from '../plan.ts';
import type { NodeDef, PlotDef, Spot } from '../types.ts';

/**
 * A field bench beside the smith without a smithy: a chopping block for an anvil, a rack of tools, coal in sacks, a grindstone.
 * It stands wherever people come out of the portal (a node of ring 0), seen from its banner.
 */
const MID = [14.2, 2.4] as const, HAS_BENCH = FRONT_PLAN.nodes.filter((n) => n.ring === 0);
const from = (n: NodeDef, x: number, z: number): { x: number; z: number } => { const c = Math.cos(n.banner.yaw), s = Math.sin(n.banner.yaw); return { x: n.banner.x + x * c + z * s, z: n.banner.z - x * s + z * c }; };
export const benchSpot = (n: NodeDef): Spot | null => (n.ring === 0 ? { ...from(n, MID[0], MID[1]), yaw: n.banner.yaw - 1.2 } : null);
/** The one in a workshop: at the mouth of the forge, beside the smith (layouts/ours.ts). The house is as wide as its walls, and nobody gets to the middle of it. */
export const forgeSpot = (p: PlotDef): Spot => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), x = 1.3, z = 2.9; return { x: p.x + x * c + z * s, z: p.z - x * s + z * c, yaw: p.yaw }; };
const put = (n: NodeDef, kind: Structure['kind'], x: number, z: number, yaw: number, size = 1, seed = 3): Structure => ({ kind, ...from(n, MID[0] + x, MID[1] + z), yaw: n.banner.yaw + yaw, s: size, seed });
standing('field bench', () => ({
  structures: HAS_BENCH.flatMap((n) => [put(n, 'chop_block', 0, 0, 0.2, 1.25), put(n, 'tool_rack', 1.9, 0.9, -1.4), put(n, 'coal_sacks', 1.6, -1.7, 0.4), put(n, 'grind_stone', -0.6, 2.4, 0.5)]),
  clears: HAS_BENCH.map((n) => ({ ...from(n, MID[0], MID[1]), r: 4 })),
}));
