import { FINDS, FIND_KINDS, FIND_SETS, GOODS, PEOPLE, PLACES, choicesOf, coinText, costOf, setOf, type FindDef, type FindServerMsg } from '@frontier/shared';
import { div, textOf } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import { findIcon, readingOf } from '../../logic/finds.ts';
import { paragraphs } from '../../logic/talk.ts';
import { coinRow } from '../../parts/coins.ts';
import type { Part, Ui } from '../../ui.ts';
import { ANSWER_MS, dressRow, isOver, listRow, type Dialog, type ListRow } from '../dialog.ts';
import { createGoodCell } from '../goods.ts';
import { createItemCell } from '../items.ts';

type Meet = Extract<FindServerMsg, { t: 'meet' }>;
/** Walking this far away from something nobody stands at ends the reading. */
const LEAVE_M = 11;

/** At a find: what stands there, what one may do about it, and what came of it. */
export function createMeetWindow(ui: Ui): Part & Dialog {
  const { state, intents } = ui.g;
  let meet: Meet | null = null, find: FindDef | null = null, chosen = 0, asked = 0;
  const win = ui.windows.create({ id: 'meet', title: '', group: 'left', onClose: () => { meet = null; } });
  const head = div('meet__head', win.body), icon = div('meet__icon', head), kind = textOf(div('offers__place meet__kind', head));
  const says = div('offers__story talk__says meet__says', win.body), got = div('meet__got', win.body), list = div('talk__list meet__list', win.body), foot = div('meet__foot', win.body);
  const rows: { row: ListRow; sub: (t: string) => void; pick: number; open: boolean }[] = [];

  const go = (i: number): void => {
    const r = rows[i];
    if (!r?.open || !meet || performance.now() < asked) return;
    chosen = i; asked = performance.now() + ANSWER_MS;
    intents.find(meet.npc, r.pick);
  };
  const noteOf = (f: FindDef, i: number): string => {
    const c = choicesOf(f)[i]!, cost = costOf(f, c), price = [cost.coins ? coinText(cost.coins) : '', ...Object.entries(cost.goods).map(([g, n]) => `${n > 1 ? `${n} ` : ''}${GOODS[g]?.name ?? g}`)].filter(Boolean).join(', ');
    return [price, c.note ?? ''].filter(Boolean).join('  ·  ');
  };
  const draw = (): void => {
    if (!meet || !find) return;
    const f = find, set = setOf(f), said = meet.says, story = said ?? (meet.open.length === 0 && f.text.after && choicesOf(f).length ? f.text.after : readingOf(f));
    win.setTitle(f.text.who?.name ?? (set ? set.name : f.name));
    icon.className = `meet__icon ${findIcon(f.kind)}`;
    kind(f.text.who?.title ?? (set ? `${FIND_KINDS[f.kind].one} ${f.set!.part + 1} of ${set.parts.length}` : FIND_KINDS[f.kind].one));
    says.replaceChildren(...paragraphs(story).map((t) => div('', null, t)));
    if (meet.whole) { const s = FIND_SETS[meet.whole]; if (s) div('meet__whole', says, s.whole); }
    const kin = f.kind === 'grave' ? f.text.kin : undefined;
    foot.replaceChildren();
    if (kin && state.finds.get(f.id) !== 3) div('meet__kin', foot, `${PEOPLE[kin.who].name} in ${PLACES[PEOPLE[kin.who].area].name} would want to know.`);
    if (f.kind === 'chart' && f.link && (state.finds.get(f.link) ?? 0) < 2) div('meet__kin', foot, 'It is marked on your map now, more or less.');
    got.replaceChildren();
    const g = meet.got;
    if (g) {
      if (g.told) div('meet__told', got, g.told === 1 ? 'One place marked on your map' : `${g.told} places marked on your map`);
      if (g.coins) coinRow(got, g.coins, 'meet__coins');
      for (const [id, n] of Object.entries(g.goods ?? {})) if (GOODS[id]) createGoodCell(ui, got, 'right', () => '').set(GOODS[id], n);
      for (const i of g.items ?? []) { const box = div('talk__gear meet__gear', got); box.dataset.rarity = i.rarity; createItemCell(ui, box, null, 'right', () => '').set(i); div('loot__name', box, i.name); }
    }
    // What can be done stands first; what is settled is not listed, only what one lacks something for, or must wait for.
    const all = choicesOf(f).map((c, i) => ({ c, i, open: meet!.open.includes(i), why: meet!.shut[i] ?? '' })).filter((x) => x.open || (x.why && x.why !== 'That is settled'));
    while (rows.length > all.length) rows.pop()!.row.el.remove();
    all.forEach((x, k) => {
      let r = rows[k];
      if (!r) { const row = listRow(list, k, go); r = { row, sub: textOf(div('offer__sub', row.el)), pick: x.i, open: x.open }; rows.push(r); }
      r.pick = x.i; r.open = x.open;
      dressRow(r.row, `is-service ${x.open ? '' : 'is-shut'}`, iconClass('fd', x.open ? 'choose' : 'told'), x.open && k === chosen);
      r.row.name(x.c.text); r.row.note(''); r.sub(x.open ? noteOf(f, x.i) : x.why);
    });
    list.hidden = all.length === 0;
  };

  ui.on('local:meet', ({ m }) => {
    const again = win.open && find?.id === m.id;
    meet = m; find = FINDS[m.id] ?? null; asked = 0;
    if (!find) return;
    if (!again) chosen = 0;
    if (!win.open) { ui.windows.toggle('meet', true); meet = m; }
    draw();
  });
  ui.on('local:notice', (ev) => { if (ev.kind === 'error') asked = 0; });
  ui.on('local:zone', () => ui.windows.toggle('meet', false));
  return {
    get open() { return win.open && rows.length > 0; },
    pick(n) { if (n < 1 || n > rows.length) return false; go(n - 1); return true; },
    act() { if (rows[chosen]?.open) go(chosen); else ui.windows.toggle('meet', false); },
    update() {
      if (!win.open || !meet || !find) return;
      const me = state.me, far = !me || Math.hypot(me.x - find.x, me.z - find.z) > (find.kind === 'beast' ? 60 : LEAVE_M);
      // Whoever comes running because of what I did may be read about; I only have to stay.
      if (far || me!.state === 'dead' || (meet.says === null && meet.npc !== 0 && isOver(ui, meet.npc))) ui.windows.toggle('meet', false);
    },
  };
}
