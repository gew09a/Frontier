import { NODE_IDS, type NodeId } from '@frontier/shared';
import type { DMAction, DMDirective, Violation } from '@frontier/shared/dm';
import { sideOf, SIDE_NAMES, standing } from '../ui/logic/world.ts';
import { ACTION_TYPES, LEVERS, sayAction, type ActionType, type Field } from './actions.ts';
import type { Issue } from './api.ts';
import type { Desk } from './desk.ts';
import { button, div, h, labelled, nextId, segments, select, type Labelled } from './kit.ts';
import { LIMITS, TENSIONS } from './limits.ts';
import { placeName, TENSION_TEXT } from './words.ts';

export interface DirectiveForm {
  /** Rebuild from a new draft. */
  load(d: DMDirective): void;
  /** What the server thinks of it, shown where it belongs. */
  judge(issues: readonly Issue[], violations: readonly Violation[]): void;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Whether the form can show it at all. Wrong values are fine, it has a place to complain about them; unknown parts are not. */
export function fitsForm(v: unknown): v is DMDirective {
  if (!isObject(v) || typeof v.summary !== 'string' || typeof v.reasoning !== 'string' || !Array.isArray(v.actions)) return false;
  if (Object.keys(v).some((k) => !['version', 'summary', 'tension', 'reasoning', 'actions'].includes(k))) return false;
  return v.actions.every((a) => isObject(a) && typeof a.type === 'string' && a.type in LEVERS
    && LEVERS[a.type as ActionType].fields.every((f) => (f.k === 'slider' || f.k === 'level' ? typeof a[f.key] === 'number' : typeof a[f.key] === 'string'))
    && Object.keys(a).every((k) => k === 'type' || LEVERS[a.type as ActionType].fields.some((f) => f.key === k)));
}

/** What is wrong with a text, in our words. '' when its length is fine. */
export const lengthError = (n: number, min: number, max: number): string => (n < min ? (min === 1 ? 'This cannot be empty.' : `Needs at least ${min} characters.`) : n > max ? `${n - max} characters too many.` : '');

/** The directive as something to click through. Changes go into `draft` right away; `changed` says so. */
export function createDirectiveForm(desk: Desk, mount: HTMLElement, changed: (d: DMDirective) => void): DirectiveForm {
  const el = div('form', mount);
  let d: DMDirective = { version: 1, summary: '', tension: 'rising', reasoning: '', actions: [] };
  let fields = new Map<string, Labelled>(), cards: { el: HTMLElement; stop: HTMLElement }[] = [];
  const patch = (o: Partial<DMDirective>) => { d = { ...d, ...o }; changed(d); };
  const patchAction = (i: number, o: Record<string, unknown>) => patch({ actions: d.actions.map((a, n) => (n === i ? { ...a, ...o } as DMAction : a)) });

  const textField = (into: HTMLElement, path: string, label: string, value: string, [min, max]: readonly [number, number], long: boolean, hint: string, set: (v: string) => void) => {
    const input = long ? h('textarea', 'in', null, { rows: max > 700 ? 4 : max > 300 ? 3 : 2 }) : h('input', 'in', null, { type: 'text' });
    input.value = value;
    input.spellcheck = true;
    const l = labelled(into, label, input, hint), count = h('span', 'fl__c', l.el.querySelector('.fl__l'));
    const tally = () => { const n = input.value.length; count.textContent = `${n} of ${max}`; count.classList.toggle('is-over', n > max); l.error(lengthError(n, min, max)); };
    tally();
    input.addEventListener('input', () => { tally(); set(input.value); });
    fields.set(path, l);
  };

  const nodeOptions = () => NODE_IDS.map((id) => { const n = desk.nodes.get(id); return { id, label: n ? `${placeName(id)} (${standing(n)}, ${SIDE_NAMES[sideOf(n)].toLowerCase()})` : placeName(id) }; });
  const control = (into: HTMLElement, i: number, f: Field) => {
    const a = d.actions[i] as unknown as Record<string, unknown>, path = JSON.stringify(['actions', i, f.key]), set = (v: unknown) => patchAction(i, { [f.key]: v });
    switch (f.k) {
      case 'node': fields.set(path, labelled(into, f.label, select(nodeOptions(), String(a[f.key]), set))); break;
      case 'choice': fields.set(path, labelled(into, f.label, select(f.options, String(a[f.key]), set))); break;
      case 'text': textField(into, path, f.label, String(a[f.key]), [f.min, f.max], !!f.long, f.hint ?? '', set); break;
      case 'level': {
        const box = div('fl', into);
        div('fl__l', box, f.label);
        box.append(segments(f.label, f.words.map((w, n) => ({ id: String(n + 1), label: `${n + 1} ${w}` })), String(a[f.key]), (v) => set(Number(v))));
        const note = div('fl__n', box);
        fields.set(path, { el: box, error(t) { note.textContent = t; box.classList.toggle('is-wrong', t !== ''); } });
        break;
      }
      case 'slider': {
        const v = Number(a[f.key]), r = h('input', 'range', null, { type: 'range', min: f.min, max: f.max, step: f.step });
        r.value = String(v);
        const l = labelled(into, f.label, r), out = h('output', 'fl__c', l.el.querySelector('.fl__l'), { text: f.say(v) });
        r.setAttribute('aria-valuetext', f.say(v));
        r.addEventListener('input', () => { const n = Math.round(Number(r.value) * 100) / 100; out.textContent = f.say(n); r.setAttribute('aria-valuetext', f.say(n)); set(n); });
        fields.set(path, l);
      }
    }
  };

  const move = (i: number, to: number) => {
    const actions = [...d.actions], [a] = actions.splice(i, 1);
    actions.splice(to, 0, a!);
    patch({ actions }); build();
    cards[to]?.el.querySelector<HTMLElement>(to < i ? '[data-k=up]:enabled, [data-k=down]' : '[data-k=down]:enabled, [data-k=up]')?.focus();
  };

  const card = (into: HTMLElement, i: number) => {
    const a = d.actions[i]!, box = h('li', 'ac', into);
    const head = div('ac__h', box);
    h('span', 'no', head, { text: String(i + 1) });
    const id = nextId();
    const kind = select(ACTION_TYPES.map((t) => ({ id: t, label: LEVERS[t].label })), a.type, (t) => {
      // Keep the place: whoever changes the kind of action usually means the same spot.
      const at = ('node' in a ? a.node : a.to) as NodeId;
      patch({ actions: d.actions.map((x, n) => (n === i ? LEVERS[t as ActionType].blank(at) : x)) });
      build();
      cards[i]?.el.querySelector<HTMLElement>('select')?.focus();
    });
    kind.id = id; kind.setAttribute('aria-label', `Kind of action ${i + 1}`);
    head.append(kind);
    const up = button('Up', 'b--plain b--s', head, () => move(i, i - 1)), down = button('Down', 'b--plain b--s', head, () => move(i, i + 1));
    up.disabled = i === 0; down.disabled = i === d.actions.length - 1;
    up.dataset.k = 'up'; down.dataset.k = 'down';
    button('Remove', 'b--red-line b--s', head, () => { patch({ actions: d.actions.filter((_, n) => n !== i) }); build(); (cards[Math.min(i, cards.length - 1)]?.el.querySelector<HTMLElement>('select') ?? el.querySelector<HTMLElement>('.add button'))?.focus(); });
    const stop = div('ac__stop', box);
    stop.hidden = true;
    const grid = div('ac__f', box);
    for (const f of LEVERS[a.type].fields) control(grid, i, f);
    box.setAttribute('aria-label', sayAction(a));
    cards.push({ el: box, stop });
  };

  const build = () => {
    fields = new Map(); cards = [];
    el.replaceChildren();
    textField(el, '["summary"]', 'Summary', d.summary, LIMITS.summary, true, 'What happens and why it is fun, in a sentence or two.', (v) => patch({ summary: v }));
    const box = div('fl', el);
    div('fl__l', box, 'Tension');
    box.append(segments('Tension', TENSIONS.map((t) => ({ id: t, label: TENSION_TEXT[t].label })), d.tension, (v) => patch({ tension: v as DMDirective['tension'] })));
    const note = div('fl__n', box);
    fields.set('["tension"]', { el: box, error(t) { note.textContent = t; } });
    h('h3', 'form__h', el, { text: 'Actions, in this order' });
    const list = h('ol', 'acs', el);
    d.actions.forEach((_, i) => card(list, i));
    if (!d.actions.length) div('none', el, 'No actions: approving this would change nothing.');
    const add = div('add', el);
    let kind: ActionType = 'publish_rumor';
    const pick = select(ACTION_TYPES.map((t) => ({ id: t, label: LEVERS[t].label })), kind, (t) => { kind = t as ActionType; });
    pick.setAttribute('aria-label', 'Kind of action to add');
    add.append(pick);
    const more = button('Add this action', 'b--plain', add, () => { patch({ actions: [...d.actions, LEVERS[kind].blank('dawnhold')] }); build(); cards.at(-1)?.el.querySelectorAll<HTMLElement>('select, input, textarea')[1]?.focus(); });
    more.disabled = d.actions.length >= LIMITS.actions[1];
    if (more.disabled) h('span', 'fl__n', add, { text: `${LIMITS.actions[1]} actions are the most.` });
    textField(el, '["reasoning"]', 'Reasoning', d.reasoning, LIMITS.reasoning, true, '', (v) => patch({ reasoning: v }));
  };

  return {
    load(next) { d = next; build(); },
    judge(issues, violations) {
      cards.forEach((c, i) => {
        const why = [...new Set(violations.filter((v) => v.index === i).map((v) => v.message))];
        // Problems with the schema that belong to no field of this action.
        for (const x of issues) if (x.path[0] === 'actions' && x.path[1] === i && !fields.has(JSON.stringify(x.path.slice(0, 3)))) why.push(x.message);
        c.stop.hidden = why.length === 0;
        c.stop.textContent = why.join(' ');
        c.el.classList.toggle('is-stop', why.length > 0);
      });
      for (const x of issues) {
        const f = fields.get(JSON.stringify(x.path.slice(0, 3)));
        // The length of a text is counted right there and in better words.
        if (f && !f.el.classList.contains('is-wrong')) f.error(x.message);
      }
    },
  };
}
