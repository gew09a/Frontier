import { diary } from './diary.ts';

/**
 * How fast bodies are made: by the clock, not by pictures. Fetching one and putting it together is a dozen short errands, and between two of them the page has to be free. A machine that
 * draws sixty pictures a second is free all the time; one that takes a seventh of a second for a picture is free once in each, and with two bodies at a time a whole camp stood there in its
 * old clothes for half a minute, although there was hardly anything to do. So the slower the pictures, the more are on their way at once, and what they do on the page is counted, not how often.
 */
/** A picture that takes no longer than this is a quick one, ms. At most so many on their way. Work on the page between two pictures, ms at least, and as a share of the picture; behind the loading screen nobody sees it stop. */
const QUICK_MS = 17, MOST = 24, LEAST_MS = 5, SHARE = 0.2, HURRIED = 0.6;
/** Where nothing is drawn, in a tab behind another or on a doll's stage, it goes on after so long. */
const ALONE_MS = 120;
let last = 0, picture = QUICK_MS, spent = 0, share = SHARE; const waiting: (() => void)[] = [];
export const pace = {
  /** A picture has been drawn. */
  turn(now: number): void { if (last > 0) picture += (Math.min(1000, now - last) - picture) * 0.2; last = now; spent = 0; for (const go of waiting.splice(0)) go(); },
  /** What a picture takes these days, ms. */
  get picture(): number { return picture; },
  hurry(on: boolean): void { share = on ? HURRIED : SHARE; },
  /** So many at once, where it would be `n` if pictures were quick. */
  atOnce: (n: number): number => Math.max(n, Math.min(MOST, Math.round((n * picture) / QUICK_MS))),
  /** Does something on the page as soon as there is time for it before the next picture. */
  async work<T>(f: () => T): Promise<T> {
    while (spent >= Math.max(LEAST_MS, picture * share)) await new Promise<void>((go) => { waiting.push(go); setTimeout(() => { spent = 0; go(); }, Math.max(ALONE_MS, picture * 2)); });
    const from = performance.now(); try { return f(); } finally { const ms = performance.now() - from; spent += ms; diary.took('making a body', ms); }
  },
};
