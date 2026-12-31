import { finish } from '../../../steps.ts';
import { goodsOf, isTheirs, pack, pageGoods, shape, theirShape, type FromFoundry, type ToFoundry } from './foundry.ts';

/** Casts one shape after the other, away from the picture (foundry.ts). It needs no land and is ready at once, or as soon as it has the carved parts. */
const page = self as unknown as { readonly name: string; postMessage(m: FromFoundry, t?: Transferable[]): void; onmessage: ((e: MessageEvent<ToFoundry>) => void) | null };
const carved = page.name.includes(' carved'), hand = (n: number, make: () => ReturnType<typeof shape>): void => { try { const c = pack(finish(make())); page.postMessage({ n, c }, goodsOf(c)); } catch (err) { page.postMessage({ n, error: String(err) }); } };
const cast = (o: ToFoundry): void => { if (isTheirs(o)) void theirShape(o, (land) => { page.postMessage({ land }, pageGoods(land)); }, carved).then((s) => { hand(o.n, () => s); }); else hand(o.n, () => shape(o.kind, o.v, o.d, carved)); };
const early: ToFoundry[] = []; let carving = carved;
page.onmessage = (e) => { if (carving) early.push(e.data); else cast(e.data); };
if (carving) void (async () => {
  // Without the parts it goes on with the old shapes; without their page the other side reads it itself.
  try { const kit = await import('../kit/modelled/index.ts'); await kit.shapes(); try { const raw = await kit.pages(); page.postMessage({ page: raw }, raw.flatMap(kit.goodsOf)); } catch { page.postMessage({ page: null }); } } catch (e) { console.warn('the carved parts are missing:', e); page.postMessage({ page: null }); }
  carving = false; for (const o of early.splice(0)) cast(o);
})();
