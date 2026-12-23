import type { WireTask, WireTown } from '@frontier/shared';
import { townGround } from '../../game/townGround.ts';
import { div, flagOf, h, keepFocusOut, shownOf, textOf, type Writer } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { bearing, headingOf, metres } from '../logic/compass.ts';
import { countOf, countryAt, taskGoal } from '../logic/towns.ts';
import type { Part, Ui } from '../ui.ts';

/** What I have taken off notice boards, under the quests: what to do, how far along, and which way. */

const MOST = 3, HERE_M = 14, LOOK_MS = 300;
interface Row { el: HTMLElement; shown: Writer<boolean>; ready: Writer<boolean>; here: Writer<boolean>; away: Writer<boolean>; arrow: HTMLElement; turn: number; name: Writer<string>; what: Writer<string>; count: Writer<string>; far: Writer<string> }

/** Where to go for it, or null: anywhere will do. */
export function aimOf(w: WireTask, all: ReadonlyMap<string, WireTown>): { x: number; z: number } | null {
  const board = (id: string | undefined): { x: number; z: number } | null => { const t = id === undefined ? undefined : all.get(id); return t ? townGround.layoutOf(t.id)?.plan.greens.board ?? t : null; };
  if (w.task.kind === 'deliver') return board(w.task.to);
  if (w.state === 'ready') return board(w.task.town);
  return w.task.spots[w.have] ?? null;
}

export function createTownWork(ui: Ui, parent: HTMLElement, open: () => void): Part {
  const { state, camera } = ui.g, list = div('quests quests--town', parent);
  const rows: Row[] = Array.from({ length: MOST }, () => {
    const el = h('button', 'quest is-followed', list, { type: 'button', tabindex: '-1' });
    el.hidden = true;
    keepFocusOut(el);
    el.addEventListener('click', open);
    const dial = div('quest__dial', el), arrow = div(`quest__arrow ${iconClass('mk', 'arrow')}`, dial);
    div(`quest__here ${iconClass('mk', 'goal')}`, dial);
    div(`quest__seal ${iconClass('mk', 'seal')}`, el);
    const t = div('quest__text', el), top = div('quest__head', t), name = textOf(div('quest__name', top)), count = textOf(div('quest__count', top)), what = textOf(div('quest__what', t)), far = textOf(div('quest__far', div('quest__foot', t)));
    return { el, shown: shownOf(el), ready: flagOf(el, 'is-ready'), here: flagOf(el, 'is-here'), away: flagOf(el, 'is-away'), arrow, turn: NaN, name, what, count, far };
  });
  let next = 0, country: string | null = null, order: readonly WireTask[] = [], of: readonly WireTask[] | null = null;
  return {
    update(_dt, now) {
      const me = state.me, { work, all } = state.towns;
      if (work !== of) { of = work; order = [...work].sort((a, b) => Number(b.state === 'ready') - Number(a.state === 'ready')); }
      const n = me && state.zone === 'continent' ? Math.min(MOST, order.length) : 0;
      if (me && n > 0 && now > next) { next = now + LOOK_MS; country = countryAt(all, me.x, me.z)?.id ?? null; }
      const heading = n > 0 ? headingOf(camera.matrixWorld.elements) : 0;
      for (let i = 0; i < MOST; i++) {
        const r = rows[i]!, w = i < n ? order[i]! : null;
        r.shown(w !== null);
        if (!w || !me) continue;
        r.name(w.task.title); r.what(taskGoal(w, all)); r.count(w.state === 'ready' ? 'Done' : countOf(w)); r.ready(w.state === 'ready');
        const town = all.get(w.task.town), aim = aimOf(w, all) ?? (country !== w.task.town ? town ?? null : null);
        if (!aim) { r.here(true); r.away(false); r.far('Right here'); continue; }
        const dx = aim.x - me.x, dz = aim.z - me.z, away = Math.hypot(dx, dz), here = away < HERE_M;
        r.here(here); r.away(false);
        r.far(here ? 'You are here' : metres(away));
        const deg = Math.round(((bearing(dx, dz) - heading) * 90) / Math.PI) * 2;
        if (!here && deg !== r.turn) { r.turn = deg; r.arrow.style.rotate = `${deg}deg`; }
      }
    },
  };
}
