import type { Rng } from '@frontier/shared';
import type { GameContext } from '../../contracts.ts';
import { clamp01, lerp } from './core/ease.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import type { Director, Warning } from './director.ts';
import { createFalling, newPath, type Path } from './falling.ts';
import { fxFor } from './data/index.ts';
import type { AbilityFx } from './data/types.ts';
import type { Place } from './place.ts';
import { shapeParams, shapePatch, telegraphProgress } from './telegraphShape.ts';

/** Ground warnings and the things that fall into them. */
export interface Warnings {
  add(w: Warning): void;
  /** Warnings that have landed: drawn first, under the blast they caused. */
  drawSpent(): void;
  /** Live warnings: drawn last, over every other mark on the ground. */
  update(dt: number, time: number): void;
  clear(): void;
}

const APPEAR_MS = 90, FLASH_MS = 130, GONE_MS = 260;

interface Track { w: Warning; slot: number; style: number; p0: number; p1: number; fx: AbilityFx | undefined; path: Path; stirred: number }

export function createWarnings(ctx: GameContext, stage: Stage, place: Place, director: Director, rng: Rng): Warnings {
  const tracks: Track[] = [];
  const falling = createFalling(ctx, stage, place, rng);

  /** Water boiling, bones working their way up: the ground says what is coming before it comes. */
  const stir = (t: Track, brew: NonNullable<AbilityFx['brew']>, now: number, dt: number): void => {
    const { ev } = t.w, u = telegraphProgress(now, ev.start, ev.end);
    t.stirred += dt * lerp(brew.rate[0], brew.rate[1], u);
    while (t.stirred >= 1) { t.stirred--; stage.particles.burst(brew.spec, stage.aim(ev.x, ctx.groundHeight(ev.x, ev.z), ev.z), rng); }
  };

  return {
    add(w) {
      const slot = stage.decals.claim(true), { ev } = w;
      const patch = shapePatch(ev.shape, 0.3), [style, p0, p1] = shapeParams(ev.shape);
      if (slot >= 0) stage.decals.settle(slot, ev.x, ev.z, ev.yaw, patch.halfX, patch.halfZ, patch.offZ);
      tracks.push({ w, slot, style, p0, p1, fx: fxFor(ev.abil), path: newPath(), stirred: 0 });
    },
    drawSpent() {
      const now = ctx.state.serverNow();
      for (let i = tracks.length - 1; i >= 0; i--) {
        const t = tracks[i]!, { w } = t;
        const over = w.state === 'warn' ? -1 : now - w.at;
        if (over > (w.state === 'landed' ? FLASH_MS + GONE_MS : GONE_MS) || !director.warnings.includes(w)) { stage.decals.release(t.slot); tracks.splice(i, 1); continue; }
        if (w.state === 'warn') continue;
        let flash = 0, gone = clamp01(over / GONE_MS);
        if (w.state === 'landed') { flash = (1 - clamp01(over / FLASH_MS)) * (ctx.settings.reduceFlashing ? 0.35 : 1); gone = clamp01((over - FLASH_MS * 0.5) / GONE_MS); }
        stage.decals.put(t.slot, t.style, t.p0, t.p1, 0, EMBER, 0, telegraphProgress(w.at, w.ev.start, w.ev.end), gone, flash, 1, 0, 0);
      }
    },
    update(dt, time) {
      const now = ctx.state.serverNow();
      for (const t of tracks) {
        const { ev } = t.w;
        if (t.w.state !== 'warn') continue;
        // Visible from its first frame, solid within 90 ms: a warning must never sneak in.
        const alpha = Math.max(0.55, clamp01((now - t.w.start) / APPEAR_MS));
        stage.decals.put(t.slot, t.style, t.p0, t.p1, 0, EMBER, 0, telegraphProgress(now, ev.start, ev.end), 0, 0, alpha, 0, 0);
        if (t.fx?.thrown) falling.draw(t.path, t.fx.thrown, ev, now, dt, time);
        if (t.fx?.brew) stir(t, t.fx.brew, now, dt);
      }
    },
    clear() { for (const t of tracks) stage.decals.release(t.slot); tracks.length = 0; },
  };
}
const EMBER = RAMP_ID.ember;
