import { FINDS, PEOPLE, PLACES, REGIONS, regionAt, type RegionId } from '@frontier/shared';
import { div, h, keepFocusOut } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import { findIcon, kindLines, loose, setLines, tallies, wayOf } from '../../logic/finds.ts';
import { consider } from '../../logic/levels.ts';
import type { Part, Ui } from '../../ui.ts';

/** J: what I have found, country by country: how many of how many, pages and stones put in order, and what I still owe somebody. */
export function createFindsWindow(ui: Ui): Part {
  const { state } = ui.g;
  let stale = true, chosen: RegionId | null = null, open: string | null = null, page = 0;
  const win = ui.windows.create({ id: 'finds', title: 'Finds', modal: true, group: 'all', onOpen: () => { stale = true; const me = state.me; if (me && state.zone === 'continent') chosen = regionAt(me.x, me.z) ?? chosen; open = null; } });
  const body = div('log finds', win.body), left = div('log__left', body), list = div('log__list finds__list', left), foot = div('log__count', left), sheet = div('log__page talk__page', body);

  const drawList = (): void => {
    const level = state.me?.level ?? 1, all = tallies(state.finds), was = list.scrollTop;
    list.replaceChildren();
    for (const t of all) {
      const b = h('button', `mp__row finds__row ${t.region === chosen ? 'is-followed' : ''}`, list, { type: 'button' }), [lo, hi] = REGIONS[t.region].levels;
      keepFocusOut(b);
      div('mp__name', b, t.name);
      div(`log__level con-${consider(lo, level)}`, b, `${lo}–${hi}`);
      const bar = div('finds__bar', b), fill = div('', bar);
      fill.style.width = `${t.of ? (100 * t.have) / t.of : 0}%`;
      div('finds__n', b, `${t.have} of ${t.of}`);
      b.addEventListener('click', () => { chosen = t.region; open = null; stale = true; });
    }
    list.scrollTop = was;
    const have = all.reduce((n, t) => n + t.have, 0), of = all.reduce((n, t) => n + t.of, 0);
    foot.textContent = `${have} of ${of} in all`;
  };
  const drawSet = (id: string, scroll: HTMLElement): void => {
    const s = setLines(state.finds, chosen!).find((x) => x.id === id);
    if (!s) return;
    div('offers__name', scroll, s.name);
    const n = s.parts.length, at = Math.min(page, n), text = at === n ? s.whole ?? '' : s.parts[at];
    div('log__from', scroll, at === n ? 'All of it' : `${at + 1} of ${n}`);
    div(`offers__story finds__leaf ${text ? '' : 'is-missing'}`, scroll, text ?? 'This one is still lying somewhere.');
    const row = div('finds__leaves', scroll);
    [...s.parts, ...(s.whole ? [s.whole] : [])].forEach((x, i) => { const b = h('button', `finds__tab ${i === at ? 'is-on' : ''} ${x ? '' : 'is-missing'}`, row, { type: 'button', text: i === n ? 'All' : String(i + 1) }); keepFocusOut(b); b.addEventListener('click', () => { page = i; stale = true; }); });
    const back = h('button', 'btn btn--plain', div('offers__foot', sheet), { type: 'button', text: 'Back' });
    keepFocusOut(back); back.addEventListener('click', () => { open = null; stale = true; });
  };
  const drawPage = (): void => {
    sheet.replaceChildren();
    if (!chosen) { div('log__none', sheet, 'Choose a country.'); return; }
    const scroll = div('talk__scroll', sheet);
    if (open) { drawSet(open, scroll); return; }
    const t = tallies(state.finds).find((x) => x.region === chosen);
    div('offers__name', scroll, REGIONS[chosen].name);
    if (!t || t.of === 0) { div('log__from', scroll, 'Nobody has said anything about what lies there.'); return; }
    div('log__from', scroll, `${t.have} of ${t.of} found`);
    const sets = setLines(state.finds, chosen);
    if (sets.length) h('h3', 'mp__h', scroll, { text: 'To be put together' });
    for (const s of sets) {
      const n = s.parts.filter(Boolean).length, b = h('button', 'mp__row finds__set', scroll, { type: 'button' });
      keepFocusOut(b); b.disabled = n === 0;
      div(`mp__icon ${iconClass('fd', s.whole ? 'whole' : 'read')}`, b);
      const x = div('', b);
      div('mp__name', x, n ? s.name : 'Something in pieces'); div('mp__sub', x, n ? s.blurb : 'You have not found any of it yet.');
      div('finds__n', b, `${n} of ${s.parts.length}`);
      b.addEventListener('click', () => { open = s.id; page = s.whole ? s.parts.length : Math.max(0, s.parts.findIndex(Boolean)); stale = true; });
    }
    const { chart, grave } = loose(state.finds, chosen);
    if (chart.length + grave.length) h('h3', 'mp__h', scroll, { text: 'Not done with' });
    for (const f of chart) { const r = div('mp__row finds__loose', scroll); div(`mp__icon ${findIcon('chart')}`, r); const x = div('', r); div('mp__name', x, f.name); div('mp__sub', x, `${wayOf(f)} of where you found it.`); }
    for (const f of grave) { const r = div('mp__row finds__loose', scroll), who = PEOPLE[f.text.kin!.who]; div(`mp__icon ${findIcon('grave')}`, r); const x = div('', r); div('mp__name', x, f.name); div('mp__sub', x, `${who.name} in ${PLACES[who.area].name} would want to know.`); }
    const { seen, unseen } = kindLines(state.finds, chosen);
    if (seen.length) h('h3', 'mp__h', scroll, { text: 'What there is' });
    const grid = div('finds__kinds', scroll);
    for (const k of seen) { const r = div(`finds__kind ${k.have === k.of ? 'is-all' : ''}`, grid); div(`mp__icon ${findIcon(k.kind)}`, r); div('mp__name', r, k.name); div('finds__n', r, `${k.have} of ${k.of}`); }
    if (unseen) div('mp__sub finds__more', scroll, seen.length ? `And ${unseen === 1 ? 'one more kind of thing' : `${unseen} more kinds of things`} you have not come across here.` : 'You have not found anything here yet. Look for smoke, for birds that go round and round, and for rags on poles.');
  };
  for (const e of ['local:finds', 'level', 'local:zone'] as const) ui.on(e, () => { stale = true; });
  return { update() { if (!win.open || !stale) return; stale = false; drawList(); drawPage(); } };
}
export const nameOfFind = (id: string): string => FINDS[id as keyof typeof FINDS]?.name ?? '';
