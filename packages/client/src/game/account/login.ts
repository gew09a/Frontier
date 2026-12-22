import { div, h } from '../../ui/dom.ts';
import { button, createField, createLine, report, type Screen } from './shell.ts';
import { isUsername, MIN_PASSWORD, USERNAME_RULE, type Problem } from './text.ts';

export type LoginMode = 'login' | 'register';
export interface LoginOptions {
  mode: LoginMode;
  username: string;
  note: { text: string; bad: boolean } | null;
  onSubmit(mode: LoginMode, username: string, password: string): void;
}
export interface LoginScreen extends Screen { busy(on: boolean): void; fail(p: Problem): void }

const WORDS = {
  login: { title: 'Log in', go: 'Log in', busy: 'Logging in…', ask: 'New here?', other: 'Create an account', hint: '' },
  register: { title: 'Create an account', go: 'Create account', busy: 'Creating your account…', ask: 'Already have one?', other: 'Log in instead', hint: `At least ${MIN_PASSWORD} characters` },
} as const;

/** One form, two modes. The inputs stay the same elements, so what was typed survives the switch. */
export function createLoginScreen(o: LoginOptions, onMode: (mode: LoginMode, username: string) => void): LoginScreen {
  const { mode } = o;
  const w = WORDS[mode];
  const form = h('form', 'form', null, { method: 'post', novalidate: true });
  const line = createLine(form, o.note);
  const user = createField(form, 'Username', { type: 'text', name: 'username', autocomplete: 'username', autocapitalize: 'none', maxlength: 32 });
  const pass = createField(form, 'Password', { type: 'password', name: 'password', autocomplete: mode === 'login' ? 'current-password' : 'new-password', maxlength: 128 }, w.hint);
  user.input.value = o.username;

  const reveal = h('button', 'field__peek', pass.box, { type: 'button', 'aria-pressed': 'false', 'aria-label': 'Show password', text: 'Show' });
  const show = (on: boolean) => {
    pass.input.type = on ? 'text' : 'password';
    reveal.textContent = on ? 'Hide' : 'Show';
    reveal.setAttribute('aria-pressed', String(on));
  };
  reveal.addEventListener('click', () => { show(pass.input.type === 'password'); pass.input.focus(); });

  const caps = h('div', 'field__caps', pass.el, { role: 'status' });
  const onCaps = (e: KeyboardEvent) => { if (e instanceof KeyboardEvent && e.getModifierState) caps.textContent = e.getModifierState('CapsLock') ? 'Caps Lock is on' : ''; };
  for (const t of ['keydown', 'keyup'] as const) pass.input.addEventListener(t, onCaps);
  pass.input.addEventListener('blur', () => { caps.textContent = ''; });

  const row = div('form__go', form);
  const go = button(row, w.go, 'btn--big', 'submit');
  const alt = div('form__alt', form, w.ask);
  const other = h('button', 'link', alt, { type: 'button', text: w.other });
  other.addEventListener('click', () => onMode(mode === 'login' ? 'register' : 'login', user.input.value));

  for (const f of [user, pass]) f.input.addEventListener('input', () => f.fail(null));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (go.disabled) return;
    const username = user.input.value.trim(), password = pass.input.value;
    user.fail(null); pass.fail(null); line.say('');
    if (!username) { report({ field: 'username', text: 'Enter your username.' }, line, { username: user }); return; }
    if (!password) { report({ field: 'password', text: 'Enter your password.' }, line, { password: pass }); return; }
    if (mode === 'register' && !isUsername(username)) { report({ field: 'username', text: USERNAME_RULE }, line, { username: user }); return; }
    // Someone who has a short password from before must still be able to log in with it.
    if (mode === 'register' && password.length < MIN_PASSWORD) { report({ field: 'password', text: `Use at least ${MIN_PASSWORD} characters. This has ${password.length}.` }, line, { password: pass }); return; }
    // Password managers only recognise a password that is one when the form goes off.
    show(false);
    o.onSubmit(mode, username, password);
  });

  return {
    title: w.title, body: form,
    focus: () => (user.input.value ? pass : user).input.focus(),
    busy(on) { go.disabled = other.disabled = on; if (on) line.say(w.busy); },
    fail(p) { go.disabled = other.disabled = false; report(p, line, { username: user, password: pass }); },
  };
}
