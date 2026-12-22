import type { DmStatus } from '@frontier/shared/admin';

/**
 * Asks for a proposal every so many game days, and for nothing else: what it makes waits for a
 * person like any other. It keeps no notes of its own. The next one is due that long after the
 * last proposal in the database, whoever asked for it, so a restart neither skips nor repeats one.
 */
export interface ScheduleOptions {
  /** 0: off. */
  everyDays: number;
  /** The game clock now, and its pace. */
  clock(): { day: number; dayMs: number };
  /** On the game clock; null: there has never been one. */
  lastDay(): Promise<number | null>;
  /** Real time that has to pass between two of them, however fast the game clock runs. */
  atLeastMs(): number;
  /** False: something is under way, or it did not work. */
  run(): Promise<boolean>;
  /** Test hooks. */
  lookEveryMs?: number;
  retryMs?: number;
}
export interface Schedule { status(): Promise<DmStatus['schedule']>; stop(): void }

const LOOK_EVERY_MS = 2000, RETRY_MS = 60_000, RETRY_MAX_MS = 3_600_000;

export function createSchedule(o: ScheduleOptions): Schedule {
  const enabled = o.everyDays > 0, retryMs = o.retryMs ?? RETRY_MS;
  let looking = false, failures = 0, notBefore = 0;
  const due = async (): Promise<number> => ((await o.lastDay()) ?? 0) + o.everyDays;

  const look = async (): Promise<void> => {
    if (looking || Date.now() < notBefore) return;
    looking = true;
    try {
      if (o.clock().day < await due()) return;
      const started = Date.now();
      if (await o.run()) { failures = 0; notBefore = started + o.atLeastMs(); }
      else notBefore = Date.now() + Math.min(RETRY_MAX_MS, retryMs * 2 ** failures++);
    } catch {
      // Without a database there is nothing to do and nothing to say: the server reports that itself.
    } finally { looking = false; }
  };
  const timer = enabled ? setInterval(() => void look(), o.lookEveryMs ?? LOOK_EVERY_MS).unref() : undefined;

  return {
    async status() {
      if (!enabled) return { enabled, everyDays: 0, nextAtDay: null, nextAt: null };
      const nextAtDay = await due(), { day, dayMs } = o.clock();
      const at = new Date(Math.max(Date.now(), notBefore, Date.now() + (nextAtDay - day) * dayMs));
      return { enabled, everyDays: o.everyDays, nextAtDay, nextAt: Number.isNaN(at.getTime()) ? null : at.toISOString() };
    },
    stop() { clearInterval(timer); },
  };
}
