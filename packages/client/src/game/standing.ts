import { TRUNK_TURN, type CraftNode, type TradeId } from '@frontier/shared/crafts';

/**
 * Where one stands to work: an arm's length off and a little to the side, so that whoever looks over his shoulder sees the hands, the
 * tool and the thing. He goes there himself, a step or two, before the first blow; a key pressed meanwhile is worth more than the work.
 */
export interface Spot { x: number; z: number }
const OFF: Readonly<Record<string, number>> = { metal: 1.8, timber: 0.95, fibre: 1.6, herb: 1.25, smith: 1.1, leatherworker: 1.2, weaver: 1.2, woodwright: 1.2, apothecary: 1.2 };
/** So far round from straight before the camera, and what counts as far enough already. */
const ASIDE = 0.9, ENOUGH = 0.65;
/** Not worth a step, and no longer a step. */
const LEAST_M = 0.2, MOST_M = 3.2;

const turnOf = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const worth = (me: Spot, to: Spot): Spot | null => { const d = Math.hypot(to.x - me.x, to.z - me.z); return d < LEAST_M || d > MOST_M ? null : to; };

/** Beside something round. `look`: where the camera points. */
export function standBeside(at: Spot, off: number, me: Spot, look: number): Spot | null {
  const back = look + Math.PI, now = Math.hypot(me.x - at.x, me.z - at.z) < 0.05 ? back : Math.atan2(me.x - at.x, me.z - at.z), aside = turnOf(now - back), a = Math.abs(aside) >= ENOUGH ? now : back + (aside < 0 ? -ASIDE : ASIDE);
  return worth(me, { x: at.x + Math.sin(a) * off, z: at.z + Math.cos(a) * off });
}
/** A trunk is worked from its long side, wherever one has come from. */
export function standAt(n: Pick<CraftNode, 'x' | 'z' | 'yaw' | 'material'>, me: Spot, look: number): Spot | null {
  const off = OFF[n.material.family] ?? 1.5;
  if (n.material.family !== 'timber') return standBeside(n, off, me, look);
  const a = n.yaw + TRUNK_TURN, ux = Math.sin(a), uz = Math.cos(a), dx = me.x - n.x, dz = me.z - n.z, along = Math.max(-0.6, Math.min(0.6, dx * ux + dz * uz)), side = dx * uz - dz * ux < 0 ? -1 : 1;
  return worth(me, { x: n.x + ux * along + uz * side * off, z: n.z + uz * along - ux * side * off });
}
export const standAtWork = (at: Spot, trade: TradeId, me: Spot, look: number): Spot | null => standBeside(at, OFF[trade] ?? 1.2, me, look);
