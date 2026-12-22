import { div, h } from '../ui/dom.ts';
import { iconClass, type IconFamily } from '../ui/icons/index.ts';

/** Small pieces every part of the desk is made of. Text goes in as text nodes only: much of it was written by a model. */
export { div, h };

export const icon = (family: IconFamily, id: string, parent: Element | null, cls = ''): HTMLElement => { const el = div(`${iconClass(family, id)} ${cls}`, parent); el.setAttribute('aria-hidden', 'true'); return el; };

export function button(text: string, cls: string, parent: Element | null, fn: () => void, key = ''): HTMLButtonElement {
  const b = h('button', `b ${cls}`, parent, { type: 'button', text });
  if (key) { h('kbd', '', b, { text: key }); b.setAttribute('aria-keyshortcuts', key); }
  b.addEventListener('click', fn);
  return b;
}

/** Replace what is inside. */
export const fill = (el: Element, ...nodes: (Node | string)[]): void => el.replaceChildren(...nodes);
export const p = (cls: string, parent: Element | null, text: string): HTMLElement => h('p', cls, parent, { text });

let ids = 0;
export const nextId = (): string => `f${++ids}`;

/** Label, control, and a line below it that turns into the error. */
export interface Labelled { el: HTMLElement; error(text: string): void }
export function labelled(parent: Element | null, text: string, control: HTMLElement, hint = ''): Labelled {
  const el = div('fl', parent), id = control.id || nextId(), below = `${id}-b`;
  control.id = id;
  h('label', 'fl__l', el, { for: id, text });
  el.append(control);
  const note = h('div', 'fl__n', el, { id: below, text: hint });
  control.setAttribute('aria-describedby', below);
  return { el, error(t) { note.textContent = t || hint; el.classList.toggle('is-wrong', t !== ''); if (t) control.setAttribute('aria-invalid', 'true'); else control.removeAttribute('aria-invalid'); } };
}

export function select(options: readonly { id: string; label: string }[], value: string, fn: (v: string) => void): HTMLSelectElement {
  const s = h('select', 'in');
  for (const o of options) h('option', '', s, { value: o.id, text: o.label });
  // A value that is not on offer stays visible instead of silently becoming the first one.
  if (!options.some((o) => o.id === value)) h('option', '', s, { value, text: value ? `${value} (not possible)` : 'Choose' });
  s.value = value;
  s.addEventListener('change', () => fn(s.value));
  return s;
}

/** A few choices side by side, as real radio buttons. */
export function segments(name: string, options: readonly { id: string; label: string; off?: boolean }[], value: string, fn: (v: string) => void): HTMLElement {
  const el = div('seg');
  el.setAttribute('role', 'radiogroup');
  const group = nextId();
  el.setAttribute('aria-label', name);
  for (const o of options) {
    const l = h('label', 'seg__o', el);
    const r = h('input', '', l, { type: 'radio', name: group, value: o.id });
    r.checked = o.id === value;
    r.disabled = !!o.off;
    h('span', '', l, { text: o.label });
    r.addEventListener('change', () => { if (r.checked) fn(o.id); });
  }
  return el;
}

/**
 * A question in the way. Resolves with what was entered, or null for "go back". The focus starts on
 * going back: whoever holds Enter a little too long must not start a war.
 */
export interface Ask { title: string; tone?: 'danger' | 'calm'; body(into: HTMLElement): void; yes: string; no?: string; /** A text to enter with it. */ text?: { label: string; required: boolean; max: number; hint?: string; /** Common answers, one click each. */ ready?: readonly string[] } }
export function ask(q: Ask): Promise<string | null> {
  return new Promise((done) => {
    const d = h('dialog', `dlg ${q.tone === 'danger' ? 'is-danger' : ''}`, document.body);
    const id = nextId();
    d.setAttribute('aria-labelledby', id);
    h('h2', 'dlg__t', d, { id, text: q.title });
    const body = div('dlg__b', d);
    q.body(body);
    let field: HTMLTextAreaElement | null = null, wrong: Labelled | null = null;
    if (q.text) {
      field = h('textarea', 'in', null, { rows: 2, maxlength: q.text.max });
      if (q.text.ready) { const row = div('chips', d); for (const t of q.text.ready) button(t, 'b--chip', row, () => { field!.value = field!.value.trim() ? `${field!.value.trim()} ${t}.` : `${t}.`; field!.focus(); }); }
      wrong = labelled(d, q.text.label, field, q.text.hint);
    }
    let answer: string | null = null;
    const foot = div('dlg__f', d);
    const no = button(q.no ?? 'Go back', 'b--plain', foot, () => d.close());
    const say = () => {
      const t = field?.value.trim() ?? '';
      if (q.text?.required && !t) { wrong!.error('Please write a few words.'); field!.focus(); return; }
      answer = t;
      d.close();
    };
    button(q.yes, q.tone === 'danger' ? 'b--red' : 'b--go', foot, say);
    field?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); say(); } });
    d.addEventListener('close', () => { d.remove(); done(answer); });
    d.showModal();
    (q.text?.required ? field! : no).focus();
  });
}

/** One line at the bottom that says what just happened. */
let live: HTMLElement | null = null, gone = 0;
export function tell(text: string, tone: 'good' | 'bad' = 'good'): void {
  live ??= h('div', 'tell', document.body, { role: 'status' });
  live.className = `tell is-${tone} is-on`;
  live.textContent = text;
  window.clearTimeout(gone);
  gone = window.setTimeout(() => live!.classList.remove('is-on'), tone === 'bad' ? 9000 : 5000);
}

/** True while somebody is holding a mouse button: whatever is under it must not be replaced now. */
let held = false;
window.addEventListener('pointerdown', () => { held = true; }, true);
for (const up of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(up, () => { held = false; }, true);
export const isHeld = (): boolean => held;

/** Rebuilds `el` and puts the keyboard back where it was. Parts name themselves with data-k. */
export function rebuild(el: HTMLElement, build: () => void): void {
  const at = el.contains(document.activeElement) ? document.activeElement!.closest<HTMLElement>('[data-k]')?.dataset.k : undefined, y = el.scrollTop;
  el.replaceChildren();
  build();
  el.scrollTop = y;
  if (at) el.querySelector<HTMLElement>(`[data-k="${CSS.escape(at)}"]`)?.focus();
}
