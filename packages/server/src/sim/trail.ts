/** Ring buffer of where a player's recent movement commands put them, with arrival times. */
const SIZE = 48;

export interface Trail { t: Float64Array; x: Float64Array; z: Float64Array; n: number }

export function createTrail(): Trail {
  return { t: new Float64Array(SIZE), x: new Float64Array(SIZE), z: new Float64Array(SIZE), n: 0 };
}

export function recordTrail(trail: Trail, t: number, x: number, z: number): void {
  const i = trail.n++ % SIZE;
  trail.t[i] = t;
  trail.x[i] = x;
  trail.z[i] = z;
}

/** Does `test` hold for every position whose command arrived at or after `since`? True if there are none. */
export function everySince(trail: Trail, since: number, test: (x: number, z: number) => boolean): boolean {
  for (let k = trail.n - 1; k >= Math.max(0, trail.n - SIZE); k--) {
    const i = k % SIZE;
    if (trail.t[i]! < since) return true;
    if (!test(trail.x[i]!, trail.z[i]!)) return false;
  }
  return true;
}
