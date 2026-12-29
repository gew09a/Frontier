import { powerOf } from '@frontier/shared/frontline';
import { AT_HOME, CLASSES } from '@frontier/shared';
import { div, h } from '../../ui/dom.ts';
import { iconClass } from '../../ui/icons/index.ts';
import type { Character, Roster } from './api.ts';
import { button, createLine, type Screen } from './shell.ts';
import { lastPlayed } from './text.ts';

export interface RosterOptions {
  roster: Roster;
  selected: Character;
  username: string;
  note: { text: string; bad: boolean } | null;
  onSelect(c: Character): void;
  onPlay(c: Character): void;
  onCreate(): void;
  onDelete(c: Character): void;
  onLogout(): void;
}
export interface RosterScreen extends Screen { busy(on: boolean): void; /** How much of the world is ready, 0..1. */ progress(share: number): void; fail(text: string): void }

/** Nobody has a level in the second world. What stands there is his power, and whoever has never been in has what the camp hands out. */
const describe = (c: Character): string => (AT_HOME ? `Level ${c.level} ${CLASSES[c.classId].name}` : `${CLASSES[c.classId].name}, power ${Math.max(100, powerOf(c.level))}`);

/** "Log out" and whose account this is, in the panel's title bar. */
export function accountCorner(username: string, onLogout: () => void): HTMLElement {
  const el = div('acct__who');
  h('span', 'acct__user', el, { text: username });
  button(el, 'Log out', 'btn--plain btn--small').addEventListener('click', onLogout);
  return el;
}

/** Everyone on this account. The chosen one stands in the scene, with the Play button at their feet. */
export function createRosterScreen(o: RosterOptions): RosterScreen {
  let current = o.selected;
  const now = Date.now();
  const form = h('form', 'form', null, { id: 'roster', novalidate: true });
  const line = createLine(form, o.note);
  const list = h('fieldset', 'roster', form, { 'aria-label': 'Your characters' });

  const stage = div('stage');
  const name = div('stage__name', stage), what = div('stage__what', stage);
  const play = h('button', 'btn btn--big stage__play', stage, { type: 'submit', form: 'roster', text: 'Play' });
  div('keycap', play, 'Enter');
  const bar = div('stage__bar', stage), fill = div('stage__fill', bar);
  bar.hidden = true;

  const foot = div('form__foot', form);
  const create = button(foot, 'New character', 'btn--plain');
  const remove = button(foot, '', 'btn--plain');
  const full = o.roster.characters.length >= o.roster.max;
  create.disabled = full;
  div('form__count', form, full ? `All ${o.roster.max} places are used.` : `${o.roster.characters.length} of ${o.roster.max} places used`);

  const paint = () => {
    name.textContent = current.name;
    what.textContent = describe(current);
    remove.textContent = `Delete ${current.name}`;
  };
  const go = () => { if (!play.disabled) o.onPlay(current); };

  for (const c of o.roster.characters) {
    const row = h('label', 'pick', list);
    const radio = h('input', '', row, { type: 'radio', name: 'character', value: c.id });
    radio.checked = c.id === current.id;
    div(`pick__art ${iconClass('cl', c.classId)}`, row);
    const t = div('pick__text', row);
    div('pick__name', t, c.name);
    div('pick__what', t, describe(c));
    div('pick__when', row, lastPlayed(c.lastPlayedAt, now));
    radio.addEventListener('change', () => { if (radio.checked) { current = c; paint(); o.onSelect(c); } });
    row.addEventListener('dblclick', go);
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); go(); });
  create.addEventListener('click', () => o.onCreate());
  remove.addEventListener('click', () => o.onDelete(current));
  paint();

  const lock = (on: boolean) => { list.disabled = play.disabled = remove.disabled = on; create.disabled = on || full; };
  const focus = () => list.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
  return {
    title: 'Your characters', body: form, stage, corner: accountCorner(o.username, o.onLogout),
    focus, enter: go,
    busy(on) { lock(on); bar.hidden = true; if (on) line.say('Entering the world…'); },
    progress(share) {
      bar.hidden = share >= 1;
      fill.style.scale = `${share} 1`;
      line.say(share < 1 ? 'Building the world. This happens once per visit.' : 'Entering the world…');
    },
    fail(text) { lock(false); bar.hidden = true; line.fail(text); focus(); },
  };
}
