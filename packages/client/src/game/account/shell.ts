import '../../ui/css/base.css';
import '../../ui/css/windows.css';
import './account.css';
import '../worlds.css';
import { div, h } from '../../ui/dom.ts';
import { installIcons } from '../../ui/icons/index.ts';
import { hudScale } from '../../ui/prefs.ts';
import type { Problem } from './text.ts';
import { createWorldChoice } from '../worlds.ts';

/** One state of the panel in front of the world: log in, choose a character... */
export interface Screen {
  title: string;
  body: HTMLElement;
  /** Right side of the title bar. */
  corner?: HTMLElement;
  /** Under the character that stands in the scene. */
  stage?: HTMLElement;
  /** Called once the screen is visible: put the cursor where the player starts. */
  focus(): void;
  /** Enter while nothing is focused. */
  enter?(): void;
  escape?(): void;
}

export interface Shell { show(s: Screen): void; dispose(): void }

/** The panel would be hard to read any smaller; nobody plays at sizes where this matters. */
const MIN_SCALE = 0.8;

/** Frame shared by all account screens: title, panel on the left, the character's name on the right. */
export function createShell(root: HTMLElement): Shell {
  installIcons();
  const el = div('hud acct', root);
  const side = div('acct__side', el);
  h('h1', 'acct__logo', side, { text: 'Frontier' });
  createWorldChoice(side);
  const panel = h('section', 'win acct__panel', side);
  const head = div('win__head', panel);
  const title = h('h2', 'win__title', head);
  const corner = div('acct__corner', head);
  const body = div('win__body', panel);
  const stage = div('acct__stage', el);
  let screen: Screen | null = null;

  const resize = () => { el.style.zoom = String(Math.max(MIN_SCALE, hudScale(innerWidth, innerHeight, 1))); };
  resize();
  window.addEventListener('resize', resize);

  // The game's own key handler would swallow Tab, Space and the arrows. Nothing typed here is for it.
  const keep = (e: KeyboardEvent) => { if (e.code !== 'F8') e.stopPropagation(); };
  el.addEventListener('keydown', keep);
  const onKey = (e: KeyboardEvent) => {
    if (e.isComposing) return;
    const inside = e.target instanceof Node && el.contains(e.target);
    if (e.code === 'Escape' && screen?.escape) { e.preventDefault(); screen.escape(); } else if (!inside && e.code.endsWith('Enter') && !e.repeat) screen?.enter?.();
    if (!inside) keep(e);
  };
  window.addEventListener('keydown', onKey, true);

  return {
    show(s) {
      screen = s;
      title.textContent = s.title;
      panel.setAttribute('aria-label', s.title);
      corner.replaceChildren(...(s.corner ? [s.corner] : []));
      body.replaceChildren(s.body);
      stage.replaceChildren(...(s.stage ? [s.stage] : []));
      s.focus();
    },
    dispose() {
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKey, true);
      el.remove();
    },
  };
}

// ── Pieces the forms share ──────────────────────────────────────────────────────

let ids = 0;

export interface Field {
  readonly el: HTMLElement;
  readonly input: HTMLInputElement;
  /** The input's own frame, for extras such as "Show". */
  readonly box: HTMLElement;
  fail(text: string | null): void;
}

export function createField(parent: Element, label: string, attrs: Record<string, string | number | boolean>, hint = ''): Field {
  const id = `f${++ids}`;
  const el = div('field', parent);
  h('label', 'field__label', el, { for: id, text: label });
  const box = div('field__box', el);
  const input = h('input', 'field__input', box, { id, 'aria-describedby': `${id}n`, spellcheck: 'false', ...attrs });
  const note = h('div', 'field__note', el, { id: `${id}n`, text: hint });
  return {
    el, input, box,
    fail(text) {
      note.textContent = text ?? hint;
      el.classList.toggle('is-bad', text !== null);
      if (text !== null) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    },
  };
}

export interface Line { say(text: string): void; fail(text: string): void }

/** The one place a screen speaks: what it is doing, or what went wrong. */
export function createLine(parent: Element, first: { text: string; bad: boolean } | null = null): Line {
  const ok = h('p', 'line', parent, { role: 'status' }), bad = h('p', 'line line--bad', parent, { role: 'alert' });
  const set = (a: string, b: string) => { ok.textContent = a; bad.textContent = b; ok.hidden = !a; bad.hidden = !b; };
  set(first && !first.bad ? first.text : '', first?.bad ? first.text : '');
  return { say: (t) => set(t, ''), fail: (t) => set('', t) };
}

/** Puts a problem next to the input it is about, or on the line when it is about none. */
export function report(p: Problem, line: Line, fields: Partial<Record<'username' | 'password' | 'name', Field>>): void {
  const f = p.field ? fields[p.field] : undefined;
  line.say('');
  if (!f) { line.fail(p.text); return; }
  f.fail(p.text);
  f.input.focus();
  f.input.select();
}

export const button = (parent: Element | null, text: string, cls = '', type: 'button' | 'submit' = 'button'): HTMLButtonElement => h('button', `btn ${cls}`, parent, { type, text });
