import { VALE_STRUCTURES } from '../vale/built.ts';
import type { TradeId } from './types.ts';

/** Where a trade can be worked: the anvil in the middle of a smithy, the bench in the armourer's. The houses were there before. */
export interface Station { id: string; zone: 'briarvale' | 'continent'; trade: TradeId; name: string; /** On the key prompt. */ verb: string; x: number; z: number; yaw: number }
/** One stands this near while one works, metres from its middle. */
export const WORK_REACH = 3.2;
/** And this near before one is asked in: from here the hammer lands on the iron. */
export const WORK_NEAR = 2;
const KIND: Readonly<Record<string, readonly [TradeId, string, string]>> = { smithy: ['smith', 'Anvil', 'Work at the anvil'], armory: ['leatherworker', 'Bench', 'Work at the bench'] };

let vale: readonly Station[] | null = null;
export const valeStations = (): readonly Station[] => (vale ??= VALE_STRUCTURES.flatMap((s): Station[] => { const k = KIND[s.kind]; return k ? [{ id: `briarvale:${s.kind}`, zone: 'briarvale', trade: k[0], name: k[1], verb: k[2], x: s.x, z: s.z, yaw: s.yaw }] : []; }).filter((s, i, all) => all.findIndex((o) => o.id === s.id) === i));
