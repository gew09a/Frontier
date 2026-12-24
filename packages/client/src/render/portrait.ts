import type { ClassId } from '@frontier/shared';
import { createDoll, type Doll } from './characters/outfits/doll.ts';

/** Somebody standing in a window: their real body in their real clothes (see outfits/doll.ts). The window turns him itself, and hangs the weapons in the frame under his feet. */
export type Looks = Readonly<Record<string, string>>;
export interface Portrait {
  dress(classId: ClassId, seed: number, looks: Looks): void;
  turn(by: number): void;
  /** Nothing to do: he draws himself while he can be seen. */
  update(dt: number): void;
  resize(w: number, h: number): void;
  dispose(): void;
}

/** `onDrawn`: called once, when he can be seen. */
export function createPortrait(canvas: HTMLCanvasElement, onDrawn?: () => void): Portrait {
  let doll: Doll | null = null;
  return {
    dress(classId, seed, looks) {
      if (!doll) { doll = createDoll(canvas, { classId, seed, looks, drag: false, floor: 0.14, ...(onDrawn ? { onDrawn } : {}) }); if (!doll.drawn) throw new Error('no graphics context for the figure'); return; }
      doll.setWho(classId, seed, looks);
    },
    turn(by) { doll?.turn(by); },
    update() {},
    resize() { doll?.resize(); },
    dispose() { doll?.dispose(); doll = null; },
  };
}
