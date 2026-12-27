import type { GameContext } from '../contracts.ts';
import type { Mixer } from './mixer.ts';

/**
 * What one hears of a set piece before one sees it (server world/vale/pieces): the ground under a herd, a drum on
 * the road, the bell at the water. Words on a board come after that.
 */
const GALLOP = 5.5, FROM_AFAR = 1.9, NEAR = 0.85, FELT_M = 26, BEAT = 1.24, TOLL = 3.4, BREATH = 2.1, HONK = 1.7, RAM = 2.2, BLEAT = 1.1, PEAL = 0.82;
/** Three old men and nobody's bell (server realm/pieces/downplay.ts): what each of them is when he comes off the ground, and how far off it that is. */
const RINGS: Readonly<Record<string, number>> = { 'The Treble': 1.5, 'The Second': 1.335, 'The Third': 1.19 }, OFF_M = 0.12;

export function createEventSounds(ctx: GameContext, mix: Mixer): { update(dt: number): void } {
  let wait = 0, rung = 0;
  /** Where each of the ringers stands, and which of them is off the ground. */
  const low = new Map<number, number>(), aloft = new Set<number>();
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
      if (!me || scenes.size === 0) { wait = 0; rung = 0; low.clear(); aloft.clear(); return; }
      if ((wait -= dt) > 0) return;
      const herd = scenes.get('piece:stampede'), count = scenes.get('piece:count'), lanterns = scenes.get('piece:lanterns') ?? scenes.get('piece:service'), stack = scenes.get('piece:stack'), goose = scenes.get('piece:goose'), post = scenes.get('piece:post'), drove = scenes.get('piece:drove'), peal = scenes.get('piece:tenor');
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
      } else if (peal) {
        // One's own turn is the deepest; and when all four have it, somebody below goes on by himself.
        const { done, of } = peal.event ?? { done: 0, of: 0 }, own = done > rung; rung = done;
        if (own) mix.play('far_bell', { gain: 1.5 });
        if (of > 0 && done >= of) { if (!own) mix.play('far_bell', { gain: 1.9, rate: 0.5 }); wait = PEAL * 2; return; }
        for (const e of ctx.state.entities.values()) {
          const rate = RINGS[e.name]; if (!rate) continue;
          const rest = Math.min(low.get(e.id) ?? e.y, e.y), off = e.y - rest > OFF_M; low.set(e.id, rest);
          if (off && !aloft.has(e.id)) { mix.play('far_bell', { at: e, gain: 1.1, rate }); aloft.add(e.id); } else if (!off) aloft.delete(e.id);
        }
      } else if (stack) {
        // The one next to me, and before there is any the stack itself, which draws breath.
        const near = nearest(me, (def) => def === 'heath_fire' || def === 'heath_blaze');
        mix.play('fire_cast', near ? { at: near, gain: 0.5, rate: 0.6 } : { gain: 0.3, rate: 0.5 }); wait = BREATH;
      } else if (lanterns && !lanterns.event?.of) { mix.play('far_bell', { gain: 1.4 }); wait = TOLL; }
    },
  };
}
