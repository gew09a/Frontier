import { THINGS, type Rng, type ThingId } from '@frontier/shared';
import type { ClientEntity, GameContext } from '../../contracts.ts';
import { clamp01 } from './core/ease.ts';
import { Glyph } from './core/glyphs.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import { BECKON, THING_DONE } from './data/moments.ts';
import type { Place } from './place.ts';

/**
 * Things a tale asks for: a glint from time to time while this player can use one, so the eye finds
 * it from across a field without a marker painted over it, and a small event when it is used up.
 */
export interface Beckon { update(dt: number, time: number): void; clear(): void }

const NEAR = 6, FAR = 48;
/** One flash every so many seconds, each thing in its own time. */
const EVERY_S = 2.6, FLASH_S = 0.5;

export function createBeckon(ctx: GameContext, stage: Stage, place: Place, rng: Rng): Beckon {
  /** Whole or used up, as last seen. Nothing plays for what was already gone when I came. */
  const whole = new Map<number, boolean>();
  let owed = 0;

  const call = (e: ClientEntity, dist: number, dt: number, time: number): void => {
    const beat = (time + e.id * 0.731) % EVERY_S, top = e.y + place.height(e) * 0.8 + 0.12;
    if (beat < FLASH_S) {
      // The flash swells and closes; further away it is drawn larger, or it would be a single pixel.
      const k = Math.sin((beat / FLASH_S) * Math.PI), s = k * (0.8 + 1.3 * clamp01((dist - NEAR) / (FAR - NEAR)));
      stage.glyphs.put(Glyph.glint, e.x, top, e.z, s * 1.5, s * 1.5, beat * 1.4, GOLD, 0.3, 0, 1, 0.5, 0);
    }
    if (dist > 26) return;
    owed += dt * 1.6;
    while (owed >= 1) { owed--; stage.particles.burst(BECKON, stage.aim(e.x, e.y, e.z), rng); }
  };

  return {
    update(dt, time) {
      const me = ctx.state.me;
      for (const e of ctx.state.entities.values()) {
        if (e.kind !== 'object' || !(e.def in THINGS)) continue;
        const now = e.state !== 'dead', before = whole.get(e.id);
        if (before !== now) whole.set(e.id, now);
        const d = me ? Math.hypot(e.x - me.x, e.z - me.z) : 0;
        if (d > FAR) continue;
        if (before === true && !now) { const p = place.under(e.id); if (p) stage.play(THING_DONE[e.def as ThingId], p); }
        if (now && e.meta.usable === true) call(e, d, dt, time);
      }
    },
    clear() { whole.clear(); },
  };
}
const GOLD = RAMP_ID.gold;
