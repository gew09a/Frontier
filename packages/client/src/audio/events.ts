import type { GameContext } from '../contracts.ts';
import type { Mixer } from './mixer.ts';

/**
 * What one hears of a set piece before one sees it (server world/vale/pieces): the ground under a herd, a drum on
 * the road, the bell at the water. Words on a board come after that.
 */
const GALLOP = 5.5, FROM_AFAR = 1.9, NEAR = 0.85, FELT_M = 26, BEAT = 1.24, TOLL = 3.4, BREATH = 2.1, HONK = 1.7, RAM = 2.2, BLEAT = 1.1;

export function createEventSounds(ctx: GameContext, mix: Mixer): { update(dt: number): void } {
  let wait = 0;
  type Me = { x: number; z: number };
  /** The nearest of those who look like this. */
  const nearest = (me: Me, is: (def: string, speed: number) => boolean): { x: number; y: number; z: number; d: number } | null => {
    let best: { x: number; y: number; z: number; d: number } | null = null;
    for (const e of ctx.state.entities.values()) if (is(e.def, e.speed)) { const d = Math.hypot(e.x - me.x, e.z - me.z); if (!best || d < best.d) best = { x: e.x, y: e.y, z: e.z, d }; }
    return best;
  };
  return {
    update(dt) {
      const { scenes, me } = ctx.state;
      if (!me || scenes.size === 0) { wait = 0; return; }
      if ((wait -= dt) > 0) return;
      const herd = scenes.get('piece:stampede'), count = scenes.get('piece:count'), lanterns = scenes.get('piece:lanterns') ?? scenes.get('piece:service'), stack = scenes.get('piece:stack'), goose = scenes.get('piece:goose'), post = scenes.get('piece:post'), drove = scenes.get('piece:drove');
      if (herd) {
        // The camera trembles as they go by.
        const near = nearest(me, (def, speed) => speed > GALLOP && (def === 'boar' || def === 'old_sow'));
        if (near) { mix.play('hooves', { at: near, gain: 1 }); if (near.d < FELT_M) ctx.shake(0.13 * (1 - near.d / FELT_M) + 0.03); wait = NEAR; }
        else if (!herd.event?.of) { mix.play('hooves', { gain: 0.35, rate: 0.8 }); ctx.shake(0.05); wait = FROM_AFAR; }
      } else if (count) {
        const at = nearest(me, (def, speed) => def === 'host_ganger' && speed > 1);
        if (at) { mix.play('march_drum', { at }); wait = BEAT; }
      } else if (goose) {
        const at = nearest(me, (def) => def === 'goose');
        if (at) { mix.play('honk', { at }); wait = HONK + Math.random() * HONK; }
      } else if (post) {
        // He says what he thinks of us, and then he comes.
        const ram = nearest(me, (def) => def === 'ram'), runs = ram !== null && nearest(me, (def, speed) => def === 'ram' && speed > GALLOP) !== null;
        if (ram && runs) { mix.play('hooves', { at: ram, gain: 0.8, rate: 1.15 }); wait = NEAR; } else if (ram) { mix.play('bark_ram', { at: ram }); wait = RAM + Math.random() * RAM; }
      } else if (drove) {
        const at = nearest(me, (def) => def === 'sheep');
        if (at) { mix.play('bleat', { at }); wait = BLEAT + Math.random() * BLEAT; }
      } else if (stack) {
        // The one next to me, and before there is any the stack itself, which draws breath.
        const near = nearest(me, (def) => def === 'heath_fire' || def === 'heath_blaze');
        mix.play('fire_cast', near ? { at: near, gain: 0.5, rate: 0.6 } : { gain: 0.3, rate: 0.5 }); wait = BREATH;
      } else if (lanterns && !lanterns.event?.of) { mix.play('far_bell', { gain: 1.4 }); wait = TOLL; }
    },
  };
}
