import { diffRows, foldRows, inline } from './differ.ts';
import { div, h } from './kit.ts';

/** Two versions of a text side by side; on a narrow screen one below the other, line by line. */
export function drawTextDiff(into: HTMLElement, before: string, after: string, names: readonly [string, string]): void {
  const rows = diffRows(before, after);
  const el = div('df', into);
  el.setAttribute('role', 'table');
  if (rows.every((r) => r.k === 'same')) { el.className = 'none'; el.textContent = 'No differences.'; return; }
  const cell = (row: HTMLElement, side: 'a' | 'b', n: number, text: string | null, mark: readonly [from: number, length: number] | null) => {
    const c = div(`df__c is-${side} ${text === null ? 'is-void' : ''}`, row);
    c.setAttribute('role', 'cell');
    h('span', 'df__n', c, { text: n ? String(n) : '' });
    const t = h('span', 'df__t', c);
    if (text === null) return;
    if (!mark || !mark[1]) { t.textContent = text; return; }
    const [at, n2] = mark;
    t.append(text.slice(0, at));
    h('mark', '', t, { text: text.slice(at, at + n2) });
    t.append(text.slice(at + n2));
  };
  const top = div('df__r is-head', el);
  for (const [i, n] of names.entries()) div(`df__c is-${i ? 'b' : 'a'}`, top, n).setAttribute('role', 'columnheader');
  for (const r of foldRows(rows)) {
    if (r.k === 'fold') { div('df__fold', el, `${r.n} lines are the same`); continue; }
    const row = div(`df__r is-${r.k}`, el);
    row.setAttribute('role', 'row');
    const [s, x, y, e] = r.k === 'change' ? inline(r.a!, r.b!) : ['', '', '', ''];
    // Mark the changed words, unless hardly anything stayed: then the whole line is new.
    const some = r.k === 'change' && s.trim().length + e.trim().length > 3;
    cell(row, 'a', r.na, r.a, some ? [s.length, x.length] : null);
    cell(row, 'b', r.nb, r.b, some ? [s.length, y.length] : null);
  }
}
