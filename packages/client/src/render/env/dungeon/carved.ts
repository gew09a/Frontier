import { MODELS } from '../../materials/kitPage.ts';

/** What a dungeon needs besides its code where things are carved: the parts of the kit with their page, and the rock. Without them it is drawn as before. */
export async function loadCarved(): Promise<void> {
  if (!MODELS) return;
  const missing = (what: string) => (e: unknown): void => { console.warn(`${what} missing:`, e); };
  await Promise.all([import('../kit/modelled/index.ts').then((k) => k.parts()).catch(missing('the carved parts are')), import('./world/crag.ts').then((c) => c.loadCrag()).catch(missing('the carved rock is'))]);
}
