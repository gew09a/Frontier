import { REGIONS, wayById, siteName, type Site } from '@frontier/shared';
import { div, textOf } from '../dom.ts';
import type { Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';
import { ANSWER_MS, dressRow, isOver, listRow, markIcon, pageFoot, type Dialog, type ListRow } from './dialog.ts';

/** A waystone: the others one has touched, nearest first, and the way there. */
export function createWaysWindow(ui: Ui, tracking: Tracking): Part & Dialog {
  const { state, intents } = ui.g;
  let npc = -1, here = '', chosen = 0, asked = 0, sites: Site[] = [], /** Where the arrow goes on from. */ on = '';
  const win = ui.windows.create({ id: 'ways', title: 'Waystone', group: 'left', onClose: () => { npc = -1; } });
  const says = textOf(div('ways__says', win.body)), list = div('offers__list ways__list', win.body), foot = div('', win.body);
  const rows: ListRow[] = [];

  const go = (): void => {
    const s = sites[chosen];
    if (!s || performance.now() < asked) return;
    asked = performance.now() + ANSWER_MS;
    intents.way(s.id);
  };
  const far = (s: Site): number => { const at = wayById(here) ?? state.me; return at ? Math.hypot(s.x - at.x, s.z - at.z) : 0; };

  const ordered = (): void => { sites = [...state.ways].filter((id) => id !== here).map(wayById).filter((s): s is Site => s !== undefined).sort((a, b) => far(a) - far(b)); };
  const draw = (): void => {
    ordered();
    chosen = Math.min(chosen, Math.max(0, sites.length - 1));
    const s = sites.find((x) => x.id === on), work = tracking.followed;
    says(sites.length === 0 ? 'The stone is warm, and it knows you now. Find another one, and it will take you there and back.' : s && work ? `The stone remembers your hand. For "${work.name}" it would be ${siteName(s)}.` : 'The stone remembers your hand. So do these.');
    while (rows.length > sites.length) rows.pop()!.el.remove();
    sites.forEach((s, i) => {
      const r = rows[i] ??= listRow(list, i, (k) => { if (chosen === k) go(); else { chosen = k; draw(); } }), [lo, hi] = REGIONS[s.region].levels;
      dressRow(r, '', markIcon('travel'), i === chosen);
      r.name(siteName(s));
      r.note(`${REGIONS[s.region].name}, ${lo} to ${hi}  ·  ${(far(s) / 1000).toFixed(1)} km`);
    });
    foot.replaceChildren();
    if (sites.length > 0) pageFoot(foot, false).button('Travel', 'btn--big', 'Enter', go);
  };

  ui.on('local:ways', (ev) => {
    if (ev.open) { npc = ev.open.npc; here = ev.open.here; asked = 0; const s = wayById(here), t = tracking.followed; on = (t && tracking.by(t)?.id) ?? ''; ordered(); chosen = Math.max(0, sites.findIndex((x) => x.id === on)); win.setTitle(s ? siteName(s) : 'Waystone'); ui.windows.toggle('ways', true); }
    if (win.open) draw();
  });
  ui.on('local:zone', () => ui.windows.toggle('ways', false));
  return {
    get open() { return win.open; },
    pick(n) { if (n < 1 || n > sites.length) return false; chosen = n - 1; draw(); return true; },
    act: go,
    update() { if (win.open && isOver(ui, npc)) ui.windows.toggle('ways', false); },
  };
}
