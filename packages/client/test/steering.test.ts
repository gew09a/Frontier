import { describe, expect, it } from 'vitest';
import { desiredFacing, moveDirection, turnToward, type FacingInput } from '../src/input/steering.ts';
import { createBindings } from '../src/input/bindings.ts';
import { createEventTimeline, isImmediate } from '../src/game/EventTimeline.ts';

describe('steering', () => {
  const v = { x: 0, z: 0 };
  it('is camera-relative with the shared yaw convention', () => {
    // Looking north (-z): W goes north, D goes east (+x).
    moveDirection(1, 0, Math.PI, v);
    expect(v.x).toBeCloseTo(0); expect(v.z).toBeCloseTo(-1);
    moveDirection(0, 1, Math.PI, v);
    expect(v.x).toBeCloseTo(1); expect(v.z).toBeCloseTo(0);
  });
  it('does not reward diagonals and is exactly zero without input', () => {
    moveDirection(1, 1, 0.7, v);
    expect(Math.hypot(v.x, v.z)).toBeCloseTo(1);
    moveDirection(0, 0, 0.7, v);
    expect(v).toEqual({ x: 0, z: 0 });
  });
  it('turns at a limited rate the short way and lands exactly', () => {
    expect(turnToward(3, -3, 0.1)).toBeCloseTo(3.1);
    expect(turnToward(0, 0.05, 0.1)).toBe(0.05);
  });

  const base: FacingInput = { current: 1, cameraYaw: 2, mouselook: false, moveX: 0, moveZ: 0, targetYaw: -1, engaged: false, inCombat: false, dashing: false };
  it.each([
    ['idle keeps its heading', {}, 1],
    ['moving faces the movement', { moveX: 1 }, Math.PI / 2],
    ['mouselook faces the camera', { mouselook: true, moveX: 1, engaged: true }, 2],
    ['fighting on the spot faces the target', { inCombat: true }, -1],
    ['running in combat still faces the movement', { inCombat: true, moveX: 1 }, Math.PI / 2],
    ['attacking on the run faces the victim', { engaged: true, moveX: 1 }, -1],
    ['a dash keeps its heading', { dashing: true, mouselook: true }, 1],
  ])('%s', (_name, patch, want) => { expect(desiredFacing({ ...base, ...patch })).toBeCloseTo(want); });
});

describe('bindings', () => {
  const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; };
  it('prefers exact chords and falls back to the bare key', () => {
    const b = createBindings(null);
    expect(b.lookup('Tab', false, false, false)).toBe('targetNext');
    expect(b.lookup('Tab', true, false, false)).toBe('targetPrev');
    expect(b.lookup('KeyW', true, false, false)).toBe('forward');
    expect(b.lookup('KeyW', false, true, false)).toBeNull();
    expect(b.lookup('KeyE', false, false, false)).toBe('strafeRight');
  });
  it('rebinds, takes the key from its old owner and remembers', () => {
    const s = store();
    const b = createBindings(s);
    expect(b.rebind('jump', 'KeyT')).toBe('toggleAuto');
    const again = createBindings(s);
    expect(again.lookup('KeyT', false, false, false)).toBe('jump');
    expect(again.lookup('Space', false, false, false)).toBeNull();
    again.reset();
    expect(createBindings(s).lookup('Space', false, false, false)).toBe('jump');
  });
});

describe('event timeline policy', () => {
  it('shows what involves me at once and lets the rest wait for its bodies', () => {
    const dmg = (src: number, dst: number) => ({ e: 'dmg', src, dst, abil: null, amt: 1, crit: false, school: 'physical', kind: 'auto' }) as const;
    expect(isImmediate(dmg(1, 9), 1)).toBe(true);
    expect(isImmediate(dmg(9, 1), 1)).toBe(true);
    expect(isImmediate(dmg(8, 9), 1)).toBe(false);
    expect(isImmediate({ e: 'castStop', src: 9, abil: 'x', reason: 'interrupted', by: 1 }, 1)).toBe(true);
    expect(isImmediate({ e: 'castStop', src: 9, abil: 'x', reason: 'interrupted', by: 8 }, 1)).toBe(false);
    expect(isImmediate({ e: 'teleStop', id: 4 }, 1)).toBe(true);
  });

  it('releases in order when the playhead arrives, and forgets what a sleeping tab missed', () => {
    const seen: number[] = [];
    const t = createEventTimeline((e) => { if (e.e === 'evade') seen.push(e.id); });
    t.push({ e: 'evade', id: 1 }, 100, 99);
    t.push({ e: 'evade', id: 2 }, 150, 99);
    t.push({ e: 'evade', id: 3 }, 9000, 99);
    t.release(99); expect(seen).toEqual([]);
    t.release(120); expect(seen).toEqual([1]);
    t.release(8000); expect(seen).toEqual([1]);
    t.release(9001); expect(seen).toEqual([1, 3]);
    expect(t.pending).toBe(0);
  });
});
