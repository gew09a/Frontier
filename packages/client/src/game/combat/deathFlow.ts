import type { EventBus, Intents } from '../../contracts.ts';
import type { OrbitCamera } from '../../render/camera.ts';
import type { GameState } from '../State.ts';

export interface DeathFlow { update(nowMs: number): void }

/** Long enough to see the kill land, short enough that the next key press finds a live enemy. */
const LINGER_MS = 700;

/** What changes when someone goes down: the camera for me, the selection for my target. */
export function createDeathFlow(d: { state: GameState; bus: EventBus; intents: Intents; camera: OrbitCamera }): DeathFlow {
  const { state, bus, intents, camera } = d;
  let clearId = -1;
  let clearAt = 0;

  bus.on('death', (ev) => {
    if (ev.id === state.selfId) camera.setMourning(true);
    else if (ev.id === state.targetId) { clearId = ev.id; clearAt = performance.now() + LINGER_MS; }
  });
  bus.on('respawn', (ev) => { if (ev.id === state.selfId) camera.setMourning(false); });

  return {
    update(now) {
      if (clearId < 0 || now < clearAt) return;
      // Unless the player has already moved on, or the server brought it back.
      if (state.targetId === clearId && state.target?.state === 'dead') intents.setTarget(null);
      clearId = -1;
    },
  };
}
