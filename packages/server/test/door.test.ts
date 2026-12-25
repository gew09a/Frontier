import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

/** scripts/pack/door.mjs: a friend who double clicks twice gets one game and not two that take the world away from each other. */
const DOOR = pathToFileURL(join(import.meta.dirname, '../../../scripts/pack/door.mjs')).href;
type State = { port: number | null; stopping: boolean };
const { otherWindow } = (await import(/* @vite-ignore */ DOOR)) as { otherWindow(home: string, state: () => State, o?: { patienceMs?: number }): Promise<State | null> };

const homes: string[] = [], windows: ChildProcess[] = [];
// A name with a space and an umlaut, as people have them.
const newHome = (): string => { const h = mkdtempSync(join(tmpdir(), 'Jürgen Groß ')); homes.push(h); return h; };
/** Another window: another process that has the door, and says this. */
async function otherOne(home: string, state: State): Promise<ChildProcess> {
  const c = spawn(process.execPath, ['--input-type=module', '-e', `const { otherWindow } = await import(${JSON.stringify(DOOR)}); console.log(await otherWindow(${JSON.stringify(home)}, () => (${JSON.stringify(state)})) === null ? 'mine' : 'not mine'); setInterval(() => {}, 1000);`], { stdio: ['ignore', 'pipe', 'inherit'] });
  windows.push(c);
  expect(await new Promise((r) => c.stdout!.once('data', (d) => r(String(d).trim())))).toBe('mine');
  return c;
}
afterEach(() => { for (const c of windows.splice(0)) c.kill('SIGKILL'); for (const h of homes.splice(0)) rmSync(h, { recursive: true, force: true }); });

describe('the game started twice', () => {
  it('hears from the first window that it is still starting, or where it runs; another world is nobody else\'s business', async () => {
    const [a, b] = [newHome(), newHome()], me = (): State => ({ port: null, stopping: false });
    await otherOne(a, { port: null, stopping: false }); await otherOne(b, { port: 8791, stopping: false });
    expect(await otherWindow(a, me)).toMatchObject({ port: null }); expect(await otherWindow(b, me)).toMatchObject({ port: 8791 });
    expect(await otherWindow(newHome(), me)).toBeNull();
  });
  it('takes over from one that was cut off, and waits for one that is only just saving', async () => {
    const [a, b] = [newHome(), newHome()], me = (): State => ({ port: null, stopping: false }), cut = await otherOne(a, { port: 8790, stopping: false }), saving = await otherOne(b, { port: 8790, stopping: true });
    cut.kill('SIGKILL'); await new Promise((r) => { cut.once('exit', r); });
    expect(await otherWindow(a, me)).toBeNull();
    const ours = otherWindow(b, me); let done = false; void ours.then(() => { done = true; });
    await new Promise((r) => setTimeout(r, 900)); expect(done).toBe(false);
    saving.kill('SIGKILL');
    expect(await ours).toBeNull();
  });
});
