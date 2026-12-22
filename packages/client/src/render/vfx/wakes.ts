import type { GameContext } from '../../contracts.ts';
import { clamp01 } from './core/ease.ts';
import { Glyph } from './core/glyphs.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import type { Place } from './place.ts';

/** The tear left behind by somebody who blinks: from where they stood to where they are now, whichever way that was. */
export interface Wakes {
  start(id: number): void;
  update(): void;
  clear(): void;
}

const LIFE_MS = 360, HEIGHT = 1.05;

export function createWakes(ctx: GameContext, stage: Stage, place: Place): Wakes {
  const live: { id: number; x: number; y: number; z: number; at: number }[] = [];
  return {
    start(id) { const e = place.entity(id); if (e) live.push({ id, x: e.x, y: e.y + HEIGHT, z: e.z, at: ctx.state.serverNow() }); },
    update() {
      const now = ctx.state.serverNow();
      for (let i = live.length - 1; i >= 0; i--) {
        const w = live[i]!, e = place.entity(w.id), u = clamp01((now - w.at) / LIFE_MS);
        if (!e || u >= 1) { live.splice(i, 1); continue; }
        // The far end holds, the near end catches up: it closes behind them.
        const k = u * u, x = w.x + (e.x - w.x) * k, y = w.y + (e.y + HEIGHT - w.y) * k, z = w.z + (e.z - w.z) * k, dx = e.x - x, dy = e.y + HEIGHT - y, dz = e.z - z;
        if (dx * dx + dz * dz < 0.2) continue;
        stage.glyphs.line(Glyph.streak, x, y, z, dx, dy, dz, 1.7 * (1 - u * 0.7), RAMP_ID.arcane, 0.4 + u * 1.8, u * 0.7, 0.9, 0.35, w.id);
        stage.glyphs.line(Glyph.streak, x, y, z, dx, dy, dz, 0.5 * (1 - u * 0.5), RAMP_ID.arcane, u * 1.2, u * 0.5, 1, 0.8, w.id + 3);
      }
    },
    clear() { live.length = 0; },
  };
}
