import { coinText } from '@frontier/shared';
import { HELPER_STANDING, LOSE_DAYS, MOST_HELPERS, SHUT_DAYS, TOP_TAX } from '@frontier/shared/settlements';
import { div, h } from '../../dom.ts';
import { coinRow } from '../../parts/coins.ts';
import { button, fact, head, twice, type Page } from './page.ts';

/** Fourth page, for those who run the place: money, taxes, helpers, the name, and the way out. */
export function pursePage(): Page {
  /** The slider while it is being moved, and the name while it is being typed. */
  let tax: number | null = null, name: string | null = null;
  return (d, into) => {
    const { town: t, book: b, ui } = d, steward = b.say === 'steward', day = b.income - b.upkeep, lasts = day < 0 ? b.treasury / -day : Infinity;
    const facts = div('town__facts', into);
    fact(facts, 'Treasury', (el) => { coinRow(el, b.treasury); }, 'is-big');
    fact(facts, 'Taxes, each day', (el) => { coinRow(el, b.income); });
    fact(facts, 'Bills, each day', (el) => { coinRow(el, b.upkeep); });
    div(`town__outlook ${b.owed > 0 || lasts < 3 ? 'is-bad' : ''}`, into, b.owed > 0
      ? `The bills have not been paid for ${b.owed.toFixed(1)} days. After ${SHUT_DAYS} the doors close, after ${LOSE_DAYS} they look for somebody else.`
      : day >= 0 ? 'It pays for itself. A share of whatever merchants here sell comes on top.' : `It costs more than it brings in. This lasts for ${lasts < 1 ? 'less than a day' : `${Math.floor(lasts)} days`}. A share of whatever merchants here sell comes on top.`);

    const row = div('town__tax', into), shown = tax ?? b.tax, label = div('', row, `Taxes ${shown}%`), slider = h('input', 'slider', row, { type: 'range', min: 0, max: TOP_TAX, step: 1, value: shown, 'aria-label': 'Taxes' });
    slider.style.setProperty('--f', String(shown / TOP_TAX));
    slider.addEventListener('input', () => { tax = Number(slider.value); label.textContent = `Taxes ${tax}%`; slider.style.setProperty('--f', String(tax / TOP_TAX)); });
    slider.addEventListener('change', () => { d.act({ k: 'tax', id: t.id, pct: Number(slider.value) }); slider.blur(); tax = null; });
    div('town__hint', into, 'Merchants pay it, not your friends. High taxes keep people away: every step slows the place down a little.');

    head(into, 'Put something in');
    const give = div('town__give', into);
    for (const c of [1_000, 10_000, 50_000]) { const x = button(give, '', 'btn--plain', d.busy || (ui.g.state.inv?.coins ?? 0) < c, () => d.act({ k: 'give', id: t.id, coins: c })); x.setAttribute('aria-label', coinText(c)); coinRow(x, c); }
    const all = ui.g.state.inv?.coins ?? 0;
    if (all > 0) twice(give, 'All I have', `All of it? ${coinText(all)}`, d.busy, () => d.act({ k: 'give', id: t.id, coins: all }));

    head(into, 'Helpers');
    div('town__hint', into, `Up to ${MOST_HELPERS}. They build, mend and set taxes. They tear nothing down.`);
    const people = div('town__people', into);
    for (const n of b.helpers) { const r = div('town__person', people); div('', r, n); if (steward) button(r, 'Thank them and go on alone', 'btn--plain', d.busy, () => d.act({ k: 'helper', id: t.id, name: n, on: false })); }
    if (steward && b.helpers.length < MOST_HELPERS) for (const p of b.best) {
      if (p.points < HELPER_STANDING || p.name === t.steward || b.helpers.includes(p.name)) continue;
      const r = div('town__person', people); div('', r, `${p.name}, ${p.points} for the place`); button(r, 'Ask for help', 'btn--plain', d.busy, () => d.act({ k: 'helper', id: t.id, name: p.name, on: true }));
    }
    if (!people.childElementCount) div('town__none', people, 'Nobody else has done enough around here yet.');

    if (!steward) { const acts = div('town__acts', into); twice(acts, 'Stop helping', 'Really?', d.busy, () => d.act({ k: 'leave', id: t.id })); return; }
    head(into, 'The name');
    const form = div('town__name', into), box = h('input', 'field', form, { type: 'text', maxlength: 24, value: name ?? t.name, 'aria-label': 'Name of the place' });
    box.addEventListener('input', () => { name = box.value; });
    const rename = (): void => { const v = box.value.trim(); if (v && v !== t.name) d.act({ k: 'rename', id: t.id, name: v }); name = null; box.blur(); };
    box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') rename(); if (e.key === 'Escape') { name = null; box.value = t.name; box.blur(); } });
    button(form, 'Rename', 'btn--plain', d.busy, rename);
    const acts = div('town__acts', into);
    twice(acts, 'Give up the keys', `${t.name} will run itself again. Sure?`, d.busy, () => d.act({ k: 'leave', id: t.id }));
  };
}
