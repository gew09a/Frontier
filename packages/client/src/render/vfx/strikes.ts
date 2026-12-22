import type { Rng } from '@frontier/shared';
import type { GameContext } from '../../contracts.ts';
import { DecalStyle } from './core/decals.ts';
import { clamp01 } from './core/ease.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import type { AbilityFx } from './data/types.ts';
import type { FireEvent } from './director.ts';
import { createFalling, newPath, type Appointment, type Path } from './falling.ts';
import type { Place } from './place.ts';

/** What players call down from the sky. It lands with its damage, and until then the ground shows how far it will reach. */
export interface Strikes {
  start(ev: FireEvent, fx: AbilityFx, radius: number): void;
  /** Refused by the server: it never comes. */
  stop(ev: FireEvent): void;
  update(dt: number, time: number): void;
  clear(): void;
}

interface Strike { ev: FireEvent; fx: AbilityFx; r: number; start: number; at: Appointment; path: Path; slot: number }

export function createStrikes(ctx: GameContext, stage: Stage, place: Place, rng: Rng): Strikes {
  const live: Strike[] = [], falling = createFalling(ctx, stage, place, rng);
  let serial = 1;
  const drop = (i: number): void => { stage.decals.release(live[i]!.slot); live.splice(i, 1); };

  return {
    start(ev, fx, radius) {
      const slot = stage.decals.claim();
      if (slot >= 0) stage.decals.settle(slot, ev.x, ev.z, 0, radius + 0.2, radius + 0.2, 0);
      live.push({ ev, fx, r: radius, start: ctx.state.serverNow(), at: { id: serial++, src: ev.src, x: ev.x, z: ev.z, end: ev.hitAt }, path: newPath(), slot });
    },
    stop(ev) { const i = live.findIndex((s) => s.ev === ev); if (i >= 0) drop(i); },
    update(dt, time) {
      const now = ctx.state.serverNow();
      for (let i = live.length - 1; i >= 0; i--) {
        const s = live[i]!;
        // Refined in place while it is on its way.
        s.at.end = s.ev.hitAt;
        if (now >= s.at.end) {
          if (s.fx.land) stage.play(s.fx.land, stage.aim(s.at.x, ctx.groundHeight(s.at.x, s.at.z), s.at.z));
          drop(i);
          continue;
        }
        if (s.slot >= 0) stage.decals.put(s.slot, DecalStyle.bless, s.r, 0.1, now * 0.0006, RAMP_ID.fire, 0, 1, 0, 0, 0.9 * clamp01((now - s.start) / 90), 3, 0.1);
        if (s.fx.thrown) falling.draw(s.path, s.fx.thrown, s.at, now, dt, time);
      }
    },
    clear() { while (live.length) drop(live.length - 1); },
  };
}
