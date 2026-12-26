import { LOOKS, lookNow, switchGraphics, switchLook, switchWorld, worldNow, WORLDS } from '../../game/looks.ts';
import { atOnce, CHOICES, graphicsNow } from '../../render/graphics.ts';
import { saveSettings } from '../../game/settings.ts';
import { ACTION_IDS, ACTIONS, type ActionId } from '../../input/bindings.ts';
import { div, h } from '../dom.ts';
import { keyLabel } from '../logic/format.ts';
import { savePrefs, SCALE_MAX, SCALE_MIN } from '../prefs.ts';
import type { Ui } from '../ui.ts';
import { UI_KEYS } from '../keys.ts';

/** Actions people think of as one thing share a line. */
const GROUPS: readonly { label: string; actions: readonly ActionId[]; /** Which of the keys of each action: the first set, or the second. */ set?: number }[] = [
  { label: 'Move', actions: ['forward', 'strafeLeft', 'back', 'strafeRight'] },
  { label: 'Move, the other hand', actions: ['forward', 'strafeLeft', 'back', 'strafeRight'], set: 1 },
  { label: 'Jump', actions: ['jump'] },
  { label: 'Turn the camera', actions: ['turnLeft', 'turnRight', 'cameraUp', 'cameraDown'] },
];

/** Esc: sound, picture, mouse, HUD size and a list of every key. Changes apply at once. */
export function createSettingsWindow(ui: Ui, o: { rescale(): void; keysFor(a: (typeof ACTION_IDS)[number]): readonly string[] }): void {
  const s = ui.g.settings;
  let saveTimer = 0;
  // Sliders fire on every pixel; storage does not need to hear about each one.
  const save = () => { clearTimeout(saveTimer); saveTimer = window.setTimeout(() => { saveSettings(s); savePrefs(ui.prefs); }, 200); };

  const win = ui.windows.create({ id: 'settings', title: 'Settings', modal: true, onOpen: () => { allowed(); first?.focus({ preventScroll: true }); } });
  const cols = div('set', win.body);
  const left = div('set__col', cols), right = div('set__col', cols);

  const group = (parent: Element, title: string) => { const g = h('fieldset', 'set__group', parent); h('legend', '', g, { text: title }); return g; };
  const slider = (parent: Element, label: string, min: number, max: number, step: number, get: () => number, set: (v: number) => void, show: (v: number) => string) => {
    const row = h('label', 'set__row', parent);
    h('span', '', row, { text: label });
    const input = h('input', 'slider', row, { type: 'range', min, max, step });
    const out = h('output', '', row);
    const paint = () => { out.textContent = show(get()); input.style.setProperty('--f', String((get() - min) / (max - min))); };
    input.value = String(get());
    paint();
    input.addEventListener('input', () => { set(Number(input.value)); paint(); save(); });
    return input;
  };
  const check = (parent: Element, label: string, note: string, get: () => boolean, set: (v: boolean) => void) => {
    const row = h('label', 'set__check', parent);
    const input = h('input', '', row, { type: 'checkbox' });
    div('set__box', row);
    const t = div('', row);
    div('', t, label);
    if (note) div('set__note', t, note);
    input.checked = get();
    input.addEventListener('change', () => { set(input.checked); save(); });
  };
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  const sound = group(left, 'Sound');
  const first: HTMLInputElement | null = slider(sound, 'Volume', 0, 1, 0.05, () => s.master, (v) => { s.master = v; }, pct);
  slider(sound, 'Effects', 0, 1, 0.05, () => s.sfx, (v) => { s.sfx = v; }, pct);
  const view = group(left, 'View');
  // How much of the picture this machine is asked for. To and from the last one everything on the card is made anew: that asks first, like the two worlds below.
  div('set__sub', view, 'Graphics quality');
  const levels = div('set__looks set__looks--three', view), meant = div('set__note', view), sure = div('set__ask', view), tiers = new Map<string, HTMLInputElement>();
  const rest = (): void => { for (const [id, box] of tiers) box.checked = id === graphicsNow(); meant.textContent = `${CHOICES.find((c) => c.id === graphicsNow())!.note}.`; sure.hidden = true; };
  let level = graphicsNow();
  const take = (): void => { const how = switchGraphics(s, level, true); if (how === 'now') { rest(); return; } meant.textContent = how === 'anew' ? 'One moment…' : 'This browser keeps nothing, so it could not remember that.'; sure.hidden = true; };
  for (const c of CHOICES) {
    const row = h('label', 'set__look', levels, { title: c.note }), input = h('input', '', row, { type: 'radio', name: 'graphics', value: c.id });
    h('span', '', row, { text: c.name }); tiers.set(c.id, input);
    input.addEventListener('change', () => { level = c.id; if (c.id === graphicsNow()) { rest(); return; } if (atOnce(graphicsNow(), c.id)) { take(); return; } meant.textContent = `${c.note}. The world is built anew, about ten seconds; you come back to where you stand.`; sure.hidden = false; });
  }
  h('button', 'btn', sure, { type: 'button', text: 'Switch' }).addEventListener('click', take);
  h('button', 'btn btn--plain', sure, { type: 'button', text: 'Not now' }).addEventListener('click', rest);
  rest();
  check(view, 'Camera shake', '', () => s.shake, (v) => { s.shake = v; });
  check(view, 'Reduce flashing', 'Softer hits, steady warnings', () => s.reduceFlashing, (v) => { s.reduceFlashing = v; });
  check(view, 'Shadows', 'Turn off for more speed. Low and Potato have none', () => s.shadows, (v) => { s.shadows = v; });
  check(view, 'Soft shade and glow', 'Turn off for more speed. Low and Potato have none', () => s.effects, (v) => { s.effects = v; });
  check(view, 'Weather', 'Showers, snow and dust that come and go. None on Potato', () => s.weather, (v) => { s.weather = v; });
  const size = slider(view, 'HUD size', SCALE_MIN, SCALE_MAX, 0.05, () => ui.prefs.scale, (v) => { ui.prefs.scale = v; }, pct);
  // Resizing under the cursor would drag the slider away from the mouse: apply on release.
  size.addEventListener('change', () => o.rescale());

  // The two worlds. A change takes a new page, so it asks first.
  const world = group(left, 'World style'), both = div('set__looks', world), about = div('set__note', world), question = div('set__ask', world);
  const boxes = new Map<string, HTMLInputElement>();
  const settle = (): void => { for (const [id, box] of boxes) box.checked = id === worldNow(); about.textContent = `${WORLDS.find((w) => w.id === worldNow())!.note}.`; question.hidden = true; };
  let wanted = worldNow();
  for (const w of WORLDS) {
    const row = h('label', 'set__look', both, { title: w.note }), input = h('input', '', row, { type: 'radio', name: 'world' });
    h('span', '', row, { text: w.name }); boxes.set(w.id, input);
    input.addEventListener('change', () => { if (w.id === worldNow()) { settle(); return; } wanted = w.id; about.textContent = `${w.note}. The world is built anew, about ten seconds; you come back to where you stand.`; question.hidden = false; });
  }
  const yes = h('button', 'btn', question, { type: 'button', text: 'Build it' }), no = h('button', 'btn btn--plain', question, { type: 'button', text: 'Not now' });
  yes.addEventListener('click', () => { about.textContent = switchWorld(wanted, true) ? 'One moment…' : 'This browser keeps nothing, so it could not remember the other world.'; question.hidden = true; });
  no.addEventListener('click', settle);
  settle();
  // The cheapest picture there is comes in one style only.
  const bare = graphicsNow() === 'potato', only = 'Potato graphics have one look of their own.';
  if (bare) { for (const b of boxes.values()) b.disabled = true; about.textContent = only; }

  const looks = group(left, worldNow() === 'rich' ? 'Look of the classic world' : 'Look');
  const tiles = div('set__looks', looks), said = div('set__note', looks);
  const tell = (): void => { const l = LOOKS.find((q) => q.id === lookNow()); said.textContent = `${l?.note ?? ''}. ${lookNow() === 'classic' ? 'Any other loads the game again and brings you back; after that they change at once.' : '"As before" loads the game again.'}`; };
  for (const l of LOOKS) {
    const row = h('label', 'set__look', tiles, { title: l.note }), input = h('input', '', row, { type: 'radio', name: 'look' });
    h('span', '', row, { text: l.name });
    input.checked = worldNow() === 'classic' && l.id === lookNow(); input.disabled = bare || worldNow() === 'rich';
    input.addEventListener('change', () => { if (switchLook(l.id, true)) tell(); else said.textContent = 'One moment…'; });
  }
  if (worldNow() === 'rich') said.textContent = 'The rich world has a light of its own.'; else if (bare) said.textContent = only; else tell();
  const mouse = group(left, 'Mouse');
  slider(mouse, 'Sensitivity', 0.2, 3, 0.1, () => s.mouseSensitivity, (v) => { s.mouseSensitivity = v; }, (v) => `${v.toFixed(1)}×`);

  const out = group(left, 'Game'), company = div('set__leave', out), friends = h('button', 'btn btn--plain', company, { type: 'button', text: 'Friends' });
  div('set__note', company, 'Who of them is here, who else is playing, and whether strangers may see you.');
  friends.addEventListener('click', () => { ui.windows.toggle('settings', false); ui.windows.toggle('friends', true); });
  const word = div('set__leave', out), write = h('button', 'btn btn--plain', word, { type: 'button', text: 'Feedback' });
  div('set__note', word, 'Tell the developer what is broken, what feels wrong, or what you like.');
  write.addEventListener('click', () => { ui.windows.toggle('settings', false); ui.windows.toggle('feedback', true); });
  // Whether he may is known only once one is in the world.
  const mine = div('set__leave', out), tools = h('button', 'btn btn--plain', mine, { type: 'button', text: 'Developer' });
  div('set__note', mine, 'Your level, your gear, and what else only you can do here.');
  tools.addEventListener('click', () => { ui.windows.toggle('settings', false); ui.windows.toggle('dev', true); });
  const allowed = (): void => { mine.hidden = !ui.g.state.dev; };
  if (ui.g.leaveWorld) {
    const row = div('set__leave', out);
    const leave = h('button', 'btn btn--plain', row, { type: 'button', text: 'Leave world' });
    div('set__note', row, ui.g.state.ephemeral ? 'Back to the start. This sandbox forgets your character.' : 'Back to your characters. Everything is saved. If you leave in the middle of a fight, your character stands there for a few more seconds.');
    leave.addEventListener('click', () => ui.g.leaveWorld?.());
  }

  const keys = group(right, 'Keys');
  const table = div('keys', keys);
  const row = (label: string, chords: readonly string[], asIs = false) => {
    div('keys__what', table, label);
    const k = div('keys__caps', table);
    for (const c of chords) div('keycap', k, asIs ? c : keyLabel(c, true));
  };
  const listed = new Set<ActionId>();
  for (const g of GROUPS) {
    const chords = g.actions.flatMap((a) => (g.actions.length > 1 ? o.keysFor(a).slice(g.set ?? 0, (g.set ?? 0) + 1) : o.keysFor(a)));
    // "Shift" once is enough for a row of arrows.
    if (chords.length > 0) row(g.label, chords.map((c, i) => (i > 0 && c.startsWith('Shift+') && chords[i - 1]!.startsWith('Shift+') ? c.slice(6) : c)));
    for (const a of g.actions) listed.add(a);
  }
  row('Action bar', ['1 – ='], true);
  row('Second bar', ['Shift 1 – ='], true);
  row('Use on yourself', ['Alt 1 – ='], true);
  // Whatever gets added to the action map later still shows up.
  for (const a of ACTION_IDS) if (!listed.has(a) && !/^(self\d+|slot\d+|debugOverlay)$/.test(a)) row(ACTIONS[a].label, o.keysFor(a));
  for (const k of UI_KEYS) row(k.label, k.codes);
}
