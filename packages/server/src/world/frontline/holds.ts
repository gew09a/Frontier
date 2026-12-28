import { settleWar } from '../war/run.ts';
import type { FrontPart } from './settle.ts';

/**
 * The enemy's camps at the nodes, by the rules of today's war (shared/frontline/holds.ts): captains, fires to put out, patrols on the
 * roads, war parties that come back for what they have lost. Until the war for nodes takes their place; then this line goes from parts.ts.
 */
export const holds: FrontPart = { id: 'holds', settle(zone, { store, snapshot }) { settleWar(zone, { store, snapshot, living: null }); } };
