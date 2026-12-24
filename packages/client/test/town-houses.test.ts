import { describe, expect, it } from 'vitest';
import { hasEyes } from '../src/render/env/kit/eyes.ts';
import { KIT, type KitId } from '../src/render/env/kit/structures.ts';

/** Fronts that are gates, and tents: they have an opening there and no window. */
const FRONT_IS_A_GATE = /(tolbooth|storehouse|smithy|tithe_barn|barn|byre|stables|warehouse|lodge)(_open)?$/, TENT = /^steppe\./;
/** The desert builds of clay, with models of its own; the other countries only paint and roof the same houses. */
const OWN_SHAPE = /^(desert\.)?[^.]+$/;

describe('the houses of a town', () => {
  it('turn no wall without a window to anybody', () => {
    const blank: string[] = []; let seen = 0;
    for (const id of (Object.keys(KIT) as KitId[]).filter((k) => hasEyes(k) && OWN_SHAPE.test(k) && !TENT.test(k))) {
      for (let v = 0; v < KIT[id].variants; v++) {
        // Where its walls are, at the height of a head: some models do not stand on their own middle.
        const prop = KIT[id].build(v, 0), box = [Infinity, -Infinity, Infinity, -Infinity], got = [0, 0, 0, 0]; seen++;
        for (const { poly } of prop) for (let i = 0; i < poly.p.length; i += 3) if (poly.p[i + 1]! > 0.8 && poly.p[i + 1]! < 2.4) { box[0] = Math.min(box[0]!, poly.p[i]!); box[1] = Math.max(box[1]!, poly.p[i]!); box[2] = Math.min(box[2]!, poly.p[i + 2]!); box[3] = Math.max(box[3]!, poly.p[i + 2]!); }
        const cx = (box[0]! + box[1]!) / 2, cz = (box[2]! + box[3]!) / 2, hx = (box[1]! - box[0]!) / 2, hz = (box[3]! - box[2]!) / 2;
        // The front, the right, the back and the left, as one sees them from outside.
        for (const { poly, paint } of prop) if (paint.glow !== undefined) for (let i = 0; i < poly.p.length; i += 3) {
          const x = poly.p[i]! - cx, z = poly.p[i + 2]! - cz, along = Math.abs(x) < hx * 0.95, deep = Math.abs(z) < hz * 0.9;
          if (z > hz * 0.45 && along) got[0]!++;
          if (x > hx * 0.66 && deep) got[1]!++;
          if (z < -hz * 0.45 && along) got[2]!++;
          if (x < -hx * 0.66 && deep) got[3]!++;
        }
        const names = ['front', 'right', 'back', 'left'].filter((_, i) => !got[i] && !(i === 0 && FRONT_IS_A_GATE.test(id))); if (names.length) blank.push(`${id} ${v}: ${names.join(', ')}`);
      }
    }
    expect(seen).toBeGreaterThan(60);
    expect(blank).toEqual([]);
  });
});
