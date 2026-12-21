/**
 * Who gets to be heard. Pure bookkeeping, no Web Audio, so the rules can be tested.
 *
 * Forty things can happen in one frame of a big fight, and thirty identical clanks are louder and
 * uglier than three. Two rules: repeats of one sound are thinned and spread by a few milliseconds,
 * and when every voice is taken the least important one gives way, never a more important one.
 */
export interface VoiceRequest { name: string; prio: number; /** Audible level after distance, 0..1. */ level: number; /** Seconds. */ now: number; dur: number }
export interface VoiceGrant { slot: number; /** Slot content that must be stopped first, if any. */ stole: boolean; /** Extra gain for this repeat. */ gain: number; /** Start this much later, in seconds. */ delay: number }

/** Sounds quieter than this are not worth a voice. */
const INAUDIBLE = 0.012;
/** Repeats inside this window count as one event. */
const CLUSTER_S = 0.045;
const MAX_CLUSTER = 4;
const MAX_SAME = 6;

interface Voice { name: string; prio: number; level: number; start: number; end: number }

export interface VoiceTable {
  request(r: VoiceRequest): VoiceGrant | null;
  release(slot: number): void;
  active(now: number): number;
  readonly size: number;
}

export function createVoiceTable(size: number): VoiceTable {
  const voices: (Voice | null)[] = new Array<Voice | null>(size).fill(null);

  /** Importance of something already playing: it fades as the sound runs out. */
  const worth = (v: Voice, now: number): number => {
    const left = Math.max(0, Math.min(1, (v.end - now) / Math.max(0.05, v.end - v.start)));
    return v.prio + v.level * 0.9 * (0.35 + 0.65 * left);
  };

  return {
    size,
    request(r) {
      if (r.level < INAUDIBLE && r.prio < 5) return null;
      let same = 0, cluster = 0, free = -1, weakest = -1, least = Infinity;
      for (let i = 0; i < size; i++) {
        const v = voices[i];
        if (!v || v.end <= r.now) { voices[i] = null; if (free < 0) free = i; continue; }
        if (v.name === r.name) { same++; if (r.now - v.start < CLUSTER_S) cluster++; }
        const w = worth(v, r.now);
        if (w < least) { least = w; weakest = i; }
      }
      if (cluster >= MAX_CLUSTER) return null;
      if (same >= MAX_SAME) return null;
      let slot = free, stole = false;
      if (slot < 0) {
        // Ties go to what is already playing: cutting a sound for its equal is only noise.
        if (weakest < 0 || least >= r.prio + r.level * 0.9) return null;
        slot = weakest; stole = true;
      }
      const delay = cluster * 0.011;
      voices[slot] = { name: r.name, prio: r.prio, level: r.level, start: r.now, end: r.now + delay + r.dur };
      return { slot, stole, gain: 1 / (1 + cluster * 0.65), delay };
    },
    release(slot) { voices[slot] = null; },
    active(now) { let n = 0; for (const v of voices) if (v && v.end > now) n++; return n; },
  };
}
