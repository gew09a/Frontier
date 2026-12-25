import { FRAME_PARTS, type FramePart, type FrameReport } from '@frontier/shared';

type Times = Pick<FrameReport, 'seconds' | 'frames' | 'median' | 'worst' | 'longest' | 'hitchIn' | 'hitchPart' | 'own' | 'peak' | 'gpu'>;

/**
 * Remembers a minute of pictures: how long each one lasted and where our part of it went. Pure arithmetic, no allocation while
 * it listens, so that it does not make what it measures.
 */
export interface FrameMeter {
  /** This part of the picture being made took so long. */
  lap(part: FramePart, ms: number): void;
  /** A new picture begins, so many ms after the last one began. */
  frame(elapsedMs: number): void;
  gpu(ms: number): void;
  /** Everything since the last time, and start over. Null if there is not enough to say anything. */
  take(): Times | null;
  forget(): void;
}

/** A minute at 240 pictures a second. */
const ROOM = 14_400, GPU_ROOM = 1024;
/** Longer than that and nobody was looking: another tab, a computer that slept. */
const AWAY_MS = 5000;
/** Fewer than that say nothing about a machine. */
const ENOUGH = 30;
const round = (v: number, digits = 100): number => Math.round(v * digits) / digits;

export function createFrameMeter(): FrameMeter {
  const times = new Float32Array(ROOM), gpu = new Float32Array(GPU_ROOM), laps = new Float64Array(FRAME_PARTS.length), sums = new Float64Array(FRAME_PARTS.length), peaks = new Float64Array(FRAME_PARTS.length);
  let n = 0, g = 0, total = 0, longest = 0, hitchIn: Times['hitchIn'] = 'outside', hitchPart = 0;
  const forget = (): void => { n = g = total = longest = hitchPart = 0; hitchIn = 'outside'; laps.fill(0); sums.fill(0); peaks.fill(0); };
  return {
    lap(part, ms) { laps[FRAME_PARTS.indexOf(part)]! += ms; },
    frame(elapsed) {
      if (elapsed > 0 && elapsed < AWAY_MS && n < ROOM) {
        times[n++] = elapsed; total += elapsed;
        let most = 0;
        for (let i = 0; i < laps.length; i++) { sums[i]! += laps[i]!; peaks[i] = Math.max(peaks[i]!, laps[i]!); if (laps[i]! > laps[most]!) most = i; }
        // Of a long picture that was not mostly ours, somebody else is the reason.
        if (elapsed > longest) { longest = elapsed; hitchPart = laps[most]!; hitchIn = hitchPart > elapsed * 0.4 ? FRAME_PARTS[most]! : 'outside'; }
      }
      laps.fill(0);
    },
    gpu(ms) { gpu[g++ % GPU_ROOM] = ms; },
    take() {
      if (n < ENOUGH) { forget(); return null; }
      const sorted = times.subarray(0, n).sort(), slow = Math.max(1, Math.round(n / 100)), cards = gpu.subarray(0, Math.min(g, GPU_ROOM)).sort();
      let worst = 0;
      for (let i = n - slow; i < n; i++) worst += sorted[i]!;
      const out: Times = {
        seconds: round(total / 1000), frames: n, median: round(sorted[n >> 1]!), worst: round(worst / slow), longest: round(longest), hitchIn, hitchPart: round(hitchPart),
        own: Object.fromEntries(FRAME_PARTS.map((p, i) => [p, round(sums[i]! / n)])) as Times['own'],
        peak: Object.fromEntries(FRAME_PARTS.map((p, i) => [p, round(peaks[i]!)])) as Times['peak'],
        gpu: cards.length > 0 ? { median: round(cards[cards.length >> 1]!), longest: round(cards[cards.length - 1]!) } : null,
      };
      forget();
      return out;
    },
    forget,
  };
}

const EVERY_MS = 60_000;

/** What the rest of the game has to say about the place and the machine when the minute is over. */
export type FrameScene = Omit<FrameReport, keyof Times>;

/**
 * Tells our own server once a minute how it went (see server/http/frameLog.ts). Development only: `wanted` is what the server said.
 * Somebody who is not in the world, or not looking, has nothing to tell.
 */
export function reportFrames(meter: FrameMeter, scene: () => FrameScene | null, send: (r: FrameReport) => Promise<unknown>): () => void {
  const away = (): void => meter.forget();
  const timer = setInterval(() => {
    const times = meter.take(), where = scene();
    // A minute that is lost is lost.
    if (times && where) void send({ ...where, ...times }).catch(() => {});
  }, EVERY_MS);
  document.addEventListener('visibilitychange', away);
  return () => { clearInterval(timer); document.removeEventListener('visibilitychange', away); };
}

/** "Chrome 143", out of what the browser says about itself. */
export const browserName = (agent: string): string => /(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/.exec(agent.replace(/Chrome\/\d+(?=.*(Edg|OPR)\/)/, ''))?.slice(1, 3).join(' ').replace('Edg', 'Edge').replace('OPR', 'Opera').replace('Version', 'Safari') ?? 'unknown';
