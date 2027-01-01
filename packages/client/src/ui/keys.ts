import { AT_HOME } from '@frontier/shared';
import { HUD_ACTIONS, isHud, isTold, type Bindings, type HudId } from '../input/bindings.ts';
import type { Ui } from './ui.ts';
import type { Chat } from './parts/chat.ts';
import { mayBegin } from '../game/proving.ts';
import type { DeathOverlay } from './parts/death.ts';
import type { Dialog } from './windows/dialog.ts';

/** Always this one: it is the way out of everything, also out of choosing a key. */
export const FIXED_KEY = { label: 'Close window, open settings', codes: ['Escape'] } as const;
/** What the HUD listens for, with the keys it has unless somebody changes them (input/bindings.ts, HUD_ACTIONS). */
export const UI_KEYS: readonly { label: string; codes: readonly string[] }[] = [
  ...Object.values(HUD_ACTIONS).map((a) => ({ label: a.label, codes: a.keys })),
  FIXED_KEY,
];

/** A key is pressed by mistake: in the middle of a round it does nothing, unless one has fallen and no other person is in it. The button always does it. */
const mayBeginAnew = (state: Ui['g']['state']): boolean => { const s = state.proving!.s; return mayBegin(s, state.me?.id ?? -1) && (s.phase !== 'fighting' || (state.me?.state === 'dead' && s.people.filter((p) => p.in && !p.bot).length < 2)); };

/** With one of these in hand Esc still closes the window, and every other key does what it always does. */
const NOT_TEXT: ReadonlySet<string> = new Set(['range', 'checkbox', 'radio']);
const isTyping = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t instanceof HTMLInputElement && !NOT_TEXT.has(t.type)));

/** A window that is being written in takes every key itself, whichever of its controls has the focus. */
const hasOwnKeys = (t: EventTarget | null): boolean => t instanceof Element && t.closest('[data-keys=own]') !== null;

export interface KeyTargets {
  chat: Chat; death: DeathOverlay;
  /** By window id. While one is open, digits choose in it and Enter acts. */
  dialogs: Readonly<Record<string, Dialog>>;
  map(): void;
  town(): void;
  craft(): void;
  /** Two players at a table: G is the one button. */
  barter: { readonly open: boolean; press(): void };
}

/**
 * Listens before the game does (capture), and keeps an event only when it acted on it. Esc works
 * from the outside in: close a window, else let the game stop the cast or drop the target, else
 * open settings.
 */
export function installKeys(ui: Ui, bindings: Bindings, { chat, death, dialogs, map, town, craft, barter }: KeyTargets): () => void {
  const { state } = ui.g, all = Object.values(dialogs);
  const talking = (): Dialog | undefined => { for (const d of all) if (d.open) return d; return undefined; };
  /** False: not now, and then the key is as good as not pressed. */
  const act = (id: HudId): boolean => {
    if (!isTold(id, state)) return false;
    switch (id) {
      case 'chat': chat.focus(); return true;
      case 'respawn': if (state.proving) { if (!mayBeginAnew(state)) return false; ui.g.intents.proving({ t: 'proving', do: 'start' }); return true; } if (!death.open) return false; death.respawn(); return true;
      case 'map': map(); return true;
      case 'town': if (state.proving) ui.windows.toggle('proving'); else if (AT_HOME) town(); else ui.g.intents.horn(); return true;
      case 'stores': craft(); return true;
      case 'barter': if (!barter.open) return false; barter.press(); return true;
      case 'finds': if (!AT_HOME || state.zone !== 'continent') return false; ui.windows.toggle('finds'); return true;
      default: ui.windows.toggle(id); return true;
    }
  };
  const handle = (e: KeyboardEvent): boolean => {
    // While talking, digits choose and Enter agrees. The window closes itself when a fight starts.
    const dialog = talking();
    if (dialog && !state.self?.combat && !e.ctrlKey && !e.altKey) {
      const digit = e.shiftKey ? null : /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (digit) { dialog.pick(Number(digit[1])); return true; }
      if (e.code.endsWith('Enter')) { dialog.act(e.shiftKey); return true; }
      if (e.code === 'Escape' && dialogs[ui.windows.top ?? ''] === dialog && dialog.back?.()) return true;
    }
    if (e.code === 'Escape') {
      if (ui.windows.closeTop()) return true;
      if (state.cast || state.queued || state.targetId !== null) return false;
      ui.windows.toggle('settings', true);
      return true;
    }
    if (death.open && e.code.endsWith('Enter')) { death.respawn(); return true; }
    const action = bindings.lookup(e.code, e.shiftKey, e.ctrlKey, e.altKey);
    return action !== null && isHud(action) && act(action);
  };
  const onKey = (e: KeyboardEvent) => {
    if (!state.connected || e.isComposing || e.metaKey || isTyping(e.target) || hasOwnKeys(e.target)) return;
    // Enter on a focused button presses that button.
    if (e.code.endsWith('Enter') && e.target instanceof HTMLButtonElement) return;
    if (e.repeat ? isOurs(e) : handle(e)) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  /** Held down, a window does not flicker, and the browser gets nothing of it either. */
  const isOurs = (e: KeyboardEvent): boolean => {
    if (e.code === 'Escape' || (talking() && e.code.startsWith('Digit') && !e.ctrlKey && !e.altKey)) return true;
    const action = bindings.lookup(e.code, e.shiftKey, e.ctrlKey, e.altKey);
    return action !== null && isHud(action);
  };
  const off = ui.g.bus.on('local:hud', ({ id }) => { act(id); });
  window.addEventListener('keydown', onKey, true);
  return () => { off(); window.removeEventListener('keydown', onKey, true); };
}
