import { takeOf } from '../take.ts';
import { FRONT_BANK, type FrontSound } from './bank.ts';

/** Makes what is only heard in the second world, off the main thread. A helper of its own: the one everybody fetches (../render.worker.ts) knows nothing of it. */
type Scope = { onmessage: ((e: MessageEvent<{ name: FrontSound; take: number }[]>) => void) | null; postMessage(m: unknown, transfer: Transferable[]): void };
const scope = self as unknown as Scope;

scope.onmessage = (e) => {
  for (const { name, take } of e.data) {
    const data = takeOf(name, FRONT_BANK[name], take);
    scope.postMessage({ name, take, data }, [data.buffer as ArrayBuffer]);
  }
};
