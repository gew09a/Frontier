import { FIND_KINDS, TALES, countryOf, type DevCommand, type TaleDef } from '@frontier/shared';
import { ensureLand } from '../../../net/land.ts';
import { div, h } from '../../dom.ts';
import type { Ui } from '../../ui.ts';
import { button, choice, group, note, sure } from './kit.ts';

const MOST = 40;
const plain = (s: string): string => s.toLowerCase().replace(/[^a-z0-9 ]+/g, '');
const labelOf = (t: TaleDef): string => `${t.name} (${countryOf(t.region ?? null)}, level ${t.level})`;
/** Every quest whose name, or country, has these words in it. Those one has come first in alphabetical order. */
export function talesCalled(words: string, all: readonly TaleDef[]): TaleDef[] {
  const want = plain(words).split(' ').filter(Boolean);
  return want.length === 0 ? [] : all.filter((t) => { const s = plain(`${t.name} ${countryOf(t.region ?? null)}`); return want.every((w) => s.includes(w)); }).sort((a, b) => a.name.localeCompare(b.name));
}

/** What I have promised, any other quest by its name, and what lies about in the country. */
export function questsPage(ui: Ui, page: HTMLElement): { draw(): void } {
  const { state, intents } = ui.g, send = (cmd: DevCommand): void => intents.dev(cmd);
  const a = group(page, 'In my log'), log = div('dev__list', a);
  const b = group(page, 'Any quest'), f = h('form', 'dev__find', b), name = h('input', 'field', f, { type: 'text', maxlength: 60, placeholder: 'Name of a quest, or a country', 'aria-label': 'Name of a quest', autocomplete: 'off', spellcheck: 'false' });
  h('button', 'btn btn--plain', f, { type: 'submit', text: 'Find' });
  const found = div('dev__list', b);
  note(b, 'Whatever comes before a quest counts as done when you accept it that way. There are no rewards for what is only marked as done.');
  const c = group(page, 'Finds'), kind = choice(c, 'The next one of', Object.values(FIND_KINDS).map((k) => [k.id, k.one] as const));
  button(c, 'Take me there', () => send({ k: 'find', id: kind.value }));
  button(c, 'Mark all of this country', () => send({ k: 'finds', do: 'reveal' }), true);
  sure(c, 'Forget all I have found', 'For good?', () => send({ k: 'finds', do: 'forget' }));

  const row = (into: HTMLElement, t: TaleDef, how: string, acts: readonly (readonly [string, () => void])[]): void => {
    const el = div('dline', into);
    el.dataset.tale = t.id;
    div('dline__name', el, labelOf(t)); div('dline__how', el, how);
    for (const [text, fn] of acts) button(el, text, fn, true);
  };
  const actsOf = (t: TaleDef): (readonly [string, () => void])[] => {
    const mine = state.tales.log.some((w) => w.id === t.id), done = state.tales.done.has(t.id);
    return [
      ...(mine ? [['Goals done', () => send({ k: 'tale', id: t.id, state: 'ready' })] as const] : [['Accept', () => send({ k: 'tale', id: t.id, state: 'active' })] as const]),
      ...(done ? [] : [['Mark as done', () => send({ k: 'tale', id: t.id, state: 'done' })] as const]),
      ...(mine || done ? [['Set back', () => send({ k: 'untale', id: t.id })] as const] : []),
    ];
  };
  const howOf = (t: TaleDef): string => (state.tales.log.some((w) => w.id === t.id) ? 'under way' : state.tales.done.has(t.id) ? 'done' : '');
  const drawLog = (): void => { log.replaceChildren(); for (const w of state.tales.log) { const t = TALES[w.id]; if (t) row(log, t, howOf(t), actsOf(t)); } if (log.childElementCount === 0) note(log, 'Nothing at the moment.'); };
  const drawFound = (): void => {
    const all = talesCalled(name.value, Object.values(TALES));
    found.replaceChildren();
    for (const t of all.slice(0, MOST)) row(found, t, howOf(t), actsOf(t));
    if (all.length > MOST) note(found, `And ${all.length - MOST} more: say it more exactly.`); else if (all.length === 0 && name.value.trim()) note(found, 'No quest is called that.');
  };
  // The quests of the countries come with their plans.
  f.addEventListener('submit', (e) => { e.preventDefault(); void ensureLand().then(drawFound, () => { found.replaceChildren(); note(found, 'The countries could not be fetched.'); }); });
  ui.on('local:tales', () => { if (page.hidden || !page.offsetParent) return; drawLog(); if (found.childElementCount > 0) drawFound(); });
  return { draw: drawLog };
}
