import { DIVING, FLYING, SWIMMING } from '@frontier/shared';
import type { ActionId } from '../../input/bindings.ts';
import { div, numberOf, shownOf, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';

/** Often enough to read, seldom enough not to flicker. */
const READ_MS = 200;

/** In the saddle of something with wings the bar says nothing any more, and the keys mean something else: which, how high, how fast. In deep water it is the way down and up. */
export function createFlightHint(ui: Ui): Part {
  const { state } = ui.g, keys: { action: ActionId; write(v: string): void }[] = [];
  const panel = (kind: string): { el: HTMLElement; hint(action: ActionId | null, what: string): HTMLElement; reads(): HTMLElement } => {
    const el = div(`flight${kind}`, ui.layers.dock);
    return {
      el,
      hint(action, what) { const at = div('flight__key', el), cap = div('keycap', at, 'Shift'); if (action) keys.push({ action, write: textOf(cap) }); div('', at, what); return at; },
      reads: () => div('flight__reads', el),
    };
  };
  const air = panel(''), wet = panel(' flight--water'), showAir = shownOf(air.el), showWet = shownOf(wet.el);
  air.hint('forward', 'where you look'); air.hint('jump', 'up'); air.hint('descend', 'down'); air.hint(null, 'faster'); air.hint('fly', 'get off');
  const above = air.reads(), height = numberOf(div('', above), (v) => `${v} m up`), speed = numberOf(div('', above), (v) => `${v} m/s`);
  const dive = shownOf(wet.hint('descend', 'dive')), look = shownOf(wet.hint('forward', 'where you look')), rise = shownOf(wet.hint('jump', 'up')), down = shownOf(wet.hint('descend', 'down'));
  const below = wet.reads(), depth = numberOf(div('', below), (v) => `${v} m down`), showDepth = shownOf(below);
  showAir(false); showWet(false);
  let readAt = 0;
  return {
    update(_dt, now) {
      const me = state.me, mode = me && me.state !== 'dead' ? me.mode : undefined, under = mode === DIVING;
      showAir(mode === FLYING); showWet(mode === SWIMMING || under);
      if (!me || !mode || now < readAt) return;
      readAt = now + READ_MS;
      for (const k of keys) k.write(ui.key(k.action));
      if (mode === FLYING) { height(Math.max(0, Math.round(me.y - ui.g.groundHeight(me.x, me.z)))); speed(Math.round(me.speed)); return; }
      dive(!under); look(under); rise(under); down(under); showDepth(under);
      // To the head and not to the feet: that is what one asks when it comes to breathing.
      if (under) depth(Math.max(0, Math.round((state.zoneDef?.under?.water(me.x, me.z)?.level ?? me.y) - me.y - 1)));
    },
  };
}
