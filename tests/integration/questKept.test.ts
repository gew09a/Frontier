import { expect, it } from 'vitest';
import { elder, quests, returnTo, start } from './adventure.ts';
import { createDatabase, createHero, play, sleep, until } from './support.ts';

/** An update a second after a quest was taken: it is still in the log afterwards. */
it.each([0, 400, 1500])('a quest taken %i ms before the server is asked to stop is there when it is back', async (ms) => {
  const db = await createDatabase(`quest_kept_${ms}`), one = await start(db), hero = await createHero(one.api), b = await play(one.url, hero);
  const npc = await elder(b);
  b.send({ t: 'interact', id: npc });
  b.send({ t: 'quest', action: 'accept', questId: 'cull:dawnhold' });
  await until('the quest', () => quests(b).some((q) => q.def.id === 'cull:dawnhold'));
  await sleep(ms);
  one.child.process.kill('SIGTERM');
  await one.child.exited;
  const two = await returnTo(db, hero);
  await until('the log', () => two.b.messages.some((m) => m.t === 'quests'));
  expect(quests(two.b).map((q) => q.def.id)).toEqual(['cull:dawnhold']);
}, 60_000);
