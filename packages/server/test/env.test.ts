import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ConfigError, loadEnvFile } from '../src/config.ts';

/** .env as Windows programs write it. A setting that is silently ignored is worse than an error. */
const NAMES = ['FRONTIER_TEST_A', 'FRONTIER_TEST_B'] as const;
const dirs: string[] = [];
afterEach(async () => { for (const n of NAMES) delete process.env[n]; for (const d of dirs.splice(0)) await rm(d, { recursive: true, force: true }); });
async function load(bytes: Buffer | string): Promise<(string | undefined)[]> {
  const dir = await mkdtemp(join(tmpdir(), 'frontier-env-'));
  dirs.push(dir);
  await writeFile(join(dir, '.env'), bytes);
  loadEnvFile(join(dir, '.env'));
  return NAMES.map((n) => process.env[n]);
}

describe('.env', () => {
  it('may have Windows line endings, quotes and an invisible mark in front', async () => {
    expect(await load('\uFEFFFRONTIER_TEST_A=1\r\n# a comment\r\nFRONTIER_TEST_B="x y"\r\n')).toEqual(['1', 'x y']);
  });
  it('never replaces what is set already, not even to nothing', async () => {
    process.env.FRONTIER_TEST_A = '';
    expect(await load('FRONTIER_TEST_A=1\nFRONTIER_TEST_B=2\n')).toEqual(['', '2']);
  });
  it('is refused as UTF-16, and may be missing', async () => {
    await expect(load(Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('FRONTIER_TEST_A=1\r\n', 'utf16le')]))).rejects.toThrow(ConfigError);
    expect(() => loadEnvFile(join(tmpdir(), 'no-such-folder', '.env'))).not.toThrow();
  });
});
