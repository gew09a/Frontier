import type { DevCommand } from '@frontier/shared';
import { EXITS, FRONT_PLAN, GREAT_ONES, HALLS, HAUNTS, nodeOf, theDelves, type WildDef } from '@frontier/shared/frontline';
import { h } from '../../../dom.ts';
import type { Ui } from '../../../ui.ts';
import { button, choice, group, note, number, type Choice } from '../kit.ts';

const near = (w: Pick<WildDef, 'near'>): string => nodeOf(FRONT_PLAN, w.near).name;
const wilds = (kind: string): Choice => FRONT_PLAN.wilds.filter((w) => w.kind === kind).map((w) => [`${kind}:${w.id}`, `Near ${near(w)}`] as const);
const EXIT_NAMES: Readonly<Record<string, string>> = { eastgate: 'East gate', moor_pass: 'Moor pass', coast_road: 'Coast road', cape_road: 'Cape road' };
/** The fourteen, as the map has them. */
export const nodeChoice = (): Choice => FRONT_PLAN.nodes.map((n) => [n.id, n.name] as const);
/** What lies in the country, kind by kind: what `/goto` takes, and what it is called. */
export const COUNTRY: readonly (readonly [kind: string, name: string, all: () => Choice])[] = [
  ['haunt', 'Haunts', () => HAUNTS.map((o) => [`haunt:${o.id}`, o.name] as const)],
  ['den', 'Dens', () => wilds('den')],
  ['cave', 'Caves', () => theDelves().map((d, i) => [String(i + 1), `${d.kind.name}, near ${near(d.def.wild)}`] as const)],
  ['cache', 'Caches', () => wilds('cache')],
  ['ruin', 'Ruins', () => wilds('ruin')],
  ['rift', 'War gate grounds', () => wilds('rift')],
  ['exit', 'Ways to the next zones', () => EXITS.map((e) => [`exit:${e.id}`, EXIT_NAMES[e.id] ?? e.id] as const)],
];
/** Of the front, wherever it is now: the first is the nearest. */
export const MOVING: readonly (readonly [to: string, name: string])[] = [['strong', 'Our strong point'], ['gate', 'Gate in our line'], ['post', 'Vhar post'], ['camp', 'Vhar camp'], ['patrol', 'Vhar patrol'], ['wagon', 'Wagon or column'], ['behind', 'Behind their line'], ['wargate', 'War gate']];

/** To any place of the second world. */
export function frontPlacesPage(ui: Ui, page: HTMLElement): { draw(): void } {
  const { intents } = ui.g, send = (cmd: DevCommand): void => intents.dev(cmd), go = (to: string): void => send({ k: 'goto', to });
  const a = group(page, 'A place'), place = choice(a, 'Place', nodeChoice());
  button(a, 'Go there', () => go(`place:${place.value}`));
  const f = h('form', 'dev__find', a), name = h('input', 'field', f, { type: 'text', maxlength: 60, placeholder: 'Or type a name', 'aria-label': 'Name of a place', autocomplete: 'off', spellcheck: 'false' });
  h('button', 'btn btn--plain', f, { type: 'submit', text: 'Go' });
  f.addEventListener('submit', (e) => { e.preventDefault(); const to = name.value.trim(); if (to) go(to); });
  if (ui.g.state.desk) note(a, 'Or on any big map: hold Ctrl and click.');

  const b = group(page, 'The front, nearest to me'), which = number(b, 'Which one, 1 is the nearest', 1, 50, 1);
  for (const [to, text] of MOVING) button(b, text, () => go(`${to}:${which.value - 1}`), true);

  const c = group(page, 'In the country'), kind = choice(c, 'What', COUNTRY.map(([id, text]) => [id, text] as const)), all = (): Choice => COUNTRY.find(([id]) => id === kind.value)![2](), one = choice(c, 'Which', all());
  const inside = button(c, 'Inside', () => send({ k: 'front', do: 'cave', n: 10 + Number(one.value) }), true);
  inside.hidden = true;
  kind.el.addEventListener('change', () => { one.fill(all()); inside.hidden = kind.value !== 'cave'; });
  button(c, 'Go there', () => { if (kind.value === 'cave') send({ k: 'front', do: 'cave', n: Number(one.value) }); else go(one.value); });

  const d = group(page, 'A world boss'), great = choice(d, 'Boss', GREAT_ONES.map((g, i) => [String(i + 1), g.draft.name] as const));
  button(d, 'Call it out and go there', () => send({ k: 'front', do: 'great', n: Number(great.value) }));
  const e = group(page, 'A hall'), hall = choice(e, 'Hall', HALLS.map((o) => [o.id, o.name] as const));
  button(e, 'Inside', () => go(`inside:${hall.value}`), true);
  button(e, 'Before its door', () => go(`hall:${hall.value}`));
  return { draw() {} };
}
