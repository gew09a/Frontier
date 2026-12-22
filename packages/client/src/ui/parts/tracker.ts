import { CARRY_SPEED, MAX_ACTIVE_QUESTS } from '@frontier/shared';
import { animate, div, flagOf, h, keepFocusOut, shownOf, textOf, type Writer } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { bearing, headingOf, metres } from '../logic/compass.ts';
import { goalCount, objective, progressText } from '../logic/quests.ts';
import { points, pushOf } from '../logic/siege.ts';
import type { Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';

interface Row {
  el: HTMLButtonElement; id: string; shown: Writer<boolean>; followed: Writer<boolean>; ready: Writer<boolean>; siege: Writer<boolean>; here: Writer<boolean>;
  arrow: HTMLElement; turn: number;
  name: Writer<string>; what: Writer<string>; count: Writer<string>; far: Writer<string>;
  steps: HTMLElement; made: number; done: number;
}

/** What I am doing, how far along, and which way. The followed quest in full, the others in a line each. */
export function createTracker(ui: Ui, parent: HTMLElement, tracking: Tracking): Part {
  const { state, camera } = ui.g;
  const load = div('load', parent);
  div(`load__art ${iconClass('mk', 'crate')}`, load);
  const loadText = div('load__text', load);
  div('load__name', loadText, 'Carrying a crate');
  div('load__sub', loadText, `You walk ${Math.round((1 - CARRY_SPEED) * 100)}% slower. Dying drops it.`);
  const loadShown = shownOf(load);
  loadShown(false);

  const list = div('quests', parent);
  const rows: Row[] = Array.from({ length: MAX_ACTIVE_QUESTS }, () => {
    const el = h('button', 'quest', list, { type: 'button', tabindex: '-1' });
    el.hidden = true;
    keepFocusOut(el);
    const dial = div('quest__dial', el);
    const arrow = div(`quest__arrow ${iconClass('mk', 'arrow')}`, dial);
    div(`quest__here ${iconClass('mk', 'goal')}`, dial);
    div(`quest__seal ${iconClass('mk', 'seal')}`, el);
    const t = div('quest__text', el);
    const head = div('quest__head', t);
    const name = textOf(div('quest__name', head)), count = textOf(div('quest__count', head));
    const what = textOf(div('quest__what', t));
    const foot = div('quest__foot', t);
    const steps = div('quest__steps', foot), count2 = textOf(div('quest__count quest__count--foot', foot)), far = textOf(div('quest__far', foot));
    const row: Row = { el, id: '', shown: shownOf(el), followed: flagOf(el, 'is-followed'), ready: flagOf(el, 'is-ready'), siege: flagOf(el, 'is-siege'), here: flagOf(el, 'is-here'), arrow, turn: NaN, name, what, count: (v) => { count(v); count2(v); }, far, steps, made: 0, done: -1 };
    el.addEventListener('click', () => { if (row.id) tracking.follow(row.id); });
    return row;
  });

  let next = 0;
  return {
    update(_dt, now) {
      const me = state.me, { log, carrying } = state.quests;
      loadShown(carrying !== null);
      if (!me) return;
      const slow = now >= next;
      if (slow) next = now + 200;
      const heading = headingOf(camera.matrixWorld.elements);
      const followed = tracking.quest?.def.id;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i]!, q = log[i];
        r.shown(!!q);
        if (!q) { r.id = ''; r.done = -1; continue; }
        const fresh = r.id !== q.def.id;
        r.id = q.def.id;
        const mine = q.def.id === followed;
        r.followed(mine);
        r.ready(q.status === 'ready');
        r.siege(!!q.def.siegeId);
        r.name(q.def.name);
        const war = pushOf(q.def);
        r.what(war && mine ? `${objective(q, carrying, state.world?.nodes)}. Up to ${points(war)} in the siege.` : objective(q, carrying, state.world?.nodes));
        r.count(q.status === 'ready' ? 'Done' : progressText(q));
        const total = goalCount(q.def) > 1 ? goalCount(q.def) : 0;
        if (total !== r.made) { r.made = total; r.steps.replaceChildren(...Array.from({ length: total }, () => div(''))); r.done = -1; }
        const done = q.status === 'ready' ? total : Math.min(q.progress, total);
        if (fresh || done !== r.done) {
          if (!fresh && r.done >= 0 && done > r.done && !ui.calm) animate(r.el, [{ filter: 'brightness(1.7)' }, { filter: 'none' }], 420);
          r.done = done;
          for (let k = 0; k < total; k++) r.steps.children[k]!.classList.toggle('is-done', k < done);
        }
        const g = tracking.aim(q), dx = g.x - me.x, dz = g.z - me.z, away = Math.hypot(dx, dz);
        const here = away <= g.r;
        r.here(here);
        if (slow || fresh) r.far(here ? (g.r < 20 && q.def.objective.t === 'kill' && q.status === 'active' ? 'Right here' : 'You are here') : metres(away));
        // Two-degree steps: finer than anyone can see on a 22 px arrow.
        const deg = Math.round(((bearing(dx, dz) - heading) * 90) / Math.PI) * 2;
        if (!here && deg !== r.turn) { r.turn = deg; r.arrow.style.rotate = `${deg}deg`; }
      }
    },
  };
}
