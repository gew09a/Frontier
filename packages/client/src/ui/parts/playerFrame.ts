import { AT_HOME, CLASSES } from '@frontier/shared';
import { finePowerOf } from '@frontier/shared/frontline';
import { animate, div, flagOf, h, keepFocusOut, numberOf, oneOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { amount } from '../logic/format.ts';
import { shownLevel } from '../logic/levels.ts';
import type { InventoryState } from '@frontier/shared';
import type { Part, Ui } from '../ui.ts';
import { createAuraBar } from './auras.ts';
import { createGauge } from './gauge.ts';
import { tipText, tipTitle } from './tooltip.ts';

/** Health fractions where the bar changes colour. */
export const HURT_AT = 0.5, LOW_AT = 0.3;

/** The second world: whatever one puts on that is better shows at once, beside the number it has made larger. To a tenth, or a ring would do nothing. */
function watchPower(ui: Ui, number: HTMLElement, gained: HTMLElement): (inv: InventoryState | null) => void {
  let seen: InventoryState['gear'] | null = null, was: number | null = null;
  const say = textOf(gained); gained.style.opacity = '0';
  return (inv) => {
    if (!inv || inv.gear === seen) return;
    seen = inv.gear;
    const is = finePowerOf(inv.gear), by = was === null ? 0 : Math.round((is - was) * 10) / 10;
    was = is;
    if (by === 0) return;
    gained.classList.toggle('is-less', by < 0); say(`${by > 0 ? '+' : '−'}${Math.abs(by)} power`);
    animate(gained, ui.calm ? [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }] : [{ opacity: 0, translate: '-50% 8px' }, { opacity: 1, translate: '-50% -4px', offset: 0.1 }, { opacity: 1, translate: '-50% -4px', offset: 0.8 }, { opacity: 0, translate: '-50% -16px' }], 2600);
    if (by > 0 && !ui.calm) animate(number, [{ scale: 1 }, { scale: 1.45, offset: 0.25 }, { scale: 1 }], 420);
  };
}

export function createPlayerFrame(ui: Ui): Part & { readonly el: HTMLElement } {
  const { state } = ui.g;
  const root = div('uf uf--me', ui.layers.dock);
  const plate = div('uf__plate', root);
  const head = div('uf__head', plate), name = textOf(div('uf__name', head));
  const key = textOf(div('uf__key', head));
  ui.onKeys(() => key(ui.key('targetSelf')));
  const hp = createGauge('uf__hp', plate);
  const hpNow = numberOf(div('uf__num', hp.el), amount), hpMax = numberOf(div('uf__max', hp.el), amount);
  const res = createGauge('uf__res', plate, false);
  const resNow = numberOf(div('uf__num', res.el), amount), resName = textOf(div('uf__max', res.el));
  const medal = div('uf__medal', root);
  const emblem = div('uf__emblem ic', medal);
  const levelEl = div('uf__level', medal), level = numberOf(levelEl, (v) => String(shownLevel(v)));
  const gained = AT_HOME ? null : div('uf__gained', medal), rises = gained ? watchPower(ui, levelEl, gained) : null;
  div(`uf__combat ${iconClass('gl', 'combat')}`, medal).setAttribute('aria-label', 'In combat');
  const inCombat = flagOf(root, 'is-combat'), tone = oneOf(root, 'is-');
  // Over the whole frame, like those of the party: a click is a target.
  const pick = h('button', 'uf__pick', root, { type: 'button', tabindex: '-1', 'aria-label': 'Target yourself' });
  keepFocusOut(pick);
  pick.addEventListener('click', () => ui.g.intents.targetMember(0));
  pick.addEventListener('contextmenu', (e) => e.preventDefault());
  ui.tips.attach(pick, (into) => {
    tipTitle(into, 'You');
    tipText(into, `Click${ui.key('targetSelf') ? `, or press ${ui.key('targetSelf')},` : ''} to target yourself. Heals and wards land on you then, and also while an enemy or nobody is your target.`);
    return true;
  });
  const chosen = flagOf(root, 'is-target');
  const auras = createAuraBar(ui, root, 'uf__auras', 9);

  let cls = '';
  let id = -1, last = 0;

  return {
    el: root,
    update(dt, _now, srv) {
      const me = state.me, self = state.self, classId = state.classId;
      if (!me || !self || !classId) return;
      if (classId !== cls) {
        cls = classId;
        emblem.className = `uf__emblem ${iconClass('cl', classId)}`;
        root.dataset.class = classId;
        resName(CLASSES[classId].resource.name);
      }
      const f = me.maxHp > 0 ? me.hp / me.maxHp : 0;
      if (me.id !== id) { id = me.id; last = me.hp; hp.snap(f); res.snap(self.mres ? self.res / self.mres : 0); }
      if (me.hp < last) {
        const hit = (last - me.hp) / me.maxHp;
        if (hit > 0.01 && !ui.g.settings.reduceFlashing) hp.flash(180 + hit * 500);
        // Only a hit worth noticing moves the frame.
        if (hit > 0.12 && !ui.calm) animate(root, [{ translate: '0 0' }, { translate: '-5px 2px' }, { translate: '4px -2px' }, { translate: '-2px 1px' }, { translate: '0 0' }], 240);
      }
      last = me.hp;
      name(me.name);
      level(me.level);
      rises?.(state.inv);
      hp.update(f, dt);
      hpNow(me.hp);
      hpMax(me.maxHp);
      res.update(self.mres > 0 ? self.res / self.mres : 0, dt);
      resNow(Math.floor(self.res));
      inCombat(self.combat);
      chosen(state.targetId === me.id);
      tone(me.hp <= 0 ? 'dead' : f <= LOW_AT ? 'low' : f <= HURT_AT ? 'hurt' : '');
      auras.update(me.auras, srv);
    },
  };
}
