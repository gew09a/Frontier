import { isCold, neededFor } from './rules.ts';
import type { Halls } from './types.ts';

/** The halls on the wire: always all of them. Where they are and what they are called says the list. `cold`: ms until it gives them something again; `broken`: somebody else lives there now. */
export interface WireHall { id: string; done: number; of: number; cold?: number; broken?: true }
export type HallServerMsg = { t: 'halls'; list: WireHall[] };
export const wireHalls = (halls: Halls, active: number, now: number): WireHall[] => Object.entries(halls).map(([id, s]) => ({ id, done: s.done, of: neededFor(s, active), ...(isCold(s, now) ? { cold: Math.round(s.coldUntil - now) } : {}), ...(s.brokenAt !== null ? { broken: true as const } : {}) }));
/** The same without what only counts down. */
export const hallsGist = (list: readonly WireHall[]): string => JSON.stringify(list.map((h) => ({ ...h, cold: h.cold !== undefined })));
