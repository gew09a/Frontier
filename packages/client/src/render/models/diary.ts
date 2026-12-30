/**
 * What became of every body, and when: for whoever wants to know why somebody still has his old one. Off, and then nothing is written down; `&diary` in the address
 * turns it on, `__GAME_DEBUG__.diary()` reads it. Milliseconds since the page began and, behind the comma, how many pictures had been drawn by then.
 */
export type Step = /** Somebody wants it. */ 'asked' | /** Its turn has come. */ 'begun' | /** Its bundles are here. */ 'files' | /** Its skins have a place in the book. */ 'placed' | /** And are unpacked. */ 'painted' | /** Put together. */ 'here' | /** No place in the book: all of them are worn. */ 'full' | 'failed' | /** Somebody has it on. */ 'worn' | /** Its last skin is on the card. */ 'sent' | /** Given up, so that others have a place. */ 'gone';
const on = typeof location !== 'undefined' && new URLSearchParams(location.search).has('diary'), book = new Map<string, Partial<Record<Step, string[]>>>(), skins = new Map<string, string>();
let pictures = 0;
const at = (): string => `${Math.round(performance.now())},${pictures}`;
export const diary = {
  on,
  /** One more picture has been drawn. */
  turn(): void { pictures++; },
  note(key: string, step: Step): void { if (!on) return; let b = book.get(key); if (!b) book.set(key, (b = {})); (b[step] ??= []).push(at()); },
  sent(skin: string): void { if (on) skins.set(skin, at()); },
  read: () => ({ now: at(), bodies: Object.fromEntries(book), skins: Object.fromEntries(skins) }),
};
