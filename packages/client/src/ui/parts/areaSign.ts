import { PLACES, type PlaceId } from '@frontier/shared';
import { animate, div, flagOf, oneOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { consider } from '../logic/levels.ts';
import { iconOfPlace } from '../logic/places.ts';
import { areaBand } from '../logic/tales.ts';
import type { Part, Ui } from '../ui.ts';
import type { Announcer } from './announce.ts';
import { COMPASS_PX, SIGN_PX } from './sign.ts';
import type { TopStack } from './topStack.ts';

/** Long enough to read two short lines. */
const FULL_MS = 5500;
/** The word that this is a new place comes a moment after I have set foot in it, or after the fight there. As long as the big title stands, it alone says the name; and what a new level brings stands in the same place. */
const NEWS_MS = 450, NEW_MS = 12_000;

/** The board that hangs from the compass in Briarvale and on the continent: where I am, and whether I should be. */
export function createAreaSign(ui: Ui, parent: HTMLElement, stack: TopStack, announcer: Announcer, elsewhere: () => boolean = () => false): Part {
  const { state } = ui.g;
  const el = div('sign sign--area', parent);
  el.hidden = true;
  const shown = shownOf(el), full = flagOf(el, 'is-full');
  div('sign__chain', el); div('sign__chain sign__chain--r', el);
  const board = div('sign__board', el), art = div('sign__art ic', board), text = div('sign__text', board);
  const head = div('sign__head', text), name = textOf(div('sign__name', head)), bandEl = div('sign__band', head), band = textOf(bandEl), con = oneOf(bandEl, 'con-');
  const line = textOf(div('sign__line', text));
  let id: PlaceId | null = null, level = -1, from = 0, until = 0, since = 0, hung = false, here = false;
  const top = (k: keyof typeof SIGN_PX) => stack.set('sign', SIGN_PX[k]);

  return {
    update(_dt, now) {
      if (state.zone !== 'briarvale' && state.zone !== 'continent') { if (here) { here = false; id = null; shown(false); } return; }
      here = true;
      stack.set('compass', COMPASS_PX);
      // In a settlement its own board hangs there.
      const other = elsewhere(), a = other ? null : state.area;
      if (a !== id) {
        id = a;
        since = now;
        hung = false;
        shown(false);
        level = -1;
        if (a) {
          // The big title of a new place has just said the name: wait for it. In a fight the small board has to do.
          from = Math.max(now + NEWS_MS, announcer.busyUntil);
          until = state.self?.combat ? 0 : from + FULL_MS;
          art.className = `sign__art ${iconClass(...iconOfPlace(a))}`;
          name(PLACES[a].name);
          band(areaBand(a));
          line(PLACES[a].blurb);
        }
      }
      if (!a) { if (!other) top('none'); return; }
      if (now < announcer.busyUntil) {
        from = announcer.busyUntil;
        if (from - since < NEW_MS) until = from + FULL_MS;
        if (hung) { hung = false; shown(false); }
      }
      if (now < from && !hung) { top('none'); return; }
      if (!hung) {
        hung = true;
        shown(true);
        if (!ui.calm) animate(el, [{ translate: '0 -70px', opacity: 0 }, { translate: '0 5px', opacity: 1, offset: 0.7 }, { translate: '0 0' }], 320);
      }
      const me = state.me?.level ?? 1, l = PLACES[a].levels;
      if (me !== level) { level = me; con(l ? consider(l[0], me) : 'safe'); }
      const open = now < until && !state.self?.combat;
      full(open);
      top(open ? 'full' : 'mini');
    },
  };
}
