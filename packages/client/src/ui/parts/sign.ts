import type { WireNode } from '@frontier/shared';
import { animate, div, flagOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { condition, emblemOf, growthOf, isHeld, nameOf, pressureOf, SIDE_NAMES, sideOf, standing, threatText } from '../logic/world.ts';
import type { Part, Ui } from '../ui.ts';
import type { Announcer } from './announce.ts';
import { createGauge } from './gauge.ts';
import type { TopStack } from './topStack.ts';

/** Long enough to read three short lines. */
const FULL_MS = 6500;
/** Heights with the gap above. They match css/frontier.css. */
export const COMPASS_PX = 44, SIGN_PX = { none: 0, mini: 46, full: 100 } as const;
const PX = SIGN_PX;

/**
 * The board that hangs from the compass: where I am, how it is doing, what holds it back.
 * `yields`: a siege or a boss needs the place more.
 */
export function createSign(ui: Ui, parent: HTMLElement, stack: TopStack, announcer: Announcer, yields: () => boolean): Part {
  const { state } = ui.g;
  const el = div('sign', parent);
  el.hidden = true;
  const shown = shownOf(el), full = flagOf(el, 'is-full');
  div('sign__chain', el); div('sign__chain sign__chain--r', el);

  const board = div('sign__board', el);
  const art = div('sign__art ic', board);
  const text = div('sign__text', board);
  const head = div('sign__head', text);
  const name = textOf(div('sign__name', head)), side = textOf(div('sign__side', head));
  const row = div('sign__row', text);
  const now = textOf(div('sign__now', row));
  const bar = createGauge('sign__bar', row, false);
  const next = textOf(div('sign__next', row));
  const flag = div('sign__flag ic', row);
  const lineEl = div('sign__line', text), line = textOf(lineEl);

  let shownNode: WireNode | null = null;
  let id: string | null = null;
  let fullFrom = 0, fullUntil = 0;
  let hung = false;

  const dress = (n: WireNode) => {
    const nodes = state.world!.nodes, g = growthOf(n), p = pressureOf(n);
    el.dataset.side = sideOf(n);
    el.dataset.tone = g.tone;
    art.className = `sign__art ${iconClass('nd', emblemOf(n))}`;
    name(nameOf(n.id));
    side(SIDE_NAMES[sideOf(n)]);
    now(standing(n));
    next(g.next);
    if (p === 'high' || p === 'dire') {
      line(threatText(nodes, n, true));
      lineEl.dataset.tone = 'bad';
      flag.className = `sign__flag ${iconClass('mk', 'push')}`;
    } else {
      line(condition(nodes, n, true));
      lineEl.dataset.tone = isHeld(n) ? 'held' : '';
      flag.className = isHeld(n) ? `sign__flag ${iconClass('gl', 'lock')}` : 'sign__flag';
    }
  };
  const top = (k: keyof typeof PX) => stack.set('sign', PX[k]);

  return {
    update(dt, t) {
      const n = state.world && state.currentNode ? state.world.nodes.get(state.currentNode) ?? null : null;
      // Briarvale and the continent have a board of their own (areaSign.ts).
      if (state.zone === 'briarvale' || state.zone === 'continent') { shown(false); return; }
      stack.set('compass', state.world ? COMPASS_PX : 0);
      if (!state.world) { shown(false); top('none'); return; }
      if ((n?.id ?? null) !== id) {
        id = n?.id ?? null;
        if (n) {
          // In a fight the small board has to do. The big title has just said the name: wait for it.
          fullFrom = Math.max(t, announcer.titleUntil);
          fullUntil = state.self?.combat ? 0 : fullFrom + FULL_MS;
          bar.snap(growthOf(n).fill);
          hung = false;
        }
        shown(false);
      }
      if (yields()) { hung = false; shown(false); shownNode = null; top('none'); return; }
      if (!n || t < fullFrom && !hung) { shownNode = null; top('none'); return; }
      if (!hung) {
        hung = true;
        shown(true);
        if (!ui.calm) animate(el, [{ translate: '0 -70px', opacity: 0 }, { translate: '0 5px', opacity: 1, offset: 0.7 }, { translate: '0 0' }], 320);
      }
      if (n !== shownNode) {
        // It just hit its limit: open up and say why. Bigger changes get a banner of their own.
        if (shownNode?.id === n.id && shownNode.tier === n.tier && !isHeld(shownNode) && isHeld(n) && !state.self?.combat) { fullFrom = t; fullUntil = t + FULL_MS; }
        shownNode = n;
        dress(n);
      }
      bar.update(growthOf(n).fill, dt);
      const open = t >= fullFrom && t < fullUntil && !state.self?.combat;
      full(open);
      top(open ? 'full' : 'mini');
    },
  };
}
