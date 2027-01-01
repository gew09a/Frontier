import { CLASSES } from '@frontier/shared';
import { div, flagOf, h, keepFocusOut, shownOf, textOf } from '../dom.ts';
import { createGauge } from '../parts/gauge.ts';
import type { Part, Ui } from '../ui.ts';
import { isField } from './words.ts';

/** Twenty-five less the five of my own party, who stand in the frames above. */
const MOST = 20, LOOK_MS = 250;
/** Farther away than this nobody can be healed. */
const REACH_M = 27;

/** On the field with ten and more: everybody who is not in my party, small, always in the same place. A click targets him, so that whoever mends can reach all of them. */
export function createRaid(ui: Ui): Part {
  const { state, intents } = ui.g, el = div('pvg', ui.layers.dock), shown = shownOf(el);
  const cells = Array.from({ length: MOST }, () => {
    const b = h('button', 'pvg__one', el, { type: 'button', tabindex: '-1' }); keepFocusOut(b);
    const c = { b, id: -1, hp: createGauge('pvg__hp', b), name: textOf(div('pvg__name', b)), shown: shownOf(b), dead: flagOf(b, 'is-dead'), low: flagOf(b, 'is-low'), far: flagOf(b, 'is-far'), target: flagOf(b, 'is-target') };
    b.addEventListener('click', () => { if (c.id >= 0) intents.setTarget(c.id); });
    return c;
  });
  let next = 0, list: { id: number; name: string; color: string }[] = [];
  return {
    update(dt, now) {
      const v = state.proving, me = state.me;
      if (now >= next) {
        next = now + LOOK_MS;
        const near = new Set(state.party?.members.map((m) => m.id));
        list = v && me && isField(v.s) ? v.s.people.filter((p) => p.in && p.id !== me.id && !near.has(p.id)).slice(0, MOST).map((p) => ({ id: p.id, name: p.name.replace(/^Bot /, ''), color: CLASSES[p.kit.classId].color })) : [];
        shown(list.length > 0);
      }
      if (!me || list.length === 0) return;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i]!, one = list[i]; c.shown(!!one); if (!one) { c.id = -1; continue; }
        const e = state.entities.get(one.id), f = e && e.maxHp > 0 ? e.hp / e.maxHp : 1, dead = e?.state === 'dead';
        if (c.id !== one.id) { c.id = one.id; c.hp.snap(f); c.name(one.name); c.b.style.setProperty('--class', one.color); }
        c.hp.update(dead ? 0 : f, dt); c.dead(dead); c.low(!dead && f < 0.4); c.target(state.targetId === one.id); c.far(!e || Math.hypot(e.x - me.x, e.z - me.z) > REACH_M);
      }
    },
  };
}
