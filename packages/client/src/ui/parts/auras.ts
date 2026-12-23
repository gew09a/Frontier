import { AURAS, resolveAura, type WireAura } from '@frontier/shared';
import { div, flagOf, shownOf, styleOf, textOf, varOf, clamp01 } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { auraWords } from '../logic/abilityText.ts';
import { amount, auraText, seconds } from '../logic/format.ts';
import type { Ui } from '../ui.ts';
import { tipText, tipTitle } from './tooltip.ts';

interface Cell {
  el: HTMLElement;
  aura: WireAura | null;
  shown(v: boolean): void;
  icon(id: string): void;
  bad(v: boolean): void;
  mine(v: boolean): void;
  left(v: number): void;
  time(v: string): void;
  stacks(v: string): void;
  ending(v: boolean): void;
}

function cell(ui: Ui, parent: HTMLElement): Cell {
  const el = div('aura', parent);
  el.hidden = true;
  const art = div('aura__art ic', el);
  const sweep = div('aura__sweep', el);
  const time = div('aura__time', el), stacks = div('aura__n', el);
  let id = '';
  const c: Cell = {
    el, aura: null, shown: shownOf(el), bad: flagOf(el, 'is-bad'), mine: flagOf(el, 'is-mine'), ending: flagOf(el, 'is-ending'),
    icon(v) { if (v !== id) { id = v; art.className = `aura__art ${iconClass('au', v)}`; } },
    left: varOf(sweep, '--p', 72), time: textOf(time), stacks: textOf(stacks),
  };
  ui.tips.attach(el, (into) => {
    if (!c.aura || !AURAS[c.aura.id]) return false;
    // What I put there has my talents in it.
    const def = resolveAura(c.aura.id, c.aura.src === ui.g.state.me?.id ? ui.g.state.build : null);
    tipTitle(into, def.name);
    tipText(into, auraWords(def, c.aura.n));
    if (c.aura.left !== undefined) tipText(into, `${amount(c.aura.left)} more before it is gone`);
    if (c.aura.dur > 0) tipText(into, `${seconds(Math.max(0, Math.ceil((c.aura.end - ui.g.state.serverNow()) / 1000) * 1000))} left`, 'is-dim');
    return true;
  });
  return c;
}

export interface AuraBar { update(auras: readonly WireAura[], now: number): void; readonly el: HTMLElement }

/** Row of effect icons with radial timers. Harmful ones come first: they are the ones to act on. */
export function createAuraBar(ui: Ui, parent: HTMLElement, cls: string, max: number): AuraBar {
  const el = div(`auras ${cls}`, parent);
  const cells = Array.from({ length: max }, () => cell(ui, el));
  const width = styleOf(el, '--count');
  let used = 0;
  const put = (c: Cell, a: WireAura, harmful: boolean, now: number) => {
    c.aura = a;
    c.shown(true);
    c.icon(a.id);
    c.bad(harmful);
    c.mine(a.src === ui.g.state.me?.id);
    const left = a.dur > 0 ? a.end - now : 0;
    c.left(a.dur > 0 ? clamp01(1 - left / a.dur) : 0);
    c.time(a.dur > 0 ? auraText(left) : '');
    c.ending(a.dur > 0 && left < 3000);
    c.stacks(a.n > 1 ? String(a.n) : '');
  };
  return {
    el,
    update(auras, now) {
      let n = 0;
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < auras.length && n < max; i++) {
          const a = auras[i]!;
          const harmful = AURAS[a.id]?.harmful ?? false;
          if (harmful !== (pass === 0)) continue;
          put(cells[n++]!, a, harmful, now);
        }
      }
      for (let i = n; i < used; i++) { cells[i]!.shown(false); cells[i]!.aura = null; }
      if (n !== used) { used = n; width(String(n)); }
    },
  };
}
