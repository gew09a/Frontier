import { describe, expect, it } from 'vitest';
import { createPace, paceAt, paceNotice, planPace, settlePace } from '@frontier/shared';

describe('pace', () => {
  it('switches on exactly the announced command, also when commands were skipped', () => {
    const p = createPace(6);
    planPace(p, 3, 100, 12);
    expect(p).toEqual({ spd: 6, next: [112, 3] });
    expect([111, 112, 113].map((q) => paceAt(p, q))).toEqual([6, 3, 3]);
    // A backlog was trimmed: command 112 never came.
    settlePace(p, 115);
    expect(p).toEqual({ spd: 3, next: null });
  });

  it('gives notice in proportion to the trip, within limits', () => {
    expect(paceNotice(0)).toBe(5);
    expect(paceNotice(60)).toBe(12);
    expect(paceNotice(100)).toBe(17);
    expect(paceNotice(5000)).toBe(18);
  });

  it('stops at once, whatever was announced', () => {
    const p = createPace(6);
    planPace(p, 3, 100, 12);
    planPace(p, 0, 103, 12);
    expect(p).toEqual({ spd: 0, next: null });
  });

  it('takes a change back while the client can still hear it in time', () => {
    const p = createPace(6);
    planPace(p, 3, 100, 12);
    planPace(p, 6, 103, 12);
    expect(p.next).toBeNull();
    planPace(p, 3, 106, 12);
    planPace(p, 2, 109, 12);
    expect(p.next).toEqual([118, 2]);
  });

  it('lets a change happen that the client has already run into, and announces the next one after it', () => {
    const p = createPace(6);
    planPace(p, 3, 100, 12);
    planPace(p, 6, 106, 12);
    expect(p.next).toEqual([112, 3]);
    planPace(p, 6, 112, 12);
    expect(p).toEqual({ spd: 3, next: [124, 6] });
  });
});
