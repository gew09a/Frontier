import { div, flagOf, h, textOf } from '../dom.ts';
import { DUNGEON_IDS, dungeonCalled } from '@frontier/shared';
import { SLASH_HELP, slashOf } from '../../game/party/partyState.ts';
import type { Part, Ui } from '../ui.ts';
import { RUMOR } from './rumor.ts';

const KEEP = 60;
/** Lines fade from the world view after this long; opening the box brings them back. */
const FRESH_MS = 11_000;

export interface Chat extends Part { focus(): void; /** Opens it with this already written. */ begin(text: string): void; line(text: string, ch: 'say' | 'system' | 'crier' | 'party' | 'whisper', from?: string): void }

export function createChat(ui: Ui): Chat {
  const { state, intents } = ui.g;
  const el = div('chat', ui.layers.dock);
  const log = div('chat__log', el);
  log.setAttribute('role', 'log');
  const form = h('form', 'chat__form', el);
  const input = h('input', 'chat__input', form, { type: 'text', maxlength: 200, autocomplete: 'off', spellcheck: 'false', placeholder: 'Say something', 'aria-label': 'Chat message' });
  const hint = h('button', 'chat__hint', el, { type: 'button', tabindex: '-1' });
  const cap = textOf(div('keycap', hint));
  ui.onKeys(() => cap(ui.key('chat')));
  hint.append('Chat');
  const open = flagOf(el, 'is-open');
  const lines: { el: HTMLElement; at: number; old: boolean }[] = [];

  const line: Chat['line'] = (text, ch, from) => {
    const n = div(`chat__line ch-${ch}`, log);
    if (from) div('chat__from', n, `${from}:`);
    n.append(from ? ` ${text}` : text);
    lines.push({ el: n, at: performance.now(), old: false });
    if (lines.length > KEEP) lines.shift()!.el.remove();
    log.scrollTop = log.scrollHeight;
  };
  const focus = () => { open(true); input.focus(); log.scrollTop = log.scrollHeight; };
  const close = () => { input.value = ''; open(false); input.blur(); };

  const begin = (text: string) => { focus(); input.value = text; input.setSelectionRange(text.length, text.length); };
  /** Who has whispered to me last. */
  let last: string | null = null;

  /** Said aloud, unless it begins with a slash. */
  const speak = (text: string): void => {
    if (state.desk && /^\/dev$/i.test(text.trim())) { ui.windows.toggle('dev', true); return; }
    const s = slashOf(text);
    if (!s) { intents.chat(text); return; }
    if (s.k === 'party') intents.party(s.cmd);
    else if (s.k === 'whisper') intents.whisper(null, s.text);
    else if (s.k === 'reply') { if (last === null) line('Nobody has whispered to you yet.', 'system'); else if (s.text) intents.whisper(last, s.text); else line('/r and what you want to say.', 'system'); }
    else if (s.k === 'friend') intents.friend(s.cmd);
    else if (s.k === 'unblock') { const who = state.friends?.blocked.find((b) => b.name.toLowerCase() === s.name.toLowerCase()); if (who) intents.friend({ k: 'unblock', who: who.who }); else line(`You have not blocked anybody called ${s.name}.`, 'system'); }
    else if (s.k === 'trade') {
      // Without a name: whoever has asked me, or else whoever I have picked.
      const e = state.barterAsk || state.targetId === null ? undefined : state.entities.get(state.targetId);
      intents.barter(s.name ? { k: 'ask', name: s.name } : e?.kind === 'player' && !e.isSelf ? { k: 'ask', id: e.id } : { k: 'yes' });
    }
    else if (s.k === 'dungeon' && state.dev) { const id = dungeonCalled(s.id, state.me?.level ?? 1); if (id) intents.dev({ k: 'dungeon', id }); else line(`One of these: ${DUNGEON_IDS.join(', ')}`, 'system'); }
    else if (s.k === 'room' && state.dev && s.room) intents.dev({ k: 'dungeonAt', room: s.room, ...(s.clear ? { clear: true } : {}) });
    // The tools for building the world (game/slash.ts) say themselves what they do not know.
    else if (state.dev) { if (s.k === 'help') line(SLASH_HELP, 'system'); intents.chat(text); }
    else line(s.k === 'unknown' ? `Nobody understands /${s.word}. ${SLASH_HELP}` : SLASH_HELP, 'system');
  };

  hint.addEventListener('click', focus);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (text) speak(text);
    close();
  });
  // Typing belongs to the box. Esc leaves it without clearing the target or opening settings.
  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.code === 'Escape') { e.preventDefault(); close(); }
  });
  input.addEventListener('blur', () => open(false));

  ui.on('local:chat', (ev) => {
    // The log is for people. What enemies and townsfolk say hangs over their heads (nameplates.ts), what they call after one stands where one looks (voice.ts), a rumor has a card of its own (rumor.ts).
    if (ev.ch === 'crier') { if (ev.from !== RUMOR) line(ev.text, 'crier', 'World news'); }
    else line(ev.text, ev.ch, (ev.ch === 'say' || ev.ch === 'party') && ev.from ? ev.from : undefined);
  });
  ui.on('local:whisper', (ev) => { if (!ev.out) last = ev.name; line(ev.text, 'whisper', ev.out ? `To ${ev.name}` : `${ev.name} whispers`); });
  ui.on('local:notice', (ev) => { if (ev.kind !== 'error' && ev.kind !== 'zone') line(ev.text, 'system'); });

  return {
    focus, begin, line,
    update(_dt, now) {
      for (let i = lines.length - 1; i >= 0; i--) {
        const l = lines[i]!;
        if (l.old) break;
        if (now - l.at > FRESH_MS) { l.old = true; l.el.classList.add('is-old'); }
      }
    },
  };
}
