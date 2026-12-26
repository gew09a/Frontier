import { FEEDBACK_MAX, type FeedbackKind, type FrameTimes } from '@frontier/shared';

/** Longer than that and nobody was looking: another tab, a computer that slept. */
const AWAY_MS = 5000, SECONDS = 60;
const round = (v: number): number => Math.round(v * 10) / 10;

/** How long the pictures of the last minute lasted. Sixty drawers, one for a second: no allocation while the game runs. */
export interface Minute { frame(now: number): void; /** What comes next is no picture but a pause. */ pause(): void; read(now: number): FrameTimes | null }
export function createMinute(): Minute {
  const second = new Float64Array(SECONDS).fill(-1), sum = new Float64Array(SECONDS), count = new Float64Array(SECONDS), most = new Float64Array(SECONDS);
  let last = -1;
  return {
    frame(now) {
      const ms = now - last, first = last < 0;
      last = now;
      if (first || ms <= 0 || ms >= AWAY_MS) return;
      const s = Math.floor(now / 1000), i = s % SECONDS;
      if (second[i] !== s) { second[i] = s; sum[i] = count[i] = most[i] = 0; }
      sum[i]! += ms; count[i]! += 1; if (ms > most[i]!) most[i] = ms;
    },
    pause() { last = -1; },
    read(now) {
      const from = Math.floor(now / 1000) - SECONDS;
      let all = 0, n = 0, worst = 0;
      for (let i = 0; i < SECONDS; i++) if (second[i]! > from) { all += sum[i]!; n += count[i]!; worst = Math.max(worst, most[i]!); }
      return n > 0 ? { mean: round(all / n), worst: round(worst) } : null;
    },
  };
}

/** Said only when it begins to matter. */
const NEAR_THE_END = 200;
export const roomLeft = (length: number): string => { const left = FEEDBACK_MAX - length; return left > NEAR_THE_END ? '' : left <= 0 ? 'No more room' : `Room for ${left} more`; };

/** What somebody has begun to write. Outlives the window, and the whole HUD when they travel; the next character begins with an empty sheet. */
export interface Draft { who: string; kind: FeedbackKind; text: string; along: boolean }
const draft: Draft = { who: '', kind: 'broken', text: '', along: true };
export function draftOf(who: string): Draft {
  if (draft.who !== who) Object.assign(draft, { who, kind: 'broken', text: '', along: true });
  return draft;
}
