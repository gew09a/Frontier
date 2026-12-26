/**
 * After an update the server is a new one, but an open page is still the old game: it knocks again, is let in, and shows yesterday's
 * faults for as long as nobody presses F5. So whoever comes back after a lost connection looks which game is handed out by now, and
 * if it is another one, the page loads itself anew, once, and brings the player back to where he stood.
 */
export interface Renewal {
  /** The connection was lost and is there again. */
  look(): void;
}
export interface RenewalDeps {
  /** The script this page runs, as its html names it. Null: nobody knows, so nothing ever happens. */
  own: string | null;
  /** The html that is handed out now. */
  page(): Promise<string>;
  /** In a fight, or in the middle of writing something: not now. */
  busy(): boolean;
  /** Says so, and loads the page. */
  renew(): void;
  /** What the last page of this tab loaded itself anew for. */
  memory: { get(): string | null; set(script: string): boolean };
  later(fn: () => void, ms: number): void;
}

/** With old and new side by side for a while, the first answer may still be the old one's. */
const LOOKS_MS = [0, 15_000, 60_000] as const, WAIT_MS = 2000;

/** The bundle a page starts with. In development it has the same name for ever, so nothing happens there. */
export const scriptOf = (html: string): string | null => {
  for (const [tag] of html.matchAll(/<script\b[^>]*>/gi)) if (/\btype=["']?module/i.test(tag)) { const src = /\bsrc=["']([^"']+)["']/i.exec(tag); if (src) return src[1]!; }
  return null;
};

export function createRenewal(d: RenewalDeps): Renewal {
  let turn = 0, going = false;
  const go = (script: string): void => {
    if (d.busy()) { d.later(() => go(script), WAIT_MS); return; }
    // A browser that keeps nothing could not tell the second time from the first, and would load for ever.
    if (d.memory.set(script)) d.renew();
  };
  const ask = async (mine: number): Promise<void> => {
    if (going || mine !== turn) return;
    let now: string | null;
    try { now = scriptOf(await d.page()); } catch { return; }
    // The same one twice: some copy on the way is old, and loading again would bring the same page.
    if (going || mine !== turn || now === null || now === d.own || now === d.memory.get()) return;
    going = true; go(now);
  };
  return { look() { if (d.own === null || going) return; const mine = ++turn; for (const ms of LOOKS_MS) d.later(() => void ask(mine), ms); } };
}
