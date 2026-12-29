import { FRONT_PLAN, wildOf, type WireTrouble } from '@frontier/shared/frontline';
import type { Carry } from './far.ts';
import type { Stage } from './index.ts';
import { PIECE_S } from './place.recipes.ts';

/**
 * The war gates of the Vhar (shared/src/frontline/incidents) by ear. One hears the drums from the next hill, and that is how one finds them: a great blow
 * and two small ones, one for each drum that still stands. Near by their singers can be heard under it, and now and then a horn from the other side.
 */
/** By how long nobody has come: how far, how loud, how low. */
const DRUMS: readonly { c: Carry; gain: number; rate: number }[] = [
  { c: { full: 16, half: 80, gone: 420 }, gain: 0.62, rate: 1.08 }, { c: { full: 22, half: 110, gone: 560 }, gain: 0.78, rate: 1 }, { c: { full: 30, half: 150, gone: 760 }, gain: 0.92, rate: 0.92 },
], SONG: Carry = { full: 9, half: 30, gone: 120 };
/** A bar as long as the drummers' own (render/frontline/wear/drummer.ts), and where in it the three of them fall. */
const BAR_S = 1.2, BLOWS = [[0.27, 1, 0], [0.52, 0.5, 0.1], [0.77, 0.6, 0.06]] as const;
/** Nearer than this they never stop; from further off one hears some bars, and then the wind has them again. */
const CLOSE_M = 130, BARS = [4, 7] as const, REST_S = [9, 22] as const;
const NEWS: Carry = { full: 40, half: 150, gone: 900 }, HORN_S = [38, 75] as const, LOOK_S = 0.25, UP = 3, ARRIVED_S = 4;

export function createGates(s: Stage): { update(list: readonly WireTrouble[]): void } {
  let was: Map<number, WireTrouble> | null = null, look = 0, since = -1, bar = 0, bars: number = BARS[0], song = 0, horn = 0, seen: readonly WireTrouble[] | null = null;
  const between = ([a, b]: readonly [number, number]): number => a + (b - a) * s.random();
  const news = (list: readonly WireTrouble[]): void => {
    const now = new Map(list.filter((t) => t.kind === 'rift').map((t) => [t.id, t]));
    // Whoever has only just come in has not heard it go up, and is told of it a moment after everything else.
    if (was && s.now - since > ARRIVED_S) {
      for (const [id, t] of now) {
        const old = was.get(id), p = wildOf(FRONT_PLAN, t.place); if (!p || old === t) continue;
        if (!old || t.stage > old.stage) { s.say('gate_up', NEWS, p.x, p.z, { gain: 0.75 + 0.12 * t.stage, rate: 1.04 - 0.05 * t.stage, up: UP }); if (t.stage > 0) s.later(3.2, () => { s.say('their_horn', NEWS, p.x, p.z, { up: UP }); }); } else if (t.left < old.left) s.say('drum_burst', NEWS, p.x, p.z, { up: UP });
      }
      for (const [id, t] of was) { const p = now.has(id) ? undefined : wildOf(FRONT_PLAN, t.place); if (p) { if (t.left > 0) s.say('drum_burst', NEWS, p.x, p.z, { up: UP }); s.later(0.35, () => { s.say('gate_down', NEWS, p.x, p.z, { up: UP }); }); } }
    }
    was = now;
  };
  return {
    update(list) {
      if (since < 0) since = s.now;
      if (list !== seen) { seen = list; news(list); }
      if (s.now < look) return;
      look = s.now + LOOK_S;
      if (!was?.size) return;
      const me = s.ctx.state.me!, soft = s.fight ? 0.55 : 1;
      let near: WireTrouble | null = null, d = Infinity;
      for (const t of was.values()) { const p = wildOf(FRONT_PLAN, t.place), q = p ? Math.hypot(p.x - me.x, p.z - me.z) : Infinity; if (q < d) { d = q; near = t; } }
      const at = near && wildOf(FRONT_PLAN, near.place), k = near && DRUMS[Math.min(near.stage, DRUMS.length - 1)]!;
      if (!at || !k || d >= k.c.gone) return;
      const { left, id } = near!;
      // Bars are laid ahead one by one, each from when the last one ends, so that they keep time whatever the picture does.
      while (s.now + LOOK_S >= bar) {
        const from = Math.max(s.now, bar); bar = from + BAR_S;
        if (d > CLOSE_M) { if (bars <= 0) { bars = Math.round(between(BARS)); bar = from + between(REST_S); break; } bars--; }
        BLOWS.slice(0, left).forEach(([t, a, r]) => { s.later(from - s.now + t * BAR_S, () => { if (was?.has(id)) s.say('gate_drum', k.c, at.x, at.z, { gain: k.gain * a * soft, rate: k.rate * (1 + r), up: 2 }); }); });
      }
      if (d < SONG.gone && s.now >= song) { song = Math.max(s.now - LOOK_S, song) + PIECE_S / 2; s.say('gate_song', SONG, at.x, at.z, { gain: (0.6 + 0.14 * near!.stage) * soft, rate: k.rate, up: 2 }); }
      if (horn === 0) horn = s.now + between(HORN_S); else if (s.now >= horn) { horn = s.now + between(HORN_S) / (1 + 0.4 * near!.stage); s.say('their_horn', k.c, at.x, at.z, { gain: 0.6 * soft, rate: 1.06, up: UP }); }
    },
  };
}
