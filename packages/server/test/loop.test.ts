import { performance } from 'node:perf_hooks';
import { describe, expect, it } from 'vitest';
import { createLoop } from '../src/sim/loop.ts';

const block = (ms: number): void => { const end = performance.now() + ms; while (performance.now() < end); };
const sleep = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });

describe('the loop after a pause', () => {
  it('serves the sockets between the ticks it catches up on, and gives up on what is too far behind', async () => {
    const order: string[] = [], at: number[] = [];
    let armed = true;
    const loop = createLoop((now) => {
      at.push(now);
      order.push('tick');
      // What the sockets have to say waits behind the tick, like anything else that is ready.
      setImmediate(() => { order.push('io'); });
      if (at.length === 3 && armed) { armed = false; order.push('pause'); block(420); }
    }, (err) => { throw err; });
    loop.start();
    await sleep(1200);
    loop.stop();
    const after = order.slice(order.indexOf('pause') + 1, order.indexOf('pause') + 9);
    expect(after.join(' ')).not.toMatch(/tick tick/);
    // Four late ones, then the rest is left out, and the grid stays where it was.
    expect(loop.skipped).toBeGreaterThanOrEqual(3);
    expect(loop.skipped).toBeLessThanOrEqual(6);
    for (const [i, t] of at.entries()) if (i > 0) expect(Math.abs((t - at[0]!) / 50 - Math.round((t - at[0]!) / 50))).toBeLessThan(1e-6);
    const last = at.at(-1)! - at[0]!;
    expect(at.length + loop.skipped).toBe(Math.round(last / 50) + 1);
  });
});
