import type { Ui } from './ui.ts';

/** The game's day right now. The server only says it now and then; in between it runs on. */
export interface Calendar { readonly today: number; readonly dayMs: number; /** Real ms until that game day. */ until(day: number): number }

export function createCalendar(ui: Ui): Calendar {
  const { state } = ui.g;
  let seen = state.world, at = performance.now();
  const day = (): number => {
    const w = state.world;
    if (w !== seen) { seen = w; at = performance.now(); }
    return w ? w.day + (performance.now() - at) / w.dayMs : 0;
  };
  return {
    get today() { return day(); },
    get dayMs() { return state.world?.dayMs ?? 86_400_000; },
    until(d) { return Math.max(0, (d - day()) * (state.world?.dayMs ?? 86_400_000)); },
  };
}
