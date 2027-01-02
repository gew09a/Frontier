import type { Structure } from '../../frontier/layout.ts';
import { standing } from '../install.ts';
import { FRONT_PLAN } from '../plan.ts';
import type { NodeDef, PlotDef, Spot } from '../types.ts';
import { ANVIL, SMITHY_GROUND, SMITHY_SIZE, atSmithy, smithyAt } from './smithy.ts';

/**
 * Where things are made in the camp at the portal: the smithy beside the way to the banner (smithy.ts), with everything one knows a smithy by. It is good for the
 * plainer half of what can be made, from the first minute on.
 */
const HAS_BENCH = FRONT_PLAN.nodes.filter((n) => n.ring === 0);
export const benchSpot = (n: NodeDef): Spot | null => { const h = smithyAt(n); return h && atSmithy(h, ANVIL[0], ANVIL[1]); };
/** The one in a workshop: at the mouth of the forge, beside the smith (layouts/ours.ts). The house is as wide as its walls, and nobody gets to the middle of it. */
export const forgeSpot = (p: PlotDef): Spot => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), x = 1.3, z = 2.9; return { x: p.x + x * c + z * s, z: p.z - x * s + z * c, yaw: p.yaw }; };
const put = (n: NodeDef, kind: Structure['kind'], x: number, z: number, yaw = 0, size = 1, seed = 3): Structure => ({ kind, ...atSmithy(smithyAt(n)!, x, z, yaw), s: size, seed });
standing('field bench', () => ({
  structures: HAS_BENCH.flatMap((n): Structure[] => [
    { ...put(n, 'smithy', 0, 0, 0, SMITHY_SIZE), sign: 'weapons' }, put(n, 'anvil_block', ANVIL[0], ANVIL[1], 0.15, 1.5), put(n, 'ember_brazier', -3.5, 5.2), put(n, 'ember_brazier', 4.9, 5.4),
    put(n, 'weapon_rack', 5.9, 2.8, -0.5), put(n, 'tool_rack', -5.5, 3, 0.5, 1.2), put(n, 'grind_stone', -4.6, 6.6, 0.9, 1.3), put(n, 'coal_sacks', 5.7, -0.6, 0.3, 1.1), put(n, 'log_pile', -5.9, -0.9, Math.PI / 2),
  ]),
  clears: HAS_BENCH.map((n) => { const { x, z } = atSmithy(smithyAt(n)!, 0, SMITHY_GROUND.ahead); return { x, z, r: 9.5 }; }),
}));
