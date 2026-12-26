import { INVITE_MS, PARTY_MAX } from '@frontier/shared';
import { div, h, keepFocusOut, shownOf, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';

/** The small sheet that opens on a right click on somebody, and the question whether one wants to join. */
export function createPartyMenu(ui: Ui, whisper: (name: string) => void): Part {
  const { state, intents } = ui.g;
  const sheet = div('person', ui.layers.windows), title = textOf(div('person__name', sheet)), acts = div('', sheet), open = shownOf(sheet);
  open(false);
  const mouse = { x: 0, y: 0 };
  const close = (): void => open(false);
  const away = new AbortController();
  window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { signal: away.signal, passive: true });
  window.addEventListener('mousedown', (e) => { if (!sheet.hidden && e.target instanceof Node && !sheet.contains(e.target)) close(); }, { signal: away.signal, capture: true });
  ui.on('local:zone', close);

  const act = (text: string, run: () => void, bad = false): void => {
    const b = h('button', `person__act${bad ? ' is-bad' : ''}`, acts, { type: 'button', text });
    keepFocusOut(b);
    b.addEventListener('click', () => { close(); run(); });
  };
  /** `id`: an entity, or below zero somebody of my party who is not here. */
  ui.on('local:person', ({ id }) => {
    const party = state.party, m = party?.members.find((x, i) => (id < 0 ? i === -id : x.id === id)), e = state.entities.get(id);
    if (!m && !e || e?.isSelf) return;
    title(m?.name ?? e!.name);
    acts.replaceChildren();
    if (!m && e) {
      if (!party || (party.leading && party.members.length < PARTY_MAX)) act('Invite to party', () => intents.party({ k: 'invite', id: e.id }));
      act('Whisper', () => whisper(e.name));
      act('Trade', () => intents.barter({ k: 'ask', id: e.id }));
      const f = state.friends;
      if (f?.kept && ![...f.friends, ...f.asked].some((x) => x.name === e.name)) act('Ask to be friends', () => intents.friend({ k: 'ask', name: e.name }));
    } else if (m) {
      if (m.id !== null && state.entities.has(m.id)) act('Target', () => intents.setTarget(m.id));
      if (m.id !== null) act('Whisper', () => whisper(m.name));
      if (m.id !== null && state.entities.has(m.id)) act('Trade', () => intents.barter({ k: 'ask', id: m.id! }));
      if (party!.leading && m.id !== null) act('Make leader', () => intents.party({ k: 'lead', who: m.who }));
      if (party!.leading) act('Remove from party', () => intents.party({ k: 'kick', who: m.who }), true);
      act('Leave party', () => intents.party({ k: 'leave' }), true);
    }
    if (acts.childElementCount === 0) return;
    open(true);
    sheet.style.left = `${Math.min(ui.w - 190, mouse.x / ui.scale + 4)}px`;
    sheet.style.top = `${Math.min(ui.h - 40 - acts.childElementCount * 30, mouse.y / ui.scale + 4)}px`;
  });

  const ask = div('asked', ui.layers.windows), askText = textOf(div('asked__text', ask)), askShown = shownOf(ask);
  askShown(false);
  const button = (text: string, cmd: 'accept' | 'decline', cls = ''): void => { const b = h('button', `btn ${cls}`, ask, { type: 'button', text }); keepFocusOut(b); b.addEventListener('click', () => { askShown(false); intents.party({ k: cmd }); }); };
  button('Join', 'accept', 'btn--go'); button('Not now', 'decline');
  const left = div('', div('asked__left', ask));
  ui.on('local:invite', () => {
    askShown(state.invite !== null);
    if (state.invite) askText(`${state.invite.from} would like you to join their party.`);
  });
  return {
    update(_dt, _now, srv) {
      const i = state.invite;
      if (!i || ask.hidden) return;
      const f = Math.max(0, (i.until - srv) / INVITE_MS);
      left.style.transform = `scaleX(${Math.round(f * 200) / 200})`;
      if (f <= 0) askShown(false);
    },
  };
}
