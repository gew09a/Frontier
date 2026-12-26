import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FrameReport } from '@frontier/shared';
import { SANDBOX } from '@frontier/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.ts';
import { FRAME_LOG_BYTES } from '../src/http/frameLog.ts';
import { startServer, type RunningServer } from '../src/server.ts';

const report: FrameReport = {
  card: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060)', browser: 'Chrome 143', width: 2560, height: 1440, dpr: 1, ratio: 0.85, quality: 'auto', blades: 0.75, shadows: true, finish: true, detail: 3, wantsShadows: true, light: true, wantsLight: true, lightCost: { on: 7.4, off: 5.9 },
  seconds: 60, frames: 3600, median: 16.7, worst: 31, longest: 80, hitchIn: 'env', hitchPart: 61, own: { sim: 0.4, actors: 0.9, env: 0.6, modules: 0.8, render: 2.2 }, peak: { sim: 2, actors: 8, env: 61, modules: 5, render: 12 }, gpu: { median: 9, longest: 14 },
  triangles: 900_000, calls: 420, living: 61, players: 2, seen: 23, zone: 'briarvale', place: 'larkwell', x: 12, z: -40,
};

let server: RunningServer | null = null, dir = '';
afterEach(async () => { await server?.close(); server = null; if (dir) await rm(dir, { recursive: true, force: true }); dir = ''; });
const boot = async (log: boolean): Promise<string> => {
  dir = await mkdtemp(join(tmpdir(), 'frames-'));
  server = await startServer({ ephemeral: true, zones: [{ ...SANDBOX, spawns: [] }], log: () => {}, ...(log ? { frameLog: join(dir, 'perf.log') } : {}) });
  return `http://127.0.0.1:${server.port}`;
};
const tell = (at: string, body: unknown): Promise<Response> => fetch(`${at}/api/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

describe('the log of real frame times', () => {
  it('is one line of JSON for every report, with what the server has to say about it, and nothing it was not asked for', async () => {
    const at = await boot(true), file = join(dir, 'perf.log');
    expect(await (await fetch(`${at}/api/config`)).json()).toMatchObject({ frames: true });
    expect((await Promise.all([tell(at, report), tell(at, { ...report, x: 13 })])).map((r) => r.status)).toEqual([204, 204]);
    expect((await tell(at, { ...report, account: 'somebody' })).status).toBe(400); expect((await tell(at, { ...report, median: 'fast' })).status).toBe(400);
    const lines = (await readFile(file, 'utf8')).trim().split('\n').map((l) => JSON.parse(l) as FrameReport & { at: string; server: { tick: object; online: number } });
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ card: report.card, median: 16.7, hitchIn: 'env', server: { online: 0 } }); expect(Number.isNaN(Date.parse(lines[0]!.at))).toBe(false);
  });
  it('never grows beyond two files of two megabytes', async () => {
    const at = await boot(true), file = join(dir, 'perf.log');
    await writeFile(file, 'x'.repeat(FRAME_LOG_BYTES - 10)); await writeFile(join(dir, 'perf.old.log'), 'older');
    expect((await tell(at, report)).status).toBe(204);
    expect((await readdir(dir)).sort()).toEqual(['perf.log', 'perf.old.log']);
    expect((await stat(join(dir, 'perf.old.log'))).size).toBe(FRAME_LOG_BYTES - 10); expect((await stat(file)).size).toBeLessThan(2000);
  });
  it('is not there where nobody asked for it: the version for friends', async () => {
    const at = await boot(false);
    expect(await (await fetch(`${at}/api/config`)).json()).not.toHaveProperty('frames');
    expect((await tell(at, report)).status).toBe(404);
    const friends = { NODE_ENV: 'production', DEV_COMMANDS: '0', DATABASE_URL: 'postgres://x' };
    expect(loadConfig(friends, []).frameLog).toBeNull(); expect(loadConfig({ DATABASE_URL: 'postgres://x' }, []).frameLog).toMatch(/perf\.log$/);
  });
});
