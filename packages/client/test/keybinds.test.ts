import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACTION_IDS, ALL_ACTIONS, createBindings, isHud, isMate, keepsTopRow, MOST_KEYS, printedKey, type BoundId, type Bindings } from '../src/input/bindings.ts';
import { caughtKey } from '../src/input/capture.ts';
import { createInput, notches } from '../src/input/Input.ts';
import { keyLabel } from '../src/ui/logic/format.ts';

const store = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; };
const bare = (b: Bindings, code: string) => b.lookup(code, false, false, false);
const ctrl = (b: Bindings, code: string) => b.lookup(code, false, true, false);
const press = (code: string, mods: Partial<Record<'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey', boolean>> = {}) => ({ code, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...mods });

describe('the standard keys', () => {
  it('never give one key to two things, game or HUD', () => {
    const all = ACTION_IDS.flatMap((a) => [...ALL_ACTIONS[a].keys]);
    expect(new Set(all).size).toBe(all.length);
    for (const a of ACTION_IDS) expect(ALL_ACTIONS[a].keys.length, a).toBeLessThanOrEqual(MOST_KEYS);
  });
  it('leave the wheel to the camera, whatever is held down', () => {
    const b = createBindings(null);
    expect([bare(b, 'WheelUp'), ctrl(b, 'WheelUp'), b.lookup('WheelDown', true, false, false)]).toEqual(['zoomIn', 'zoomIn', 'zoomOut']);
  });
});

describe('a machine that keeps the top row for itself', () => {
  const CHROMEBOOK = 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36', WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36';
  const FRAMES: readonly BoundId[] = ['targetSelf', 'party2', 'party3', 'party4', 'party5'];
  it('is a Chromebook or a Mac, and no other', () => {
    expect([keepsTopRow({ userAgent: CHROMEBOOK }), keepsTopRow({ userAgent: '', userAgentData: { platform: 'Chrome OS' } }), keepsTopRow({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' }), keepsTopRow({ userAgent: WINDOWS }), keepsTopRow({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64)' })]).toEqual([true, true, true, false, false]);
  });
  it('shows none of its keys on the frame of anybody, for there F1 is the way back out of the game; both keys work everywhere', () => {
    const b = createBindings(null);
    expect(FRAMES.map((a) => printedKey(b.keysFor(a), true))).toEqual(['KeyZ', 'KeyV', 'BracketLeft', 'BracketRight', 'Backslash']);
    expect(FRAMES.map((a) => printedKey(b.keysFor(a), false))).toEqual(['F1', 'F2', 'F3', 'F4', 'F5']);
    for (const a of FRAMES) for (const k of b.keysFor(a)) expect(bare(b, k)).toBe(a);
  });
  it('shows what somebody has chosen, and the top row only if there is nothing else', () => {
    const b = createBindings(null);
    b.rebind('party2', 'Ctrl+F2', 0); expect(printedKey(b.keysFor('party2'), true)).toBe('KeyV');
    b.unbind('party2', 1); expect(printedKey(b.keysFor('party2'), true)).toBe('Ctrl+F2');
    expect(printedKey([], true)).toBeUndefined();
  });
  it('leaves Z to whoever has given it to something else before', () => {
    const s = store(); s.setItem('frontier.bindings.2', JSON.stringify({ jump: ['Space', 'KeyZ'] })); const b = createBindings(s);
    expect([bare(b, 'KeyZ'), b.keysFor('targetSelf')]).toEqual(['jump', ['F1']]);
  });
});

describe('somebody with a bar on Ctrl and the wheel for jumping', () => {
  const his = (s = store()) => { const b = createBindings(s); b.setRow('second', 'Ctrl+'); return { b, s, was: b.rebind('jump', 'WheelUp', 1) }; };
  it('has the second bar on Ctrl, and Shift is free', () => {
    const { b } = his();
    expect([ctrl(b, 'Digit1'), ctrl(b, 'Digit0'), ctrl(b, 'Equal')]).toEqual(['slot13', 'slot22', 'slot24']);
    // Shift with a number is just the number again.
    expect(b.lookup('Digit1', true, false, false)).toBe('slot1');
    expect([b.rowMod('second'), b.rowMod('self')]).toEqual(['Ctrl+', 'Alt+']);
  });
  it('jumps with either, also with Ctrl held, and still gets the camera closer', () => {
    const { b, was } = his();
    expect(was).toBe('zoomIn');
    expect([bare(b, 'WheelUp'), ctrl(b, 'WheelUp'), bare(b, 'Space'), bare(b, 'PageUp'), bare(b, 'WheelDown')]).toEqual(['jump', 'jump', 'jump', 'zoomIn', 'zoomOut']);
  });
  it('keeps running with Ctrl held, but opens no windows by it', () => {
    const { b } = his();
    expect([ctrl(b, 'KeyA'), ctrl(b, 'Space'), ctrl(b, 'KeyC'), ctrl(b, 'KeyT'), b.lookup('KeyA', false, false, true)]).toEqual(['strafeLeft', 'jump', null, null, null]);
    expect([b.usesCtrl, createBindings(null).usesCtrl, ctrl(createBindings(null), 'KeyA')]).toEqual([true, false, null]);
  });
  it('finds it all again after loading the page', () => {
    const { s } = his(), b = createBindings(s);
    expect([ctrl(b, 'Digit5'), bare(b, 'WheelUp'), bare(b, 'Space'), bare(b, 'PageUp')]).toEqual(['slot17', 'jump', 'jump', 'zoomIn']);
    // Only what differs is written down: a key the game gets later must not look like one that was given away.
    expect(Object.keys(JSON.parse(s.m.get('frontier.bindings.2')!) as object).sort()).toEqual([...Array.from({ length: 12 }, (_, i) => `slot${i + 13}`), 'jump', 'zoomIn'].sort());
  });
});

