import { DEEP } from '@frontier/shared/frontline';
import { div, oneOf, shownOf, textOf, varOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';

const COVER = ['In the open', 'Partly hidden', 'Well hidden'] as const;
const EYE = '<svg viewBox="0 0 64 40" aria-hidden="true"><path class="unseen__white" d="M3 20C15 2 49 2 61 20C49 38 15 38 3 20z"/><circle class="unseen__iris" cx="32" cy="20" r="10.5"/><circle class="unseen__pupil" cx="32" cy="20" r="4.6"/><path class="unseen__lid" d="M3 20C15 2 49 2 61 20"/><path class="unseen__lid" d="M3 20C15 38 49 38 61 20"/></svg>';
/**
 * How much I am seen, while I go crouched and somebody is near who could see me: an eye that opens, and one word about the place I am in. With nobody near there is
 * nothing. The server says all of it (shared frontline/deep/sneak.ts).
 */
export function createUnseen(ui: Ui): Part {
  const { state } = ui.g, el = div('unseen', ui.layers.dock), eye = div('unseen__eye', el), word = textOf(div('unseen__word', el)), shown = shownOf(el), open = varOf(el, '--seen', 20), step = oneOf(el, 'is-');
  eye.innerHTML = EYE; shown(false);
  return {
    update() {
      const s = state.low && state.me?.state !== 'dead' ? state.sneak : null; shown(s !== null); if (!s) return;
      const v = s.seen / DEEP.sneak.steps; open(v); step(v >= 0.7 ? 'nearly' : v > 0 ? 'watched' : 'unseen'); word(COVER[s.cover]);
    },
  };
}
