import { paint, type Order } from './paint.ts';

/** The helper that unpacks painted pictures (book.ts), one after the other. */
const page = self as unknown as { onmessage: ((e: MessageEvent<Order>) => void) | null; postMessage(m: unknown, give?: Transferable[]): void };
let last = Promise.resolve();
page.onmessage = ({ data }) => {
  last = last.then(() => paint(data)).then((p) => { page.postMessage({ id: data.id, p }, [...p.base, ...p.dye, ...p.bump].map((a) => a.buffer)); }, (e: unknown) => { page.postMessage({ id: data.id, error: String(e) }); });
};
