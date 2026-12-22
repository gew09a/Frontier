import { cellGround, theLand } from '@frontier/shared';
import { createLabour, type Labour } from './labour.ts';
import { createWorkshop } from './workshop.ts';

/**
 * One worker for everybody who needs something of the installed land: the scenery, and the maps. It is
 * hired when first wanted and stays; the scenery keeps it going where there is no worker.
 */
let one: Labour | null = null;
export const landLabour = (): Labour => (one ??= createLabour(createWorkshop(theLand(), (cx, cz) => cellGround(cx, cz).scatter), typeof Worker === 'undefined' ? null : () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module', name: 'land' })));
