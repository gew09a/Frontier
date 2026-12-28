import { AT_HOME, MAX_LEVEL } from '@frontier/shared';
import { titleOf } from '@frontier/shared/frontline';
import { schooling, wayOn } from '../logic/schooling.ts';
import { animate, div, textOf } from '../dom.ts';
import { amount, percent } from '../logic/format.ts';
import type { Part, Ui } from '../ui.ts';
import { createGauge } from './gauge.ts';
import { tipText, tipTitle } from './tooltip.ts';

const POP_MS = 1600;
const WHAT = AT_HOME ? 'experience' : 'deeds';

export function createXpBar(ui: Ui): Part {
  const { state } = ui.g;
  const el = div('xp', ui.layers.dock);
  const bar = createGauge('xp__bar', el, false);
  const pop = div('xp__pop', el);
  pop.style.opacity = '0';
  const popText = textOf(pop);
  let level = -1, sum = 0, last = -1e9;
  ui.tips.attach(el, (into) => {
    const s = state.self, me = state.me;
    if (!s || !me) return false;
    const step = schooling(state), way = wayOn(state);
    tipTitle(into, !AT_HOME ? `Rank ${step}: ${titleOf(step)}` : me.level >= MAX_LEVEL ? 'Highest level reached' : `Level ${me.level}`);
    if (way) tipText(into, `${amount(way.have)} of ${amount(way.need)} ${WHAT} (${percent(way.have / way.need)})`);
    if (!AT_HOME) tipText(into, 'Ranks bring abilities, talents and patterns. What makes you strong is what you wear.', 'is-dim');
    return true;
  });
  ui.on('xp', (ev) => {
    if (ev.amt <= 0) return;
    const now = performance.now();
    // A pulled pack dies together; one growing number beats five on top of each other.
    sum = now - last < 1200 ? sum + ev.amt : ev.amt;
    last = now;
    popText(`+${amount(sum)} ${WHAT}`);
    animate(pop, ui.calm ? [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }]
      : [{ opacity: 1, scale: 1.25 }, { scale: 1, offset: 0.12 }, { opacity: 1, offset: 0.7 }, { opacity: 0, scale: 1 }], POP_MS, 'linear');
    if (!ui.g.settings.reduceFlashing) bar.flash(500);
  });
  return {
    update(dt) {
      const s = state.self, me = state.me;
      if (!s || !me) return;
      const way = wayOn(state), f = way ? way.have / way.need : 1, step = schooling(state);
      if (step !== level) { level = step; bar.snap(0); }
      bar.update(f, dt);
    },
  };
}
