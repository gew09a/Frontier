import { ACTION_IDS, ALL_ACTIONS, chordOf, HUD_ACTIONS, isTold, MOST_KEYS, type Bindings, type BoundId, type RowId, type RowMod } from '../../input/bindings.ts';
import { caughtKey } from '../../input/capture.ts';
import { notches } from '../../input/Input.ts';
import { div, h, keepFocusOut } from '../dom.ts';
import { FIXED_KEY } from '../keys.ts';
import { keyLabel } from '../logic/format.ts';
import type { Ui } from '../ui.ts';

const SECTIONS: readonly { title: string; actions: readonly BoundId[] }[] = [
  { title: 'Moving', actions: ['forward', 'back', 'strafeLeft', 'strafeRight', 'jump', 'descend', 'ride'] },
  { title: 'Fighting', actions: ['toggleAuto', 'targetNext', 'targetPrev', 'targetSelf', 'party2', 'party3', 'party4', 'party5', 'interact'] },
  { title: 'Camera', actions: ['zoomIn', 'zoomOut', 'turnLeft', 'turnRight', 'cameraUp', 'cameraDown'] },
  { title: 'Windows', actions: Object.keys(HUD_ACTIONS) as BoundId[] },
];
/** One by one they are many, and hardly anybody wants that: folded away. */
const isPlace = (a: BoundId): boolean => /^(slot|self)\d+$/.test(a);
const HOW = 'Click a key to change it, or an empty place to give something a second one. The wheel and the extra mouse buttons count as keys.';
const ASKING = 'Press the new key, turn the wheel or press a mouse button. Esc: leave it as it is. Delete: take the key away.';
const WITH_CTRL = 'In a browser window Ctrl with W, T, N or Tab stays with the browser. Ctrl+W closes the page, so the browser will ask you first.';

