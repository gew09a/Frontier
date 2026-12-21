import type { ClientState } from '../../contracts.ts';

/** Is another living player close enough to be holding the enemy? Alone, aggro is not a warning. */
export function hasCompany(state: ClientState, radius = 40): boolean {
  const me = state.me;
  if (!me) return false;
  for (const e of state.entities.values()) {
    if (e.kind === 'player' && !e.isSelf && e.state !== 'dead' && Math.hypot(e.x - me.x, e.z - me.z) < radius) return true;
  }
  return false;
}
