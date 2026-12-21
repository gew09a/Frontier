import { animate, clamp01, div } from '../dom.ts';

/** Lost health stays visible this long, then drains: you see how hard the hit was. */
const GHOST_HOLD = 0.38;
const GHOST_SPEED = 3.6;
/** Healing slides up; damage is instant. */
const FILL_SPEED = 11;

export interface GaugeState { shown: number; ghost: number; hold: number }

/** Pure step, shared by every bar. */
export function stepGauge(s: GaugeState, target: number, dt: number): void {
  if (target < s.shown) {
    // Only the first hit starts the pause. Under steady fire the ghost keeps draining, or it would
    // stand at full and hide how low the bar really is.
    if (s.ghost <= s.shown) s.hold = GHOST_HOLD;
    s.shown = target;
  }
  else if (target > s.shown) { s.shown += (target - s.shown) * Math.min(1, dt * FILL_SPEED); if (target - s.shown < 0.002) s.shown = target; }
  if (s.ghost <= s.shown) { s.ghost = s.shown; return; }
  if (s.hold > 0) { s.hold -= dt; return; }
  s.ghost = Math.max(s.shown, s.ghost - Math.max(0.18, (s.ghost - s.shown) * GHOST_SPEED) * dt);
}

export interface Gauge {
  readonly el: HTMLDivElement;
  readonly state: GaugeState;
  update(target: number, dt: number): void;
  /** New owner: no animation from the old value. */
  snap(v: number): void;
  flash(ms?: number): void;
}

export function createGauge(cls: string, parent: Element | null, ghost = true): Gauge {
  const el = div(`gauge ${cls}`, parent);
  const g = ghost ? div('gauge__ghost', el) : null;
  const f = div('gauge__fill', el);
  const white = div('gauge__flash', el);
  const state: GaugeState = { shown: 0, ghost: 0, hold: 0 };
  let lf = -1, lg = -1;
  const write = () => {
    // Quarter-percent steps: finer than a pixel on every bar we draw.
    const a = Math.round(state.shown * 400), b = Math.round(state.ghost * 400);
    // Empty goes all the way out, bright edge included.
    if (a !== lf) { lf = a; f.style.transform = `translateX(${a <= 0 ? -110 : a / 4 - 100}%)`; }
    if (g && b !== lg) { lg = b; g.style.transform = `translateX(${b / 4 - 100}%)`; }
  };
  return {
    el, state,
    update(target, dt) { stepGauge(state, clamp01(target), dt); write(); },
    snap(v) { state.shown = state.ghost = clamp01(v); state.hold = 0; write(); },
    flash(ms = 260) { animate(white, [{ opacity: 0.85 }, { opacity: 0 }], ms); },
  };
}
