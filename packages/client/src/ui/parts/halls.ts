import { DUNGEONS, ENEMIES, meantFor, partyOf, type BossState } from '@frontier/shared';
import { animate, div, oneOf, flagOf, shownOf, textOf, type Writer } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';

const clock = (ms: number): string => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** Under the round map while I am in a dungeon: how long already, who is down, who is not. */
export function createHalls(ui: Ui, parent: HTMLElement): Part {
  const { state } = ui.g;
  const el = div('halls', null);
  parent.insertBefore(el, parent.lastElementChild);
  const shown = shownOf(el);
  shown(false);
  const head = div('halls__head', el), name = textOf(div('halls__name', head)), time = textOf(div('halls__time', head)), size = textOf(div('halls__size', el)), list = div('halls__list', el), over = flagOf(el, 'is-over');
  let id = '', rows: { id: string; el: HTMLElement; look: Writer<string>; was: BossState | '' }[] = [];

  const build = (): void => {
    const d = state.dungeon;
    shown(d !== null);
    if (!d) { id = ''; return; }
    const def = DUNGEONS[d.id];
    if (id !== d.id) {
      id = d.id;
      name(def.name.replace(/^The /, ''));
      list.replaceChildren();
      rows = def.bosses.map((b) => { const r = div('foe', list); div('foe__mark', r); div('foe__name', r, b.name ?? ENEMIES[b.enemy].name); if (b.optional) div('foe__opt', r, 'if you like'); return { id: b.id, el: r, look: oneOf(r, 'is-'), was: '' }; });
    }
    // What it is meant for is only said to whoever has come with fewer.
    size(`${d.size === 1 ? 'For one alone' : `For a party of ${d.size}`}${d.size < partyOf(d.id)[0] ? `\n${meantFor(d.id)}` : ''}`);
    for (const r of rows) {
      const s = d.bosses[r.id] ?? 'up';
      if (r.was && s === 'down' && r.was !== 'down' && !ui.calm) animate(r.el, [{ filter: 'brightness(2.4)', translate: '8px 0' }, { filter: 'none', translate: '0 0' }], 700);
      r.was = s;
      r.look(s);
    }
    over(d.endedAt !== null);
  };
  ui.on('local:dungeon', build);
  ui.on('local:zone', build);
  build();
  return {
    update(_dt, _now, srv) {
      const d = state.dungeon;
      if (d) time(clock((d.endedAt ?? srv) - d.startedAt));
    },
  };
}
