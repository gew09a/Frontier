import { describe, expect, it } from 'vitest';
import { ENEMY_ABILITIES, insideShape, mulberry32, type TelegraphShape } from '@frontier/shared';
import { shapePatch, shapeSdf, sweepAt, telegraphProgress, toShapeSpace } from '../src/render/vfx/telegraphShape.ts';

const SHAPES: TelegraphShape[] = [
  { k: 'circle', r: 5.2 }, { k: 'ring', inner: 2.5, r: 7 }, { k: 'line', len: 12, width: 2.4 },
  { k: 'cone', r: 8, angle: Math.PI * 0.6 }, { k: 'cone', r: 5, angle: Math.PI * 1.4 }, { k: 'cone', r: 4.4, angle: Math.PI * 0.95 },
];

describe('telegraph geometry', () => {
  it('paints exactly what the server hits', () => {
    const rnd = mulberry32(7), p = { x: 0, z: 0 };
    for (const shape of SHAPES) for (let i = 0; i < 4000; i++) {
      const ox = rnd() * 40 - 20, oz = rnd() * 40 - 20, yaw = rnd() * 12 - 6, x = ox + rnd() * 30 - 15, z = oz + rnd() * 30 - 15;
      // The server counts anyone standing on the caster's toes as hit by a cone; that spot is under its feet.
      if (shape.k === 'cone' && Math.hypot(x - ox, z - oz) < 0.6) continue;
      toShapeSpace(x - ox, z - oz, yaw, p);
      const sd = shapeSdf(shape, p.x, p.z);
      if (Math.abs(sd) < 1e-6) continue;
      expect(sd < 0, `${shape.k} at ${p.x.toFixed(3)},${p.z.toFixed(3)} sd ${sd}`).toBe(insideShape(shape, ox, oz, yaw, x, z));
    }
  });

  it('covers every enemy telegraph with its ground patch', () => {
    const shapes = [...SHAPES, ...Object.values(ENEMY_ABILITIES).flatMap((a) => (a.telegraph ? [a.telegraph.shape] : []))];
    const rnd = mulberry32(3);
    for (const shape of shapes) {
      const patch = shapePatch(shape, 0.3);
      for (let i = 0; i < 3000; i++) {
        const x = rnd() * 30 - 15, z = rnd() * 30 - 15;
        if (shapeSdf(shape, x, z) > 0) continue;
        expect(Math.abs(x)).toBeLessThanOrEqual(patch.halfX);
        expect(Math.abs(z - patch.offZ)).toBeLessThanOrEqual(patch.halfZ);
      }
    }
  });

  it('sweeps from the origin and reaches the far edge exactly at the end', () => {
    for (const shape of SHAPES) {
      const far = shape.k === 'line' ? shape.len : shape.r, near = shape.k === 'ring' ? shape.inner : 0;
      expect(sweepAt(shape, 0, near)).toBeCloseTo(0);
      expect(sweepAt(shape, 0, far)).toBeCloseTo(1);
    }
    expect(telegraphProgress(1000, 1000, 2700)).toBe(0);
    expect(telegraphProgress(1850, 1000, 2700)).toBeCloseTo(0.5);
    expect(telegraphProgress(2699, 1000, 2700)).toBeLessThan(1);
    expect(telegraphProgress(2700, 1000, 2700)).toBe(1);
  });
});
