import type { ZoneId } from '@frontier/shared';

/**
 * Somebody walks towards the door of a dungeon: then it is built behind that door while he is on his way, a little for each picture, and he goes in without
 * waiting. If he only came past, it is given back. Whether there is time for it is asked for every picture anew; how it is done stands in worldLoader.ts.
 */
export const NEAR_M = 120, GONE_M = 250, GONE_MS = 60_000;
/** A picture that takes longer than this was not in time: fifty a second, with a little air. */
const IN_TIME_MS = 22;
const LOOK_MS = 400;

export interface Door { readonly id: ZoneId; readonly x: number; readonly z: number }
export interface Walker { /** Null: he is not out in the country. */ at: { x: number; z: number } | null; flying: boolean; fighting: boolean; /** How long pictures take at the moment, and how long the last one did. */ frameMs: number; lastMs: number }
export interface DoorAhead { update(now: number, w: Walker): void; /** Is there time for it right now? */ readonly spare: boolean }

export function createDoorAhead(d: { loader: { ahead(zone: ZoneId): void; forget(zone: ZoneId): void }; doors: readonly Door[]; able: boolean }): DoorAhead {
  /** What has been begun, and when he was last anywhere near it. */
  const begun = new Map<ZoneId, number>(); let looked = -Infinity, spare = false;
  return {
    get spare() { return spare; },
    update(now, w) {
      if (!d.able) return;
      spare = w.at !== null && !w.fighting && w.frameMs <= IN_TIME_MS && w.lastMs <= IN_TIME_MS * 1.5;
      if (now - looked < LOOK_MS) return; looked = now;
      for (const q of d.doors) {
        // Inside, or on the way there under a cover, nothing is far away.
        const far = w.at ? Math.hypot(q.x - w.at.x, q.z - w.at.z) : 0, at = begun.get(q.id);
        if (far <= GONE_M) { if (at !== undefined) begun.set(q.id, now); else if (w.at && far <= NEAR_M && !w.flying) { begun.set(q.id, now); d.loader.ahead(q.id); } }
        else if (at !== undefined && now - at >= GONE_MS) { begun.delete(q.id); d.loader.forget(q.id); }
      }
    },
  };
}
/** Not on a machine that was never made for this, and not where graphics and game share a small memory: two places at once are too much for it. */
export const canBuildAhead = (m: { plain: boolean; sharesMemory: boolean; memoryGb?: number }): boolean => !m.plain && !(m.sharesMemory && (m.memoryGb ?? 8) <= 4);
