import { finish } from '../../../steps.ts';
import { goodsOf, pack, shape, type FromFoundry, type ToFoundry } from './foundry.ts';

/** Casts one shape after the other, away from the picture (foundry.ts). It needs no land and is ready at once. */
const page = self as unknown as { postMessage(m: FromFoundry, t?: Transferable[]): void; onmessage: ((e: MessageEvent<ToFoundry>) => void) | null };
page.onmessage = (e) => {
  const { n, kind, v, d } = e.data;
  try { const c = pack(finish(shape(kind, v, d))); page.postMessage({ n, c }, goodsOf(c)); } catch (err) { page.postMessage({ n, error: String(err) }); }
};
