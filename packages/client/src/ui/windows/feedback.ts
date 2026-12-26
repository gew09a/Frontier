import { FEEDBACK_KINDS, FEEDBACK_MAX, FEEDBACK_MIN, FEEDBACK_NAMES, plainText } from '@frontier/shared';
import { div, h, textOf } from '../dom.ts';
import { createMinute, draftOf, roomLeft } from '../logic/feedback.ts';
import type { Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';

export const FEEDBACK_KEY = 'O';
/** So long the thanks stay before the window goes by itself. */
const THANKS_MS = 2600;

/**
 * A few words to the developer. All keys belong to this window while the cursor is in it: whoever writes "we want wolves" must not
 * walk. A click into the world hands them back to the game, as with every other window.
 */
export function createFeedbackWindow(ui: Ui, tracking: Tracking): Part & { dispose(): void } {
  const minute = createMinute();
  let draft = draftOf(''), sending = false, bye = 0, openedByKey = false;
  const win = ui.windows.create({ id: 'feedback', title: 'To the developer', onOpen: () => open(), onClose: () => { clearTimeout(bye); bye = 0; } });
  // See keys.ts: neither the HUD nor the game looks at a key that is pressed in here.
  win.el.dataset.keys = 'own';
  const form = h('form', 'fb', win.body, { novalidate: true }), thanks = div('fb__thanks', win.body);
  div('fb__big', thanks, 'Thank you');
  div('', thanks, 'The developer will read it.');
  thanks.setAttribute('role', 'status');
  thanks.hidden = true;

  const kinds = div('set__looks', form);
  kinds.setAttribute('role', 'radiogroup'); kinds.setAttribute('aria-label', 'What is it about?');
  const radios = FEEDBACK_KINDS.map((id) => {
    const row = h('label', 'set__look', kinds), input = h('input', '', row, { type: 'radio', name: 'feedback', value: id });
    h('span', '', row, { text: FEEDBACK_NAMES[id] });
    input.addEventListener('change', () => { if (input.checked) draft.kind = id; });
    return input;
  });
  const text = h('textarea', 'fb__text', form, { rows: 7, maxlength: FEEDBACK_MAX, placeholder: 'In your own words', 'aria-label': 'Your message' });
  const room = textOf(div('fb__room', form));
  const row = h('label', 'set__check', form), along = h('input', '', row, { type: 'checkbox' });
  div('set__box', row);
  const what = div('', row);
  div('', what, 'Send along');
  div('set__note', what, 'Your character\'s name, where you stand, and how your game runs');
  const foot = div('fb__foot', form), said = div('fb__said', foot), say = textOf(said);
  said.setAttribute('role', 'alert');
  const send = h('button', 'btn', foot, { type: 'submit', text: 'Send' }), cancel = h('button', 'btn btn--plain', foot, { type: 'button', text: 'Cancel' });

  const paint = (): void => { room(roomLeft(text.value.length)); send.disabled = sending || plainText(text.value).length < FEEDBACK_MIN; };
  function open(): void {
    draft = draftOf(ui.g.state.me?.name ?? '');
    text.value = draft.text; along.checked = draft.along;
    for (const r of radios) r.checked = r.value === draft.kind;
    form.hidden = false; thanks.hidden = true;
    if (!sending) say('');
    openedByKey = true;
    paint();
    text.focus({ preventScroll: true });
  }
  text.addEventListener('input', () => { draft.text = text.value; say(''); paint(); });
  along.addEventListener('change', () => { draft.along = along.checked; });
  cancel.addEventListener('click', () => ui.windows.toggle('feedback', false));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (send.disabled) return;
    const mine = draft, words = mine.text, on = tracking.followed;
    sending = true; say('Sending…'); paint();
    const about = mine.along ? { quest: on && !(on.kind === 'tale' && on.asks) ? on.id : null, frame: minute.read(performance.now()) } : null;
    const answer = ui.g.tellDeveloper?.({ kind: mine.kind, text: words, about }) ?? Promise.resolve('This is only a picture of the game: nobody is there to read it.');
    void answer.catch(() => 'Something went wrong here. Your text is still there; please try again.').then((why) => {
      sending = false; say(why ?? ''); paint();
      if (why !== null) return;
      // Whatever has been added since is something new.
      if (mine.text === words) { mine.text = ''; mine.kind = 'broken'; text.value = ''; paint(); }
      if (!win.open) return;
      form.hidden = true; thanks.hidden = false;
      // It is said, and the keys are the game's again.
      text.blur();
      bye = window.setTimeout(() => ui.windows.toggle('feedback', false), THANKS_MS);
    });
  });

  // The cursor stays in the text whatever is clicked in here.
  win.el.addEventListener('mousedown', (e) => { if (e.target !== text) e.preventDefault(); });
  win.el.addEventListener('click', (e) => { if (win.open && !form.hidden && e.detail > 0) text.focus({ preventScroll: true }); });
  win.el.addEventListener('keydown', (e) => {
    e.stopPropagation();
    // The key that opened this may still be down, and is not the first letter of the message.
    if (e.repeat && openedByKey) { e.preventDefault(); return; }
    openedByKey = false;
    if (e.isComposing) return;
    if (e.code === 'Escape') { e.preventDefault(); ui.windows.toggle('feedback', false); }
    else if (e.code.endsWith('Enter') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); }
  });

  const away = (): void => minute.pause();
  document.addEventListener('visibilitychange', away);
  return { update(_dt, now) { minute.frame(now); }, dispose() { clearTimeout(bye); document.removeEventListener('visibilitychange', away); } };
}
