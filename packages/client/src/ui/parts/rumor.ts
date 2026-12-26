import { animate, div, shownOf, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';

/** Who the server says is talking when the dungeon master spreads a rumor. */
export const RUMOR = 'Rumor';

/** Time to notice it, and then to read it at an easy pace. */
const NOTICE_MS = 3000, LETTER_MS = 70, LEAST_MS = 7000;
export const readingMs = (text: string): number => Math.max(LEAST_MS, NOTICE_MS + text.length * LETTER_MS);
/** Older than this it is no news any more, and nobody hears it. */
const STALE_MS = 60_000;

/**
 * What people whisper, on a scrap of paper at the side. It waits until nobody is hitting me and no
 * window covers the place: a hint nobody could read is a hint wasted.
 */
export function createRumors(ui: Ui): Part {
  const { state } = ui.g;
  const el = div('rumors', ui.layers.dock);
  const paper = div('rumor', el);
  paper.setAttribute('role', 'status');
  div('rumor__h', paper, 'A rumor reaches you');
  const text = textOf(div('rumor__t', paper));
  const shown = shownOf(el);
  shown(false);
  const waiting: { text: string; at: number }[] = [];
  let until = 0, leaving = false;
  ui.on('local:chat', (ev) => { if (ev.ch === 'crier' && ev.from === RUMOR) { waiting.push({ text: ev.text, at: performance.now() }); if (waiting.length > 3) waiting.shift(); } });
  return {
    update(_dt, now) {
      if (until) {
        if (now > until - 260 && !leaving) { leaving = true; animate(paper, [{ opacity: 1 }, { opacity: 0 }], 280); }
        if (now > until) { until = 0; shown(false); }
        return;
      }
      while (waiting[0] && now - waiting[0].at > STALE_MS) waiting.shift();
      if (!waiting.length || state.self?.combat || ui.windows.isOpen('offers') || ui.windows.isOpen('character') || ui.windows.isOpen('map')) return;
      const r = waiting.shift()!;
      text(r.text);
      until = now + readingMs(r.text);
      leaving = false;
      shown(true);
      animate(paper, ui.calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: '-40px 0', rotate: '-4deg' }, { opacity: 1, translate: '4px 0', rotate: '.6deg', offset: 0.7 }, { translate: '0 0', rotate: '0deg' }], 360);
    },
  };
}
