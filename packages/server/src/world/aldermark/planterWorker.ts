import { parentPort } from 'node:worker_threads';
import { AT_HOME, cellGround, forgetBroughtPlans, keepCells, settleRealm, type CellGround } from '@frontier/shared';
import { settleFrontline } from '@frontier/shared/frontline';
import { installRealLand } from '../land.ts';

/** The other half of planter.ts: a thread with a land of its own that does nothing but plant cells. */
export type Order = readonly (readonly [cx: number, cz: number])[];
export type Planted = readonly (readonly [cx: number, cz: number, ground: CellGround])[];

// Settled as well, as the main thread does it: what stands between the houses of a town is in no file, and without it people
// here would walk straight through a hedge that stops them in their own browser.
installRealLand();
if (AT_HOME) settleRealm(); else settleFrontline();
forgetBroughtPlans();
// The main thread remembers them; here they only cost memory.
keepCells(64);
parentPort!.on('message', (order: Order) => { parentPort!.postMessage(order.map(([cx, cz]) => [cx, cz, cellGround(cx, cz)] as const) satisfies Planted); });
