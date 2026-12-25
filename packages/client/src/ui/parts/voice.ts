import { animate, div, shownOf, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';

const WORD_MS = 260, LEAST_MS = 2600, OUT_MS = 350;
/** So near, and in the picture, one reads it over their head. */
const SEEN_M = 24;

/** What somebody calls after me while I walk away. They are behind me by then, so it stands where I look. */
export function createVoice(ui: Ui): Part {
  const el = div('voice', ui.layers.dock), who = textOf(div('voice__who', el)), text = textOf(div('voice__text', el)), shown = shownOf(el);
  el.setAttribute('role', 'status');
  shown(false);
  let until = 0, from = -1;
  const at = { x: 0, y: 0, depth: 0 };
  /** They are in the picture, with the bubble over their head: nobody wants to read it twice. */
  const seen = (): boolean => {
    const { state } = ui.g, e = state.entities.get(from), me = state.me;
    return !!e && !!me && Math.hypot(e.x - me.x, e.z - me.z) < SEEN_M && ui.g.project(e.x, e.y + (e.view?.height ?? 1.9), e.z, at) && at.x > 60 && at.x < ui.w * ui.scale - 60 && at.y > 40 && at.y < ui.h * ui.scale;
  };
  ui.on('say', (ev) => {
    if (!ev.after) return;
    from = ev.id;
    who(ui.g.state.entities.get(ev.id)?.name ?? '');
    text(ev.text);
    shown(!seen());
    until = performance.now() + Math.max(LEAST_MS, ev.text.split(' ').length * WORD_MS + 1200);
    animate(el, ui.calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: '-50% 8px' }, { opacity: 1, translate: '-50% 0' }], 200);
  });
  return {
    update(_dt, now) {
      if (until === 0) return;
      shown(!seen());
      if (now < until) return;
      if (now < until + OUT_MS) { el.style.opacity = String(1 - (now - until) / OUT_MS); return; }
      until = 0; el.style.opacity = ''; shown(false);
    },
  };
}
