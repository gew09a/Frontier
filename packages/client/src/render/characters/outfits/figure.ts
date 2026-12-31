import type * as THREE from 'three';
import type { ClassId } from '@frontier/shared';
import { castFor, castSoon } from '../../models/cast/index.ts';
import { definitionFor } from '../registry.ts';
import { createCharacterView, type FrontierCharacter } from '../view.ts';
import type { Looks } from './types.ts';

/**
 * Who stands in a window at the moment. A window has a card of its own, and a model is only to be seen there when all of its pictures have got to that card, too; they come from a queue
 * in which a whole camp may be waiting. A window with nobody in it is the worst there is, so there is always somebody: himself if his pictures are here, whoever stood there before as long
 * as it is still he, only in other clothes, and else one of ours, at once.
 */
export interface Figure {
  /** From now on he is this one, in these things. */
  be(classId: ClassId, seed: number, looks: Looks | null): void;
  /** Once for every picture: who is to be drawn. Null: nobody was ever asked for. */
  now(): FrontierCharacter | null;
  dispose(): void;
}
/** So long the old clothes may stay on if the new ones do not come, ms. */
const LATE_MS = 3000;

/** `card`: the one he is drawn on. `change`: somebody else stands there now. */
export function createFigure(card: () => THREE.WebGLRenderer, change: (now: FrontierCharacter, was: FrontierCharacter | null) => void): Figure {
  let who: { classId: ClassId; seed: number; looks: Looks | null } | null = null, view: FrontierCharacter | null = null, soon: ((far: number) => boolean) | null = null, asked = 0;
  /** Of the one who stands there: is he a model, whose is he, and are these the things he should have on? */
  let model = false, as = '', right = false;
  const name = (w: NonNullable<typeof who>): string => `${w.classId}/${w.seed}`, put = (v: FrontierCharacter): void => { const was = view; view = v; change(v, was); was?.dispose(); };
  const ours = (w: NonNullable<typeof who>): void => { if (!view || model || as !== name(w)) put(createCharacterView(definitionFor(w.classId, 'player'), { kind: 'player', def: w.classId, seed: w.seed, scale: 1, level: 1, gear: w.looks, close: true })); else view.setGear(w.looks); model = false; as = name(w); };
  /** True: he stands there as he should. */
  const himself = (w: NonNullable<typeof who>): boolean => {
    const desc = { kind: 'player', def: w.classId, seed: w.seed, scale: 1, level: 1, gear: w.looks, close: true } as const;
    soon ??= castSoon(w.classId, desc); if (!soon?.(0)) return false;
    const made = castFor(w.classId, desc), body = made?.model; if (!made || !body) return false;
    if (!body.shows(card())) { body.deliver(card()); if (!body.shows(card())) return false; }
    // The same one in other things goes on breathing where he was.
    if (view && model && as === name(w)) view.setGear(w.looks); else put(createCharacterView(made, desc));
    model = true; as = name(w);
    return true;
  };
  return {
    be(classId, seed, looks) {
      who = { classId, seed, looks }; soon = null; asked = performance.now(); right = himself(who); if (right) return;
      if (!view || !model || as !== name(who)) ours(who);
    },
    now() {
      if (who && !right) { right = himself(who); if (!right && model && performance.now() - asked > LATE_MS) ours(who); }
      return view;
    },
    dispose() { view?.dispose(); view = null; who = null; },
  };
}
