import { regionAt, type WireTown } from '@frontier/shared';
import { CHARTER_COST, canFound, stageDef, tidyTownName, townNameLook, townNameProblem } from '@frontier/shared/settlements';
import { div, h } from '../../dom.ts';
import { bearing, metres, pointOf } from '../../logic/compass.ts';
import { waitingSites } from '../../logic/towns.ts';
import { coinRow } from '../../parts/coins.ts';
import type { Ui } from '../../ui.ts';
import { button, head } from './page.ts';

const POINTS: Readonly<Record<string, string>> = { N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west' };
const way = (from: { x: number; z: number }, to: { x: number; z: number }): string => `${metres(Math.hypot(to.x - from.x, to.z - from.z))} to the ${POINTS[pointOf(bearing(to.x - from.x, to.z - from.z))] ?? 'north'}`;

/** Where nobody lives: may one begin something here, and what is there near by. `typed` survives a redraw. */
export function charterPage(): (ui: Ui, into: HTMLElement, busy: boolean, found: (name: string) => void) => void {
  let typed = '';
  return (ui, into, busy, found) => {
    const { state } = ui.g, me = state.me;
    if (!me) return;
    const all = [...state.towns.all.values()], at = { x: me.x, z: me.z }, ground = canFound(at.x, at.z, all), coins = state.inv?.coins ?? 0;
    div('town__outlook', into, 'Nobody\'s country. The nearest smoke is somebody else\'s.');
    head(into, 'Plant a charter here');
    div(`town__outlook ${ground.ok ? 'is-good' : 'is-bad'}`, into, ground.ok ? 'This would do. A camp stands within the hour, and from then on it is up to whoever comes: every fight, every errand, every new face makes it grow.' : ground.text);
    if (ground.ok) {
      const form = div('town__name', into), box = h('input', 'field', form, { type: 'text', maxlength: 24, value: typed, placeholder: 'What will it be called?', 'aria-label': 'Name of the new place' }), why = div('town__hint', into);
      const taken = new Set(all.map((t) => townNameLook(t.name))), check = (): string | null => (typed.trim() ? townNameProblem(tidyTownName(typed), taken) : 'A place without a name is a field.');
      const go = (): void => { if (check() === null && coins >= CHARTER_COST) { found(tidyTownName(typed)); box.blur(); } };
      const b = button(form, 'Plant it for ', '', busy, go);
      coinRow(b, CHARTER_COST);
      const say = (): void => { const p = check(); why.textContent = coins < CHARTER_COST ? 'My purse is too light for that.' : typed.trim() ? p ?? `${tidyTownName(typed)}. It has a ring to it.` : ''; b.disabled = busy || p !== null || coins < CHARTER_COST; };
      box.addEventListener('input', () => { typed = box.value; say(); });
      box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') box.blur(); });
      say();
    }
    const region = regionAt(at.x, at.z);
    const sites = waitingSites(state.towns.all).filter((s) => Math.hypot(s.x - at.x, s.z - at.z) < 2600).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z)).slice(0, 3);
    if (sites.length) {
      head(into, 'Places people talk about');
      div('town__hint', into, 'Good ground, and travellers rest there already. Work around one of these, and before long somebody lights a fire that stays lit.');
      for (const s of sites) { const r = div('town__line', into); div('town__ago', r, way(at, s)); div('', r, s.name); }
    }
    const near = all.filter((t) => t.stage > 0).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z)).slice(0, 4);
    if (near.length) { head(into, 'The nearest settlements'); for (const t of near) line(into, at, t); } else if (region) div('town__none', into, 'There is not one settlement yet in all of the Aldermark. Somebody has to begin.');
  };
}
const line = (into: HTMLElement, at: { x: number; z: number }, t: WireTown): void => { const r = div('town__line', into); div('town__ago', r, way(at, t)); div('', r, `${t.name}, ${stageDef(t.stage).a}`); };
