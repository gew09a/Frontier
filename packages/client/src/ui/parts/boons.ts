import type { WireModifier } from '@frontier/shared';
import type { Calendar } from '../calendar.ts';
import { div, shownOf, styleOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { isHere, modifierIcon, modifierText, span } from '../logic/siege.ts';
import type { Part, Ui } from '../ui.ts';
import { tipText, tipTitle } from './tooltip.ts';

const MAX = 3;

/** What the war has given or cost me here, in front of the ordinary effects: these last for days. */
export function createBoons(ui: Ui, frame: HTMLElement, calendar: Calendar): Part {
  const { state } = ui.g;
  const el = div('boons', frame);
  const width = styleOf(frame, '--boons');
  const cells = Array.from({ length: MAX }, () => {
    const c = div('boon', el), art = div('boon__art ic', c), time = textOf(div('boon__time', c));
    c.hidden = true;
    const cell = { el: c, art, time, shown: shownOf(c), m: null as WireModifier | null, icon: '' };
    ui.tips.attach(c, (into) => {
      if (!cell.m) return false;
      tipTitle(into, cell.m.label);
      tipText(into, modifierText(cell.m));
      tipText(into, `${span(calendar.until(cell.m.untilDay))} left`, 'is-dim');
      return true;
    });
    return cell;
  });
  let next = 0;
  ui.on('local:sieges', () => { next = 0; });
  return {
    update(_dt, now) {
      if (now < next) return;
      next = now + 500;
      let n = 0;
      for (const m of state.modifiers) {
        if (n >= MAX || !isHere(m, state.currentNode)) continue;
        const c = cells[n++]!, icon = modifierIcon(m);
        c.m = m;
        if (icon !== c.icon) { c.icon = icon; c.art.className = `boon__art ${iconClass('mk', icon)}`; }
        c.el.dataset.kind = m.kind;
        c.time(shortSpan(calendar.until(m.untilDay)));
        c.shown(true);
      }
      for (let i = n; i < MAX; i++) { cells[i]!.shown(false); cells[i]!.m = null; }
      width(String(n));
    },
  };
}
const shortSpan = (ms: number): string => { const min = ms / 60_000; return min < 1 ? '<1m' : min < 60 ? `${Math.ceil(min)}m` : min < 48 * 60 ? `${Math.round(min / 60)}h` : `${Math.round(min / 1440)}d`; };
