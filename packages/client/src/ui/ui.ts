import type { ClientEvent, ClientEventOf, GameContext } from '../contracts.ts';
import type { BoundId } from '../input/bindings.ts';
import type { UiPrefs } from './prefs.ts';
import type { Tips } from './parts/tooltip.ts';
import type { Windows } from './windows/manager.ts';

/** What every HUD part gets. */
export interface Ui {
  readonly g: GameContext;
  readonly prefs: UiPrefs;
  /** Size of the HUD in its own px: the window divided by `scale`. */
  readonly w: number;
  readonly h: number;
  readonly scale: number;
  /** World positions from g.project are window px; the HUD draws in scaled px. */
  readonly tips: Tips;
  readonly windows: Windows;
  readonly layers: { world: HTMLElement; dock: HTMLElement; windows: HTMLElement; over: HTMLElement };
  /** Reduced flashing or reduced motion: no strobing, no shaking, no overshoot. */
  readonly calm: boolean;
  /** Label of the key bound to an action, e.g. "1". */
  key(a: BoundId, long?: boolean): string;
  /** Runs `write` now, and again whenever a key has been changed: for whoever prints one and does not ask every frame. */
  onKeys(write: () => void): void;
  on<E extends ClientEvent['e']>(type: E, fn: (ev: ClientEventOf<E>) => void): void;
}

/** `now` is the frame time (performance clock), `srv` the estimated server time of the same instant. */
export interface Part { update(dt: number, now: number, srv: number): void }
