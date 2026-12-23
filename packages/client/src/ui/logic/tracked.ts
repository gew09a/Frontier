/** Which tasks stand in the corner of the screen. The newest always do; the player can take any of them down in the log. */
export const MOST_TRACKED = 5;

/** `list` in the order they were pinned. One more than fits: the oldest goes, but not the one the arrow follows. */
export function pin(list: readonly string[], id: string, keep: string | null = null): string[] {
  const next = [...list.filter((x) => x !== id), id];
  while (next.length > MOST_TRACKED) next.splice(Math.max(0, next.findIndex((x) => x !== keep)), 1);
  return next;
}
export const unpin = (list: readonly string[], id: string): string[] => list.filter((x) => x !== id);

/** The log has changed: what is gone goes, what is new is pinned. `all` and `fresh` in the order they were taken. */
export function settlePins(list: readonly string[], all: readonly string[], fresh: readonly string[], keep: string | null): string[] {
  let next = list.filter((x) => all.includes(x));
  for (const id of fresh) next = pin(next, id, keep);
  return next;
}

/** Kept by the browser, one list per character. Null: nobody has ever chosen anything. */
const KEY = 'frontier.tracked.';
type Store = Pick<Storage, 'getItem' | 'setItem'>;
export function loadPins(store: Store | null, who: string): string[] | null {
  try {
    const v: unknown = JSON.parse(store?.getItem(KEY + who) ?? 'null');
    if (Array.isArray(v)) return v.filter((x): x is string => typeof x === 'string').slice(0, MOST_TRACKED);
  } catch { /* unreadable: begin anew */ }
  return null;
}
export function savePins(store: Store | null, who: string, list: readonly string[]): void {
  try { store?.setItem(KEY + who, JSON.stringify(list)); } catch { /* a full or forbidden store: the first few are back tomorrow */ }
}
