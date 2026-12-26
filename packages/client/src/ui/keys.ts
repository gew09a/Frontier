import type { Ui } from './ui.ts';
import type { Chat } from './parts/chat.ts';
import type { DeathOverlay } from './parts/death.ts';
import type { Dialog } from './windows/dialog.ts';

/** Keys the HUD owns. Movement, abilities and targeting are in input/bindings.ts. */
export const UI_KEYS: readonly { label: string; codes: readonly string[] }[] = [
  { label: 'Character', codes: ['KeyC'] },
  { label: 'Bag', codes: ['KeyB', 'KeyI'] },
  { label: 'Abilities', codes: ['KeyP'] },
  { label: 'Talents', codes: ['KeyN'] },
  { label: 'Map', codes: ['KeyM'] },
  { label: 'Quests', codes: ['KeyL'] },
  { label: 'Settlement', codes: ['KeyU'] },
  { label: 'Finds', codes: ['KeyJ'] },
  { label: 'Trades and stores', codes: ['KeyK'] },
  { label: 'Friends', codes: ['KeyY'] },
  { label: 'Write to the developer', codes: ['KeyO'] },
  { label: 'Lock, then accept a trade', codes: ['KeyG'] },
  { label: 'Chat', codes: ['Enter'] },
  { label: 'Rise again when dead', codes: ['KeyR', 'Enter'] },
  { label: 'Close window, open settings', codes: ['Escape'] },
];

const isTyping = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t instanceof HTMLInputElement && t.type !== 'range' && t.type !== 'checkbox'));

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
export function installKeys(ui: Ui, { chat, death, dialogs, map, town, craft, barter }: KeyTargets): () => void {
  const { state } = ui.g, all = Object.values(dialogs);
  const talking = (): Dialog | undefined => { for (const d of all) if (d.open) return d; return undefined; };
  const handle = (e: KeyboardEvent): boolean => {
    // While talking, digits choose and Enter agrees. The window closes itself when a fight starts.
    const dialog = talking();
    if (dialog && !state.self?.combat) {
      const digit = e.shiftKey ? null : /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (digit) { dialog.pick(Number(digit[1])); return true; }
      if (e.code.endsWith('Enter')) { dialog.act(e.shiftKey); return true; }
      if (e.code === 'Escape' && dialogs[ui.windows.top ?? ''] === dialog && dialog.back?.()) return true;
    }
    switch (e.code) {
      case 'Escape':
        if (ui.windows.closeTop()) return true;
        if (state.cast || state.queued || state.targetId !== null) return false;
        ui.windows.toggle('settings', true);
        return true;
      case 'Enter': case 'NumpadEnter':
        if (death.open) death.respawn(); else chat.focus();
        return true;
      case 'KeyR':
        if (!death.open) return false;
        death.respawn();
        return true;
      case 'KeyC': ui.windows.toggle('character'); return true;
      case 'KeyB': case 'KeyI': ui.windows.toggle('bag'); return true;
      case 'KeyP': ui.windows.toggle('spellbook'); return true;
      case 'KeyN': ui.windows.toggle('talents'); return true;
      case 'KeyM': map(); return true;
      case 'KeyL': ui.windows.toggle('log'); return true;
      case 'KeyU': town(); return true;
      case 'KeyK': craft(); return true;
      case 'KeyY': ui.windows.toggle('friends'); return true;
      case 'KeyO': ui.windows.toggle('feedback'); return true;
      case 'KeyG': if (!barter.open) return false; barter.press(); return true;
      case 'KeyJ': if (state.zone !== 'continent') return false; ui.windows.toggle('finds'); return true;
      default: return false;
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if (!state.connected || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || isTyping(e.target) || hasOwnKeys(e.target)) return;
    // Enter on a focused button presses that button.
    if (e.code.endsWith('Enter') && e.target instanceof HTMLButtonElement) return;
    if (e.repeat ? (['Escape', 'Enter', 'KeyC', 'KeyB', 'KeyI', 'KeyM', 'KeyL', 'KeyP', 'KeyN', 'KeyU', 'KeyJ', 'KeyY', 'KeyO', 'KeyG'].includes(e.code) || (talking() && e.code.startsWith('Digit'))) : handle(e)) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  window.addEventListener('keydown', onKey, true);
  return () => window.removeEventListener('keydown', onKey, true);
}
