import { hypot } from '../../exact.ts';
import { biomeAt, contRoadDistance, regionAt, waterAt, wildGround } from '../../continent/index.ts';
import { FRONT_PLAN } from '../plan.ts';
import { COUNTERS } from '../tales/shore/nodes.ts';
import { capeTaken } from '../near/capes/cells.ts';
import { nearAt } from '../near/lands.ts';
import { forestTaken } from '../near/sights/forestHeld.ts';
import { NEAR_ON } from '../near/switch.ts';
import { isTaken } from '../taken.ts';
import type { Ground } from './country.ts';
import { natureOf, wildPower } from './natures.ts';

/** The ground as it is. Nothing wild comes near what is built and fought over; whatever starts something keeps away from the road as well. */
export const KEEP = { node: 40, camp: 34, portal: 62, spot: 12, road: 24, mild: 4, /** Each of the three who watch the camp sits alone (tales/shore/nodes.ts): whoever goes for him on his first evening has nobody else on his hands. */ watcher: 34 } as const;
/** Kinds of the building kit that stood there before anybody: what gets up beside them is as old. */
let stones: { of: unknown; list: { x: number; z: number; r: number }[] } | null = null;
function oldStones(): readonly { x: number; z: number; r: number }[] {
  if (stones?.of !== FRONT_PLAN) stones = { of: FRONT_PLAN, list: FRONT_PLAN.wilds.filter((w) => w.kind === 'ruin' || w.kind === 'cache').map((w) => ({ x: w.x, z: w.z, r: w.r })) };
  return stones.list;
}
const clear = (x: number, z: number, o: { x: number; z: number; r?: number }, by: number): boolean => hypot(o.x - x, o.z - z) > (o.r ?? 0) + by;
export const THE_GROUND: Ground = {
  free(x, z, mild) {
    if (NEAR_ON && capeTaken(nearAt(x, z)?.id, x, z, mild ? 3 : 10)) return false;
    if (NEAR_ON && nearAt(x, z)?.id === 'forest' && forestTaken(x, z, mild ? 2 : 28)) return false;
    if (!wildGround(x, z) || contRoadDistance(x, z) < (mild ? KEEP.mild : KEEP.road) || !clear(x, z, FRONT_PLAN.portal, KEEP.portal) || (!mild && !COUNTERS.every((c) => clear(x, z, c, KEEP.watcher)))) return false;
    return FRONT_PLAN.nodes.every((n) => clear(x, z, n, KEEP.node) && n.camps.every((c) => clear(x, z, c, KEEP.camp))) && !isTaken(FRONT_PLAN, x, z, KEEP.spot);
  },
  nature(x, z) { const c = regionAt(x, z); return c === null ? null : natureOf(c, biomeAt(x, z)); },
  power(x, z) { const c = regionAt(x, z); return c === null ? 0 : wildPower(x, z, c); },
  wet: (x, z) => waterAt(x, z) !== null,
  get stones() { return oldStones(); },
};
