import { AT_HOME, ENEMIES, dayShare, type DevCommand, type EnemyId } from '@frontier/shared';
import { wallNow } from '../../../wallClock.ts';
import { h, textOf, div } from '../../dom.ts';
import type { Ui } from '../../ui.ts';
import { POWERS_OF_FOES, warGroups } from './front/world.ts';
import { button, choice, group, note, number, sure } from './kit.ts';

const HOURS = [['6', 'Dawn'], ['12', 'Noon'], ['20', 'Dusk'], ['0', 'Midnight']] as const;
/** "14:30" */
export const clockOf = (share: number): string => { const m = Math.floor(share * 24 * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

/** What everybody feels: enemies, the dungeon I am in, the hour and the weather. */
export function worldPage(ui: Ui, page: HTMLElement): { draw(): void } {
  const { state, intents } = ui.g, send = (cmd: DevCommand): void => intents.dev(cmd), desk = state.desk !== null;
  div('dev__warn', page, 'All of this changes the world for everybody who is playing.');
  // Only a server for building the game answers what moves the war, and it has no desk (server, dev/own.ts).
  if (!AT_HOME && !desk) return warPage(ui, page);
  const a = group(page, 'Enemies'), names = (Object.keys(ENEMIES) as EnemyId[]).filter((id) => AT_HOME || id.startsWith('front:')).map((id) => ({ id, name: ENEMIES[id].name })).sort((x, y) => x.name.localeCompare(y.name));
  const l = h('label', 'dev__field', a, { text: 'Name' }), who = h('input', 'field', l, { type: 'text', maxlength: 60, autocomplete: 'off', spellcheck: 'false', list: 'dev-foes', placeholder: 'Type a name' }), list = h('datalist', '', a, { id: 'dev-foes' });
  for (const n of names) list.append(new Option(n.id, n.name));
  const level = AT_HOME ? number(a, 'Level', 1, 60, 1) : choice(a, 'Power', POWERS_OF_FOES), n = number(a, 'How many', 1, 10, 1);
  button(a, 'Before me', () => {
    const want = who.value.trim().toLowerCase(), foe = names.find((x) => x.name.toLowerCase() === want || x.id === want) ?? names.find((x) => x.name.toLowerCase().includes(want));
    if (want && foe) { who.value = foe.name; send({ k: 'spawn', id: foe.id, n: n.value, level: Number(level.value) }); }
  });
  const called = button(a, '', () => send({ k: 'remove' }), true);
  const target = (fn: (id: number) => void) => (): void => { const t = state.target; if (t?.kind === 'enemy') fn(t.id); else ui.g.bus.emit({ e: 'local:notice', text: 'Target an enemy first', kind: 'error' }); };
  button(a, 'Kill my target', target((id) => send({ k: 'kill', id })), true);
  button(a, 'Take my target away', target((id) => send({ k: 'remove', id })), true);

  const b = group(page, 'The dungeon I am in');
  sure(b, 'Begin it anew', 'For all in it?', () => send({ k: 'resetDungeon' }));
  note(b, 'Everybody inside stands at the entrance again, and all its enemies and chests are back.');

  const c = group(page, 'The sky'), now = textOf(div('dev__sky', c));
  for (const [hour, name] of HOURS) button(c, name, () => send({ k: 'sky', hour: Number(hour) }), true);
  const w = choice(c, 'Weather', [['own', 'As it likes'], ['clear', 'Clear'], ['rain', 'Rain, or what falls there']]);
  button(c, 'Over everybody', () => send({ k: 'sky', weather: w.value as 'own' | 'clear' | 'rain' }), true);
  const back = button(c, 'Give the sky back', () => send({ k: 'sky' }));
  note(c, 'It is given back by itself when you leave.');
  let held = false;
  const draw = (): void => {
    const about = state.desk?.self.called ?? 0;
    called.hidden = about === 0; called.textContent = about === 1 ? 'Send away the one I called' : `Send away all ${about} I called`;
    now(`It is ${clockOf(dayShare(wallNow()))}${held ? ', as you have set it' : ''}.`); back.hidden = !held;
  };
  ui.on('local:sky', (e) => { held = e.held; if (!held) w.el.value = 'own'; draw(); });
  if (AT_HOME) level.el.value = String(state.me?.level ?? 1);
  return { draw };
}

/** The second world on a server for building the game: the war, the front, what lies behind it, and the hour. */
function warPage(ui: Ui, page: HTMLElement): { draw(): void } {
  warGroups(ui, page);
  const send = (cmd: DevCommand): void => ui.g.intents.dev(cmd), a = group(page, 'The hour'), now = textOf(div('dev__sky', a)), draw = (): void => now(`It is ${clockOf(dayShare(wallNow()))}.`);
  for (const [hour, name] of HOURS) button(a, name, () => send({ k: 'front', do: 'hour', n: Number(hour) }), true);
  const b = group(page, 'Enemies');
  button(b, 'Kill my target', () => { const t = ui.g.state.target; if (t?.kind === 'enemy') send({ k: 'kill', id: t.id }); else ui.g.bus.emit({ e: 'local:notice', text: 'Target an enemy first', kind: 'error' }); }, true);
  ui.on('local:sky', draw);
  return { draw };
}
