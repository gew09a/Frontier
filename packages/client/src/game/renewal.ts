import type { Answer } from '../net/Connection.ts';
import { comeBackAnew } from './looks.ts';

/**
 * The server may have been replaced while this page was open. Then two things matter before anybody
 * joins: does the new one have the world already, and is this page still the client that belongs to it?
 * If not, the page loads itself anew, and whoever was in the world comes back into it by himself.
 */
interface Build { build: string | null; ready: boolean }

const TRIED = 'frontier.renewed', TIMEOUT_MS = 4000;

/** The name of our main script, which changes with every change of the client. Null in development. */
const ours = (): string | null => /\/assets\/([\w.-]+\.js)$/.exec(document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src ?? '')?.[1] ?? null;

/** Once for each build: if that did not help, something keeps the old page (a proxy, a cache), and it may still do. */
export function mayLoadAnew(mine: string | null, theirs: string | null, storage: Pick<Storage, 'getItem' | 'setItem'>): boolean {
  if (!mine || !theirs || mine === theirs) return false;
  // Without a memory of having done so, it might go on for ever.
  try { if (storage.getItem(TRIED) === theirs) return false; storage.setItem(TRIED, theirs); return storage.getItem(TRIED) === theirs; } catch { return false; }
}

/** `inWorld`: whether somebody is there, or on the way there. */
export async function askServer(inWorld: boolean): Promise<Answer> {
  let answer: Partial<Build>;
  try {
    const res = await fetch('/api/build', { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return 'now';
    answer = (await res.json()) as Partial<Build>;
  } catch { return 'now'; /* Nobody there, or not one of ours: the connection itself will tell. */ }
  if (mayLoadAnew(ours(), answer.build ?? null, sessionStorage)) { comeBackAnew(inWorld); return 'never'; }
  return answer.ready === false ? 'soon' : 'now';
}
