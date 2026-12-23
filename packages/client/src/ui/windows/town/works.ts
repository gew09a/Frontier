import { BUILDINGS, worksOf, type BuildingId } from '@frontier/shared/settlements';
import { div, h, keepFocusOut } from '../../dom.ts';
import { buildRows, freeLots, minutesText, type BuildRow } from '../../logic/towns.ts';
import { coinRow } from '../../parts/coins.ts';
import { button, twice, type Page } from './page.ts';

const LOT_WORDS = { s: 'A small lot', m: 'A lot', l: 'A large lot', green: 'On the square', shore: 'By the water', ring: 'Around the town' } as const;

/** Second page: everything one can put up, what it is good for, and where. The sheet beside it shows the lots. */
export function worksPage(): Page {
  let open: BuildingId | null = null, lot: string | null = null;
  return (d, into) => {
    const { town: t, book: b, plan } = d, mine = b.say !== null, rows = buildRows(t, b), hands = worksOf({ ...t, built: b.built } as never);
    if (mine) {
      const top = div('town__purse', into);
      div('', top, 'In the treasury'); coinRow(top, b.treasury);
      div('town__hands', top, `${b.works.length} of ${hands} ${hands === 1 ? 'crew' : 'crews'} at work`);
    }
    const list = div('town__list', into), chosen = rows.find((r) => r.def.id === open);
    const lots = chosen && mine && chosen.state === 'can' ? freeLots(t, b, chosen.def) : [];
    if (!lots.includes(lot ?? '')) lot = lots[0] ?? null;
    plan.offer(lots, lot, (l) => { lot = l; d.redraw(); });
    const one = (r: BuildRow): void => {
      const el = h('button', `build is-${r.state} ${open === r.def.id ? 'is-chosen' : ''}`, list, { type: 'button', tabindex: '-1' });
      keepFocusOut(el);
      el.addEventListener('click', () => { open = open === r.def.id ? null : r.def.id; lot = null; d.redraw(); });
      div('build__name', el, r.def.name);
      div('build__note', el, r.note);
      const w = b.works.find((q) => q.kind === r.def.id);
      if (w) { const bar = div('town__bar build__bar', el); bar.style.setProperty('--f', String(1 - w.left / Math.max(1, w.whole))); div('', bar); }
      if (open !== r.def.id) return;
      const more = div('build__more', list);
      div('build__does', more, r.def.does);
      const facts = div('build__facts', more);
      if (r.state === 'can' || r.state === 'dear' || r.state === 'later') { div('', facts, 'Costs'); coinRow(facts, r.def.cost); div('', facts, `Takes ${minutesText(r.def.minutes * 60_000)}, less while people are busy here`); }
      if (r.def.upkeep > 0) { div('', facts, 'Each day'); coinRow(facts, r.def.upkeep); }
      div('', facts, LOT_WORDS[r.def.lot]);
      if (!mine) return;
      const acts = div('town__acts', more), id = r.def.id;
      if (r.state === 'can') { if (lots.length > 1) div('build__pick', acts, 'Choose the lot on the plan'); button(acts, 'Build it', '', d.busy || b.works.length >= hands, () => d.act({ k: 'build', id: t.id, kind: id, ...(lot ? { lot } : {}) })); }
      if (r.state === 'harmed') button(acts, 'Have it mended', '', d.busy || b.works.some((q) => q.kind === id), () => d.act({ k: 'mend', id: t.id, kind: id }));
      if (r.state === 'works' && b.say === 'steward' && !b.built.some((q) => q.kind === id)) twice(acts, 'Call it off', 'Really call it off?', d.busy, () => d.act({ k: 'raze', id: t.id, kind: id }));
      if ((r.state === 'open' || r.state === 'shut') && b.say === 'steward') twice(acts, 'Tear it down', 'Half its price comes back. Sure?', d.busy, () => d.act({ k: 'raze', id: t.id, kind: id }));
    };
    rows.forEach(one);
    if (!mine) div('town__none', into, t.steward ? `What is built here is up to ${t.steward}.` : `While nobody runs the place, the people put up what they cannot do without: ${['well', 'inn', 'market', 'palisade'].map((k) => `the ${BUILDINGS[k as BuildingId].name.toLowerCase()}`).join(', ')}.`);
  };
}
