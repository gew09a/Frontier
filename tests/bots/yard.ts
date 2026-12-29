/**
 * How quick this machine is today, in ms: the same small piece of work, the best of nine. Times of two runs are only to be compared through this. Has to
 * stand on its own, it is also sent into a page.
 */
export function yard(): number {
  let best = Infinity;
  for (let r = 0; r < 9; r++) {
    const t = performance.now(), m = new Map<number, number>(); let s = 0;
    for (let i = 0; i < 60_000; i++) { m.set(i % 977, i); s += Math.atan2(i, s + 1) * (m.get((i * 7) % 977) ?? 1); }
    best = Math.min(best, performance.now() - t + (s === 0.5 ? 1 : 0));
  }
  return best;
}
