import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

/** The owner, 26 December: "don't put NPC chat into the actual chat log". What creatures and townsfolk say comes as the event 'say'; the log must not listen to it. */
it('the chat log does not listen to what creatures and townsfolk say', () => {
  const chat = readFileSync(new URL('../src/ui/parts/chat.ts', import.meta.url), 'utf8');
  expect(chat).not.toMatch(/ui\.on\('say'/);
  expect(chat).toMatch(/ev\.from !== RUMOR/);
});
