import { ensureLand } from '../../../net/land.ts';
import { finish } from '../../../steps.ts';
import { doTask, goods, type FromWorker, type ToWorker } from './labour.ts';
import { createWorkshop } from './workshop.ts';

/**
 * Works out land and woods away from the picture. It has a land of its own, and everything that
 * decides what stands on it has to be loaded here as well: whoever calls setCellSource() on the page
 * must be imported in this file too, or trees will grow through houses.
 */
const self_ = self as unknown as { postMessage(m: FromWorker, t?: Transferable[]): void; onmessage: ((e: MessageEvent<ToWorker>) => void) | null };
const waiting: ToWorker[] = [];
self_.onmessage = (e) => { waiting.push(e.data); };

ensureLand().then((land) => {
  const shop = createWorkshop(land);
  const run = ({ n, t }: ToWorker): void => {
    try { const a = finish(doTask(shop, t)); self_.postMessage({ n, a }, t.k === 'cell' ? [] : goods(a)); } catch (err) { self_.postMessage({ n, error: String(err) }); }
  };
  self_.onmessage = (e) => { run(e.data); };
  self_.postMessage({ ready: true });
  for (const m of waiting) run(m);
}, (err: unknown) => { throw err; });
