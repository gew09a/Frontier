/**
 * Rich light: everything a strong card does for light and air on top of the usual picture. One switch for whoever plays, in the settings
 * and as `/light on|off`; it takes effect in the next picture, so that both can be held against each other. Weaker cards never get it.
 */
let book: { get(): boolean; set(on: boolean): void } | null = null;
/** Where the wish is kept: the settings. */
export function richBook(b: { get(): boolean; set(on: boolean): void }): void { book = b; }
/** Null: the other way round. Says what it is now. */
export function wishRich(on: boolean | null): boolean { const now = on ?? !(book?.get() ?? true); book?.set(now); return now; }

/** `?rich=1` or `?light=` with a name in the address: also where a program paints the picture, for pictures of it. It takes minutes. */
export const richByHand = (): boolean => typeof location !== 'undefined' && (new URLSearchParams(location.search).get('rich') === '1' || !['off', null].includes(new URLSearchParams(location.search).get('light')));
