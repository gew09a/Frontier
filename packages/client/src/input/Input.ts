import { ACTIONS, type ActionId, type Bindings } from './bindings.ts';
import { belongsToControl, type FocusTarget } from './focus.ts';

/** A press that moves less than this is a click, not a drag. */
const DRAG_PX = 4;
/** Holding the right button still for this long also means "look", even without moving. */
const LOOK_HOLD_MS = 140;
/** Chrome reports the occasional huge delta when the lock engages; nobody moves a mouse that far in one event. */
const MAX_DELTA_PX = 400;

export interface PointerInfo { x: number; y: number }

export interface InputHandlers {
  onAction(action: ActionId): void;
  /** Button released without dragging. */
  onClick(button: 'left' | 'right', at: PointerInfo): void;
  onLook(dx: number, dy: number): void;
  onZoom(steps: number): void;
}

export interface Input {
  /** Camera-relative axes, -1..1. */
  readonly forward: number;
  readonly right: number;
  readonly turn: number;
  readonly pitch: number;
  /** In the air: up or down, -1..1. */
  readonly rise: number;
  /** Shift. */
  readonly fast: boolean;
  /** Right button is steering: the character faces where the camera looks. */
  readonly mouselook: boolean;
  /** Left button held and moved: only the camera turns, the character keeps its course. */
  readonly freeLook: boolean;
  readonly dragging: boolean;
  /** Last cursor position over the view; null while captured or outside. */
  readonly pointer: PointerInfo | null;
  /** Forget taps that have now been simulated. Call after at least one movement step. */
  consumeTaps(): void;
  releaseAll(): void;
  dispose(): void;
}

const focusOf = (t: EventTarget | null): FocusTarget | null => (t instanceof HTMLElement ? t as FocusTarget : null);

