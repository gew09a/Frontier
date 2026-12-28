import type { PredictedCast } from '../contracts.ts';

export interface ChannelEnv {
  now(): number;
  /** Same meaning as in CastEnv. */
  movingFor(): number;
  /** Nothing else keeps my hands busy. */
  free(): boolean;
  alive(): boolean;
  /** Tell the server. */
  use(id: number): void;
  /** Moved too long after the key press for it to count. */
  refuse(): void;
}

/** F pressed a moment before the feet have stopped still counts, as it does for spells. */
const STILL_GRACE_MS = 350;
/** The server has not said a word: whatever we thought we were doing, it does not agree. */
const CONFIRM_MS = 1200;

/**
 * Using things that take a moment (lifting a crate). Not an ability: the server starts it when we
 * interact and we never request it by name. The bar starts with the key press all the same.
 */
export class WorldChannel {
  cast: PredictedCast | null = null;
  private wanted: { id: number; abil: string; ms: number; until: number; use: () => void } | null = null;
  private readonly env: ChannelEnv;

  constructor(env: ChannelEnv) { this.env = env; }

  /** While this lies ahead, abilities have to wait or queue, exactly as behind a spell. */
  get busyUntil(): number { return this.cast?.end ?? 0; }

  /** `use`: how it is told to the server, where that is not simply using the thing. */
  press(id: number, abil: string, ms: number, use = (): void => this.env.use(id)): void {
    if (this.cast || !this.env.alive() || !this.env.free()) return;
    this.wanted = { id, abil, ms, until: this.env.now() + STILL_GRACE_MS, use };
    this.update();
  }

  update(): void {
    const now = this.env.now(), c = this.cast, w = this.wanted;
    if (c && (now >= c.end || this.env.movingFor() > 0 || !this.env.alive() || (!c.confirmed && now - c.start > CONFIRM_MS))) this.cast = null;
    if (!w) return;
    if (this.env.movingFor() === 0) {
      this.wanted = null;
      this.cast = { abil: w.abil, start: now, end: now + w.ms, confirmed: false };
      w.use();
    } else if (now >= w.until) {
      this.wanted = null;
      this.env.refuse();
    }
  }

  onCastStart(abil: string, start: number, end: number): void {
    if (this.cast?.abil === abil) {
      this.cast.confirmed = true;
      // It takes as long as there are hands for it, and there are more or fewer of them now.
      if (Math.abs(end - start - (this.cast.end - this.cast.start)) > 500) this.cast = { abil, start, end, confirmed: true };
    }
    // Not something we asked for in this session (a reconnect, a script): show it as it is.
    else if (this.env.now() < end) this.cast = { abil, start, end, confirmed: true };
  }

  onCastStop(abil: string): void { if (this.cast?.abil === abil) this.cast = null; }

  /** Returns true if there was something to stop. */
  stop(): boolean {
    const had = this.cast !== null || this.wanted !== null;
    this.cast = this.wanted = null;
    return had;
  }
}
