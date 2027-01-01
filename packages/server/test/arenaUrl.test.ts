import { expect, it } from 'vitest';
import { loadConfig } from '../src/config.ts';

it('the Proving Ground is made known by its address, which has to be a safe one', () => {
  const env = { DATABASE_URL: 'postgres://u:p@localhost:5432/x' } as NodeJS.ProcessEnv;
  expect(loadConfig(env, []).arenaUrl).toBeNull(); expect(loadConfig({ ...env, ARENA_URL: 'https://arena.example.com/' }, []).arenaUrl).toBe('https://arena.example.com/');
  expect(() => loadConfig({ ...env, ARENA_URL: 'javascript:alert(1)' }, [])).toThrow('ARENA_URL');
});
