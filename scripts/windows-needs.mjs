/**
 * What a Windows may lack before the game can start, and how to put it right after asking: Microsoft's Visual C++ runtime,
 * without which PostgreSQL does not start, and administrator rights, where Windows does not let the game write or start
 * something. Nothing here happens without a yes.
 */
import { spawn } from 'node:child_process';
import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';

const WINDOWS = process.platform === 'win32';
const RUNTIME = 'https://aka.ms/vs/17/release/vc_redist.x64.exe';

/** 0xC0000135: a program did not start because a DLL is missing, and 0xC0000139: because it is an old one. */
export const lacksRuntime = (code) => WINDOWS && [3221225781, -1073741515, 3221225785, -1073741511].includes(code);
/** Windows has refused something that an administrator may do. */
export const isRefused = (text) => /\bE(PERM|ACCES)\b|access is denied|permission denied|0xC0000022|3221225506|-1073741790/i.test(String(text));

function run(file, args, env = {}) {
  // Started out of a newer PowerShell, the one that comes with Windows would look for its own parts in the other one's folders, and find none it can use.
  const mine = Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toLowerCase() !== 'psmodulepath'));
  return new Promise((done) => {
    const child = spawn(file, args, { windowsHide: true, env: { ...mine, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { output += d; });
    child.once('error', (err) => done({ code: -1, output: err.message, refused: true }));
    child.once('close', (code) => done({ code: code ?? 1, output }));
  });
}
/** Paths go in by the environment: nothing in them can be taken for a command. */
const powershell = (script, env) => run('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script], env);

/** Y, or anything else. Nobody there to answer means no. FRONTIER_ANSWER answers in tests. */
export async function ask(question) {
  if (process.env.FRONTIER_ANSWER) { console.log(`\n  ${question} [Y/N] ${process.env.FRONTIER_ANSWER}`); return /^y/i.test(process.env.FRONTIER_ANSWER); }
  if (!process.stdin.isTTY) return false;
  const line = createInterface({ input: process.stdin, output: process.stdout });
  try { return /^\s*y/i.test(await line.question(`\n  ${question} [Y/N] `)); } finally { line.close(); }
}

/** Downloads Microsoft's own installer, makes sure that it is theirs, and lets it work. Windows asks once more itself. False: it was not wanted, or did not work. */
export async function bringRuntime(folder, say) {
  say('Windows is missing a free part from Microsoft that the database needs: the Visual C++ runtime.');
  if (!await ask('Download it from Microsoft (25 MB) and install it now?')) { say(`Without it the game cannot start. You can also install it yourself: ${RUNTIME}`); return false; }
  const file = join(folder, 'vc_redist.x64.exe');
  try {
    say('Downloading...');
    const answer = await fetch(RUNTIME, { signal: AbortSignal.timeout(300_000) });
    if (!answer.ok) throw new Error(`Microsoft's server answered ${answer.status}`);
    await writeFile(file, Buffer.from(await answer.arrayBuffer()));
    const signed = await powershell("$s = Get-AuthenticodeSignature -LiteralPath $env:NEEDS_FILE; if ($s.Status -eq 'Valid' -and $s.SignerCertificate.Subject -match 'O=Microsoft Corporation(,|$)') { exit 0 }; Write-Output $s.Status; exit 3", { NEEDS_FILE: file });
    if (signed.code !== 0) throw new Error(`the file is not signed by Microsoft (${signed.output.trim() || signed.code})`);
    say('Installing. Windows will ask you to allow it...');
    const { code } = await powershell("try { $p = Start-Process -FilePath $env:NEEDS_FILE -ArgumentList '/install','/passive','/norestart' -Verb RunAs -Wait -PassThru -ErrorAction Stop; exit $p.ExitCode } catch { Write-Output $_.Exception.Message; exit 1602 }", { NEEDS_FILE: file });
    // 1638: a newer one is there already. 3010: it would like Windows to be restarted some time.
    if (![0, 1638, 3010].includes(code)) throw new Error(code === 1602 ? 'the installation was not allowed' : `the installer ended with ${code}`);
    say('Installed.');
    return true;
  } catch (err) {
    say(`That did not work: ${err.message}.`); say(`Please install it yourself and start the game again: ${RUNTIME}`);
    return false;
  } finally { await rm(file, { force: true }).catch(() => {}); }
}

/** S-1-16-12288: "high", what a program started as administrator has. */
export const isAdministrator = async () => WINDOWS && /S-1-16-(12288|16384)/.test((await run('whoami.exe', ['/groups'])).output);

/** Starts `file` once more as administrator, after a yes. True: another window has taken over, this one can close. */
export async function againAsAdministrator(file, folder, say) {
  if (!WINDOWS || await isAdministrator()) return false;
  say('Windows did not let the game write or start something it needs.');
  if (!await ask('Start it again as administrator?')) return false;
  const { code, output } = await powershell('try { Start-Process -FilePath $env:NEEDS_FILE -WorkingDirectory $env:NEEDS_DIR -Verb RunAs -ErrorAction Stop; exit 0 } catch { Write-Output $_.Exception.Message; exit 1 }', { NEEDS_FILE: file, NEEDS_DIR: folder });
  if (code !== 0) say(`Windows said no: ${output.trim()}`);
  return code === 0;
}
