import { expect, it } from 'vitest';
import { FRONT_GUIDE, frontHint, nextFrontStep, type FrontGuideView, type FrontStepId } from '../src/ui/frontline/guide.ts';

const NEW: FrontGuideView = { walked: 0, tales: 0, told: 0, talked: false, kills: 0, looted: false, took: false, rode: false, blown: false, foeNear: false, lootNear: false, vein: null, room: null, madeRoom: false, helped: null, hallDone: false, toSell: false, traded: false, hornHeard: false, behind: false, low: false, tired: new Set() };
it('somebody new hears first how one walks, then whom to see, and of his horse only when he has a long way before him', () => {
  const done = new Set<FrontStepId>(), at = (v: Partial<FrontGuideView>): FrontStepId | null => nextFrontStep({ ...NEW, ...v }, done);
  expect(at({})).toBe('walk'); expect(at({ walked: 9 })).toBe('talk'); expect(at({ walked: 9, talked: true })).toBe('accept'); expect(at({ walked: 9, talked: true, tales: 1 })).toBe('follow');
  expect(at({ told: 1 })).toBe('ride'); expect(at({ told: 1, vein: 'Strand Iron' })).toBe('take'); expect(at({ told: 1, took: true, rode: true, hornHeard: true })).toBe(null);
  expect(at({ told: 2, took: true, rode: true })).toBe(null); expect(at({ told: 3, took: true, rode: true })).toBe(null);
  expect(at({ told: 3, took: true, rode: true, hornHeard: true, foeNear: true })).toBe('horn'); expect(at({ told: 3, took: true, rode: true, blown: true, foeNear: true })).toBe('fight');
  expect(at({ told: 3, took: true, rode: true, blown: true, kills: 1, lootNear: true })).toBe('loot'); expect(at({ told: 4, looted: true })).toBe(null);
  // Somebody at his throat goes before everything, and a hall is spoken of before the place it helps.
  expect(at({ told: 4, room: 'Frost Nova', lootNear: true })).toBe('room'); expect(at({ told: 4, room: 'Frost Nova', madeRoom: true })).toBe(null);
  expect(at({ told: 6, helped: 'They are armed by the Hammer House' })).toBe('helped'); expect(at({ told: 6, helped: 'They are armed by the Hammer House', hallDone: true })).toBe(null);
  // Behind their line: how one is not seen, until one has done it.
  expect(at({ told: 6, behind: true })).toBe('low'); expect(at({ told: 6, behind: true, low: true })).toBe(null);
  // The first things to sell, once there is a quiet moment; whoever has been at a counter knows.
  expect(at({ told: 2, toSell: true, foeNear: true })).toBe(null); expect(at({ told: 2, toSell: true })).toBe('sell'); expect(at({ told: 2, toSell: true, traded: true })).toBe(null);
  expect(done.size).toBe(FRONT_GUIDE.length);
  expect(nextFrontStep({ ...NEW, told: 2, took: true, tired: new Set(['ride']) }, new Set())).toBe(null);
});
it('every hint has a head and a line', () => { for (const s of FRONT_GUIDE) { const h = frontHint(s, 'Captain Merrow', 'Strand Iron', { title: 'You have a horse', text: 'Press {ride}.' }); expect(h.title.length).toBeGreaterThan(3); expect(h.text).toMatch(/\{\w+\}|mark/); } });
