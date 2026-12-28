import { CAMP_FOLK } from '../../camp.ts';
import type { PersonRow } from '../people.ts';
import { STAIR, THRESHOLD } from './nodes.ts';

/** Who has a name on the Far Shore. Those before the portal stand in camp.ts; here is what they say later on, and everybody who comes after them. */
const LATER: Readonly<Record<string, PersonRow['after']>> = {
  'front:captain': [
    { tale: 'tale:shore:muster', lines: ['Behind you is nothing. I have looked. So we go that way.', 'I had a speech for this morning. Then I saw who was left to hear it, and I said: tents over there.'] },
    { tale: 'tale:shore:wagon', lines: ['Gull Stair. One rock with a view, and we are a country again. A small one. You can see all of it from the horse.', 'They will want it back. I would think less of them if they did not.'] },
  ],
  'front:smith': [{ tale: 'tale:shore:first', lines: ['Still holding? Then I was sober when I showed you.', 'Bring me iron and I will bring you something sharp. You know where the bench is, nobody has stolen it yet.'] }],
  'front:scout': [{ tale: 'tale:shore:rook', lines: ['Did he look like a bush? He has been practising that since he was six.', 'East there are tents in high grass. I went close enough to smell what they cook. I went back a second time for that.'] }],
};
const camp: PersonRow[] = CAMP_FOLK.map(({ id, name, title, look, lines, x, z, yaw }) => ({ id, name, title, look, lines, node: THRESHOLD, at: { x, z, yaw }, ...(LATER[id] ? { after: LATER[id]! } : {}) }));

export const SHORE_PEOPLE: readonly PersonRow[] = [
  ...camp,
  // ── Gull Stair ──
  { id: 'shore:rook', name: 'Rook', title: 'Looks Like a Bush', look: 'folk_trapper', node: STAIR, at: 'banner', scout: true,
    lines: ['Get down. You stand like a flagpole.', 'They sing in the evening. It is not bad. It is about people like us, I think.'],
    after: [{ tale: 'tale:shore:orsk', lines: ['I can stand upright here. My back has opinions about it.', 'Nice view. You can see everything that is going to come and kill us.'] }] },
  { id: 'shore:marn', name: 'Marn Askew', title: 'Runs Gull Stair Since She Got Here', look: 'folk_reeve', node: STAIR, at: 'board',
    lines: ['I asked for a place with a view. I should have asked what of.', 'Forty people, nine tents, one spoon. We are drawing up a list for the spoon.', 'If you hear a horn, it is either supper or them. We are working on two different horns.'] },
  { id: 'shore:dob', name: 'Dob Tarrow', title: 'Breaks Stone', look: 'folk_miner', node: STAIR, at: 'workshop',
    lines: ['Good stone. It splits where you ask it to. That is more than I can say for my family.', 'The big horns up there are hollow. I put my head in one. Do not put your head in one.'] },
  { id: 'shore:sparr', name: 'Widow Sparr', title: 'Gulls\' Eggs, Mostly', look: 'folk_farmwife', node: STAIR, at: 'shrine',
    lines: ['Eggs. You can have them boiled, or you can have them raw and be sorry.', 'My husband went back for the clock. I have stopped being angry about it. It was a good clock.'] },
];
