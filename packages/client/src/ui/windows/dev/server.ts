import type { DevHealth, DevLetter } from '@frontier/shared';
import { div, h, textOf } from '../../dom.ts';
import type { Ui } from '../../ui.ts';
import { button, choice, group, levelText, note } from './kit.ts';
import { lasted } from './people.ts';

/** How the server is doing, in words. */
export const healthLines = (s: DevHealth): string[] => [
  `${s.players} playing; the server has been running for ${lasted(s.since)}.`,
  `A step of the world takes ${s.step.mean.toFixed(1)} ms on average, one in twenty ${s.step.p95.toFixed(0)} ms, the longest ${s.step.max.toFixed(0)} ms. There are 50 ms for each.`,
  `${s.says[0]!.toUpperCase()}${s.says.slice(1)}.`,
  `Memory: ${s.heap} MB in use of ${s.room}, ${s.whole} MB for the whole process.`,
  s.unsaved === null ? 'Nothing is saved on this server.' : s.unsaved === 0 ? 'Everything is saved.' : `${s.unsaved} characters wait to be saved.`,
];
const when = (at: string): string => new Date(at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** A word to everybody, how the server is doing, and what players have written. */
export function serverPage(ui: Ui, page: HTMLElement): { draw(): void } {
  const { intents } = ui.g;
  const a = group(page, 'To everybody who is playing'), f = h('form', 'dev__find', a), text = h('input', 'field', f, { type: 'text', maxlength: 200, 'aria-label': 'Message to everybody', placeholder: 'The server starts anew in five minutes', autocomplete: 'off' });
  h('button', 'btn', f, { type: 'submit', text: 'Tell them' });
  f.addEventListener('submit', (e) => { e.preventDefault(); const said = text.value.trim(); if (!said) return; intents.dev({ k: 'announce', text: said }); text.value = ''; text.blur(); });
  const b = group(page, 'How the server is doing'), health = div('dev__health', b);
  button(b, 'Look again', () => intents.dev({ k: 'health' }), true);
  const c = group(page, 'What players have written'), days = choice(c, 'Of the last', [['1', 'day'], ['3', '3 days'], ['7', '7 days'], ['30', '30 days']], '3');
  button(c, 'Show', () => intents.dev({ k: 'letters', days: Number(days.value) }), true);
  const list = div('dev__letters', c);
  note(c, 'Only to read. Nothing in the game acts on it.');
  ui.on('local:devHealth', (e) => { health.replaceChildren(...healthLines(e.health).map((l) => div('', null, l))); });
  ui.on('local:devLetters', (e) => {
    list.replaceChildren();
    if (e.letters.length === 0) note(list, 'Nobody has written anything.');
    // As text and never as anything else: it is written by whoever likes to.
    for (const l of e.letters as readonly DevLetter[]) { const el = div('letter', list), head = textOf(div('letter__head', el)); head(`${when(l.at)} · ${l.kind}${l.name ? ` · ${l.name}${l.level === null ? '' : `, ${levelText(l.level)}`}` : ''}${l.where ? ` · ${l.where}` : ''}`); div('letter__text', el, l.text); }
  });
  return { draw() { if (health.childElementCount === 0) intents.dev({ k: 'health' }); } };
}
