/**
 * The helpers, one for the land, one for the models and one for what stands in a dungeon, in one file: what they share is most of either, and is fetched once.
 * Which of them this one is, its name says. Until that part is here, orders wait.
 */
const page = self as unknown as { readonly name: string; onmessage: ((e: MessageEvent) => void) | null }, early: MessageEvent[] = [];
page.onmessage = (e) => { early.push(e); };
(page.name.startsWith('carver') ? import('../dungeon/world/carver.worker.ts') : page.name.startsWith('foundry') ? import('./foundry.worker.ts') : import('./worker.ts')).then(() => { for (const e of early.splice(0)) page.onmessage!(e); }, (err: unknown) => {
  // Thrown out of here, so that the page hears of it and works without help.
  setTimeout(() => { throw err; });
});
