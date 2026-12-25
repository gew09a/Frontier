import { animate, div, shownOf, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';

const WORD_MS = 260, LEAST_MS = 2600, OUT_MS = 350;

/** What somebody calls after me while I walk away. They are behind me by then, so it stands where I look. */
export function createVoice(ui: Ui): Part {
  const el = div('voice', ui.layers.dock), who = textOf(div('voice__who', el)), text = textOf(div('voice__text', el)), shown = shownOf(el);
  el.setAttribute('role', 'status');
  shown(false);
  let until = 0;
  ui.on('say', (ev) => {
    if (!ev.after) return;
    const e = ui.g.state.entities.get(ev.id);
    who(e?.name ?? '');
    text(ev.text);
    shown(true);
    until = performance.now() + Math.max(LEAST_MS, ev.text.split(' ').length * WORD_MS + 1200);
    animate(el, ui.calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: '-50% 8px' }, { opacity: 1, translate: '-50% 0' }], 200);
  });
  return {
    update(_dt, now) {
      if (until === 0 || now < until) return;
      if (now < until + OUT_MS) { el.style.opacity = String(1 - (now - until) / OUT_MS); return; }
      until = 0; el.style.opacity = ''; shown(false);
    },
  };
}
