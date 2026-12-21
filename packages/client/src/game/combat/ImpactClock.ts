import { TICK_MS } from '@frontier/shared';

/**
 * Predicts when things the server does will be known here.
 *
 * The server acts on 20 Hz ticks and we hear about a tick one trip later. Knowing the phase of
 * those ticks lets us say, at the key press, on which frame the damage will arrive — so the
 * weapon, the sparks, the sound and the number can all be aimed at that same frame.
 */
export interface ImpactClock {
  onSnapshot(tickTime: number): void;
  /** Local serverNow at which something the server does at `serverTime` is on this client. */
  arrival(serverTime: number): number;
  /** Server tick that will execute a cast pressed at `now`. */
  castTick(now: number): number;
  /** The server executed at `actual` what we expected at `expected`: get better at it. */
  learn(expected: number, actual: number): void;
  reset(): void;
}

export interface ImpactClockSource {
  /** One-way trip to the server, ms. */
  uplink(): number;
  /** Tick to screen, ms. */
  downlink(): number;
}

/** Wire times are rounded to 0.01 ms. More slack than that would predict some impacts a whole tick early. */
const EPS = 0.02;
const MAX_QUEUE_MS = 100;

export function createImpactClock(src: ImpactClockSource): ImpactClock {
  let phase = 0;
  /**
   * Time a cast waits on the server for its movement step. Learned as a high percentile: being a
   * tick early is visible (the number trails the blow), being late only costs a few ms of wind-up.
   */
  let queueing = 12;

  const tickAtOrAfter = (t: number): number => phase + Math.ceil((t - phase - EPS) / TICK_MS) * TICK_MS;

  return {
    onSnapshot(tickTime) { phase = tickTime; },
    arrival: (t) => tickAtOrAfter(t) + src.downlink(),
    castTick: (now) => tickAtOrAfter(now + src.uplink() + queueing),
    learn(expected, actual) {
      const late = actual - expected;
      if (Math.abs(late) > 400) return;
      queueing = Math.max(0, Math.min(MAX_QUEUE_MS, queueing + (late > 5 ? 16 : late < -5 ? -6 : -0.5)));
    },
    reset() { phase = 0; queueing = 12; },
  };
}
