import type { GameContext } from '../contracts.ts';
import type { Mixer } from './mixer.ts';

/** What one hears and feels of a herd at full gallop (server world/vale/pieces/stampede.ts): the ground before one sees it, and the camera trembles as it goes by. */
const EVENT = 'piece:stampede', GALLOP = 5.5;
const FROM_AFAR = 1.9, NEAR = 0.85, FELT_M = 26;

export function createHerd(ctx: GameContext, mix: Mixer): { update(dt: number): void } {
  let wait = 0;
  return {
    update(dt) {
      const scene = ctx.state.scenes.get(EVENT), me = ctx.state.me;
      if (!scene || !me) { wait = 0; return; }
      if ((wait -= dt) > 0) return;
      let near: { x: number; y: number; z: number } | null = null, d = Infinity;
      for (const e of ctx.state.entities.values()) if (e.kind === 'enemy' && e.speed > GALLOP && (e.def === 'boar' || e.def === 'old_sow')) { const o = Math.hypot(e.x - me.x, e.z - me.z); if (o < d) { d = o; near = e; } }
      if (near) { mix.play('hooves', { at: { x: near.x, y: near.y, z: near.z }, gain: 1 }); if (d < FELT_M) ctx.shake(0.13 * (1 - d / FELT_M) + 0.03); wait = NEAR; }
      // Nothing to see yet, or it has gone by.
      else if (scene.event?.of === 0 || !scene.event?.done) { mix.play('hooves', { gain: 0.35, rate: 0.8 }); ctx.shake(0.05); wait = FROM_AFAR; }
    },
  };
}
