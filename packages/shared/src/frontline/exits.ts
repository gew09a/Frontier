import { cos, sin } from '../exact.ts';
import type { Structure } from '../frontier/layout.ts';
import { hashString } from '../rng.ts';
import { standing } from './install.ts';
import { LAID_EXITS } from './laid.ts';
import { NEAR_LANDS } from './near/lands.ts';

/** Where the four roads leave the zone; out is against `yaw`. */
export const EXITS = LAID_EXITS;
/** The roads out of the zone, where they go through its border: a gate of old stone with its bars down, from rock to rock. It is there so that nobody meets an edge without a reason; it opens when there is a land behind it. */
standing('exits', () => ({
  structures: LAID_EXITS.flatMap(({ id, x, z, yaw }): Structure[] => {
    const put = (kind: Structure['kind'], right: number, ahead: number): Structure => ({ kind, x: x + cos(yaw) * right + sin(yaw) * ahead, z: z - sin(yaw) * right + cos(yaw) * ahead, yaw, s: 1, seed: hashString(`exit ${id} ${right}`) });
    return [put(NEAR_LANDS.some((n) => n.exit === id) ? 'old_gate' : 'old_shut_gate', 0, 0), put('old_tower', -8.6, 0.4), put('old_tower', 8.6, 0.4)];
  }),
  clears: LAID_EXITS.map(({ x, z }) => ({ x, z, r: 22 })),
}));
