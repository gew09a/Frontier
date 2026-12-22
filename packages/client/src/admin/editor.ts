import type { DirectiveRecord } from '@frontier/shared/admin';
import type { DMDirective } from '@frontier/shared/dm';
import { createDirectiveForm, fitsForm } from './actionForm.ts';
import { tidyDirective } from './actions.ts';
import { failure, type Checked, type Issue } from './api.ts';
import { drawChanges, drawViolations } from './decision.ts';
import type { Desk } from './desk.ts';
import { drawTextDiff } from './diffView.ts';
import { createJsonTab } from './jsonTab.ts';
import { pretty } from './jsonText.ts';
import { ask, button, div, h, p, segments, tell } from './kit.ts';
import { editsBetween, STATUS_TEXT } from './words.ts';

export interface Editor {
  readonly dirty: boolean;
  /** How the record stands now, according to the last refresh. */
  latest(r: DirectiveRecord): void;
}

const PAUSE_MS = 350;

/** Change a proposal as a form or as raw JSON, and see what the change would do while typing. */
export function createEditor(desk: Desk, mount: HTMLElement, record: DirectiveRecord, without: number | undefined, done: (saved: DirectiveRecord | null) => void): Editor {
  let base = record;
  const start = tidyDirective(base.directive), was = pretty(start);
  let draft: unknown = without === undefined ? start : { ...start, actions: start.actions.filter((_, i) => i !== without) };
  let readable = true, tab: 'form' | 'json' = 'form', against: 'original' | 'saved' = 'original', saving = false;
  let issues: readonly Issue[] = [], checked: Checked | null = null, trouble = '', timer = 0, wire: AbortController | null = null, open = true;
  const text = () => pretty(fitsForm(draft) ? tidyDirective(draft) : draft);
  const dirty = () => !readable || text() !== was;

  mount.replaceChildren();
  const head = div('ed__h', mount);
  h('h2', '', head, { text: 'Edit the proposal' });
  const tabs = div('ed__tabs', head);
  const conflict = div('de__notice', mount);
  conflict.setAttribute('role', 'alert');
  conflict.hidden = true;
  const cols = div('ed__cols', mount), left = div('ed__left', cols), formAt = div('', left), jsonAt = div('', left);
  const right = h('aside', 'ed__right', cols, { 'aria-label': 'What this would do' });
  h('h3', 'de__h', right, { text: 'What this would do' });
  const state = div('ed__state', right), result = div('', right);
  state.setAttribute('role', 'status');
  const cmp = h('section', 'ed__cmp', mount, { 'aria-label': 'Compared' }), cmpHead = div('ed__cmph', cmp), cmpAt = div('', cmp);
  const bar = div('bar', mount);
  const cancel = button('Cancel', 'b--plain', bar, () => void leave()), save = button('Save', 'b--go', bar, () => void store()), hint = div('bar__hint', bar);

  const form = createDirectiveForm(desk, formAt, (d) => { draft = d; readable = true; changed(); });
  const json = createJsonTab(jsonAt, (r) => { readable = r.ok; if (r.ok) draft = r.value; changed(); });

  const drawTabs = () => {
    const canForm = readable && fitsForm(draft);
    const at = tabs.contains(document.activeElement);
    tabs.replaceChildren(segments('View', [{ id: 'form', label: 'Form', off: !canForm && tab === 'json' }, { id: 'json', label: 'JSON' }], tab, (v) => { tab = v as 'form' | 'json'; drawTabs(); swap(); }));
    if (at) tabs.querySelector<HTMLElement>('input:checked')?.focus();
    if (tab === 'json' && !canForm) h('span', 'fl__n', tabs, { text: readable ? 'The form cannot show this yet.' : 'The form is back once this is valid JSON.' });
  };
  const swap = () => {
    formAt.hidden = tab !== 'form'; jsonAt.hidden = tab !== 'json';
    if (tab === 'form') form.load(draft as DMDirective); else json.load(text());
    judge();
  };
  const judge = () => { if (tab === 'form') form.judge(issues, checked?.violations ?? []); else json.judge(issues); };

  const drawResult = () => {
    const wait = timer !== 0 || wire !== null;
    state.textContent = !readable ? 'Fix the JSON to see what it would do.' : trouble || (wait ? 'Checking…' : issues.length ? `${issues.length === 1 ? 'One thing has' : `${issues.length} things have`} to be fixed first.` : checked?.violations.length ? 'It can be saved, but not approved like this.' : 'The guardrails have no objection.');
    state.className = `ed__state ${!readable || trouble || issues.length ? 'is-bad' : wait ? '' : checked?.violations.length ? 'is-stop' : 'is-good'}`;
    result.classList.toggle('is-old', wait || !readable || issues.length > 0);
    save.disabled = saving || !readable || issues.length > 0 || !dirty() || wait || base.status !== 'PENDING_APPROVAL';
    save.textContent = saving ? 'Saving…' : 'Save';
    hint.textContent = !dirty() ? 'Nothing has been changed yet.' : 'Saving does not apply it. It still has to be approved.';
  };
  const drawCompare = () => {
    cmpAt.replaceChildren();
    const other = against === 'original' ? base.original : base.directive;
    if (readable) drawTextDiff(cmpAt, pretty(tidyDirective(other)), text(), [against === 'original' ? 'What the DM wrote' : 'Saved now', 'Your version']);
  };

  const check = async () => {
    timer = 0;
    const mine = wire = new AbortController();
    drawResult();
    try {
      const r = await desk.api.preview(base.id, draft, mine.signal);
      if (wire !== mine) return;
      wire = null; checked = r; issues = []; trouble = '';
      result.replaceChildren();
      const d = draft as DMDirective;
      if (r.violations.length) drawViolations(result, d, r.violations);
      drawChanges(result, desk, d, r.diff);
    } catch (err) {
      if (wire !== mine) return;
      wire = null;
      const f = failure(err);
      issues = f.code === 'invalid' ? (f.issues.length ? f.issues : [{ path: [], message: f.message }]) : [];
      trouble = f.code === 'invalid' ? '' : `Could not check this: ${f.message}`;
      if (f.record) latest(f.record);
    }
    judge(); drawResult(); drawTabs();
  };
  const changed = () => {
    window.clearTimeout(timer); wire?.abort(); wire = null; timer = 0;
    if (readable) timer = window.setTimeout(() => void check(), PAUSE_MS);
    drawTabs(); drawResult(); drawCompare();
  };

  const latest = (r: DirectiveRecord) => {
    if (!open || r.id !== base.id || saving || (r.revision === base.revision && r.status === base.status)) return;
    const lines = r.status === 'PENDING_APPROVAL' ? editsBetween(base.directive, r.directive) : r.note ? [r.note] : [];
    conflict.hidden = false;
    conflict.replaceChildren();
    h('h2', 'de__nh', conflict, { text: r.status === 'PENDING_APPROVAL' ? `Someone saved version ${r.revision} while you were editing version ${base.revision}` : `This has been decided in the meantime: ${STATUS_TEXT[r.status].toLowerCase()}` });
    const l = h('ul', '', conflict);
    for (const x of lines) h('li', '', l, { text: x });
    if (r.status === 'PENDING_APPROVAL') {
      button('Keep my version instead', 'b--plain', conflict, () => { base = r; conflict.hidden = true; changed(); save.focus(); });
      button('Drop mine and take theirs', 'b--plain', conflict, () => finish(r));
    } else { base = r; button('Close', 'b--plain', conflict, () => finish(null)); drawResult(); }
  };

  const store = async () => {
    if (save.disabled) return;
    saving = true; drawResult();
    try { const r = await desk.api.save(base.id, base.revision, tidyDirective(draft as DMDirective)); finish(r); return; } catch (err) {
      const f = failure(err);
      saving = false;
      if (f.record) latest(f.record);
      else if (f.code === 'invalid') { issues = f.issues; judge(); } else tell(f.message, 'bad');
    }
    drawResult();
  };
  const finish = (r: DirectiveRecord | null) => { open = false; window.clearTimeout(timer); wire?.abort(); wire = null; done(r); };
  const leave = async () => {
    if (dirty() && (await ask({ title: 'Drop your changes?', yes: 'Drop them', no: 'Keep editing', tone: 'danger', body: (into) => { p('', into, 'The proposal stays as it was before you started.'); } })) === null) return;
    finish(null);
  };

  const drawCmpHead = () => {
    cmpHead.replaceChildren();
    h('h3', 'de__h', cmpHead, { text: 'Compared as JSON' });
    cmpHead.append(segments('Compare with', [{ id: 'original', label: 'What the DM wrote' }, { id: 'saved', label: 'The saved version' }], against, (v) => { against = v as 'original' | 'saved'; drawCompare(); }));
  };
  drawTabs(); swap(); drawCmpHead(); changed();
  window.scrollTo({ top: 0 });
  (tabs.querySelector('input:checked') as HTMLElement | null)?.focus({ preventScroll: true });
  return { get dirty() { return open && dirty(); }, latest };
}
