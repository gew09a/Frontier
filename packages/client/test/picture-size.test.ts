import { describe, expect, it } from 'vitest';
import { pictureSize, POINTS, sizeName, sizeNote } from '../src/render/size.ts';

const AUTO = { resolution: 0, sharp: Infinity, scale: 1, whole: false };
/** A small laptop with a screen of the 4K kind, and an ordinary one. */
const DENSE = { width: 1536, height: 960, dense: 2.5 }, PLAIN = { width: 1920, height: 1080, dense: 1 };
const points = (s: typeof DENSE, ratio: number): number => s.width * s.height * ratio ** 2;

describe('how many points the world is painted with', () => {
  it('leaves an ordinary screen as it was', () => { expect(pictureSize(PLAIN, AUTO)).toEqual({ ratio: 1, more: 1 }); });
  it('begins on a dense screen with those of a good ordinary one, and can have them all', () => {
    const { ratio, more } = pictureSize(DENSE, AUTO);
    expect(points(DENSE, ratio)).toBeCloseTo(POINTS, 0);
    expect(pictureSize(DENSE, { ...AUTO, whole: true }).ratio).toBe(2);
    expect(points(DENSE, 2)).toBeCloseTo(points(DENSE, ratio) * more, 0);
  });
  it('is never coarser than half of the page by itself, nor finer than Low allows', () => {
    expect(pictureSize({ width: 5120, height: 2880, dense: 1 }, { ...AUTO, scale: 0.55 }).ratio).toBe(0.5);
    expect(pictureSize(DENSE, { ...AUTO, sharp: 0.8 })).toEqual({ ratio: 0.8, more: 1 });
    expect(pictureSize(PLAIN, { ...AUTO, sharp: 0.5, scale: 0.55 }).ratio).toBe(0.5);
  });
  it('does as the player says, whatever the level and the machine', () => {
    expect(pictureSize(DENSE, { resolution: 0.5, sharp: 0.8, scale: 0.6, whole: false })).toEqual({ ratio: 1.25, more: 1 });
    expect(pictureSize(PLAIN, { ...AUTO, resolution: 1 }).ratio).toBe(1);
  });
  it('says what that comes to', () => { expect(sizeName(0.5)).toBe('50%'); expect(sizeNote(0.5, DENSE)).toContain('1920 × 1200'); expect(sizeName(0)).toBe('Auto'); expect(sizeNote(0, DENSE)).toContain('Auto'); });
});
