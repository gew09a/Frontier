/** The parts of an element that decide who gets a key press. Kept structural so it can be tested without a browser. */
export interface FocusTarget { tagName: string; type?: string; isContentEditable?: boolean }

const NOT_TEXT: ReadonlySet<string> = new Set(['range', 'checkbox', 'radio', 'button', 'submit', 'reset', 'color']);

/**
 * Does this key belong to the focused control instead of the game? Text fields take everything.
 * A slider only needs its arrow keys and a checkbox only Space: with a settings window open, the
 * character must still walk.
 */
export function belongsToControl(t: FocusTarget | null, code: string): boolean {
  if (!t) return false;
  if (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') return true;
  if (t.tagName !== 'INPUT') return false;
  const type = t.type ?? 'text';
  if (!NOT_TEXT.has(type)) return true;
  if (type === 'range') return code.startsWith('Arrow') || code === 'Home' || code === 'End' || code === 'PageUp' || code === 'PageDown';
  return code === 'Space' || (type === 'radio' && code.startsWith('Arrow'));
}
