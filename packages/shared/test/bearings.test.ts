import { describe, expect, it } from 'vitest';
import { astray, PEOPLE, PLACES, VALE_TALES, type TaleDef } from '../src/index.ts';

const some = VALE_TALES.find((t) => t.goals.some((g) => g.t === 'kill' && 'area' in g))!, area = (some.goals.find((g) => 'area' in g) as { area: keyof typeof PLACES }).area, from = PEOPLE[some.giver], to = PLACES[area];
const NAMES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], turn = (Math.atan2(to.x - from.x, from.z - to.z) / (Math.PI / 4) + 8) % 8, way = (off: number): string => NAMES[(Math.round(turn) + off + 8) % 8]!;
const says = (text: string, wait = 'Not yet.'): TaleDef => ({ ...some, ender: some.giver, goals: some.goals.filter((g) => 'area' in g && g.area === area), text, wait }), off = (text: string, wait?: string): string[] => astray(says(text, wait)).map((a) => a.in);

describe('a compass word in what somebody says', () => {
  it('is held against where the quest leads, and the direction beside it is right as well', () => {
    expect(off(`They are ${way(0)} of here.`)).toEqual([]); expect(off(`Go ${way(1)}.`)).toEqual([]); expect(off(`Go ${way(-1)}.`)).toEqual([]);
    expect(off(`They are ${way(4)} of here.`)).toEqual(['text']); expect(off(`Go ${way(3)}.`)).toEqual(['text']); expect(off('Have a look.', `Still ${way(4)}, down there.`)).toEqual(['wait']);
    expect(off(`Go ${way(4)}, past ${to.name}.`)).toEqual(['text']);
    expect(astray(says(`They are ${way(4)} of here.`))[0]).toMatchObject({ said: `They are ${way(4)} of here.`, but: expect.stringContaining(to.name) });
  });
  it('is none in a name, on the side of a thing or in the weather', () => {
    const w = way(4), W = w[0]!.toUpperCase() + w.slice(1);
    for (const s of [`Ask at the ${W} Gate.`, `The ${w} door sticks.`, `There is a ${w} wind tonight.`, `They came in from the ${w}.`, `He sits in the ${w} of it.`]) expect(off(s), s).toEqual([]);
    expect(off(`${W}, and mind the dogs.`)).toEqual(['text']);
  });
  // Hesk's "South about" is the way round the lake.
  it('is true all through Briarvale', () => { expect(VALE_TALES.filter((t) => t.id !== 'tale:across').flatMap((t) => astray(t).map((a) => `${t.id} (${a.in}): "${a.said}", but ${a.but}`))).toEqual([]); });
});
