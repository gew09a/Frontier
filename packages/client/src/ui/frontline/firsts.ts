import { FIRSTS, FIRST_PARTS, MOST_POINTS, farOn, firstOf, firstsDone, isDone, type DidLog, type FirstPart } from '@frontier/shared/frontline';
import { div } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Toaster } from '../parts/toaster.ts';
import type { Part, Ui } from '../ui.ts';

/** Something done for the first time that one tells of: a line and a sound (audio/world.ts), no more. The page of all of them is in the window of talents. */
export function createFirstNews(ui: Ui, toaster: Toaster): Part {
  ui.on('first', (ev) => {
    const f = firstOf(ev.id);
    if (!f) return;
    toaster.show((t) => {
      t.classList.add('is-gold');
      div(`toast__art ${iconClass('gl', 'talents')}`, t);
      const x = div('toast__text', t);
      div('toast__name', x, f.name);
      div('toast__sub', x, f.said);
      if (ev.point) div('toast__sub toast__point', x, `You earned a talent point (${ui.key('talents')})`);
    }, `first:${f.id}`);
  });
  return { update() {} };
}

const PARTS = Object.keys(FIRST_PARTS) as FirstPart[];
/** "7 of 15 points": what stands over the page and on its tab. */
export const pointsWords = (d: DidLog | undefined): string => `${Math.min(MOST_POINTS, firstsDone(d).length)} of ${MOST_POINTS} points`;
/** Every one of them, what is done and what is not, and how far one is with what takes more than once. */
export function drawFirsts(into: HTMLElement, d: DidLog | undefined): void {
  const done = firstsDone(d).length;
  into.replaceChildren();
  div('firsts__intro', into, done >= MOST_POINTS ? 'You have earned all talent points. The remaining achievements give no more points.' : `Each achievement gives one talent point, up to ${MOST_POINTS}. You can choose which ${done > 0 ? 'other ' : ''}ones to do.`);
  const cols = div('firsts__cols', into);
  for (const part of PARTS) {
    const col = div('firsts__col', cols), all = FIRSTS.filter((f) => f.part === part);
    div('firsts__h', col, FIRST_PARTS[part]);
    for (const f of [...all].sort((a, b) => Number(isDone(b, d)) - Number(isDone(a, d)))) {
      const got = isDone(f, d), { have, need } = farOn(f, d), row = div(`firsts__row ${got ? 'is-done' : ''}`, col);
      div('firsts__mark', row, got ? '✓' : '');
      const t = div('', row);
      div('firsts__name', t, f.name);
      div('firsts__text', t, got ? f.said : f.text);
      if (!got && need > 1) div('firsts__n', row, `${Math.floor(have)} / ${need}`);
    }
  }
}
