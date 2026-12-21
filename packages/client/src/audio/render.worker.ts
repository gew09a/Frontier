import { renderTake, type SoundName } from './bank.ts';

/** Renders takes off the main thread, in the order asked. */
type Scope = { onmessage: ((e: MessageEvent<{ name: SoundName; take: number }[]>) => void) | null; postMessage(m: unknown, transfer: Transferable[]): void };
const scope = self as unknown as Scope;

scope.onmessage = (e) => {
  for (const { name, take } of e.data) {
    const data = renderTake(name, take);
    scope.postMessage({ name, take, data }, [data.buffer as ArrayBuffer]);
  }
};
