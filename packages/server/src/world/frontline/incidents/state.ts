import type { TroubleKind, TroubleNews, Troubles } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import type { FrontWar } from '../war/state.ts';

/** Trouble behind the lines while the server runs: the rules' own state (shared/src/frontline/incidents), and who is at it. */
export interface TroubleHere {
  zone: Zone; f: FrontWar; q: Troubles; stepAt: number; told: string;
  live: Map<number, Live>;
  /** War gates that stand there now, by their place: which of the three. */ gates: Map<string, number>;
}
/** One of them, for as long as it lasts. */
export interface Live {
  /** Who has had a hand in it, by entity id, and when last. */ hands: Map<number, number>;
  /** People there now; who has come out while they were at it, and when the next do. */ people: number; pressed: Set<number>; pressAt: number;
  /** What stands there and has been hit: how much of it was left, and when that was. */ hit: Map<number, { hp: number; at: number }>;
  /** What stands there, as text: when it changes the cells round it are asked again. */ life: string;
}
const all = new WeakMap<Zone, TroubleHere>();
export const troubleIn = (zone: Zone): TroubleHere | undefined => all.get(zone);
export const setTrouble = (zone: Zone, h: TroubleHere): void => { all.set(zone, h); };
/** Somebody has had a hand in ending one. Whoever keeps books of what people have done hangs himself on here. */
export const ON_TROUBLE_NEWS: ((zone: Zone, news: readonly TroubleNews[]) => void)[] = [];
export const ON_TROUBLE: ((zone: Zone, p: PlayerEntity, kind: TroubleKind, stage: number, place: string) => void)[] = [];
