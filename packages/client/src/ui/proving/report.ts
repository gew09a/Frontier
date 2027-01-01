import type { Report } from '@frontier/shared/proving';
import type { RoundReport } from '../../game/proving.ts';
import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { amount, percent } from '../logic/format.ts';
import type { Part, Ui } from '../ui.ts';
import { SIDE_NAMES, blowsOf, deedName, tenths } from './words.ts';

/** A table of plain numbers. The first column is words. */
function table(into: Element, cls: string, heads: readonly string[], rows: readonly { cells: readonly string[]; cls?: string; pick?: () => void; icon?: string }[]): void {
  const t = h('table', `pvm__table ${cls}`, into), top = h('tr', '', h('thead', '', t)), body = h('tbody', '', t);
  for (const x of heads) h('th', '', top, { text: x, scope: 'col' });
  for (const r of rows) {
    const tr = h('tr', r.cls ?? '', body);
    r.cells.forEach((c, i) => { const td = h('td', '', tr); if (i === 0 && r.icon) div(`pvm__icon ${r.icon}`, td); td.append(c); });
    if (r.pick) { tr.classList.add('is-pick'); tr.addEventListener('click', r.pick); }
  }
}
const some = (v: number): string => (v > 0 ? amount(v) : '');

/** The meter: after every round what everybody did in it, and for one of them what each of his abilities did and what he was hit by. */
export function createReport(ui: Ui): Part {
  const { state } = ui.g, win = ui.windows.create({ id: 'meter', title: 'What happened', group: 'all' });
  let round = -1, who: number | null = null, dirty = false;
  const all = (): readonly RoundReport[] => state.proving?.reports ?? [];
  const draw = (): void => {
    const list = all(), r = list[round] ?? list.at(-1); win.body.replaceChildren();
    if (!r) { div('pv__note', win.body, 'There is nothing to show before the first round is over.'); return; }
    const top = div('pvm__top', win.body), secs = Math.max(1, r.end.ms / 1000);
    list.forEach((o, i) => { const b = h('button', `pv__opt ${o === r ? 'is-on' : ''}`, top, { type: 'button', text: o.foes.length ? 'The fight' : `Round ${o.round}` }); keepFocusOut(b); b.addEventListener('click', () => { round = i; draw(); }); });
    div('pvm__end', top, `${r.foes.length ? (r.end.winner === 0 ? 'Won' : r.end.why === 'time' ? 'Time was up' : 'Lost') : r.end.winner === 'draw' ? 'Nobody won' : `${SIDE_NAMES[r.end.winner]} won`}, ${tenths(r.end.ms)}`);
    const names = new Map(r.people.map((p) => [p.id, p])), foes = new Map(r.foes.map((f) => [f.id, f.name])), nameOf = (id: number): string => names.get(id)?.name ?? foes.get(id) ?? 'Somebody';
    const people = r.reports.flatMap((x) => { const p = names.get(x.id); return p ? [{ x, p }] : []; }).sort((a, b) => a.p.side - b.p.side || b.x.damage + b.x.healing - a.x.damage - a.x.healing);
    const one = people.find((o) => o.x.id === who) ?? people.find((o) => o.x.id === state.me?.id) ?? people[0]; if (!one) return;
    table(win.body, 'pvm__people', ['', 'Damage', 'per second', 'Healing', 'Taken', 'Absorbed', 'Held', 'Idle', 'Interrupts', 'Fell'], people.map(({ x, p }) => ({
      icon: iconClass('cl', p.classId), cls: `is-${p.side ? 'east' : 'west'} ${x === one.x ? 'is-on' : ''}`, pick: () => { who = x.id; draw(); },
      cells: [p.name, some(x.damage), some(x.damage / secs), some(x.healing), some(x.taken), some(x.absorbed), x.stunnedMs + x.rootedMs > 0 ? tenths(x.stunnedMs + x.rootedMs) : '', tenths(x.idleMs), some(x.interrupts), x.fell ? tenths(x.fell.at) : ''],
    })));
    detail(one.x, one.p.name, nameOf);
  };
  const detail = (x: Report, name: string, nameOf: (id: number) => string): void => {
    const two = div('pvm__two', win.body), did = div('', two), took = div('', two), most = Math.max(1, x.damage + x.healing);
    h('h3', 'pv__h', did, { text: `What ${name} did` });
    if (x.deeds.length) table(did, '', ['', 'Used', 'Hits', 'Critical', 'Damage', 'Healing', 'Too much', 'Largest', 'Share'], x.deeds.map((d) => ({ cells: [deedName(d.abil), some(d.uses), some(d.hits), some(d.crits), some(d.damage), some(d.healing), some(d.over), some(d.largest), percent(Math.round(((d.damage + d.healing) / most) * 100) / 100)] }))); else div('pv__note', did, 'Nothing.');
    h('h3', 'pv__h', took, { text: `What ${name} was hit by` });
    const blows = blowsOf(x);
    if (blows.length) table(took, '', ['', 'From', 'Hits', 'Damage', 'Largest'], blows.map((b) => ({ cells: [deedName(b.abil), [...new Set(b.from.map(nameOf))].join(', '), some(b.hits), some(b.amount), some(b.largest)] }))); else div('pv__note', took, 'Nothing.');
    div('pv__note', took, [`Stunned ${tenths(x.stunnedMs)}, rooted ${tenths(x.rootedMs)}, slowed ${tenths(x.slowedMs)}.`, x.fell ? `Fell after ${tenths(x.fell.at)} to ${deedName(x.fell.abil)}${x.fell.by !== null && x.fell.by !== x.id ? ` from ${nameOf(x.fell.by)}` : ''}.` : ''].join(' ').trim());
  };
  let phase = '';
  ui.on('local:proving', ({ report }) => {
    const s = state.proving?.s;
    if (report) { round = -1; who = null; ui.windows.toggle('meter', true); dirty = true; }
    // Before the gates open everybody wants to see where he stands.
    else if (s && s.phase !== phase && s.phase === 'countdown') { ui.windows.toggle('meter', false); ui.windows.toggle('proving', false); }
    phase = s?.phase ?? '';
  });
  return { update() { if (win.open && dirty) { dirty = false; draw(); } } };
}