export function createInput(view: HTMLElement, bindings: Bindings, h: InputHandlers): Input {
  /** Physical key → the action it started, so releasing Shift first still releases the right action. */
  const held = new Map<string, ActionId>();
  /** Actions tapped since the last simulated step: a tap shorter than a frame must still move. */
  const taps = new Set<ActionId>();
  let left = false, right = false;
  let leftDrag = false, rightDrag = false;
  let travel = 0;
  let rightDownAt = 0;
  let downAt: PointerInfo = { x: 0, y: 0 };
  let last: PointerInfo = { x: 0, y: 0 };
  let pointer: PointerInfo | null = null;
  let bothUsed = false, shift = false;

  const active = (a: ActionId): boolean => {
    if (taps.has(a)) return true;
    for (const v of held.values()) if (v === a) return true;
    return false;
  };
  const axis = (pos: ActionId, neg: ActionId) => (active(pos) ? 1 : 0) - (active(neg) ? 1 : 0);
  const locked = () => document.pointerLockElement === view;

  const lock = () => {
    if (locked() || !view.requestPointerLock) return;
    // Refusal is fine (too soon after Esc, sandboxed frame...): plain drag deltas take over.
    try { void Promise.resolve(view.requestPointerLock() as unknown).catch(() => {}); } catch { /* same */ }
  };
  const unlock = () => { if (locked()) document.exitPointerLock(); };

  const releaseAll = () => {
    shift = false;
    held.clear(); taps.clear();
    left = right = leftDrag = rightDrag = bothUsed = false;
    unlock();
    view.classList.remove('dragging');
  };

  const onKeyDown = (e: KeyboardEvent) => {
    shift = e.shiftKey;
    if (e.isComposing || belongsToControl(focusOf(e.target), e.code)) return;
    const action = bindings.lookup(e.code, e.shiftKey, e.ctrlKey, e.altKey || e.metaKey);
    if (!action) return;
    // Tab, Space, F1, F3 and the arrows all mean something to the browser.
    e.preventDefault();
    if (e.repeat) return;
    held.set(e.code, action);
    if (ACTIONS[action].hold) taps.add(action); else h.onAction(action);
  };
  const onKeyUp = (e: KeyboardEvent) => { shift = e.shiftKey; held.delete(e.code); };

  // Mouse events, not pointer events: with one button already down, pressing the second only
  // produces a pointermove, and "both buttons = run" depends on seeing that press.
  const onMouseDown = (e: MouseEvent) => {
    if (e.button !== 0 && e.button !== 2) return;
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused !== document.body) focused.blur();
    if (!left && !right) { travel = 0; downAt = { x: e.clientX, y: e.clientY }; bothUsed = false; }
    if (e.button === 0) left = true;
    else { right = true; rightDownAt = performance.now(); }
    last = { x: e.clientX, y: e.clientY };
    if (left && right) { bothUsed = true; rightDrag = true; lock(); }
  };

  const onMouseMove = (e: MouseEvent) => {
    const captured = locked();
    pointer = captured ? null : { x: e.clientX, y: e.clientY };
    if (!left && !right) return;
    let dx = captured ? e.movementX : e.clientX - last.x;
    let dy = captured ? e.movementY : e.clientY - last.y;
    last = { x: e.clientX, y: e.clientY };
    if (Math.abs(dx) > MAX_DELTA_PX || Math.abs(dy) > MAX_DELTA_PX) { dx = 0; dy = 0; }
    travel += Math.abs(dx) + Math.abs(dy);
    if (travel < DRAG_PX) return;
    if (right && !rightDrag) { rightDrag = true; lock(); }
    if (left && !right && !leftDrag) { leftDrag = true; view.classList.add('dragging'); }
    if (dx || dy) h.onLook(dx, dy);
  };

  const onMouseUp = (e: MouseEvent) => {
    if (e.button === 0 && left) {
      left = false;
      if (!leftDrag && !bothUsed && travel < DRAG_PX) h.onClick('left', downAt);
      leftDrag = false;
      view.classList.remove('dragging');
    } else if (e.button === 2 && right) {
      right = false;
      const longPress = performance.now() - rightDownAt > LOOK_HOLD_MS * 2;
      if (!rightDrag && !bothUsed && travel < DRAG_PX && !longPress) h.onClick('right', downAt);
      rightDrag = false;
      unlock();
    }
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    // Lines, pages and trackpad pixels all arrive here; normalise to notches.
    const unit = e.deltaMode === 0 ? 100 : e.deltaMode === 1 ? 3 : 1;
    h.onZoom(Math.max(-3, Math.min(3, e.deltaY / unit)));
  };
  const onLeave = () => { pointer = null; };
  const onContext = (e: Event) => e.preventDefault();
  const onVisibility = () => { if (document.hidden) releaseAll(); };
  const onFocusIn = (e: FocusEvent) => { /* any letter would do */ if (belongsToControl(focusOf(e.target), 'KeyW')) { held.clear(); taps.clear(); } };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', releaseAll);
  window.addEventListener('focusin', onFocusIn);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('contextmenu', onContext);
  view.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
    view.addEventListener('mouseleave', onLeave);
  view.addEventListener('wheel', onWheel, { passive: false });

  return {
    get forward() { return left && right ? 1 : axis('forward', 'back'); },
    get right() { return axis('strafeRight', 'strafeLeft'); },
    get turn() { return axis('turnRight', 'turnLeft'); },
    get pitch() { return axis('cameraUp', 'cameraDown'); },
    get rise() { return axis('jump', 'descend'); },
    get fast() { return shift; },
    get mouselook() { return right && (rightDrag || performance.now() - rightDownAt > LOOK_HOLD_MS); },
    get freeLook() { return leftDrag && !right; },
    get dragging() { return leftDrag || rightDrag; },
    get pointer() { return leftDrag || rightDrag ? null : pointer; },
    consumeTaps() { taps.clear(); },
    releaseAll,
    dispose() {
      releaseAll();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', releaseAll);
      window.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('contextmenu', onContext);
      view.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
            view.removeEventListener('mouseleave', onLeave);
      view.removeEventListener('wheel', onWheel);
    },
  };
}
