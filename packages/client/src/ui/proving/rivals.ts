import { CLASSES, type ProvingPerson, type WireAura } from '@frontier/shared';
import { SIDE_MOST } from '@frontier/shared/proving';
import type { ClientEntity } from '../../contracts.ts';
import { areRivals } from '../../game/proving.ts';
import { div, flagOf, h, keepFocusOut, numberOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Part, Ui } from '../ui.ts';
import { createAuraBar } from '../parts/auras.ts';
import { createEnemyCast } from '../parts/enemyCast.ts';
import { createGauge } from '../parts/gauge.ts';
import type { InterruptWatch } from '../parts/interrupt.ts';

const NONE: readonly WireAura[] = [];
/** Everybody on the other side, always in the same place: how he is, what he is casting, and what holds him. A click targets him, wherever he stands. */
export function createRivals(ui: Ui, interrupt: InterruptWatch): Part {
  const { state, intents } = ui.g, el = div('pvr', ui.layers.dock);
  const rows = Array.from({ length: SIDE_MOST }, () => {
    const b = h('button', 'pvr__row', el, { type: 'button', tabindex: '-1' }); keepFocusOut(b);
    const emblem = div('pvr__class ic', b), name = textOf(div('pvr__name', b)), hp = createGauge('pvr__hp', b), pct = numberOf(div('pvr__pct', hp.el), (v) => `${v}%`), cast = createEnemyCast(b, 'pvr__cast'), auras = createAuraBar(ui, b, 'pvr__auras', 5);
    const r = { b, emblem, name, hp, pct, cast, auras, id: -1, shown: shownOf(b), dead: flagOf(b, 'is-dead'), target: flagOf(b, 'is-target') };
    b.addEventListener('click', () => { if (r.id >= 0) intents.setTarget(r.id); });
    return r;
  });
  const list: { p: ProvingPerson; e: ClientEntity | undefined }[] = [];
  return {
    update(dt, _now, srv) {
      list.length = 0;
      const v = state.proving, me = state.me;
      if (v && me) for (const p of v.s.people) if (p.in && areRivals(v, me.id, p.id)) list.push({ p, e: state.entities.get(p.id) });
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i]!, one = list[i]; r.shown(!!one); if (!one) { r.id = -1; continue; }
        // At the other gate he is too far off to be seen. Then only who he is is known.
        const { p, e } = one, f = e && e.maxHp > 0 ? e.hp / e.maxHp : 1, dead = e?.state === 'dead', isTarget = state.targetId === p.id;
        if (r.id !== p.id) { r.id = p.id; r.hp.snap(f); r.emblem.className = `pvr__class ${iconClass('cl', p.kit.classId)}`; r.b.style.setProperty('--class', CLASSES[p.kit.classId].color); r.name(p.name); }
        r.hp.update(dead ? 0 : f, dt); r.pct(dead ? 0 : Math.max(1, Math.round(f * 100))); r.dead(dead); r.target(isTarget);
        r.cast.update(dead || !e ? null : e.cast, srv, isTarget ? interrupt.key : '', interrupt.far); r.auras.update(e?.auras ?? NONE, srv);
      }
    },
  };
}
