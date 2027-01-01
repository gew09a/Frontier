import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { assertRunnable, loadConfig } from '../src/config.ts';

const run = promisify(execFile), root = fileURLToPath(new URL('../../..', import.meta.url));
/** In a process of its own: which world this is has been settled when the first module is loaded. */
const settings = async (env: Record<string, string>): Promise<{ ok: boolean; said: string }> => {
  const code = "const { loadConfig } = await import('./packages/server/src/config.ts'); try { const c = loadConfig(process.env, []); console.log(JSON.stringify([c.production, c.ephemeral, c.proving, c.startZone, c.databaseUrl, c.devCommands])); } catch (e) { console.log('NO ' + e.message); }";
  const { stdout } = await run(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', code], { cwd: root, env: { ...process.env, NODE_ENV: 'production', DATABASE_URL: '', START_ZONE: '', DEV_COMMANDS: '', ...env } });
  return { ok: !stdout.startsWith('NO '), said: stdout.trim() };
};

describe('the Proving Ground as a server of its own', () => {
  it('runs in production without a database, saves nothing and begins in the pit', async () => {
    expect(await settings({ WORLD: 'frontline', PROVING: '1' })).toEqual({ ok: true, said: '[true,true,true,"proving_pit",null,false]' });
  });
  it('is refused a database: that would be a mix-up with the game', async () => {
    const r = await settings({ WORLD: 'frontline', PROVING: '1', DATABASE_URL: 'postgres://u:p@localhost:5432/x' }); expect(r.ok).toBe(false); expect(r.said).toContain('must not be given a database');
  });
  it('changes nothing for the game: without a database it does not start, and it is never ephemeral in production', () => {
    const on = { NODE_ENV: 'production' } as NodeJS.ProcessEnv;
    expect(() => loadConfig(on, [])).toThrow('DATABASE_URL is not set'); expect(() => loadConfig(on, ['--ephemeral'])).toThrow('--ephemeral is refused');
    expect(() => loadConfig({ ...on, PROVING: '1' }, [])).toThrow('WORLD=frontline');
    expect(() => assertRunnable({ production: true, ephemeral: true, databaseUrl: null, simLatencyMs: 0, simJitterMs: 0 })).toThrow('--ephemeral is refused');
  });
  it('is made known by its address, which has to be a safe one', () => {
    const env = { DATABASE_URL: 'postgres://u:p@localhost:5432/x' } as NodeJS.ProcessEnv;
    expect(loadConfig(env, []).arenaUrl).toBeNull(); expect(loadConfig({ ...env, ARENA_URL: 'https://arena.example.com/' }, []).arenaUrl).toBe('https://arena.example.com/');
    expect(() => loadConfig({ ...env, ARENA_URL: 'javascript:alert(1)' }, [])).toThrow('ARENA_URL');
  });
});
