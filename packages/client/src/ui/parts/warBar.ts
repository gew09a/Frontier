import { animate, div, oneOf, styleOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { HOLD_SHARE, meterShare } from '../logic/siege.ts';

/** How fast the line gives way, per second. Slow enough to see which way it went. */
const PULL = 3.2;

export interface WarBar {
  readonly el: HTMLElement;
  update(meter: number, dt: number): void;
  snap(meter: number): void;
  /** Where one more push would bring it, in meter points; 0 for none. */
  promise(points: number): void;
  /** How far the meter can move for now, in meter points. */
  band(from: number, to: number): void;
  tone(v: string): void;
  /** The defenders just won ground. */
  pulse(): void;
}

/**
 * The tug of war. Our colour holds the left and wants to reach the right; the notch is the line
 * the town needs to keep. A shrinking bar means losing, like every other bar.
 */
export function createWarBar(parent: Element | null, cls: string): WarBar {
  const el = div(`war ${cls}`, parent);
  div(`war__end ${iconClass('mk', 'hold')}`, el);
  const track = div('war__track', el);
  const ours = div('war__ours', track), more = div('war__more', track), white = div('war__flash', track);
  const low = div('war__shut', track), high = div('war__shut war__shut--high', track);
  const lowTo = styleOf(low, 'width'), highFrom = styleOf(high, 'left');
  const hold = div('war__hold', track);
  hold.style.left = `${HOLD_SHARE * 100}%`;
  const clash = div('war__clash', track);
  div('war__knot', clash);
  div(`war__end ${iconClass('mk', 'boss')}`, el);
  const tone = oneOf(el, 'is-'), moreLeft = styleOf(more, 'left'), moreWidth = styleOf(more, 'width');
  let shown = NaN, last = NaN, extra = 0;
  const write = () => {
    // Tenths of a percent: finer than a pixel here.
    const q = Math.round(shown * 1000) / 10;
    if (q === last) return;
    last = q;
    ours.style.transform = `translateX(${q - 100}%)`;
    clash.style.transform = `translateX(${q}%)`;
    if (extra) { moreLeft(`${q}%`); moreWidth(`${Math.min(100 - q, extra)}%`); }
  };
  return {
    el, tone,
    update(meter, dt) {
      const to = meterShare(meter);
      if (Number.isNaN(shown)) shown = to;
      shown += (to - shown) * Math.min(1, dt * PULL);
      if (Math.abs(to - shown) < 0.0004) shown = to;
      write();
    },
    snap(meter) { shown = meterShare(meter); write(); },
    promise(points) { extra = points / 2; more.hidden = points <= 0; last = NaN; if (!Number.isNaN(shown)) write(); },
    band(from, to) { lowTo(`${meterShare(from) * 100}%`); highFrom(`${meterShare(to) * 100}%`); },
    pulse() { animate(white, [{ opacity: 0.7 }, { opacity: 0 }], 420); },
  };
}
