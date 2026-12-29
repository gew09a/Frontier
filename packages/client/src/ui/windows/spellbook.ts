import { schooling } from '../logic/schooling.ts';
import { BAR_ROW, moved, placeNew, type Build } from '@frontier/shared';
import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { gist } from '../logic/abilityText.ts';
import { keyOfEntry } from '../logic/barKeys.ts';
import { bookPages, type BookLine } from '../logic/book.ts';
import type { Drag } from '../parts/drag.ts';
import type { Part, Ui } from '../ui.ts';
import { abilityTip, rankedName } from './abilityTip.ts';

const DIGITS: readonly string[] = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];

/** P: everything I can do, by where it comes from. From here it is carried to the bar. */
export function createSpellbook(ui: Ui, drag: Drag): Part {
  const { state, intents } = ui.g;
  let dirty = true, shown: Build | null = null, level = -1;
  const win = ui.windows.create({ id: 'spellbook', title: 'Abilities', group: 'left', onOpen: () => { dirty = true; } });
  div('book__hint', win.body, 'Drag one onto the bar, or click it and it takes the first free place.');
  const pages = div('book', win.body);

  const put = (id: string, slot: number | null) => {
    if (slot !== null) { intents.setBar(moved(state.bar, id, state.bar.indexOf(id) >= 0 ? state.bar.indexOf(id) : null, slot)); return; }
    const next = placeNew(state.bar, [id]);
    if (next === state.bar) ui.g.bus.emit({ e: 'local:notice', text: state.bar.includes(id) ? 'It is on the bar already' : 'There is no free place on the bar', kind: 'error' });
    else intents.setBar(next);
  };

  const card = (into: HTMLElement, { def, rank, missing, ready, from }: BookLine) => {
    const have = rank > 0, el = h('button', `spell ${have ? '' : ready ? 'is-ready' : 'is-missing'} ${from?.begun ? 'is-begun' : ''}`, into, { type: 'button', 'aria-label': have ? rankedName(def, rank) : `${def.name}, not learned` });
    el.dataset.abil = def.id;
    keepFocusOut(el);
    const art = div('spell__art', el);
    div(`spell__ic ${iconClass('ab', def.id)}`, art);
    div('spell__frame', art);
    const t = div('spell__t', el);
    div('spell__name', t, have ? rankedName(def, rank) : def.name);
    const now = have ? state.ability(def.id) ?? def : def;
    div('spell__sub', t, have ? gist(now) : missing);
    if (from?.begun) div('', div('spell__far', t)).style.width = `${Math.round(from.far * 100)}%`;
    const key = have ? keyOfEntry(state.bar, def.id, ui.key) : '';
    if (key) div('keycap spell__key', el, key);
    ui.tips.attach(el, (tip) => abilityTip(tip, ui, def.id, !have ? '' : key ? 'Drag it to another place, or focus it and press the key it should have' : 'Drag it onto the bar, or click'), 'right');
    if (!have) return;
    drag.source(el, () => ({ entry: def.id, from: null }));
    el.addEventListener('click', () => put(def.id, null));
    el.addEventListener('keydown', (e) => {
      const i = DIGITS.indexOf(e.code);
      if (i < 0 || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault(); e.stopPropagation();
      put(def.id, i + (e.shiftKey ? BAR_ROW : 0));
    });
  };

  const draw = () => {
    const cls = state.classId, self = state.self;
    if (!cls || !self) return;
    const at = win.body.scrollTop, focused = (document.activeElement as HTMLElement | null)?.dataset?.abil;
    pages.replaceChildren();
    for (const p of bookPages(cls, self.known, schooling(state), state)) {
      const page = div(`book__page ${p.tree ? 'is-tree' : ''}`, pages), head = div('book__head', page);
      if (p.tree) div(`book__crest ${iconClass('cr', p.tree.id)}`, head);
      const t = div('', head);
      div('book__title', t, p.title);
      div('book__note', t, p.note);
      const list = div('book__list', page);
      for (const l of p.lines) card(list, l);
    }
    win.body.scrollTop = at;
    if (focused) pages.querySelector<HTMLElement>(`[data-abil="${CSS.escape(focused)}"]`)?.focus();
  };

  ui.on('local:build', () => { dirty = true; });
  ui.on('local:bar', () => { dirty = true; });
  // How far I am with what somebody wants for a lesson.
  ui.on('local:tales', () => { dirty = true; });
  return {
    update() {
      if (!win.open) return;
      const lvl = schooling(state);
      if (state.build !== shown || lvl !== level) { shown = state.build; level = lvl; dirty = true; }
      // Not under the hand: a card that is being carried must stay where it was.
      if (dirty && !drag.held) { dirty = false; draw(); }
    },
  };
}