describe('changing keys', () => {
  it('takes, adds, replaces and gives up', () => {
    const b = createBindings(null);
    expect(b.rebind('talents', 'KeyH')).toBe('ride');
    expect(b.keysFor('ride')).toEqual([]);
    b.rebind('strafeLeft', 'KeyA', 2);
    expect(b.keysFor('strafeLeft')).toEqual(['ArrowLeft', 'KeyA']);
    b.rebind('jump', 'KeyV', 7);
    expect(b.keysFor('jump')).toEqual(['Space', 'KeyV']);
    b.unbind('jump', 0);
    expect([b.keysFor('jump'), bare(b, 'Space')]).toEqual([['KeyV'], null]);
  });
  it('lets two rows change places, and spares a second key', () => {
    const b = createBindings(null);
    b.rebind('slot13', 'KeyV', 1);
    b.setRow('second', 'Alt+');
    expect([b.rowMod('second'), b.rowMod('self'), b.keysFor('slot13')]).toEqual(['Alt+', 'Shift+', ['Alt+Digit1', 'KeyV']]);
    b.rebind('slot14', 'KeyZ');
    expect(b.rowMod('second')).toBeNull();
    b.setRow('second', 'Ctrl+');
    expect([b.rowMod('second'), b.keysFor('slot14')]).toEqual(['Ctrl+', ['Ctrl+Digit2', 'KeyZ']]);
    const all = ACTION_IDS.flatMap((a) => [...b.keysFor(a)]);
    expect(new Set(all).size).toBe(all.length);
  });
  it('tells whoever prints keys, until they have had enough', () => {
    const b = createBindings(null);
    let n = 0;
    const off = b.onChange(() => { n++; });
    b.rebind('jump', 'KeyV'); b.reset(); off(); b.rebind('jump', 'KeyV');
    expect(n).toBe(2);
  });
  it('knows which are the HUD\'s', () => { expect([isHud('bag'), isHud('jump')]).toEqual([true, false]); });
});

describe('catching a key', () => {
  it('waits for the rest of a chord', () => {
    expect(caughtKey(press('ControlLeft', { ctrlKey: true }))).toBeNull();
    expect(caughtKey(press('Digit1', { ctrlKey: true }))).toEqual({ chord: 'Ctrl+Digit1' });
    expect(caughtKey(press('KeyX', { shiftKey: true, altKey: true }))).toEqual({ chord: 'Alt+Shift+KeyX' });
  });
  it('says no to what the browser or the computer keeps', () => {
    for (const p of [press('KeyW', { ctrlKey: true }), press('Tab', { ctrlKey: true }), press('KeyN', { ctrlKey: true, shiftKey: true }), press('KeyA', { metaKey: true }), press('F11'), press('F4', { altKey: true })]) expect(caughtKey(p), p.code).toHaveProperty('refused');
  });
  it('counts notches, whatever a browser measures them in', () => {
    expect([notches({ deltaX: 0, deltaY: -100, deltaMode: 0 }), notches({ deltaX: 0, deltaY: 3, deltaMode: 1 }), notches({ deltaX: -100, deltaY: 0, deltaMode: 0 })]).toEqual([-1, 1, -1]);
  });
  it('prints them, short on the bar and long in the list', () => {
    expect([keyLabel('Ctrl+Digit1'), keyLabel('WheelUp'), keyLabel('Ctrl+Digit1', true), keyLabel('WheelUp', true), keyLabel('Shift+Mouse4', true)]).toEqual(['^1', 'M↑', 'Ctrl 1', 'Wheel up', 'Shift Mouse 4']);
  });
});

describe('a key that the browser has a use for as well', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('stays the browser\'s while there is nobody it could mean: F5 loads the page anew for whoever is alone, and not in the middle of a party', () => {
    const view = new EventTarget(), win = new EventTarget(), done: string[] = []; let party = false;
    vi.stubGlobal('window', win); vi.stubGlobal('document', Object.assign(new EventTarget(), { pointerLockElement: null, hidden: false })); vi.stubGlobal('HTMLElement', class {}); Object.assign(view, { classList: { remove() {}, add() {} } });
    const input = createInput(view as HTMLElement, createBindings(null), { onAction: (a) => { done.push(a); }, onClick() {}, onLook() {}, onZoom() {}, idle: (a) => isMate(a) && !party });
    const hit = (code: string): boolean => { const e = Object.assign(new Event('keydown', { cancelable: true }), { code, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false }); win.dispatchEvent(e); return e.defaultPrevented; };
    expect([hit('F5'), hit('F3'), hit('F1'), hit('Tab')]).toEqual([false, false, true, true]); expect(done).toEqual(['targetSelf', 'targetNext']);
    party = true; expect(hit('F5')).toBe(true); expect(done.at(-1)).toBe('party5'); input.dispose();
  });
  it('that would end the game is asked about first, whatever key it was, but only in the middle of playing', () => {
    const view = Object.assign(new EventTarget(), { classList: { remove() {}, add() {} } }), win = new EventTarget(); let playing = true;
    vi.stubGlobal('window', win); vi.stubGlobal('document', Object.assign(new EventTarget(), { pointerLockElement: null, hidden: false }));
    const input = createInput(view as unknown as HTMLElement, createBindings(null), { onAction() {}, onClick() {}, onLook() {}, onZoom() {}, staying: () => playing });
    const leave = (): boolean => { const e = new Event('beforeunload', { cancelable: true }); win.dispatchEvent(e); return !e.defaultPrevented; };
    expect(leave()).toBe(false); playing = false; expect(leave()).toBe(true); input.dispose(); playing = true; expect(leave()).toBe(true);
  });
});
