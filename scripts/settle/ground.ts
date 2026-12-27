import { readFileSync } from 'node:fs';
import { PINS, SHAPED, type RegionId } from '@frontier/shared';

/** What scripts/settle.ts and its helpers share. */
/** Countries whose land has its new shape, as the land's own pipeline says it. shared/realm/pins.ts holds the same list for the game; scripts/settle.ts brings it over. */
export const shapedNow = (): RegionId[] => [...(/^(?:ON|STAGES) = (.*)$/m.exec(readFileSync(new URL('../worldgen/sculpt.py', import.meta.url), 'utf8'))?.[1] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1] as RegionId);
export { PINS, SHAPED };
