import { describe, expect, it } from 'vitest';
import { SANDBOX } from '@frontier/shared';
import { createCore } from '../src/game/core.ts';

const block = (ms: number) => { const t = performance.now(); while (performance.now() - t < ms) { /* a long task */ } };

describe('a stalled page', () => {
  /** Chrome stamps the first frame after a long task with a moment from the middle of it. */
  it('counts as one long pause even when the frame after it carries an old time stamp', () => {
    const core = createCore({
      url: '', zone: SANDBOX, camera: { yaw: 0 }, input: { forward: 0, right: 0, mouselook: false, turn: 0, freeLook: false, consumeTaps() {} },
      onWorld() {}, onRemove() {}, onStatus() {}, onRefused() {}, onRetime() {},
    });
    const start = performance.now();
    core.frame(start);
    block(400);
    // Believed as stamped, this frame would be 16 ms long and the next one 400.
    expect(core.frame(start + 16).elapsed).toBeGreaterThan(340);
    expect(core.frame(performance.now()).elapsed).toBeLessThan(60);
  });
});
