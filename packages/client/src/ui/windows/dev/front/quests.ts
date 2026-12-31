import { PEOPLE, TALES, type DevCommand, type TaleDef } from '@frontier/shared';
import { FRONT_PLAN, nodeOf } from '@frontier/shared/frontline';
import { div, h } from '../../../dom.ts';
import type { Ui } from '../../../ui.ts';
import { button, choice, group, note } from '../kit.ts';
import { nodeChoice } from './places.ts';

const MOST = 60;
const plain = (s: string): string => s.toLowerCase().replace(/[^a-z0-9 ]+/g, '');
const giverOf = (t: TaleDef): string => PEOPLE[t.giver]?.name ?? '';
export const frontTales = (): TaleDef[] => Object.values(TALES).filter((t) => t.front);
/** The quests of this world at a place, or anywhere (''), with all of these words in their name or their giver's. `board`: also what hangs at a board and comes again. */
export function questsAt(all: readonly TaleDef[], node: string, words: string, board: boolean): TaleDef[] {
  const want = plain(words).split(' ').filter(Boolean);
  return all.filter((t) => t.front && (node === '' || t.front.node === node) && (board || !t.front.board) && want.every((w) => plain(`${t.name} ${giverOf(t)}`).includes(w)));
}

/** This world's quests: take, finish, forget, and to whoever gives one and where it is done. */
export function frontQuestsPage(ui: Ui, page: HTMLElement): { draw(): void } {
  const { state, intents } = ui.g, send = (cmd: DevCommand): void => intents.dev(cmd), all = frontTales();
  const a = group(page, 'In my log'), log = div('dev__list', a);
  const b = group(page, 'All quests'), node = choice(b, 'Place', [['', 'All places'], ...nodeChoice()], FRONT_PLAN.nodes[0]!.id), kind = choice(b, 'Kind', [['', 'Story and places'], ['board', 'With the notice boards']]);
  const l = h('label', 'dev__field', b, { text: 'Name or giver' }), name = h('input', 'field', l, { type: 'search', maxlength: 60, autocomplete: 'off', spellcheck: 'false' }), found = div('dev__list', b);

  const row = (into: HTMLElement, t: TaleDef): void => {
    const mine = state.tales.log.find((w) => w.id === t.id), done = state.tales.done.has(t.id), how = mine ? (mine.status === 'ready' ? 'goals done' : 'under way') : done ? 'done' : '';
    const el = div('dline dline--acts', into), text = div('dline__name', el, t.name), acts = div('dline__acts', el);
    el.dataset.tale = t.id;
    div('dline__how', text, [nodeOf(FRONT_PLAN, t.front!.node).name, giverOf(t), how].filter(Boolean).join(' · '));
    if (mine) button(acts, 'Goals done', () => send({ k: 'tale', id: t.id, state: 'ready' }), true); else button(acts, 'Accept', () => send({ k: 'tale', id: t.id, state: 'active' }), true);
    if (!done) button(acts, 'Mark as done', () => send({ k: 'tale', id: t.id, state: 'done' }), true);
    // Only the desk of the owner can take one back (server, dev/own.ts).
    if (state.desk && (mine || done)) button(acts, 'Forget', () => send({ k: 'untale', id: t.id }), true);
    if (giverOf(t)) button(acts, 'To the giver', () => send({ k: 'goto', to: `giver:${t.id}` }), true);
    if (mine) button(acts, 'To the goal', () => send({ k: 'goto', to: `goal:${t.id}` }), true);
  };
  const drawLog = (): void => { log.replaceChildren(); for (const w of state.tales.log) { const t = TALES[w.id]; if (t?.front) row(log, t); } if (log.childElementCount === 0) note(log, 'Nothing at the moment.'); };
  const drawFound = (): void => {
    const list = questsAt(all, node.value, name.value, kind.value === 'board');
    found.replaceChildren();
    for (const t of list.slice(0, MOST)) row(found, t);
    if (list.length > MOST) note(found, `And ${list.length - MOST} more.`); else if (list.length === 0) note(found, 'No quest like that.');
  };
  const draw = (): void => { drawLog(); drawFound(); };
  for (const el of [node.el, kind.el]) el.addEventListener('change', drawFound);
  name.addEventListener('input', drawFound);
  // Not under a finger: once a second the goals are told anew, and a button that is exchanged while it is pressed is never clicked.
  let shown = '';
  ui.on('local:tales', () => { if (page.hidden || !page.offsetParent) return; const now = JSON.stringify([state.tales.log.map((w) => [w.id, w.status]), state.tales.done.size]); if (now !== shown) { shown = now; draw(); } });
  return { draw };
}
