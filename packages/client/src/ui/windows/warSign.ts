import { holdOn, type HoldDef } from '@frontier/shared';
import { animate, div, flagOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { grownOver, holdIcon, kindName, taskOf } from '../logic/war.ts';
import type { Announcer } from '../parts/announce.ts';
import { SIGN_PX } from '../parts/sign.ts';
import type { TopStack } from '../parts/topStack.ts';
import type { Part, Ui } from '../ui.ts';

const FULL_MS = 6000, LOOK_MS = 300, EDGE_M = 14;
/** The board over a hold one stands in: whose it is, and what is left to do. It opens again whenever that changes. */
export function createWarSign(ui: Ui, parent: HTMLElement, stack: TopStack, announcer: Announcer): Part & { readonly shown: boolean } {
  const { state } = ui.g, el = div('sign sign--area sign--war', parent);
  el.hidden = true;
  const shown = shownOf(el), full = flagOf(el, 'is-full'), free = flagOf(el, 'is-free');
  div('sign__chain', el); div('sign__chain sign__chain--r', el);
  const board = div('sign__board', el), art = div('sign__art ic', board), text = div('sign__text', board), name = textOf(div('sign__name', div('sign__head', text))), line = textOf(div('sign__line', text)), bar = div('war__held', text), fill = div('war__fill', bar);
  let at: HoldDef | null = null, key = '', until = 0, next = 0, on = false;
  return {
    get shown() { return on; },
    update(_dt, now) {
      const me = state.me;
      if (now >= next) { next = now + LOOK_MS; const d = me && state.zone === 'continent' ? holdOn(me.x, me.z, at ? EDGE_M + 6 : EDGE_M) : null; at = d && !grownOver(state, d) ? d : null; }
      if (!at) { if (on) { on = false; key = ''; shown(false); stack.set('sign', SIGN_PX.none); } return; }
      const v = state.war.holds.get(at.id)!, k = `${at.id}${v.owner}${v.held ?? 0}${v.down ?? ''}`;
      if (k !== key) {
        if (!on && !ui.calm) animate(el, [{ translate: '0 -70px', opacity: 0 }, { translate: '0 5px', opacity: 1, offset: 0.7 }, { translate: '0 0' }], 320);
        key = k; on = true; until = Math.max(now, announcer.titleUntil) + FULL_MS;
        art.className = `sign__art ${iconClass('mk', holdIcon(at, v.owner))}`;
        name(at.name); free(v.owner === 'free');
        line(v.owner === 'free' ? taskOf(at, v) : `${kindName(at)}, level ${at.level}. ${taskOf(at, v)}`);
        bar.hidden = v.owner === 'free' || (v.held ?? 0) === 0; fill.style.width = `${Math.round((v.held ?? 0) * 100)}%`;
        shown(true);
      }
      // What is left to do matters most in the middle of a fight.
      const open = now < until || (v.owner === 'host' && (v.held ?? 0) > 0);
      full(open);
      stack.set('sign', open ? SIGN_PX.full : SIGN_PX.mini);
    },
  };
}
