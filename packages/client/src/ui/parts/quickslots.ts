import { GOOD_COOLDOWN, type GoodDef } from '@frontier/shared';
import { animate, div, flagOf, h, keepFocusOut, textOf, varOf } from '../dom.ts';
import { goodIcon, iconClass } from '../icons/index.ts';
import { cooldownText } from '../logic/format.ts';
import { bestGood, useRefusal, type Quick } from '../logic/goods.ts';
import type { Part, Ui } from '../ui.ts';
import { goodTip } from '../windows/goods.ts';
import { tipText, tipTitle } from './tooltip.ts';

export interface QuickSlots extends Part {
  /** The key, or a click: eat or drink the best I have. */
  press(kind: Quick): void;
  /** Eat or drink exactly this, from the bag. */
  use(def: GoodDef): void;
}

const EMPTY: Readonly<Record<Quick, { name: string; text: string; ghost: string }>> = {
  potion: { name: 'No healing draught', text: 'The best one you carry waits here. Herbalists and grocers sell them.', ghost: 'potion' },
  food: { name: 'Nothing to eat', text: 'The best meal you carry waits here. Eat between fights.', ghost: 'bread' },
};

/** Two small slots at the end of the bar: the best draught and the best meal I carry. */
export function createQuickSlots(ui: Ui, bar: HTMLElement): QuickSlots {
  const { state, intents } = ui.g;
  const root = div('quicks', bar);

  const wait = (kind: 'potion' | 'food' | 'junk'): number => {
    if (kind === 'junk') return 0;
    const key = GOOD_COOLDOWN[kind].key;
    return Math.max(0, Math.max(state.cooldownEnd(key), state.self?.cds[key] ?? 0) - state.serverNow());
  };
  const use = (def: GoodDef): boolean => {
    const me = state.me, self = state.self;
    if (!me || !self || me.state === 'dead') return false;
    const why = useRefusal(def, { level: me.level, combat: self.combat, hurt: me.hp < me.maxHp, wait: wait(def.kind) });
    if (why) { ui.g.bus.emit({ e: 'local:notice', text: why, kind: 'error' }); return false; }
    intents.useGood(def.id);
    return true;
  };

  const make = (kind: Quick) => {
    const el = h('button', 'quick', root, { type: 'button', tabindex: '-1', 'aria-label': kind === 'potion' ? 'Healing draught' : 'Food' });
    keepFocusOut(el);
    const face = div('quick__face', el), art = div('quick__art ic', face), sweep = varOf(div('hb__sweep', face), '--p', 180);
    div('hb__frame', el);
    const time = textOf(div('hb__count', el)), count = textOf(div('quick__n', el));
    textOf(div('hb__key', el))(ui.key(kind));
    const s = {
      kind, el, def: null as GoodDef | null, shown: '', time, count, sweep, sweeping: flagOf(el, 'is-sweeping'), cooling: flagOf(el, 'is-cooling'), poor: flagOf(el, 'is-poor'), empty: flagOf(el, 'is-empty'),
      icon(id: string) { if (id !== s.shown) { s.shown = id; art.className = `quick__art ${goodIcon(id)}`; } },
    };
    el.addEventListener('click', () => press(kind));
    ui.tips.attach(el, (into) => {
      if (s.def) { goodTip(into, ui, s.def, state.inv?.goods[s.def.id] ?? 0, ''); return true; }
      tipTitle(into, EMPTY[kind].name);
      tipText(into, EMPTY[kind].text);
      return true;
    });
    return s;
  };
  const slots = [make('potion'), make('food')];

  function press(kind: Quick): void {
    const s = slots.find((x) => x.kind === kind)!;
    if (!s.def) { ui.g.bus.emit({ e: 'local:notice', text: EMPTY[kind].name, kind: 'error' }); return; }
    const went = use(s.def);
    if (ui.calm) animate(s.el, [{ filter: went ? 'brightness(1.6)' : 'none' }, { filter: 'none' }], 190);
    else animate(s.el, went ? [{ transform: 'translateY(4px) scale(.93)', filter: 'brightness(1.75)' }, { transform: 'none', filter: 'none' }] : [0, -4, 4, -3, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), 190);
  }

  let dirty = true, level = -1;
  ui.on('local:inventory', () => { dirty = true; });
  return {
    press, use,
    update() {
      const me = state.me, self = state.self;
      if (!me || !self) return;
      if (dirty || me.level !== level) {
        dirty = false; level = me.level;
        for (const s of slots) {
          s.def = bestGood(s.kind, state.inv?.goods ?? {}, level);
          s.empty(!s.def);
          s.icon(s.def?.id ?? EMPTY[s.kind].ghost);
          s.count(s.def ? String(state.inv?.goods[s.def.id] ?? 0) : '');
        }
      }
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i]!, left = wait(s.kind), on = left > 0 && s.def !== null;
        s.sweeping(on);
        s.cooling(on);
        if (on) s.sweep(1 - Math.min(1, left / GOOD_COOLDOWN[s.kind].ms));
        s.time(on ? cooldownText(left) : '');
        s.poor(s.kind === 'food' && self.combat && s.def !== null);
      }
    },
  };
}
