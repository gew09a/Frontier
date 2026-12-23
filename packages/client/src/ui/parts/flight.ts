import { FLYING } from '@frontier/shared';
import type { ActionId } from '../../input/bindings.ts';
import { div, numberOf, shownOf, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';

/** Often enough to read, seldom enough not to flicker. */
const READ_MS = 200;

/** In the saddle the bar says nothing any more, and the keys mean something else: which, how high, how fast. */
export function createFlightHint(ui: Ui): Part {
  const { state } = ui.g, el = div('flight', ui.layers.dock), shown = shownOf(el);
  shown(false);
  const keys: { action: ActionId; write(v: string): void }[] = [];
  const hint = (action: ActionId | null, what: string): void => {
    const at = div('flight__key', el), cap = div('keycap', at, 'Shift');
    if (action) keys.push({ action, write: textOf(cap) });
    div('', at, what);
  };
  hint('forward', 'where you look');
  hint('jump', 'up');
  hint('descend', 'down');
  hint(null, 'faster');
  hint('fly', 'get off');
  const reads = div('flight__reads', el), height = numberOf(div('', reads), (v) => `${v} m up`), speed = numberOf(div('', reads), (v) => `${v} m/s`);
  let readAt = 0;
  return {
    update(_dt, now) {
      const me = state.me, on = !!me && me.mode === FLYING && me.state !== 'dead';
      shown(on);
      if (!on || now < readAt) return;
      readAt = now + READ_MS;
      for (const k of keys) k.write(ui.key(k.action));
      height(Math.max(0, Math.round(me.y - ui.g.groundHeight(me.x, me.z))));
      speed(Math.round(me.speed));
    },
  };
}
