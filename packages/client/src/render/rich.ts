/**
 * Rich light: everything a strong card does for light and air on top of the usual picture. One switch for whoever plays, in the settings
 * and as `/light on|off`; it takes effect in the next picture, so that both can be held against each other. Weaker cards never get it.
 */
let book: { get(): boolean; set(on: boolean): void } | null = null;
/** Where the wish is kept: the settings. */
export function richBook(b: { get(): boolean; set(on: boolean): void }): void { book = b; }
/** Null: the other way round. Says what it is now. */
export function wishRich(on: boolean | null): boolean { const now = on ?? !(book?.get() ?? true); book?.set(now); return now; }

/**
 * Whether it is drawn. `able`: the card has room for it just now, as far as render/adaptive.ts knows. If it has once turned out too much it does not come
 * back by itself: without it the card would have room again, and it would come and go for ever. Whoever asks for it anew gets another try.
 */
export function createGrant(): (able: boolean, wanted: boolean) => boolean {
  let on = false, spent = false, was = false;
  return (able, wanted) => {
    if (wanted && !was) spent = false;
    was = wanted;
    if (!able && on && wanted) spent = true;
    return (on = able && wanted && !spent);
  };
}

/** `?rich=1` or `?light=` with a name in the address: also where a program paints the picture, for pictures of it. It takes minutes. */
export const richByHand = (): boolean => typeof location !== 'undefined' && (new URLSearchParams(location.search).get('rich') === '1' || !['off', null].includes(new URLSearchParams(location.search).get('light')));

/**
 * What the graphics card needs for a picture with rich light and without, milliseconds, as it says itself (gpuClock.ts): the middle one of what has been
 * measured. Its answers come some pictures late, so the first second after a change counts for neither. Null until there is enough of both.
 */
export interface LightCost { readonly on: number; readonly off: number }
const SETTLE_MS = 1000, ENOUGH = 20, KEPT = 200;
export function createScales(now: () => number = () => performance.now()): { weigh(ms: number, lit: boolean): void; empty(): void; readonly answer: LightCost | null } {
  const seen = { on: [] as number[], off: [] as number[] }; let was: boolean | null = null, since = -Infinity;
  const middle = (q: readonly number[]): number => [...q].sort((a, b) => a - b)[q.length >> 1]!;
  return {
    weigh(ms, lit) { if (lit !== was) { was = lit; since = now(); } if (!(ms > 0) || ms > 1000 || now() - since < SETTLE_MS) return; const q = lit ? seen.on : seen.off; q.push(ms); if (q.length > KEPT) q.shift(); },
    empty() { seen.on.length = seen.off.length = 0; },
    get answer() { return seen.on.length < ENOUGH || seen.off.length < ENOUGH ? null : { on: middle(seen.on), off: middle(seen.off) }; },
  };
}
export const scales = createScales();
const TURNS = 8, TURN_MS = 5000;
let trying = false;
/** `/light test`: by turns with it and without, for as long as it takes to stand still for a drink; then what the card has said, and everything is as it was. */
export async function tryLight(say: (text: string) => void, wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))): Promise<void> {
  if (trying) return;
  const was = book?.get() ?? true; trying = true; scales.empty();
  say(`Stand still, please: ${(TURNS * TURN_MS) / 1000} seconds, by turns with rich light and without.`);
  try { for (let i = 0; i < TURNS; i++) { wishRich(i % 2 === 0); await wait(TURN_MS); } } finally { wishRich(was); trying = false; }
  const a = scales.answer, n = (v: number): string => v.toFixed(1);
  say(a ? `The graphics card takes ${n(a.on)} ms for a picture with rich light and ${n(a.off)} ms without.` : 'This browser does not say what the graphics card needs, or there is no room for rich light on it.');
}
