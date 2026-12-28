import type { Structure } from '../../frontier/layout.ts';
import { standing } from '../install.ts';
import { FRONT_PLAN } from '../plan.ts';
import type { Spot } from '../types.ts';

/** The camp's field bench, beside the smith without a smithy: a chopping block for an anvil, a rack of tools, coal in sacks, a grindstone. */
const home = FRONT_PLAN.nodes[0]!, c = Math.cos(home.banner.yaw), s = Math.sin(home.banner.yaw);
const at = (x: number, z: number): { x: number; z: number } => ({ x: home.banner.x + x * c + z * s, z: home.banner.z - x * s + z * c });
const MID = [14.2, 2.4] as const;
export const benchSpot = (): Spot => ({ ...at(MID[0], MID[1]), yaw: home.banner.yaw - 1.2 });
const put = (kind: Structure['kind'], x: number, z: number, yaw: number, size = 1, seed = 3): Structure => ({ kind, ...at(MID[0] + x, MID[1] + z), yaw: home.banner.yaw + yaw, s: size, seed });
standing('field bench', () => ({
  structures: [put('chop_block', 0, 0, 0.2, 1.25), put('tool_rack', 1.9, 0.9, -1.4), put('coal_sacks', 1.6, -1.7, 0.4), put('grind_stone', -0.6, 2.4, 0.5)],
  clears: [{ ...at(MID[0], MID[1]), r: 4 }],
}));
