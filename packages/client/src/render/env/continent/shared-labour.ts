import { cellGround, helperName, hirePlanter, offerCell, theLand } from '@frontier/shared';
import { PAINTED } from '../../materials/look.ts';
import { grownName } from '../kit/grown/on.ts';
import { createLabour, type Colours, type Labour } from './labour.ts';
import { createWorkshop } from './workshop.ts';

/**
 * One worker for everybody who needs something of the installed land: the scenery, and the maps. It is
 * hired when first wanted and stays; the scenery keeps it going where there is no worker.
 */
let one: Labour | null = null;
/** Cells ordered for people to run into, before the picture wants them. */
const coming = new Set<string>(), AT_ONCE = 6;
export function landLabour(): Labour {
  if (one) return one;
  const l = one = createLabour(createWorkshop(theLand(), (cx, cz) => cellGround(cx, cz).scatter), typeof Worker === 'undefined' ? null : () => {
    const w = new Worker(new URL('./helpers.worker.ts', import.meta.url), { type: 'module', name: helperName(`land${grownName()}`) });
    // It cannot see how this page wants its land painted.
    w.postMessage({ bold: PAINTED } satisfies Colours);
    return w;
  });
  // Walls and trees that prediction will need in a moment: on this side a wooded cell would cost a whole picture.
  hirePlanter((cx, cz) => {
    const key = `${cx} ${cz}`;
    if (coming.has(key)) return true;
    if (!l.helped || coming.size >= AT_ONCE) return false;
    coming.add(key);
    l.ask({ k: 'cell', cx, cz, dress: false }, (a) => { coming.delete(key); if (a.ground) offerCell(cx, cz, a.ground); });
    return true;
  });
  return l;
}
