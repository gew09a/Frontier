import { CLASSES, type DevPerson } from '@frontier/shared';
import { div, textOf } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import type { Ui } from '../../ui.ts';
import { button, choice, levelText, sure, tick } from './kit.ts';

const MINUTES = [['5', '5 minutes'], ['10', '10 minutes'], ['30', '30 minutes'], ['60', 'an hour'], ['240', 'four hours']] as const;
/** "3 h 12 min" */
export const lasted = (s: number): string => { const m = Math.floor(s / 60); return m < 1 ? 'just now' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };

/** Who is playing, and what I can do for them, or about them. */
export function peoplePage(ui: Ui, page: HTMLElement): { draw(): void; /** This one, wherever he stands in the list. */ find(id: number): void } {
  const { state, intents } = ui.g, top = div('dev__row dev__top', page);
  const map = tick(top, 'Show everybody on the maps', true, (on) => intents.dev({ k: 'people', on }));
  button(top, 'World map', () => { ui.windows.toggle('dev', false); ui.windows.toggle('land', true); }, true);
  const count = textOf(div('dev__count', page)), list = div('dev__people', page);
  const row = (id: number) => {
    const el = div('dman', list), art = div('dman__art ic', el), text = div('dman__text', el), head = div('dman__top', text), name = textOf(div('dman__name', head)), what = textOf(div('dman__what', head)), at = textOf(div('dman__at', text)), line = textOf(div('dman__line', text));
    const acts = div('dman__acts', el), person = (what: 'goto' | 'bring' | 'watch' | 'heal' | 'free' | 'kick') => () => intents.dev({ k: 'person', do: what, id });
    el.dataset.id = String(id);
    button(acts, 'Go there', () => { ui.windows.toggle('dev', false); person('goto')(); });
    button(acts, 'Bring here', person('bring'), true);
    button(acts, 'Watch', () => { ui.windows.toggle('dev', false); person('watch')(); }, true);
    button(acts, 'Heal', person('heal'), true);
    button(acts, 'Free', person('free'), true).title = 'Out of the fight, and onto good ground near by';
    const quiet = div('dman__mute', acts), m = choice(quiet, '', MINUTES), mute = button(quiet, 'Mute', () => intents.dev({ k: 'mute', id, minutes: muted ? 0 : Number(m.value) }), true);
    m.el.setAttribute('aria-label', 'For how long');
    sure(acts, 'Kick', 'Really?', person('kick')).classList.add('dman__kick');
    let muted = false;
    return {
      el,
      show(p: DevPerson) {
        el.dataset.name = p.name;
        art.className = `dman__art ${iconClass('cl', p.classId)}`;
        name(p.name); what(`${CLASSES[p.classId].name.toLowerCase()}, ${levelText(p.level)}${p.dead ? ', dead' : ''}`); at(p.at);
        line(`${lasted(p.since)} · ${p.ping} ms${p.muted ? ` · muted for ${p.muted} min` : ''}`);
        if ((p.muted > 0) !== muted) { muted = p.muted > 0; mute.textContent = muted ? 'Unmute' : 'Mute'; m.el.hidden = muted; }
      },
    };
  };
  const rows = new Map<number, ReturnType<typeof row>>();
  /** Looked for, and not on the list yet. */
  let wanted: number | null = null;
  const point = (): void => {
    const r = wanted === null ? undefined : rows.get(wanted);
    if (!r) return;
    wanted = null;
    for (const o of rows.values()) o.el.classList.toggle('is-found', o === r);
    r.el.scrollIntoView({ block: 'nearest' });
  };
  return {
    find(id) { wanted = id; if (!state.desk?.self.people) intents.dev({ k: 'people', on: true }); point(); },
    draw() {
      const all = state.desk?.people ?? [], on = state.desk?.self.people ?? false;
      map.el.checked = on;
      count(!on ? 'Turned off: nobody is shown here or on the maps.' : all.length === 0 ? 'Nobody else is playing at the moment.' : all.length === 1 ? 'One other is playing.' : `${all.length} others are playing.`);
      const shown = on ? all : [];
      for (const [id, r] of rows) if (!shown.some((p) => p.id === id)) { r.el.remove(); rows.delete(id); }
      // Whoever is there stays the same element: a button that is exchanged while it is pressed is never clicked.
      for (const p of shown) { let r = rows.get(p.id); if (!r) rows.set(p.id, r = row(p.id)); r.show(p); }
      point();
    },
  };
}
