/**
 * The first seconds of somebody new beyond the portal: he sees what he has come out of, and then the camera comes round behind him to where he is
 * going. Whatever he touches ends it at once. Only for somebody who has done nothing yet, and once for each page.
 */
const HOLD_MS = 2600, TURN_MS = 2600, UP = -0.16;
export interface FirstLook {
  /** From where he stands to what he is to see. Asked once, in the first picture. */
  begin(towards: number): void;
  /** Once for each picture. By the clock, not by pictures: a slow machine shall not keep him there. `touched`: he walks, turns or looks by himself. */
  update(now: number, touched: boolean): void;
  readonly on: boolean;
}
export function createFirstLook(orbit: { yaw: number; pitch: number }): FirstLook {
  let ms = -1, last = 0, from = 0, home = 0, level = 0;
  return {
    get on() { return ms >= 0; },
    begin(towards) {
      home = orbit.yaw; level = orbit.pitch;
      // The shorter way round.
      from = home + Math.atan2(Math.sin(towards - home), Math.cos(towards - home));
      ms = 0; last = -1; orbit.yaw = from; orbit.pitch = UP;
    },
    update(now, touched) {
      if (ms < 0) return;
      ms += last < 0 ? 0 : now - last; last = now;
      if (touched || ms >= HOLD_MS + TURN_MS) { ms = -1; orbit.yaw = home; orbit.pitch = level; return; }
      const t = Math.max(0, (ms - HOLD_MS) / TURN_MS), k = t * t * (3 - 2 * t);
      orbit.yaw = from + (home - from) * k; orbit.pitch = UP + (level - UP) * k;
    },
  };
}