/** Every key, two places for each thing. A change counts at once and is kept in this browser. */
export function createKeySettings(ui: Ui, into: HTMLElement, bindings: Bindings): void {
  const note = div('set__note keys__say', into, HOW);
  note.setAttribute('role', 'status');
  const say = (text: string): void => { note.textContent = text; };

  // ── A whole row at once ──
  const rows: (() => void)[] = [];
  const row = (id: RowId, title: string): void => {
    div('set__sub', into, title);
    const tiles = div('set__looks set__looks--three', into), boxes = (['Shift+', 'Ctrl+', 'Alt+'] as const).map((mod: RowMod) => {
      const label = h('label', 'set__look', tiles), input = h('input', '', label, { type: 'radio', name: `row-${id}` });
      h('span', '', label, { text: `${mod.slice(0, -1)} 1 to =` });
      input.addEventListener('change', () => { stop(); bindings.setRow(id, mod); say(mod === 'Ctrl+' ? WITH_CTRL : HOW); });
      return { mod, input };
    });
    rows.push(() => { const now = bindings.rowMod(id); for (const b of boxes) b.input.checked = b.mod === now; });
  };
  row('second', 'Second bar'); row('self', 'First bar, on yourself');

  // ── One by one ──
  const painters: (() => void)[] = [], secret: (() => void)[] = [];
  let asking: { action: BoundId; index: number; cap: HTMLButtonElement } | null = null;
  const line = (table: HTMLElement, action: BoundId): void => {
    const { label } = ALL_ACTIONS[action];
    const what = div('keys__what', table, label), caps = div('keys__caps', table);
    if (action === 'dev' || action === 'fly') secret.push(() => { what.hidden = caps.hidden = !isTold(action, ui.g.state); });
    let was = '';
    painters.push(() => {
      const chords = bindings.keysFor(action), now = chords.join();
      if (now === was && caps.childElementCount > 0) return;
      was = now;
      caps.replaceChildren();
      for (let i = 0; i < Math.min(MOST_KEYS, Math.max(2, chords.length)); i++) {
        const chord = chords[i], cap = h('button', `keycap keys__cap${chord ? '' : ' is-free'}`, caps, { type: 'button', text: chord ? keyLabel(chord, true) : '+', 'aria-label': chord ? `${label}: ${keyLabel(chord, true)}. Change` : `${label}: one more key` });
        cap.addEventListener('click', () => { if (asking?.cap === cap) stop(); else ask(action, i, cap); });
      }
    });
  };
  const list = (parent: HTMLElement, actions: readonly BoundId[]): void => { const table = div('keys', parent); for (const a of actions) line(table, a); };
  const listed = new Set<BoundId>(SECTIONS.flatMap((s) => s.actions));
  for (const s of SECTIONS) { div('set__sub keys__h', into, s.title); list(into, s.actions); }
  const fold = h('details', 'keys__fold', into);
  h('summary', '', fold, { text: 'Every place on the bars' });
  list(fold, ACTION_IDS.filter(isPlace));
  // Whatever gets added to the action map later still shows up.
  div('set__sub keys__h', into, 'Other');
  list(into, ACTION_IDS.filter((a) => !listed.has(a) && !isPlace(a)));
  const fixed = div('keys', into);
  div('keys__what', fixed, FIXED_KEY.label);
  div('keycap', div('keys__caps', fixed), keyLabel(FIXED_KEY.codes[0], true));

  // ── Back to how it was ──
  const back = h('button', 'btn btn--plain keys__back', into, { type: 'button', text: 'Standard keys' }), sure = div('set__ask', into);
  const yes = h('button', 'btn', sure, { type: 'button', text: 'Yes, all of them' }), no = h('button', 'btn btn--plain', sure, { type: 'button', text: 'Not now' });
  const settle = (): void => { back.hidden = false; sure.hidden = true; };
  settle();
  back.addEventListener('click', () => { stop(); back.hidden = true; sure.hidden = false; });
  no.addEventListener('click', settle);
  yes.addEventListener('click', () => { settle(); bindings.reset(); say('All keys are as they were in the beginning.'); });
  for (const b of [back, yes, no]) keepFocusOut(b);

  // ── Waiting for a key ──
  const take = (chord: string): void => {
    if (!asking) return;
    const { action, index } = asking, before = bindings.rebind(action, chord, index), what = ALL_ACTIONS[action].label, key = keyLabel(chord, true);
    stop();
    const left = before ? bindings.keysFor(before).map((c) => keyLabel(c, true)) : [];
    say([`${what}: ${key}.`, before && isTold(before, ui.g.state) ? `Before, that was "${ALL_ACTIONS[before].label}", which now has ${left.length > 0 ? left.join(' and ') : 'no key'}.` : '', chord.startsWith('Ctrl+') ? WITH_CTRL : ''].filter(Boolean).join(' '));
  };
  const hush = (e: Event): void => { e.preventDefault(); e.stopImmediatePropagation(); };
  const onKey = (e: KeyboardEvent): void => {
    if (!asking) return;
    hush(e);
    if (e.repeat) return;
    if (e.code === 'Escape') { stop(); say(HOW); return; }
    if (e.code === 'Delete' && !e.ctrlKey && !e.altKey && !e.shiftKey) {
      const { action, index } = asking;
      if (bindings.keysFor(action)[index] !== undefined) bindings.unbind(action, index);
      stop(); say(HOW);
      return;
    }
    const got = caughtKey(e);
    if (got) { if ('chord' in got) take(got.chord); else say(got.refused); }
  };
  const onWheel = (e: WheelEvent): void => {
    if (!asking) return;
    hush(e);
    const n = notches(e);
    if (n !== 0) take(chordOf(n < 0 ? 'WheelUp' : 'WheelDown', e.shiftKey, e.ctrlKey, e.altKey));
  };
  const onMouse = (e: MouseEvent): void => {
    if (!asking) return;
    // The left button is for pressing what is on the screen, and the right one turns the camera.
    if (e.button === 0 || e.button === 2) { if (!(e.target instanceof Node && asking.cap.contains(e.target))) { stop(); say(HOW); } return; }
    hush(e);
    take(chordOf(`Mouse${e.button === 1 ? 3 : e.button + 1}`, e.shiftKey, e.ctrlKey, e.altKey));
  };
  /** Letting go of a side button would leave the page. */
  const onUp = (e: MouseEvent): void => { if (e.button > 2) hush(e); };
  const onBlur = (): void => { if (asking) { stop(); say(HOW); } };
  function ask(action: BoundId, index: number, cap: HTMLButtonElement): void {
    stop();
    asking = { action, index, cap };
    // The other listeners leave whoever has this alone (hasOwnKeys in ui/keys.ts).
    into.dataset.keys = 'own';
    cap.classList.add('is-asking'); cap.textContent = '…'; cap.focus({ preventScroll: true });
    say(ASKING);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('wheel', onWheel, { capture: true, passive: false });
    window.addEventListener('mousedown', onMouse, true);
    window.addEventListener('mouseup', onUp, true);
    window.addEventListener('blur', onBlur);
  }
  function stop(): void {
    if (!asking) return;
    const { action, index, cap } = asking, chord = bindings.keysFor(action)[index];
    asking = null;
    delete into.dataset.keys;
    cap.classList.remove('is-asking'); cap.textContent = chord ? keyLabel(chord, true) : '+';
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('wheel', onWheel, true);
    window.removeEventListener('mousedown', onMouse, true);
    // Its button is let go only after this, and that must still be caught.
    setTimeout(() => { if (!asking) window.removeEventListener('mouseup', onUp, true); }, 1000);
    window.removeEventListener('blur', onBlur);
  }
  for (const e of ['local:zone', 'local:desk'] as const) ui.on(e, () => { for (const f of secret) f(); });
  for (const f of secret) f();
  ui.onKeys(() => { for (const f of rows) f(); for (const f of painters) f(); });
}
