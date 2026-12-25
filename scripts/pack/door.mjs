/**
 * One window per world. Whoever starts the game twice, because nothing seems to happen for the first minute, would have two
 * programs make the same database at once, or two servers that take the same world away from each other. So the first one
 * keeps a door open for as long as it lives, and answers whoever knocks how far it has got. When it ends, however suddenly,
 * the door is gone with it: a file with a number in it would stay behind and lie.
 */
import { createHash } from 'node:crypto';
import { rmSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { sleep } from '../run-lib.mjs';

const WINDOWS = process.platform === 'win32';
export function doorOf(home) {
  const name = `frontier-${createHash('sha256').update(WINDOWS ? resolve(home).toLowerCase() : resolve(home)).digest('hex').slice(0, 16)}`;
  return WINDOWS ? `\\\\.\\pipe\\${name}` : join(tmpdir(), `${name}.sock`);
}

/** The door is ours, or somebody else has it. A computer on which there can be no doors must not keep anybody from playing. */
const take = (door, state) => new Promise((done) => {
  const server = createServer((c) => { c.on('error', () => {}); c.end(JSON.stringify(state())); });
  server.on('error', (err) => done(err.code !== 'EADDRINUSE'));
  server.listen(door, () => { server.unref(); done(true); });
});
/** What they answer, or null when nobody does. */
const knock = (door) => new Promise((done) => {
  const c = connect(door); let text = '';
  c.setEncoding('utf8').setTimeout(3000, () => c.destroy());
  c.on('data', (d) => { text += d; }).on('error', () => {}).on('close', () => { try { done(JSON.parse(text)); } catch { done(null); } });
});

/**
 * Null: this window is the one. Otherwise what the other one says, `{ port }`, with null for as long as it is still starting.
 * One that is just stopping is waited for, and then it is our turn.
 */
export async function otherWindow(home, state, { patienceMs = 60_000, onWait = () => {} } = {}) {
  const door = doorOf(home);
  for (let waited = 0, silent = 0; ; waited += 250) {
    if (await take(door, state)) return null;
    const other = await knock(door);
    if (other && !other.stopping) return other;
    // Nobody behind it: left over from somebody who was cut off. Not at the first try, they may only just be leaving.
    if (!other && ++silent > 1 && !WINDOWS) rmSync(door, { force: true });
    if (waited >= patienceMs) return null;
    if (waited === 0 && other) onWait();
    await sleep(250);
  }
}
