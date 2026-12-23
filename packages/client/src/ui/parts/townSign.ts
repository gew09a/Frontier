import { animate, div, flagOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { countryAt, kindOf, stageIcon, waitingSites } from '../logic/towns.ts';
import type { Part, Ui } from '../ui.ts';
import type { Announcer } from './announce.ts';
import { SIGN_PX } from './sign.ts';
import type { TopStack } from './topStack.ts';

const FULL_MS = 5500, LOOK_MS = 700;
/** So near a place that waits for somebody, one can read the post. */
const WAIT_M = 22;

/** The board one passes at the first house: the name of the settlement, what it is, and who runs it. And in its country, one line that says whose it is. */
export function createTownSign(ui: Ui, parent: HTMLElement, stack: TopStack, announcer: Announcer): Part & { readonly shown: boolean } {
  const { state } = ui.g;
  const el = div('sign sign--area sign--town', parent);
  el.hidden = true;
  const shown = shownOf(el), full = flagOf(el, 'is-full');
  div('sign__chain', el); div('sign__chain sign__chain--r', el);
  const board = div('sign__board', el), art = div('sign__art ic', board), text = div('sign__text', board), name = textOf(div('sign__name', div('sign__head', text))), line = textOf(div('sign__line', text));
  let id: string | null = null, until = 0, next = 0, on = false, country: string | null = null, known = '';

  /** Crossing into somebody's country is worth a line, once in a while. */
  const cross = (now: number): void => {
    const me = state.me;
    if (now < next || !me) return;
    next = now + LOOK_MS;
    const c = countryAt(state.towns.all, me.x, me.z);
    if ((c?.id ?? null) === country) return;
    country = c?.id ?? null;
    if (c && c.stage >= 3 && state.town === null && !state.self?.combat) announcer.note(`This is the country of ${c.name}. What you do here helps it grow.`, 'info');
  };
  return {
    get shown() { return on; },
    update(_dt, now) {
      const me = state.me, lives = state.zone === 'continent' && state.town !== null ? state.towns.all.get(state.town) : undefined, t = state.zone !== 'continent' ? undefined : lives ?? (state.town === null && me ? waitingSites(state.towns.all).find((s) => Math.abs(s.x - me.x) < WAIT_M && Math.abs(s.z - me.z) < WAIT_M) : undefined);
      if (state.zone === 'continent') cross(now); else country = null;
      if (!t) { if (on) { on = false; id = null; shown(false); stack.set('sign', SIGN_PX.none); } return; }
      const key = lives ? `${lives.stage}${lives.name}${lives.steward ?? ''}` : t.name;
      if (t.id !== id || key !== known) {
        if (t.id !== id && !ui.calm) animate(el, [{ translate: '0 -70px', opacity: 0 }, { translate: '0 5px', opacity: 1, offset: 0.7 }, { translate: '0 0' }], 320);
        id = t.id; known = key; on = true;
        until = Math.max(now, announcer.titleUntil) + FULL_MS;
        art.className = `sign__art ${iconClass('nd', lives ? stageIcon(lives.stage) : 'wild')}`;
        name(t.name);
        line(!lives ? 'Good ground, and nobody lives here yet. Whatever is done around here brings that nearer' : `${kindOf(lives)}${lives.steward && lives.steward === me?.name ? '. That is me' : ''}`);
        shown(true);
      }
      const open = now < until && !state.self?.combat;
      full(open);
      stack.set('sign', open ? SIGN_PX.full : SIGN_PX.mini);
    },
  };
}
