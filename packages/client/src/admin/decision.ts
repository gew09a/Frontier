import type { NodeId } from '@frontier/shared';
import type { DiffEntry, DirectiveRecord } from '@frontier/shared/admin';
import type { DMDirective, Violation } from '@frontier/shared/dm';
import { emblemOf, standing } from '../ui/logic/world.ts';
import { sayAction } from './actions.ts';
import type { Desk } from './desk.ts';
import { button, div, h, icon, p } from './kit.ts';
import { byPlace, changeText, origin, placeName, STATUS_TEXT, TENSION_TEXT, trimmedText, valueText } from './words.ts';

/** Which parts of a decision lead somewhere. Without them it is only for reading. */
export interface DecisionActions { fix(index: number): void; look(place: NodeId | null): void }

const place = (into: HTMLElement, desk: Desk, id: NodeId | null): HTMLElement => {
  const n = id ? desk.nodes.get(id) : undefined;
  const el = div('pl', into);
  if (n) icon('nd', emblemOf(n), el, 'pl__i'); else icon('mk', 'map', el, 'pl__i');
  const t = div('pl__t', el);
  h('h3', 'pl__n', t, { text: placeName(id) });
  if (n) div('pl__s', t, `${standing(n)} now`);
  return el;
};

/** The concrete changes, one block per place. Each carries the number of the action that causes it. */
export function drawChanges(into: HTMLElement, desk: Desk, d: DMDirective, diff: readonly DiffEntry[], act?: DecisionActions): void {
  if (!diff.length) { p('none', into, 'Nothing in the world would change.'); return; }
  for (const g of byPlace(diff, d)) {
    const el = div('cg', into);
    if (act && g.place) { el.addEventListener('pointerenter', () => act.look(g.place)); el.addEventListener('pointerleave', () => act.look(null)); }
    place(el, desk, g.place);
    const list = h('ul', 'cg__l', el);
    for (const e of g.changes) {
      const li = h('li', 'ch', list);
      h('span', 'no', li, { text: String(e.action + 1), title: `Action ${e.action + 1}` });
      const t = div('ch__t', li);
      div('ch__s', t, changeText(e, g.place));
      const from = valueText(e.path, e.from), to = valueText(e.path, e.to);
      // Long texts are in the sentence already; as before and after they would only be said twice.
      if (from && to && from.length < 40 && to.length < 40 && !(from === 'None' && e.text.includes(to))) {
        const v = div('ch__v', t);
        h('span', 'was', v, { text: from });
        h('span', 'arr', v, { text: '→', 'aria-label': 'becomes' });
        h('span', 'is', v, { text: to });
      }
    }
  }
}

export function drawViolations(into: HTMLElement, d: DMDirective, violations: readonly Violation[], fix?: (index: number) => void): void {
  const box = div('box is-stop', into);
  h('h3', 'box__h', box, { text: 'Cannot be approved as it is' });
  const by = new Map<number, string[]>();
  for (const v of violations) by.set(v.index, [...(by.get(v.index) ?? []), v.message]);
  const list = h('ul', 'box__l', box);
  for (const [i, why] of by) {
    const li = h('li', 'vi', list), a = d.actions[i];
    h('span', 'no', li, { text: String(i + 1) });
    const t = div('', li);
    div('vi__a', t, a ? sayAction(a) : `Action ${i + 1}`);
    for (const w of why) div('vi__w', t, w);
    if (fix) button('Edit without it', 'b--plain b--s', li, () => fix(i)).dataset.k = `fix${i}`;
  }
}

/** Everything somebody needs to decide, most important first. */
export function drawDecision(into: HTMLElement, desk: Desk, r: DirectiveRecord, act?: DecisionActions): void {
  const d = r.directive, open = r.status === 'PENDING_APPROVAL', tension = TENSION_TEXT[d.tension];
  const top = div('de__top', into);
  if (!open) h('span', `st is-${r.status.toLowerCase()}`, top, { text: STATUS_TEXT[r.status] });
  h('span', `ten is-${d.tension}`, top, { text: tension?.label ?? d.tension });
  h('span', 'de__meta', top, { text: tension?.text ?? '' });
  h('h2', 'de__sum', into, { text: d.summary });

  if (r.violations.length) drawViolations(into, d, r.violations, act ? (i) => act.fix(i) : undefined);

  const changes = h('section', 'de__part', into);
  h('h3', 'de__h', changes, { text: open ? 'What would change' : r.status === 'APPROVED' ? 'What changed' : 'What it would have changed' });
  drawChanges(changes, desk, d, r.diff, act);

  const trimmed = trimmedText(r);
  if (trimmed.length) {
    const box = div('box is-trim', into);
    h('h3', 'box__h', box, { text: trimmed.length === 1 ? 'The guardrails already took one action out' : `The guardrails already took ${trimmed.length} actions out` });
    const list = h('ul', 'box__l', box);
    for (const t of trimmed) {
      const li = h('li', 'vi', list), x = div('', li);
      h('del', 'vi__a', x, { text: t.text });
      for (const w of t.reasons) div('vi__w', x, w);
    }
  }

  const why = h('section', 'de__part', into);
  h('h3', 'de__h', why, { text: 'Why' });
  p('de__why', why, d.reasoning);
  const bits = [origin(r)];
  if (r.revision > 1) bits.push(`changed by hand ${r.revision === 2 ? 'once' : `${r.revision - 1} times`} since`);
  p('de__orig', why, `${bits.join(', ')}.`);
}
