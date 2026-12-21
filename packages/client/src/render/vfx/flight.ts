/**
 * Projectile timing, kept free of rendering so it can be tested. A shot never has a speed of its
 * own: it has an appointment. Each frame it covers the same share of the remaining distance as of
 * the remaining time, so it arrives exactly at `hitAt` whatever the target does, and when the
 * server confirms a slightly different time only the speed changes, never the position.
 */
export interface Vec { x: number; y: number; z: number }

/** Move `p` toward `target`. `now` and `hitAt` are server-clock ms; `dtMs` is the time since the last call. Returns true on arrival. */
export function stepFlight(p: Vec, target: Vec, now: number, dtMs: number, hitAt: number): boolean {
  if (now >= hitAt) { p.x = target.x; p.y = target.y; p.z = target.z; return true; }
  const left = hitAt - now + dtMs;
  const k = left <= 0 ? 1 : Math.min(1, dtMs / left);
  p.x += (target.x - p.x) * k; p.y += (target.y - p.y) * k; p.z += (target.z - p.z) * k;
  return false;
}

/** 0 at launch, 1 on arrival. Drives the lob height, so it has to survive a moving `hitAt` too. */
export function flightProgress(now: number, start: number, hitAt: number): number {
  return hitAt <= start ? 1 : Math.min(1, Math.max(0, (now - start) / (hitAt - start)));
}

/** Parabolic height above the straight line. */
export const lob = (u: number, height: number): number => 4 * height * u * (1 - u);
