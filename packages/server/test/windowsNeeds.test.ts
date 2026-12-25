import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error a script without types
import { againAsAdministrator, ask, isRefused, lacksRuntime } from '../../../scripts/windows-needs.mjs';

describe('what a Windows may lack', () => {
  afterEach(() => { delete process.env.FRONTIER_ANSWER; });
  it('tells a refusal from any other trouble', () => {
    for (const t of ["EPERM: operation not permitted, mkdir 'C:\\Users\\x'", 'EACCES: permission denied', 'initdb: error: could not access directory: Permission denied', 'Access is denied.']) expect(isRefused(t), t).toBe(true);
    for (const t of ['no free port was found on this computer.', 'the game server did not answer within 180 seconds.', 'EADDRINUSE', '']) expect(isRefused(t), t).toBe(false);
  });
  it('asks nobody who is not there, and takes only a yes for a yes', async () => {
    const say = console.log; console.log = () => {};
    try {
      expect(await ask('Install it?')).toBe(false);
      process.env.FRONTIER_ANSWER = 'n'; expect(await ask('Install it?')).toBe(false);
      process.env.FRONTIER_ANSWER = 'y'; expect(await ask('Install it?')).toBe(true);
    } finally { console.log = say; }
  });
  it('is a matter of Windows alone', async () => {
    if (process.platform === 'win32') { expect(lacksRuntime(3221225781)).toBe(true); expect(lacksRuntime(1)).toBe(false); return; }
    expect(lacksRuntime(3221225781)).toBe(false);
    expect(await againAsAdministrator('x', '.', () => {})).toBe(false);
  });
});
