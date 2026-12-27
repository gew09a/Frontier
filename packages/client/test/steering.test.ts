import { describe, expect, it } from 'vitest';
import { desiredFacing, moveDirection, turnToward, type FacingInput } from '../src/input/steering.ts';
import { belongsToControl } from '../src/input/focus.ts';
import { createBindings } from '../src/input/bindings.ts';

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

describe('keyboard focus', () => {
  const input = (type: string) => ({ tagName: 'INPUT', type });
  it('gives text fields every key', () => {
    for (const t of [input('text'), input('password'), { tagName: 'INPUT' }, { tagName: 'TEXTAREA' }, { tagName: 'DIV', isContentEditable: true }]) expect(belongsToControl(t, 'KeyW')).toBe(true);
  });
  it('lets the character walk while a slider or checkbox has the focus', () => {
    expect(belongsToControl(input('range'), 'KeyW')).toBe(false);
    expect(belongsToControl(input('range'), 'ArrowLeft')).toBe(true);
    expect(belongsToControl(input('checkbox'), 'KeyS')).toBe(false);
    expect(belongsToControl(input('checkbox'), 'Space')).toBe(true);
    expect(belongsToControl({ tagName: 'BUTTON' }, 'Digit1')).toBe(false);
    expect(belongsToControl(null, 'KeyW')).toBe(false);
  });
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
    // Two hands, one walk; with Shift the arrows look around.
    for (const [arrow, letter] of [['ArrowUp', 'KeyW'], ['ArrowLeft', 'KeyA'], ['ArrowDown', 'KeyS'], ['ArrowRight', 'KeyD']] as const) expect(b.lookup(arrow, false, false, false)).toBe(b.lookup(letter, false, false, false));
    expect(b.lookup('ArrowLeft', true, false, false)).toBe('turnLeft');
    // Two rows of twelve: the bare keys, and the same with Shift. With Alt: on oneself.
    expect([b.lookup('Digit4', false, false, false), b.lookup('Digit4', true, false, false), b.lookup('Digit4', false, false, true)]).toEqual(['slot4', 'slot16', 'self4']);
    expect([b.lookup('Digit4', true, false, true), b.lookup('Equal', true, false, true)]).toEqual(['self16', 'self24']);
    expect([b.lookup('Digit0', false, false, false), b.lookup('Minus', false, false, false), b.lookup('Equal', false, false, false), b.lookup('Equal', true, false, false)]).toEqual(['slot10', 'slot11', 'slot12', 'slot24']);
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
  it('takes over what somebody had changed before there were two bars, and nothing else', () => {
    const s = store();
    // As it was written then: everything, whether changed or not.
    s.setItem('frontier.bindings', JSON.stringify({ slot1: ['Digit1'], slot4: ['KeyR'], slot5: ['Digit5'], self4: ['Shift+Digit4'], potion: ['KeyG'], food: ['Digit8'], jump: ['Space'], nonsense: ['KeyZ'], forward: 7 }));
    const b = createBindings(s);
    expect([b.lookup('KeyR', false, false, false), b.lookup('Digit1', false, false, false), b.lookup('Digit4', true, false, false)]).toEqual(['slot4', 'slot1', 'slot16']);
    // Draughts used to be a key of their own. They lie on the seventh place now, and so does the key.
    expect([b.lookup('KeyG', false, false, false), b.lookup('Digit8', false, false, false), b.lookup('Digit4', false, false, false), b.lookup('KeyW', false, false, false)]).toEqual(['slot7', 'slot8', null, 'forward']);
    s.setItem('frontier.bindings', '{broken');
    expect(createBindings(s).lookup('Digit1', false, false, false)).toBe('slot1');
  });
});
