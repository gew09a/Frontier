import { SERVICE_TEXT } from '../../logic/talk.ts';
import type { Fare, Service, TownService } from '@frontier/shared';
import { div, textOf } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import { metres } from '../../logic/compass.ts';
import { coinRow } from '../../parts/coins.ts';
import type { Part, Ui } from '../../ui.ts';
import { ANSWER_MS, dressRow, isOver, listRow, pageFoot, type Dialog, type ListRow } from '../dialog.ts';

const WORDS: Readonly<Record<Exclude<TownService, Service>, { say: string; note: string; icon: string }>> = {
  bless: { say: 'A blessing, please', note: '5% less damage taken for a good while', icon: iconClass('sv', 'rest') },
  coach: { say: 'Where do the coaches go?', note: 'To every place with stables', icon: iconClass('sv', 'travel') },
  ship: { say: 'Where do the ships go?', note: 'To every place with a harbour', icon: iconClass('sv', 'travel') },
  home: { say: 'I want to live here', note: 'One wakes up at home, and sleeps best there', icon: iconClass('mk', 'town') },
  book: { say: 'How is the place doing?', note: 'Who runs it, what is built, what has happened', icon: iconClass('mk', 'map') },
  work: { say: 'Is there any work?', note: 'What hangs on the notice board', icon: iconClass('mk', 'offer') },
};
interface Line { row: ListRow; sub: (t: string) => void }

/** Talking to people who live in a settlement: a few words, and what they are there for. */
export function createFolkWindow(ui: Ui): Part & Dialog {
  const { intents } = ui.g;
  let npc = -1, town = '', services: readonly TownService[] = [], fares: readonly Fare[] | null = null, all: readonly Fare[] = [], chosen = 0, asked = 0;
  const win = ui.windows.create({ id: 'folk', title: 'Somebody', group: 'left', onClose: () => { npc = -1; fares = null; } });
  const title = textOf(div('offers__place', win.body)), says = textOf(div('offers__story talk__says', win.body)), list = div('talk__list', win.body), foot = div('', win.body), lines: Line[] = [];

  const count = (): number => (fares ? fares.length : services.length);
  const pickService = (s: TownService): void => {
    if (s === 'coach' || s === 'ship') { fares = all; chosen = 0; draw(); return; }
    if (performance.now() < asked) return;
    asked = performance.now() + ANSWER_MS;
    if (s === 'bless') intents.civic({ k: 'bless' }); else if (s === 'home') intents.civic({ k: 'home', id: town }); else if (s === 'book' || s === 'work') { ui.windows.toggle('folk', false); intents.civic({ k: 'look', id: town }); return; } else intents.service(npc, s);
    if (s === 'bless' || s === 'home' || s === 'rest') ui.windows.toggle('folk', false);
  };
  const go = (i: number): void => {
    chosen = i;
    if (!fares) { const s = services[i]; if (s) pickService(s); return; }
    const f = fares[i];
    if (!f || performance.now() < asked) return;
    asked = performance.now() + ANSWER_MS;
    intents.civic({ k: 'ride', to: f.to });
  };
  const draw = (): void => {
    const n = count();
    while (lines.length > n) lines.pop()!.row.el.remove();
    list.hidden = n === 0;
    for (let i = 0; i < n; i++) {
      const l = lines[i] ??= (() => { const row = listRow(list, i, (k) => { if (fares && chosen !== k) { chosen = k; draw(); } else go(k); }); return { row, sub: textOf(div('offer__sub', row.el)) }; })();
      l.row.el.querySelector('.coins')?.remove();
      if (fares) { const f = fares[i]!; dressRow(l.row, 'is-service', iconClass('sv', 'travel'), i === chosen); l.row.name(f.name); l.row.note(''); coinRow(l.row.el, f.cost, 'folk__fare'); l.sub(metres(f.far)); continue; }
      const s = services[i]!, w = s in WORDS ? WORDS[s as keyof typeof WORDS] : { ...SERVICE_TEXT[s as Service], icon: iconClass('sv', s) };
      dressRow(l.row, 'is-service', w.icon, i === chosen);
      l.row.name(w.say); l.row.note(''); l.sub(w.note);
    }
    foot.replaceChildren();
    if (!fares) return;
    const f = pageFoot(foot, false);
    if (fares.length === 0) f.say('Nowhere, today. The others have no place to put a horse.');
    else f.button('Go', 'btn--big', 'Enter', () => go(chosen));
    f.button('Back', 'btn--plain', 'Esc', () => { back(); });
  };
  const back = (): boolean => { if (!fares) return false; fares = null; chosen = 0; draw(); return true; };

  ui.on('local:townfolk', (ev) => {
    npc = ev.npc; town = ev.town; services = ev.services; all = ev.fares; fares = null; chosen = 0; asked = 0;
    win.setTitle(ev.name); title(ev.title || (ui.g.state.towns.all.get(ev.town)?.name ?? '')); says(ev.text);
    draw();
    ui.windows.toggle('folk', true);
  });
  ui.on('local:zone', () => ui.windows.toggle('folk', false));
  ui.on('local:notice', (ev) => { if (ev.kind === 'error') asked = 0; });
  return {
    get open() { return win.open; },
    pick(n) { if (n < 1 || n > count()) return false; if (fares) { chosen = n - 1; draw(); } else go(n - 1); return true; },
    act: () => go(chosen),
    back,
    update() { if (win.open && isOver(ui, npc)) ui.windows.toggle('folk', false); },
  };
}
