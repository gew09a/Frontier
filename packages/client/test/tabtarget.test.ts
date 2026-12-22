import { describe, expect, it } from 'vitest';
import { bestTarget, createTabCycle, tabScore, type TabCandidate } from '../src/input/tabTarget.ts';

/** Player at the origin, camera looking along +z. */
const view = { x: 0, z: 0, cameraYaw: 0 };
const at = (id: number, x: number, z: number, engagedWithMe = false): TabCandidate => ({ id, x, z, engagedWithMe });

describe('Tab targeting', () => {
  it('goes near to far, preferring the centre of the view', () => {
    const pack = [at(1, 0, 20), at(2, 0, 6), at(3, 9, 9), at(4, 1, 11)];
    const tabs = createTabCycle();
    const order: (number | null)[] = [];
    let cur: number | null = null;
    for (let i = 0; i < 4; i++) order.push((cur = tabs.next(view, pack, cur, i * 100)));
    expect(order).toEqual([2, 4, 1, 3]);
  });

  it('visits everyone once before repeating, even while they move', () => {
    const pack = [at(1, 0, 5), at(2, 1, 6), at(3, -1, 7), at(4, 2, 8)];
    const tabs = createTabCycle();
    const seen = new Set<number>();
    let cur: number | null = null;
    for (let i = 0; i < 4; i++) {
      for (const c of pack) { c.x += (i % 2 ? 1 : -1) * 0.8; c.z += 0.4; }
      cur = tabs.next(view, pack, cur, i * 100);
      expect(seen.has(cur!)).toBe(false);
      seen.add(cur!);
    }
    const again = tabs.next(view, pack, cur, 500);
    expect(seen.has(again!)).toBe(true);
    expect(again).not.toBe(cur);
  });

  it('Shift+Tab walks back the way we came', () => {
    const pack = [at(1, 0, 5), at(2, 0, 8), at(3, 0, 12)];
    const tabs = createTabCycle();
    let cur = tabs.next(view, pack, null, 0);
    cur = tabs.next(view, pack, cur, 100);
    cur = tabs.next(view, pack, cur, 200);
    expect(cur).toBe(3);
    cur = tabs.previous(view, pack, cur, 300);
    expect(cur).toBe(2);
    cur = tabs.previous(view, pack, cur, 400);
    expect(cur).toBe(1);
  });

  it('ignores what is out of view or range, except an attacker at our back', () => {
    expect(tabScore(view, at(1, 0, -5))).toBeNull();
    expect(tabScore(view, at(1, 0, 60))).toBeNull();
    expect(tabScore(view, at(1, 0, -5, true))).not.toBeNull();
    expect(tabScore(view, at(1, 0, -12, true))).toBeNull();
    const tabs = createTabCycle();
    expect(tabs.next(view, [at(1, 0, -5, true), at(2, 0, 30)], null, 0)).toBe(2);
    expect(tabs.next(view, [at(1, 0, -5)], null, 100)).toBeNull();
  });

  it('does not let a world boss steal Tab from what is hitting me', () => {
    const boss: TabCandidate = { id: 9, x: 0, z: 4, engagedWithMe: true, boss: true, radius: 1.8 };
    const tabs = createTabCycle();
    // Two on me, one of them off to the side; one that minds its own business; and the boss right in front.
    const pack = [boss, at(1, 5, 4, true), at(2, -1, 7, true), at(3, 1, 12)];
    let cur: number | null = null;
    const order: (number | null)[] = [];
    for (let i = 0; i < 4; i++) order.push((cur = tabs.next(view, pack, cur, i * 100)));
    expect(order.slice(0, 2).sort()).toEqual([1, 2]);
    expect(order.slice(2)).toEqual([3, 9]);
    expect(bestTarget(view, pack)).not.toBe(9);
    // With nobody at my throat it is simply the nearest thing in view.
    expect(bestTarget(view, [boss, at(3, 1, 12)])).toBe(9);
  });

  it('starts over after a pause', () => {
    const pack = [at(1, 0, 5), at(2, 0, 8), at(3, 0, 12)];
    const tabs = createTabCycle();
    const a = tabs.next(view, pack, null, 0);
    const b = tabs.next(view, pack, a, 100);
    expect(b).toBe(2);
    expect(tabs.next(view, pack, b, 60_000)).toBe(1);
  });

  it('keeps the only enemy selected', () => {
    const tabs = createTabCycle();
    expect(tabs.next(view, [at(1, 0, 5)], 1, 0)).toBe(1);
  });
});
