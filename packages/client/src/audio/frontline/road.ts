import type { WireConvoy } from '@frontier/shared/frontline';
import type { FrontView } from '../../contracts.ts';
import { nightAt, dayShare } from '@frontier/shared';
import { convoyAt } from '../../ui/frontline/words.ts';
import { wallNow } from '../../wallClock.ts';
import { CARRIES } from './far.ts';
import type { Stage } from './index.ts';
import { MARCH_S, TURN_S } from './war.recipes.ts';

/**
 * Whoever is on the road: wagons with their oxen, columns, thieves. The sound of a wagon is laid down turn by turn of its wheel, each at the
 * place where it is by then; the next one fades in as the last one goes. So it comes round the bend, goes by and is gone.
 */
export interface Road { update(f: FrontView, t: number): void; /** Somebody has come out of the bushes, or has got away with it. */ trouble(what: 'beset' | 'robbed', id: number, f: FrontView): void }
/** Of all who are about only the nearest are heard: two wagons, one column. */
const WAGONS = 2, COLUMNS = 1, LOOK_S = 0.1;
/** Seconds between two words of an ox, or of whoever leads it. */
const OX = [14, 38] as const, WORD = [9, 26] as const, /** A column keeps time so. */ DRUM_S = MARCH_S / 6 * 8, CAMPED = [9, 15] as const;
/** A party of raiders makes no noise: that is its trade. */
const loud = (c: WireConvoy): boolean => c.ours || c.kind === 'warband' || c.kind === 'siege';
interface Going { next: number; ox: number; word: number; drum: number }

export function createRoad(s: Stage): Road {
  const going = new Map<number, Going>(), near: { c: WireConvoy; x: number; z: number; d: number }[] = [], between = ([a, b]: readonly [number, number]): number => a + (b - a) * s.random();
  let look = 0;
  const wagon = (c: WireConvoy, g: Going, x: number, z: number): void => {
    const calm = s.fight ? 0.6 : 1;
    if (c.mps > 0 && s.now >= g.next) { g.next = Math.max(s.now - 0.2, g.next) + TURN_S; s.say('wagon_roll', CARRIES.wagon, x, z, { gain: (c.kind === 'pioneers' ? 1.15 : 1) * calm, rate: 1, up: 0.5 }); } else if (c.mps === 0) g.next = s.now;
    // They stand, and somebody is at them with an axe: nobody chats with oxen then.
    if (c.beset) return;
    if (s.now >= g.ox) { g.ox = s.now + between(OX); s.say('ox_low', CARRIES.ox, x, z, { gain: 0.9 * calm }); }
    if (s.now >= g.word && c.mps > 0) { g.word = s.now + between(WORD); s.say('driver_call', CARRIES.ox, x, z, { gain: 0.8 * calm }); }
  };
  const column = (c: WireConvoy, g: Going, x: number, z: number, night: number): void => {
    // In the dark there is nothing else to listen to.
    const many = Math.min(1.25, 0.55 + c.men / 22) * (0.85 + 0.4 * night) * (s.fight ? 0.6 : 1);
    if (c.mps > 0) {
      if (s.now >= g.next) { g.next = Math.max(s.now - 0.2, g.next) + MARCH_S / 2; s.say('march', CARRIES.column, x, z, { gain: many, up: 0.5 }); }
      if (c.men >= 7 && s.now >= g.drum) { g.drum = Math.max(s.now - 0.2, g.drum) + DRUM_S; s.say('war_drum', CARRIES.column, x, z, { gain: 0.5 * many }); }
    } else if (c.hostile && s.now >= g.drum) { g.next = s.now; g.drum = s.now + between(CAMPED); s.say('war_drum', CARRIES.drum, x, z, { gain: 0.45 }); }
  };
  return {
    update(f, t) {
      if (s.now < look) return;
      look = s.now + LOOK_S;
      const me = s.ctx.state.me!;
      near.length = 0;
      for (const c of f.convoys) { if (!loud(c)) continue; const p = convoyAt(f, c, t), d = Math.hypot(p.x - me.x, p.z - me.z); if (d < CARRIES.column.gone) near.push({ c, x: p.x, z: p.z, d }); }
      if (going.size) for (const id of going.keys()) if (!near.some((n) => n.c.id === id)) going.delete(id);
      if (!near.length) return;
      near.sort((a, b) => a.d - b.d);
      const night = nightAt(dayShare(wallNow())); let wagons = 0, columns = 0;
      for (const { c, x, z } of near) {
        if (c.ours ? ++wagons > WAGONS : ++columns > COLUMNS) continue;
        // Not all of them open their mouths the moment one comes near.
        let g = going.get(c.id); if (!g) going.set(c.id, g = { next: s.now, ox: s.now + 2 + between(OX) * 0.4, word: s.now + 1 + between(WORD) * 0.5, drum: s.now + 0.5 });
        if (c.ours) wagon(c, g, x, z); else column(c, g, x, z, night);
      }
    },
    trouble(what, id, f) {
      const c = f.convoys.find((q) => q.id === id); if (!c) return;
      const { x, z } = convoyAt(f, c, s.wall());
      if (what === 'beset') { s.say('war_shout', CARRIES.shout, x, z, { gain: 0.8 }); s.later(0.5, () => { s.say('ox_low', CARRIES.ox, x, z, { gain: 1.4, rate: 1.25 }); }); return; }
      s.say('wagon_break', CARRIES.wreck, x, z);
      // Then they run, and are heard where they are by then.
      const seen = (): { x: number; z: number } | null => { let best: { x: number; z: number } | null = null, d = 45; for (const e of s.ctx.state.entities.values()) if (e.kind === 'enemy' && e.speed > 3) { const q = Math.hypot(e.x - x, e.z - z); if (q < d) { d = q; best = { x: e.x, z: e.z }; } } return best; };
      for (const [i, wait] of [1.4, 4.2].entries()) s.later(wait, () => { const p = seen(); if (p) s.say('thieves_off', CARRIES.wreck, p.x, p.z, { gain: 1 - 0.3 * i }); });
    },
  };
}
