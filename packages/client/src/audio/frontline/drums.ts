import { FRONT_PLAN, keepAt, placeOf, type FrontPlan, type NodeId } from '@frontier/shared/frontline';
import type { FrontView } from '../../contracts.ts';
import type { Carry } from './far.ts';
import type { Stage } from './index.ts';
import { PIECE_S } from './place.recipes.ts';

/**
 * The great drums of the Vhar: at the temple of a town and in the war camp, by day and by night, as long as the place is theirs. Slow, one blow and its echo, and never
 * near one another in time, so that nobody takes it for the drums of a fight. From the next valley one hears some bars of it, and then the wind has them again.
 */
interface Drum { readonly id: NodeId; readonly x: number; readonly z: number; readonly up: number; readonly c: Carry; readonly rate: number; /** Seconds from one blow to the next. */ readonly bar: number }
export const drumsOf = (plan: FrontPlan): Drum[] => plan.nodes.flatMap((n): Drum[] => { const kind = n.ring > 0 ? placeOf(n) : null; if (kind === 'town') { const k = keepAt(n); return [{ id: n.id, x: k.x, z: k.z, up: 20, c: { full: 40, half: 190, gone: 900 }, rate: 0.68, bar: 3.6 }]; } return kind === 'warcamp' ? [{ id: n.id, x: n.banner.x, z: n.banner.z, up: 4, c: { full: 30, half: 140, gone: 640 }, rate: 0.8, bar: 2.6 }] : []; });
const SONG: Carry = { full: 14, half: 45, gone: 170 }, CLOSE_M = 150, BARS = [5, 9] as const, REST_S = [16, 40] as const, LOOK_S = 0.25;

export function createDrums(s: Stage): { update(f: FrontView): void } {
  const all = drumsOf(FRONT_PLAN); let look = 0, bar = 0, bars: number = BARS[0], song = 0; const between = ([a, b]: readonly [number, number]): number => a + (b - a) * s.random();
  return {
    update(f) {
      if (s.now < look) return; look = s.now + LOOK_S; const me = s.ctx.state.me!; let near: Drum | null = null, d = Infinity;
      for (const q of all) { const e = Math.hypot(q.x - me.x, q.z - me.z); if (e < d && f.nodes.get(q.id)?.phase === 'enemy') { d = e; near = q; } } if (!near || d >= near.c.gone) return;
      const { x, z, up, c, rate } = near, soft = s.fight ? 0.35 : 1;
      while (s.now + LOOK_S >= bar) {
        const from = Math.max(s.now, bar); bar = from + near.bar; if (d > CLOSE_M) { if (bars <= 0) { bars = Math.round(between(BARS)); bar = from + between(REST_S); break; } bars--; }
        s.later(from - s.now, () => { s.say('gate_drum', c, x, z, { gain: 0.85 * soft, rate, up }); }); s.later(from - s.now + near.bar * 0.19, () => { s.say('gate_drum', c, x, z, { gain: 0.3 * soft, rate: rate * 1.12, up }); });
      }
      if (d < SONG.gone && s.now >= song) { song = Math.max(s.now - LOOK_S, song) + PIECE_S / 2; s.say('gate_song', SONG, x, z, { gain: 0.5 * soft, rate: rate + 0.1, up: 3 }); }
    },
  };
}
