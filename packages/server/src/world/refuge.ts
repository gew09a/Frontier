import { NODES, isRefuge, refugeRadius, type NodeId } from '@frontier/shared';
import type { SafeCircle } from '../sim/safe.ts';
import type { LivingWorld } from './living.ts';
import { siegeAt } from './siegeState.ts';
import { damageOf } from './siegeWire.ts';

/**
 * The safe ground of a town under siege. It shrinks the moment the town takes damage. It grows back
 * only when no enemy is left on it: streets are not safe because the meter says so, but because
 * somebody has cleared them.
 */
export const refugeWanted = (w: LivingWorld, id: NodeId): number => (isRefuge(w.states[id]) ? refugeRadius(w.states[id].tier, damageOf(w, id)) : 0);

export function tendRefuges(w: LivingWorld): void {
  for (const c of w.zone.safe) {
    if (!c.town || !c.node) continue;
    const want = refugeWanted(w, c.node);
    if (want < c.r) { c.r = want; warn(w, c.node); } else if (want > c.r && isClear(w, c, want)) { c.r = want; relieve(w, c.node); }
  }
}

function isClear(w: LivingWorld, c: SafeCircle, r: number): boolean {
  for (const e of w.zone.enemies.values()) if (e.state !== 'dead' && Math.hypot(e.move.x - c.x, e.move.z - c.z) < r + e.radius) return false;
  return true;
}

function warn(w: LivingWorld, id: NodeId): void {
  const s = siegeAt(w, id), damage = damageOf(w, id), { name } = NODES[id];
  // The meter goes up and down; people are told when it gets worse than it has been.
  if (!s || damage <= s.warned) return;
  s.warned = damage;
  tellThere(w, id, damage === 3 ? `The walls of ${name} are breached! Nothing is safe but the ground around the waystone.` : `${name} is burning, and the enemy is through the gate! Only the inner town is safe.`);
}

function relieve(w: LivingWorld, id: NodeId): void {
  const s = siegeAt(w, id);
  if (!s || s.warned === 0 || damageOf(w, id) > 1) return;
  s.warned = 0;
  tellThere(w, id, `The streets of ${NODES[id].name} have been cleared. The whole town is safe ground again.`);
}

function tellThere(w: LivingWorld, id: NodeId, text: string): void {
  const n = NODES[id];
  for (const p of w.zone.players.values()) if (Math.hypot(p.move.x - n.x, p.move.z - n.z) < n.influence) p.outbox.push({ t: 'notice', text, kind: 'siege' });
}
