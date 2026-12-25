import { describe, expect, it } from 'vitest';
import { COLUMNS, comeAndGo, smoking } from '../src/render/env/continent/war/skyline.ts';

/** Twelve holds round the downs: from the Sheepwalks one saw the smoke of eleven at once. */
const holds = () => Array.from({ length: 12 }, (_, i) => ({ id: i, x: Math.sin(i * 0.9) * (300 + i * 120), z: Math.cos(i * 0.9) * (300 + i * 120), shown: 0 }));
const seen = (l: readonly { shown: number }[]): number => l.filter((p) => p.shown > 0).length;

describe('the smoke on the horizon', () => {
  it('is that of the five nearest, and never of more, wherever one walks', () => {
    const l = holds(); for (const p of smoking(l, 0, 0)) p.shown = 1;
    expect(l.filter((p) => p.shown > 0).map((p) => p.id)).toEqual([0, 1, 2, 3, 4]);
    let most = 0, changed = 0; for (let t = 0; t < 4000; t++) { const x = t * 0.7 - 1400, z = Math.sin(t / 300) * 900, want = smoking(l, x, z); if (comeAndGo(l, want, 0.1)) changed++; most = Math.max(most, seen(l)); expect(want.size).toBe(COLUMNS); }
    expect(most).toBe(COLUMNS); expect(changed).toBeGreaterThan(200);
    // Standing still, after a while it is exactly the five nearest that smoke.
    const x = 1400, z = 700; for (let t = 0; t < 300; t++) comeAndGo(l, smoking(l, x, z), 0.1);
    const near = l.slice().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); expect(seen(l)).toBe(COLUMNS); expect(near[0]!.shown).toBe(1); expect(near.slice(7).every((p) => p.shown === 0)).toBe(true);
  });
  it('does not flicker for somebody who stands between two', () => {
    const l = [{ x: -500, z: 0, shown: 0 }, { x: 500, z: 0, shown: 0 }]; let swaps = 0, was = -1;
    for (let t = 0; t < 600; t++) { comeAndGo(l, smoking(l, Math.sin(t) * 12, 0, 1), 0.1, 1); const now = l[0]!.shown > 0 ? 0 : l[1]!.shown > 0 ? 1 : -1; if (now !== was) swaps++; was = now; expect(seen(l)).toBeLessThanOrEqual(1); }
    expect(swaps).toBeLessThanOrEqual(1);
  });
});
