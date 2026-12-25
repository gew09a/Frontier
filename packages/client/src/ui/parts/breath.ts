import { airLeft } from '@frontier/shared';
import { div, shownOf, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';

/** From here on it is in earnest: the colour changes and the seconds are counted. */
const LOW_S = 15;

/** Breath: there only while somebody is under water, and for the moment it takes to get it back. */
export function createBreathBar(ui: Ui): Part {
  const { state } = ui.g, el = div('breath', ui.layers.dock), track = div('breath__track', el), fill = div('breath__fill', track), name = textOf(div('breath__name', track)), time = textOf(div('breath__time', track)), shown = shownOf(el);
  shown(false); name('Breath');
  let last = -1, low = false;
  return {
    update(_dt, _now, srv) {
      const air = state.me && state.me.state !== 'dead' ? state.self?.air ?? null : null;
      shown(air !== null);
      if (!air) return;
      const left = airLeft(air, srv), q = Math.round((left / air.max) * 400), is = air.rate < 0 && left < LOW_S;
      if (q !== last) { last = q; fill.style.transform = `translateX(${q / 4 - 100}%)`; }
      if (is !== low) { low = is; el.classList.toggle('is-low', is); }
      name(left <= 0 ? 'No breath left' : 'Breath'); time(is && left > 0 ? `${Math.ceil(left)}` : '');
    },
  };
}
