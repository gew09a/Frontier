import { FRONT_PLAN, nodeOf } from '@frontier/shared/frontline';
import { div, h, keepFocusOut, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Part, Ui } from '../ui.ts';

/** "3 hours", "two days": nobody who comes back counts minutes. */
export function howLong(ms: number): string {
  const hours = ms / 3_600_000;
  if (hours < 1) { const m = Math.max(1, Math.round(ms / 60_000)); return m === 1 ? 'a minute' : `${m} minutes`; }
  if (hours < 36) { const n = Math.round(hours); return n === 1 ? 'an hour' : `${n} hours`; }
  return `${Math.round(hours / 24)} days`;
}
/** Whoever comes back after hours or days: what has become of the places meanwhile, what is announced for tonight, and where the front runs now. It lies there until he puts it away. */
export function createAwayWindow(ui: Ui): Part {
  const win = ui.windows.create({ id: 'away', title: 'While you were away', group: 'left' }), since = textOf(div('away__since', win.body)), list = div('away__list', win.body), front = textOf(div('away__front', win.body)), go = h('button', 'btn away__go', win.body, { type: 'button', text: 'Show me on the map' });
  keepFocusOut(go); go.addEventListener('click', () => { ui.windows.toggle('away', false); ui.windows.toggle('map', true); });
  const row = (text: string, when: string, cls: string, art: string): void => { const r = div(`away__row ${cls}`, list); div(`away__art ${art}`, r); div('away__text', r, text); div('away__when', r, when); };
  ui.on('local:away', (ev) => {
    list.replaceChildren(); since(`You have been gone for ${howLong(ev.ms)}.`);
    for (const l of ev.lines) row(l.text, l.ago ? `${howLong(l.ago)} ago` : 'now', l.bad ? 'is-bad' : '', iconClass('mk', l.bad ? 'host_fort' : 'free_fort'));
    // What is announced has been said to everybody who was there; he was not.
    for (const w of ui.g.state.council.list) if (w.kind === 'night') row(`${w.text}.`, w.ms > 60_000 ? `in ${howLong(w.ms)}` : 'now', 'is-bad', iconClass('mk', 'march')); else row(`${nodeOf(FRONT_PLAN, w.node).name}: ${w.text}.`, '', '', iconClass('mk', 'wagon'));
    front(ev.front); ui.windows.toggle('away', true);
  });
  return { update() {} };
}
