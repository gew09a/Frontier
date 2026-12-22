import type { Ui } from './ui.ts';
import type { Chat } from './parts/chat.ts';
import type { DeathOverlay } from './parts/death.ts';
import type { OffersWindow } from './windows/offers.ts';

/** Keys the HUD owns. Movement, abilities and targeting are in input/bindings.ts. */
export const UI_KEYS: readonly { label: string; codes: readonly string[] }[] = [
  { label: 'Character', codes: ['KeyC'] },
  { label: 'Bag', codes: ['KeyB', 'KeyI'] },
  { label: 'Map', codes: ['KeyM'] },
  { label: 'Chat', codes: ['Enter'] },
  { label: 'Rise again when dead', codes: ['KeyR', 'Enter'] },
  { label: 'Close window, open settings', codes: ['Escape'] },
];

const isTyping = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t instanceof HTMLInputElement && t.type !== 'range' && t.type !== 'checkbox'));

/**
 * Listens before the game does (capture), and keeps an event only when it acted on it. Esc works
 * from the outside in: close a window, else let the game stop the cast or drop the target, else
 * open settings.
 */
export function installKeys(ui: Ui, chat: Chat, death: DeathOverlay, offers: OffersWindow): () => void {
  const { state } = ui.g;
  const handle = (e: KeyboardEvent): boolean => {
    // While talking, digits choose and Enter agrees. The window closes itself when a fight starts.
    if (offers.open && !e.shiftKey) {
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (digit) { offers.pick(Number(digit[1])); return true; }
      if (e.code.endsWith('Enter')) { offers.act(); return true; }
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
      case 'KeyM':
        if (!state.world) return false;
        ui.windows.toggle('map');
        return true;
      default: return false;
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if (!state.connected || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || isTyping(e.target)) return;
    // Enter on a focused button presses that button.
    if (e.code.endsWith('Enter') && e.target instanceof HTMLButtonElement) return;
    if (e.repeat ? (['Escape', 'Enter', 'KeyC', 'KeyB', 'KeyI', 'KeyM'].includes(e.code) || (offers.open && e.code.startsWith('Digit'))) : handle(e)) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  window.addEventListener('keydown', onKey, true);
  return () => window.removeEventListener('keydown', onKey, true);
}
