import { appendFile, rename, stat } from 'node:fs/promises';
import { frameReportSchema } from '@frontier/shared/validation';
import { createRateLimiter } from '../net/rateLimit.ts';
import { clientAddress, readBody } from '../net/validate.ts';
import { ApiError } from './errors.ts';
import type { Router } from './router.ts';

export interface FrameLogOptions {
  /** Null: there is no such thing here, and the address does not exist. */
  file: string | null;
  trustProxy: boolean;
  /** What the server itself has to say about the same minute. */
  server(): object;
}

/** Two files of this size at most: weeks of playing. */
export const FRAME_LOG_BYTES = 2 * 1024 * 1024;

/**
 * Development only: `perf.log` beside the game, one line of JSON a minute from every client. It never leaves the machine, and
 * nobody's name is in it. When it is full it becomes `perf.old.log`, and what was called that is gone.
 */
export function addFrameLog(router: Router, o: FrameLogOptions): void {
  const { file } = o;
  if (!file) return;
  const limits = createRateLimiter({ perMinute: 30, burst: 30 }, 1);
  let line = Promise.resolve();
  router.add('POST', '/api/frames', async ({ req, res }) => {
    const wait = limits.take(clientAddress(req, o.trustProxy));
    if (wait > 0) throw new ApiError('rate_limited', 'Once a minute is enough.', wait);
    const text = `${JSON.stringify({ at: new Date().toISOString(), ...await readBody(req, frameReportSchema), server: o.server() })}\n`;
    // One after the other, or two of them would both find it full.
    const mine = line.then(async () => {
      const { size } = await stat(file).catch(() => ({ size: 0 }));
      if (size + text.length > FRAME_LOG_BYTES) await rename(file, file.replace(/\.log$/, '') + '.old.log');
      await appendFile(file, text);
    });
    // A full disk or a folder nobody may write in is no reason to bother whoever plays.
    line = mine.catch(() => {});
    await line;
    res.writeHead(204).end();
  });
}
