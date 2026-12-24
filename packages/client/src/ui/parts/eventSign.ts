import { animate, div, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Part, Ui } from '../ui.ts';
import { bearing, headingOf } from '../logic/compass.ts';
import { createGauge } from './gauge.ts';
import type { TopStack } from './topStack.ts';

/** With the gap above it. It matches css/vale.css. */
const PX = 78;

/** What is going on here, for everybody who is here: hangs where the name of the place hangs, for as long as it lasts. */
export function createEventSign(ui: Ui, parent: HTMLElement, stack: TopStack, yields: () => boolean): Part & { readonly shown: boolean } {
  const { state } = ui.g;
  const el = div('sign sign--event', parent);
  el.hidden = true;
  el.setAttribute('role', 'status');
  const shown = shownOf(el);
  div('sign__chain', el); div('sign__chain sign__chain--r', el);
  const board = div('sign__board', el);
  const art = div(`sign__art ${iconClass('mk', 'push')}`, board);
  let turn = NaN;
  /** Points to where it is, and once one is there it says so. */
  const point = (at: { x: number; z: number; r: number } | null): void => {
    const me = state.me, dx = at && me ? at.x - me.x : 0, dz = at && me ? at.z - me.z : 0, here = !at || !me || Math.hypot(dx, dz) <= Math.max(2.5, at.r * 0.8);
    const deg = here ? Infinity : Math.round(((bearing(dx, dz) - headingOf(ui.g.camera.matrixWorld.elements)) * 90) / Math.PI) * 2;
    if (deg === turn) return;
    if (here !== (turn === Infinity)) art.className = `sign__art ${iconClass('mk', here ? 'goal' : 'arrow')}`;
    turn = deg; art.style.rotate = here ? '' : `${deg}deg`;
  };
  const text = div('sign__text', board), head = div('sign__head', text), name = textOf(div('sign__name', head)), count = textOf(div('sign__count', head));
  const lineEl = div('sign__line', text), line = textOf(lineEl), bar = createGauge('sign__bar', text, false), barShown = shownOf(bar.el);
  let on = false, last = '', done = 0;

  return {
    get shown() { return on; },
    update(dt) {
      let ev = null; for (const s of state.scenes.values()) if (s.event) { ev = s; break; }
      const want = ev !== null && !yields();
      if (want !== on) {
        on = want;
        shown(on);
        if (!on) { last = ''; return; }
        if (!ui.calm) animate(el, [{ translate: '0 -70px', opacity: 0 }, { translate: '0 5px', opacity: 1, offset: 0.7 }, { translate: '0 0' }], 320);
        bar.snap(0); done = 0;
      }
      if (!ev?.event || !on) return;
      stack.set('sign', PX);
      point(ev.at);
      name(ev.event.title);
      count(ev.event.of ? `${ev.event.done} of ${ev.event.of}` : '');
      if (ev.text !== last) { last = ev.text; line(ev.text); if (!ui.calm) animate(lineEl, [{ opacity: 0, translate: '0 5px' }, { opacity: 1, translate: '0 0' }], 220); }
      barShown(ev.event.of > 0);
      if (ev.event.done > done) bar.flash();
      done = ev.event.done;
      if (ev.event.of) bar.update(ev.event.done / ev.event.of, dt);
    },
  };
}
