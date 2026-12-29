import type { HallDef, HallLook, Halls } from '@frontier/shared/frontline';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import type { Copies, Copy } from '../../instances/copies.ts';
import type { FrontSeen } from '../types.ts';

/** The halls while the server runs: the rules' own state (shared/src/frontline/halls), their doors, and who has been about this week. */
export interface HallsHere {
  zone: Zone; q: Halls; copies: Copies | null;
  doors: Map<number, HallDef>;
  /** Copies whose end has been counted. */ over: WeakSet<Copy>;
  /** By character, or by name where nothing is saved: the last day he was seen. */ seen: Map<string, number>;
  /** Not saved yet. */ fresh: FrontSeen[]; changed: boolean;
  told: string; stepAt: number;
  /** What stands before each door just now. */ yards: Map<string, HallLook>;
}
const all = new WeakMap<Zone, HallsHere>();
export const hallsIn = (zone: Zone): HallsHere | undefined => all.get(zone);
export const setHalls = (zone: Zone, h: HallsHere): void => { all.set(zone, h); };

export const doorOfHall = (h: HallsHere, id: string): NpcEntity | undefined => { for (const [e, d] of h.doors) if (d.id === id) return h.zone.npcs.get(e); return undefined; };
/** Somebody has cleared one. Quests hang on this. */
export const ON_HALL: ((zone: Zone, p: PlayerEntity, hall: string, life: 0 | 1) => void)[] = [];
