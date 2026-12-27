import { AREAS, landInstalled, PEOPLE, TALES, type Land, type TaleDef, type WireMateTale } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { mateWord, matesLeft } from '../src/ui/logic/mates.ts';
import { leastPx, hudScale } from '../src/ui/prefs.ts';

/** On the real ground, as in arrow.test.ts. */
const { installRealLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): Land };
if (!landInstalled()) installRealLand();

const mate = (o: Partial<Parameters<typeof mateWord>[0]> = {}): Parameters<typeof mateWord>[0] => ({ id: 7, zone: 'briarvale', here: true, dead: false, x: 0, z: 0, ...o });

describe('a friend one does not see', () => {
  const { goldmeadow, northwatch } = AREAS, me = { x: goldmeadow.x, z: goldmeadow.z };
  it('is so and so far away, at a place that has a name', () => {
    expect(mateWord(mate({ x: northwatch.x, z: northwatch.z }), me, false)).toMatch(new RegExp(`^\\d+0 m, ${northwatch.name}$`));
    expect(mateWord(mate({ x: me.x + 34, z: me.z }), me, false), 'where I am too').toBe('30 m');
    expect(mateWord(mate({ x: me.x + 34, z: me.z }), me, true), 'he stands before me').toBe('');
  });
  it('is in another country, and which one that is; or down, or gone', () => {
    const garrod = PEOPLE['hollowdown:garrod' as keyof typeof PEOPLE];
    expect(mateWord(mate({ here: false, zone: 'continent', x: garrod.x, z: garrod.z }), me, false)).toBe('Hollowdown');
    expect(mateWord(mate({ here: false, zone: 'sunken_mill' }), me, false)).toBe('The Sunken Mill');
    expect([mateWord(mate({ dead: true }), me, false), mateWord(mate({ id: null }), me, false), mateWord(mate({ here: false, zone: null }), me, false)]).toEqual(['dead', 'away', 'elsewhere']);
  });
});

describe('what a friend still needs', () => {
  const gather = Object.values(TALES).find((t) => t.region === null && t.goals.length === 1 && t.goals[0]!.t === 'collect') as TaleDef, n = (gather.goals[0] as { count: number }).count;
  const of = (who: string, parts: number): WireMateTale => ({ who, id: gather.id, parts: [parts] }), members = [{ who: 'a', name: 'Isolde', id: 1 }, { who: 'b', name: 'Wren', id: 2 }, { who: 'c', name: 'Una', id: null }];
  it('is said by name and number, and nothing about whoever is through, has gone, or never took it', () => {
    expect(matesLeft(gather, [of('a', n - 3)], members)).toBe('Isolde still needs 3');
    expect(matesLeft(gather, [of('a', n - 3), of('b', n), of('c', 0)], members)).toBe('Isolde still needs 3');
    expect(matesLeft(gather, [of('a', 0), of('b', n - 1)], members)).toBe(`Isolde still needs ${n}, Wren still needs 1`);
    expect(matesLeft(gather, [{ who: 'a', id: 'tale:welcome', parts: [0] }], members)).toBe('');
  });
});

describe('small print', () => {
  it('is eleven pixels high on any screen people play on, and never smaller than it was drawn', () => {
    for (const [w, h] of [[1366, 650], [1280, 720], [1280, 620], [1366, 768], [1920, 1080]] as const) { const k = hudScale(w, h, 1); expect(leastPx(k) * k, `${w}x${h}`).toBeGreaterThanOrEqual(10.95); expect(leastPx(k)).toBeGreaterThanOrEqual(10); }
    expect(leastPx(0.6)).toBe(13);
  });
});
