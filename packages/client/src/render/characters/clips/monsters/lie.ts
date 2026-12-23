import type { AnimSet } from '../../animator.ts';
import type { PoseSpec } from '../../channels.ts';
import { layer } from '../../clip.ts';

/**
 * The same fall, coming to rest `up` metres higher (or lower): bellies, humps and saddles are thicker
 * than the bodies the death clips were written for. `more` settles what else is in the way, such as a
 * head that has to roll so that its antlers lie on the grass instead of in it.
 */
export const laid = (a: AnimSet, up: number, more: PoseSpec = {}): AnimSet => {
  const none = Object.fromEntries(Object.keys(more).map((k) => [k, 0])) as PoseSpec;
  return { ...a, death: layer(a.death, [{ t: 0, rootY: 0, ...none }, { t: 0.36, rootY: 0, ...none }, { t: 0.7, e: 'in', rootY: up, ...more }, { t: 1, rootY: up, ...more }]) };
};
