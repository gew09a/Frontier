import { expect, test } from 'vitest';
import { POSE_LETTERS, mulberry32, readPoses, writePose } from '../src/index.ts';

test('a pose comes back as exactly the same numbers', () => {
  const rng = mulberry32(3), said: number[][] = [], round = (v: number, k: number): number => Math.round(v * k) / k;
  let text = '';
  for (let i = 0; i < 4000; i++) {
    const p = [Math.floor(rng() * 2 ** 30), round((rng() - 0.5) * 250_000, 1000), round((rng() - 0.5) * 16_000, 1000), round(rng() * 81.9, 100), round((rng() - 0.5) * 2 * Math.PI, 1000)], w = writePose(p[0]!, p[1]!, p[2]!, p[3]!, p[4]!);
    expect(w).toHaveLength(POSE_LETTERS); said.push(p); text += w;
  }
  const heard: number[][] = [];
  readPoses(JSON.parse(`"${text}"`) as string, (...p) => { heard.push(p); });
  expect(heard).toEqual(said.map((p) => p.map((v) => v + 0)));
});
test('what does not fit is not squeezed in', () => {
  expect(writePose(1, 0, 0, 90, 0)).toBeNull(); expect(writePose(1, 0, 9000, 0, 0)).toBeNull(); expect(writePose(2 ** 30, 0, 0, 0, 0)).toBeNull(); expect(writePose(1, NaN, 0, 0, 0)).toBeNull();
  let n = 0; readPoses(`${writePose(1, 2, 3, 0, 1)}AAAA`, () => { n++; }); expect(n).toBe(1);
});
