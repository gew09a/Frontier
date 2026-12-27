import { chordOf } from './bindings.ts';

/** Pressed alone these are only the beginning of a chord. */
const HALVES = /^(Shift|Control|Alt|Meta|OS)(Left|Right)?$|^(CapsLock|NumLock|ScrollLock|Fn|ContextMenu)$/;

export type Caught = { chord: string } | { refused: string } | null;

type Press = Pick<KeyboardEvent, 'code' | 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey'>;

/**
 * Somebody has been asked for a key and pressed this one. Null: wait for the rest of it.
 *
 * What a page gets to hear was measured in Chrome with real key presses (docs/guests/self_target_and_keys.md): with Ctrl everything but the
 * keys in KEPT. Those never arrive here in a window, which is why the settings say so before anybody tries.
 */
export function caughtKey(e: Press): Caught {
  if (!e.code || HALVES.test(e.code)) return null;
  if (e.metaKey) return { refused: 'Keys with the Windows or Command key belong to your computer. Try another.' };
  if (e.code === 'F11') return { refused: 'F11 is full screen, and the browser keeps it. Try another.' };
  if (e.altKey && (e.code === 'F4' || e.code === 'Tab')) return { refused: 'Your computer keeps that one for itself. Try another.' };
  const chord = chordOf(e.code, e.shiftKey, e.ctrlKey, e.altKey);
  return KEPT.has(chord) ? { refused: 'In a window the browser keeps that one for its tabs. Try another.' } : { chord };
}

/** Closing, opening and changing tabs: the browser does it and does not tell the page. */
export const KEPT: ReadonlySet<string> = new Set(['KeyW', 'KeyT', 'KeyN', 'Tab', 'PageUp', 'PageDown', 'F4'].flatMap((k) => [`Ctrl+${k}`, `Ctrl+Shift+${k}`]));
